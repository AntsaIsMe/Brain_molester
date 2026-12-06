import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as ort from 'onnxruntime-node';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const INPUT_SIZE = 640;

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

const MODEL_CANDIDATE_NAMES = ['yolo11n.onnx', 'yolo11.onnx', 'yolo26n.onnx', 'yolo26.onnx', 'yolov8n.onnx'];

let sessionPromise = null;

function resolveModelPath() {
  // Explicit override (useful for swapping models without code changes).
  const envPath = process.env.YOLO_MODEL_PATH;
  if (envPath) {
    const resolved = path.resolve(envPath);
    if (fs.existsSync(resolved)) return resolved;
    throw new Error(`YOLO_MODEL_PATH is set but file was not found: ${resolved}`);
  }

  // Look in back/, models/, repo root, and exploration/ so the model is found out of the box.
  const baseDirs = [
    path.resolve(__dirname, '../..'), // back/
    path.resolve(__dirname, '../../models'), // back/models/
    path.resolve(__dirname, '../../..'), // workspace root
    path.resolve(__dirname, '../../../exploration/backend-js'), // exploration/backend-js/
    path.resolve(__dirname, '../../../exploration'), // exploration/
    process.cwd(),
  ];

  const candidates = [];
  for (const dir of baseDirs) {
    for (const name of MODEL_CANDIDATE_NAMES) {
      candidates.push(path.resolve(dir, name));
    }
  }

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }

  throw new Error(
    `YOLO model not found. Looked for ${MODEL_CANDIDATE_NAMES.join(', ')} in: ${[...new Set(baseDirs)].join(', ')}. ` +
      `Export it with: python -c "from ultralytics import YOLO; YOLO('yolo11n.pt').export(format='onnx', imgsz=640)"`,
  );
}

async function getSession() {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const modelPath = resolveModelPath();
      console.log(`[yolo] Loading ONNX model: ${modelPath}`);
      return await ort.InferenceSession.create(modelPath);
    })().catch((err) => {
      // Allow retry on next request if loading fails.
      sessionPromise = null;
      throw err;
    });
  }
  return sessionPromise;
}

function letterboxParams(origW, origH, target = INPUT_SIZE) {
  const scale = Math.min(target / origW, target / origH);
  const newW = Math.round(origW * scale);
  const newH = Math.round(origH * scale);
  const padX = Math.floor((target - newW) / 2);
  const padY = Math.floor((target - newH) / 2);
  return { scale, newW, newH, padX, padY };
}

async function preprocess(imageBuffer) {
  const meta = await sharp(imageBuffer).metadata();
  const origW = meta.width;
  const origH = meta.height;
  if (!origW || !origH) {
    throw new Error('Could not read image dimensions.');
  }

  const { scale, newW, newH, padX, padY } = letterboxParams(origW, origH, INPUT_SIZE);

  // Resize to letterboxed size, then pad onto a 640x640 gray canvas.
  const resized = await sharp(imageBuffer)
    .resize(newW, newH, { fit: 'fill' })
    .removeAlpha()
    .toBuffer();

  const padded = await sharp({
    create: {
      width: INPUT_SIZE,
      height: INPUT_SIZE,
      channels: 3,
      background: { r: 114, g: 114, b: 114 },
    },
  })
    .composite([{ input: resized, left: padX, top: padY }])
    .removeAlpha()
    .raw()
    .toBuffer(); // RGB, length = INPUT_SIZE*INPUT_SIZE*3

  // HWC uint8 -> CHW float32 [0,1]
  const planeSize = INPUT_SIZE * INPUT_SIZE;
  const float = new Float32Array(3 * planeSize);
  for (let i = 0; i < planeSize; i++) {
    float[i] = padded[i * 3] / 255; // R
    float[planeSize + i] = padded[i * 3 + 1] / 255; // G
    float[2 * planeSize + i] = padded[i * 3 + 2] / 255; // B
  }

  const tensor = new ort.Tensor('float32', float, [1, 3, INPUT_SIZE, INPUT_SIZE]);
  return { tensor, origW, origH, scale, padX, padY };
}

function iou(a, b) {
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

function nms(detections, iouThreshold = 0.45) {
  // Class-agnostic NMS is sufficient here (and matches typical simple usage).
  const sorted = [...detections].sort((a, b) => b.confidence - a.confidence);
  const kept = [];
  while (sorted.length > 0) {
    const best = sorted.shift();
    kept.push(best);
    for (let i = sorted.length - 1; i >= 0; i--) {
      if (iou(best, sorted[i]) > iouThreshold) {
        sorted.splice(i, 1);
      }
    }
  }
  return kept;
}

function scaleBoxToOriginal(x1, y1, x2, y2, meta) {
  const { origW, origH, scale, padX, padY } = meta;
  // Undo letterbox to original image coordinates
  let ox1 = (x1 - padX) / scale;
  let oy1 = (y1 - padY) / scale;
  let ox2 = (x2 - padX) / scale;
  let oy2 = (y2 - padY) / scale;

  // Clamp to image bounds
  ox1 = Math.max(0, Math.min(origW, ox1));
  oy1 = Math.max(0, Math.min(origH, oy1));
  ox2 = Math.max(0, Math.min(origW, ox2));
  oy2 = Math.max(0, Math.min(origH, oy2));
  return [ox1, oy1, ox2, oy2];
}

function postprocessRaw(output, meta, confThreshold) {
  const data = output.data;
  const dims = output.dims; // [1, 84, 8400] or [1, 8400, 84]

  let numAnchors;
  let numChannels;
  let layout; // 'chw' = [1,C,N] or 'hwc' = [1,N,C]
  if (dims.length === 3 && dims[1] < dims[2]) {
    // [1, 84, 8400]
    numChannels = dims[1];
    numAnchors = dims[2];
    layout = 'chw';
  } else if (dims.length === 3) {
    // [1, 8400, 84]
    numAnchors = dims[1];
    numChannels = dims[2];
    layout = 'hwc';
  } else {
    throw new Error(`Unexpected YOLO output shape: [${dims.join(', ')}]`);
  }

  const numClasses = numChannels - 4;
  const detections = [];

  const get = (channel, anchor) =>
    layout === 'chw' ? data[channel * numAnchors + anchor] : data[anchor * numChannels + channel];

  for (let i = 0; i < numAnchors; i++) {
    // Find best class score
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

    // xywh (center) -> xyxy in model input space
    const x1 = cx - w / 2;
    const y1 = cy - h / 2;
    const x2 = cx + w / 2;
    const y2 = cy + h / 2;

    const [ox1, oy1, ox2, oy2] = scaleBoxToOriginal(x1, y1, x2, y2, meta);

    const label = COCO_CLASSES[maxClass] ?? `class_${maxClass}`;
    detections.push({
      x1: ox1,
      y1: oy1,
      x2: ox2,
      y2: oy2,
      confidence: maxScore,
      class: label,
    });
  }

  return nms(detections, 0.45);
}

function postprocessEndToEnd(output, meta, confThreshold) {
  // End-to-end NMS-free output (e.g. YOLO11/YOLO26 exported with end2end): [1, 300, 6]
  // Each row: [x1, y1, x2, y2, confidence, class_id] in xyxy (input-space) coords.
  const data = output.data;
  const dims = output.dims;

  let numDetections;
  let rowSize;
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

  const detections = [];
  for (let i = 0; i < numDetections; i++) {
    const base = i * rowSize;
    const x1 = data[base];
    const y1 = data[base + 1];
    const x2 = data[base + 2];
    const y2 = data[base + 3];
    const score = data[base + 4];
    const classId = Math.round(data[base + 5]);

    if (score <= confThreshold) continue;
    // Some exports pad unused slots with zeros.
    if (x2 <= x1 || y2 <= y1) continue;

    const [ox1, oy1, ox2, oy2] = scaleBoxToOriginal(x1, y1, x2, y2, meta);
    const label = COCO_CLASSES[classId] ?? `class_${classId}`;
    detections.push({
      x1: ox1,
      y1: oy1,
      x2: ox2,
      y2: oy2,
      confidence: score,
      class: label,
    });
  }

  // Already NMS-free, but keep a defensive sort for stable output.
  detections.sort((a, b) => b.confidence - a.confidence);
  return detections;
}

function postprocess(output, meta, confThreshold = 0.5) {
  const dims = output.dims;

  // End-to-end NMS-free detection output (e.g. YOLO11/YOLO26 end2end): [1, 300, 6] (or [1, N, 6]).
  const isEndToEnd =
    (dims.length === 3 && dims[2] >= 6 && dims[2] <= 8 && dims[1] <= 2000 && dims[1] !== dims[2]) ||
    (dims.length === 2 && dims[1] >= 6 && dims[1] <= 8);

  // Raw YOLO output (default YOLO11/YOLOv8 export): [1, 84, 8400] / [1, 8400, 84] (channels = 4 + numClasses).
  const isRaw =
    dims.length === 3 &&
    ((dims[1] > 8 && dims[2] > dims[1]) || (dims[2] > 8 && dims[1] > dims[2]));

  if (isEndToEnd && !isRaw) {
    return postprocessEndToEnd(output, meta, confThreshold);
  }
  if (isRaw) {
    return postprocessRaw(output, meta, confThreshold);
  }

  // Fallback: try end-to-end first for small row sizes, else raw.
  if (dims.length === 3 && dims[2] <= 16) {
    return postprocessEndToEnd(output, meta, confThreshold);
  }
  return postprocessRaw(output, meta, confThreshold);
}

/**
 * Run YOLO ONNX inference on an image buffer.
 * Supports YOLO11 (default, raw [1,84,8400]) and end-to-end NMS-free outputs ([1,300,6]).
 * Returns an array of { box: [xmin,ymin,xmax,ymax], confidence, class }.
 */
export async function detect(imageBuffer, confThreshold = 0.5) {
  const session = await getSession();
  const { tensor, origW, origH, scale, padX, padY } = await preprocess(imageBuffer);

  const inputName = session.inputNames[0];
  const results = await session.run({ [inputName]: tensor });
  const output = results[session.outputNames[0]];

  const detections = postprocess(output, { origW, origH, scale, padX, padY }, confThreshold);

  return detections.map((d) => ({
    box: [d.x1, d.y1, d.x2, d.y2],
    confidence: d.confidence,
    class: d.class,
  }));
}

export function _resetModelForTest() {
  sessionPromise = null;
}

// Exposed only for unit testing the post-processing paths without a model.
export { postprocess as _postprocessForTest };
