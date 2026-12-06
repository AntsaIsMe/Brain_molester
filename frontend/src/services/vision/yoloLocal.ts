import * as ort from 'onnxruntime-web/wasm';
import type { Detection } from '../../types';

const INPUT_SIZE = 640;
const CONF_THRESHOLD = 0.5;
const IOU_THRESHOLD = 0.45;

// COCO class names (same order as Ultralytics YOLO models trained on COCO)
const COCO_CLASSES = [
  'person', 'bicycle', 'car', 'motorcycle', 'airplane', 'bus', 'train', 'truck', 'boat',
  'traffic light', 'fire hydrant', 'stop sign', 'parking meter', 'bench', 'bird', 'cat',
  'dog', 'horse', 'sheep', 'cow', 'elephant', 'bear', 'zebra', 'giraffe', 'backpack',
  'umbrella', 'handbag', 'tie', 'suitcase', 'frisbee', 'skis', 'snowboard', 'sports ball',
  'kite', 'baseball bat', 'baseball glove', 'skateboard', 'surfboard', 'tennis racket',
  'bottle', 'wine glass', 'cup', 'fork', 'knife', 'spoon', 'bowl', 'banana', 'apple',
  'sandwich', 'orange', 'broccoli', 'carrot', 'hot dog', 'pizza', 'donut', 'cake', 'chair',
  'couch', 'potted plant', 'bed', 'dining table', 'toilet', 'tv', 'laptop', 'mouse',
  'remote', 'keyboard', 'cell phone', 'microwave', 'oven', 'toaster', 'sink',
  'refrigerator', 'book', 'clock', 'vase', 'scissors', 'teddy bear', 'hair drier',
  'toothbrush',
];

// Indoor/navigation hazards: real-world height (meters) used to estimate distance.
const OBJECT_HEIGHTS: Record<string, number> = {
  stairs: 2.0,
  staircase: 2.0,
  steps: 1.0,
  door: 2.0,
  doorway: 2.0,
  window: 1.2,
  chair: 0.8,
  stool: 0.6,
  couch: 0.85,
  sofa: 0.85,
  bed: 0.6,
  'dining table': 0.75,
  table: 0.75,
  desk: 0.75,
  refrigerator: 1.75,
  fridge: 1.75,
  toilet: 0.8,
  sink: 0.85,
  oven: 0.85,
  microwave: 0.35,
  tv: 0.5,
  person: 1.7,
};

const DEFAULT_HEIGHT = 1.0; // meters

type OrtTensor = ort.Tensor;
type InferenceSession = ort.InferenceSession;

let sessionPromise: Promise<InferenceSession> | null = null;

function getModelUrl(): string {
  const base = import.meta.env.BASE_URL || '/';
  const normalized = base.endsWith('/') ? base : `${base}/`;
  // Relative to the app base so it works in Vite dev and Capacitor (android/ios).
  return `${normalized}models/yolo11n.onnx`;
}

function configureOrt(): void {
  const base = import.meta.env.BASE_URL || '/';
  const normalized = base.endsWith('/') ? base : `${base}/`;
  // Dev: Vite bloque l'import de modules depuis /public, on pointe vers node_modules.
  // Prod/Capacitor: fichiers copiés dans public/ort/ (bundlés offline dans dist/assets web).
  ort.env.wasm.wasmPaths = import.meta.env.DEV
    ? `${normalized}node_modules/onnxruntime-web/dist/`
    : `${normalized}ort/`;
  // Mobile/WebView friendly: avoid SharedArrayBuffer / COOP+COEP requirements.
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.proxy = false;
}

async function getSession(): Promise<InferenceSession> {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      configureOrt();
      const modelUrl = getModelUrl();
      return await ort.InferenceSession.create(modelUrl, {
        executionProviders: ['wasm'],
        graphOptimizationLevel: 'all',
      });
    })().catch((err) => {
      // Allow retry on next request if loading fails.
      sessionPromise = null;
      throw err;
    });
  }
  return sessionPromise;
}

/** Preload the model (call early to hide latency). */
export function preloadYoloModel(): Promise<void> {
  return getSession().then(() => undefined);
}

export function isYoloModelReady(): boolean {
  return sessionPromise !== null;
}

interface LetterboxMeta {
  origW: number;
  origH: number;
  scale: number;
  padX: number;
  padY: number;
}

function letterboxParams(origW: number, origH: number, target = INPUT_SIZE) {
  const scale = Math.min(target / origW, target / origH);
  const newW = Math.round(origW * scale);
  const newH = Math.round(origH * scale);
  const padX = Math.floor((target - newW) / 2);
  const padY = Math.floor((target - newH) / 2);
  return { scale, newW, newH, padX, padY };
}

async function preprocess(imageBlob: Blob): Promise<{ tensor: OrtTensor; meta: LetterboxMeta }> {
  const bitmap = await createImageBitmap(imageBlob);
  try {
    const origW = bitmap.width;
    const origH = bitmap.height;
    if (!origW || !origH) {
      throw new Error('Could not read image dimensions.');
    }

    const { scale, newW, newH, padX, padY } = letterboxParams(origW, origH, INPUT_SIZE);

    const canvas = document.createElement('canvas');
    canvas.width = INPUT_SIZE;
    canvas.height = INPUT_SIZE;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Canvas 2D context unavailable.');

    // Letterbox: gray background, then resized image centered with padding.
    ctx.fillStyle = 'rgb(114, 114, 114)';
    ctx.fillRect(0, 0, INPUT_SIZE, INPUT_SIZE);
    ctx.drawImage(bitmap, 0, 0, origW, origH, padX, padY, newW, newH);

    const { data } = ctx.getImageData(0, 0, INPUT_SIZE, INPUT_SIZE); // RGBA

    // HWC RGBA uint8 -> CHW RGB float32 [0,1]
    const planeSize = INPUT_SIZE * INPUT_SIZE;
    const float = new Float32Array(3 * planeSize);
    for (let i = 0; i < planeSize; i++) {
      const src = i * 4;
      float[i] = data[src] / 255; // R
      float[planeSize + i] = data[src + 1] / 255; // G
      float[2 * planeSize + i] = data[src + 2] / 255; // B
    }

    const tensor = new ort.Tensor('float32', float, [1, 3, INPUT_SIZE, INPUT_SIZE]);
    return { tensor, meta: { origW, origH, scale, padX, padY } };
  } finally {
    bitmap.close();
  }
}

interface Box {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  confidence: number;
  class: string;
}

function iou(a: Box, b: Box): number {
  const x1 = Math.max(a.x1, b.x1);
  const y1 = Math.max(a.y1, b.y1);
  const x2 = Math.min(a.x2, b.x2);
  const y2 = Math.min(a.y2, b.y2);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  if (inter <= 0) return 0;
  const areaA = Math.max(0, a.x2 - a.x1) * Math.max(0, a.y2 - a.y1);
  const areaB = Math.max(0, b.x2 - b.x1) * Math.max(0, b.y2 - b.y1);
  const union = areaA + areaB - inter;
  return union > 0 ? inter / union : 0;
}

function nms(detections: Box[], iouThreshold = IOU_THRESHOLD): Box[] {
  const sorted = [...detections].sort((a, b) => b.confidence - a.confidence);
  const kept: Box[] = [];
  while (sorted.length > 0) {
    const best = sorted.shift() as Box;
    kept.push(best);
    for (let i = sorted.length - 1; i >= 0; i--) {
      if (iou(best, sorted[i]) > iouThreshold) {
        sorted.splice(i, 1);
      }
    }
  }
  return kept;
}

function scaleBoxToOriginal(x1: number, y1: number, x2: number, y2: number, meta: LetterboxMeta): [number, number, number, number] {
  const { origW, origH, scale, padX, padY } = meta;
  let ox1 = (x1 - padX) / scale;
  let oy1 = (y1 - padY) / scale;
  let ox2 = (x2 - padX) / scale;
  let oy2 = (y2 - padY) / scale;
  ox1 = Math.max(0, Math.min(origW, ox1));
  oy1 = Math.max(0, Math.min(origH, oy1));
  ox2 = Math.max(0, Math.min(origW, ox2));
  oy2 = Math.max(0, Math.min(origH, oy2));
  return [ox1, oy1, ox2, oy2];
}

function postprocessRaw(output: OrtTensor, meta: LetterboxMeta, confThreshold: number): Box[] {
  const data = output.data as Float32Array | number[];
  const dims = output.dims as number[];

  let numAnchors: number;
  let numChannels: number;
  let layout: 'chw' | 'hwc';
  if (dims.length === 3 && dims[1] < dims[2]) {
    numChannels = dims[1];
    numAnchors = dims[2];
    layout = 'chw';
  } else if (dims.length === 3) {
    numAnchors = dims[1];
    numChannels = dims[2];
    layout = 'hwc';
  } else {
    throw new Error(`Unexpected YOLO output shape: [${dims.join(', ')}]`);
  }

  const numClasses = numChannels - 4;
  const detections: Box[] = [];

  const get = (channel: number, anchor: number): number =>
    layout === 'chw' ? (data[channel * numAnchors + anchor] as number) : (data[anchor * numChannels + channel] as number);

  for (let i = 0; i < numAnchors; i++) {
    let maxScore = -Infinity;
    let maxClass = -1;
    for (let c = 0; c < numClasses; c++) {
      const score = get(4 + c, i);
      if (score > maxScore) {
        maxScore = score;
        maxClass = c;
      }
    }
    if (maxScore <= confThreshold) continue;

    const cx = get(0, i);
    const cy = get(1, i);
    const w = get(2, i);
    const h = get(3, i);
    const x1 = cx - w / 2;
    const y1 = cy - h / 2;
    const x2 = cx + w / 2;
    const y2 = cy + h / 2;

    const [ox1, oy1, ox2, oy2] = scaleBoxToOriginal(x1, y1, x2, y2, meta);
    const label = COCO_CLASSES[maxClass] ?? `class_${maxClass}`;
    detections.push({ x1: ox1, y1: oy1, x2: ox2, y2: oy2, confidence: maxScore, class: label });
  }

  return nms(detections, IOU_THRESHOLD);
}

function postprocessEndToEnd(output: OrtTensor, meta: LetterboxMeta, confThreshold: number): Box[] {
  const data = output.data as Float32Array | number[];
  const dims = output.dims as number[];

  let numDetections: number;
  let rowSize: number;
  if (dims.length === 3) {
    numDetections = dims[1];
    rowSize = dims[2];
  } else if (dims.length === 2) {
    numDetections = dims[0];
    rowSize = dims[1];
  } else {
    throw new Error(`Unexpected YOLO end-to-end output shape: [${dims.join(', ')}]`);
  }
  if (rowSize < 6) {
    throw new Error(`Unexpected YOLO end-to-end row size: ${rowSize} (expected >= 6)`);
  }

  const detections: Box[] = [];
  for (let i = 0; i < numDetections; i++) {
    const base = i * rowSize;
    const x1 = data[base] as number;
    const y1 = data[base + 1] as number;
    const x2 = data[base + 2] as number;
    const y2 = data[base + 3] as number;
    const score = data[base + 4] as number;
    const classId = Math.round(data[base + 5] as number);
    if (score <= confThreshold) continue;
    if (x2 <= x1 || y2 <= y1) continue;

    const [ox1, oy1, ox2, oy2] = scaleBoxToOriginal(x1, y1, x2, y2, meta);
    const label = COCO_CLASSES[classId] ?? `class_${classId}`;
    detections.push({ x1: ox1, y1: oy1, x2: ox2, y2: oy2, confidence: score, class: label });
  }

  detections.sort((a, b) => b.confidence - a.confidence);
  return detections;
}

function postprocess(output: OrtTensor, meta: LetterboxMeta, confThreshold = CONF_THRESHOLD): Box[] {
  const dims = output.dims as number[];

  const isEndToEnd =
    (dims.length === 3 && dims[2] >= 6 && dims[2] <= 8 && dims[1] <= 2000 && dims[1] !== dims[2]) ||
    (dims.length === 2 && dims[1] >= 6 && dims[1] <= 8);

  const isRaw =
    dims.length === 3 &&
    ((dims[1] > 8 && dims[2] > dims[1]) || (dims[2] > 8 && dims[1] > dims[2]));

  if (isEndToEnd && !isRaw) return postprocessEndToEnd(output, meta, confThreshold);
  if (isRaw) return postprocessRaw(output, meta, confThreshold);
  if (dims.length === 3 && dims[2] <= 16) return postprocessEndToEnd(output, meta, confThreshold);
  return postprocessRaw(output, meta, confThreshold);
}

function getAngleDirectionAndDistance(
  bbox: [number, number, number, number],
  frameWidth: number,
  label: string,
  focalLength = 640,
): { angle: number; distance: number; direction: string } {
  const [x, , w, h] = bbox;
  const centerX = x + w / 2;
  const normalized = centerX / frameWidth - 0.5;
  const angle = normalized * 100;

  let direction: string;
  if (angle < -40) direction = 'WNW';
  else if (angle < -20) direction = 'NW';
  else if (angle < -5) direction = 'NNW';
  else if (angle < 5) direction = 'N';
  else if (angle < 20) direction = 'NNE';
  else if (angle < 40) direction = 'NE';
  else direction = 'ENE';

  const realHeight = Object.prototype.hasOwnProperty.call(OBJECT_HEIGHTS, label)
    ? OBJECT_HEIGHTS[label]
    : DEFAULT_HEIGHT;
  const distance = h > 0 ? (realHeight * focalLength) / h : 0;
  return { angle, distance, direction };
}

/**
 * Run YOLO11n locally (offline) and return detections in the same shape as the backend.
 */
export async function detectObjectsLocal(imageBlob: Blob): Promise<Detection[]> {
  const session = await getSession();
  const { tensor, meta } = await preprocess(imageBlob);

  const inputName = session.inputNames[0];
  const results = await session.run({ [inputName]: tensor });
  const output = results[session.outputNames[0]];
  const boxes = postprocess(output, meta, CONF_THRESHOLD);

  return boxes.map((d) => {
    const bbox: [number, number, number, number] = [d.x1, d.y1, d.x2 - d.x1, d.y2 - d.y1];
    const { angle, distance, direction } = getAngleDirectionAndDistance(bbox, meta.origW, d.class);
    return {
      box: [d.x1, d.y1, d.x2, d.y2],
      confidence: d.confidence,
      class: d.class,
      angle,
      distance,
      direction,
    } as Detection & { box: number[]; confidence: number; angle: number };
  });
}
