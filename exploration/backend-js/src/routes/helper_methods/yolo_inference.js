import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import * as ort from 'onnxruntime-node';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const INPUT_SIZE = 640;

// COCO class names (same order as Ultralytics YOLOv8)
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

let sessionPromise = null;

function resolveModelPath() {
  // Look in common locations so it works whether the model is in backend-js/,
  // the repo root, or next to the original python backend.
  const candidates = [
    path.resolve(__dirname, '../../../../yolov8n.onnx'), // backend-js/yolov8n.onnx
    path.resolve(__dirname, '../../../../../yolov8n.onnx'), // repo root
    path.resolve(__dirname, '../../../../../backend/yolov8n.onnx'), // backend/yolov8n.onnx
    path.resolve(process.cwd(), 'yolov8n.onnx'),
  ];

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }

  throw new Error(
    `YOLO model not found. Looked for yolov8n.onnx in: ${candidates.join(', ')}. ` +
      `Export it once with: python -c "from ultralytics import YOLO; YOLO('yolov8n.pt').export(format='onnx', imgsz=640)"`,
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

function postprocess(output, meta, confThreshold = 0.5) {
  const { origW, origH, scale, padX, padY } = meta;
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
    let x1 = cx - w / 2;
    let y1 = cy - h / 2;
    let x2 = cx + w / 2;
    let y2 = cy + h / 2;

    // Undo letterbox to original image coordinates
    x1 = (x1 - padX) / scale;
    y1 = (y1 - padY) / scale;
    x2 = (x2 - padX) / scale;
    y2 = (y2 - padY) / scale;

    // Clamp to image bounds
    x1 = Math.max(0, Math.min(origW, x1));
    y1 = Math.max(0, Math.min(origH, y1));
    x2 = Math.max(0, Math.min(origW, x2));
    y2 = Math.max(0, Math.min(origH, y2));

    const label = COCO_CLASSES[maxClass] ?? `class_${maxClass}`;
    detections.push({
      x1,
      y1,
      x2,
      y2,
      confidence: maxScore,
      class: label,
    });
  }

  return nms(detections, 0.45);
}

/**
 * Run YOLOv8 ONNX inference on an image buffer.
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
