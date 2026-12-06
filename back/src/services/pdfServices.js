import sharp from 'sharp';
import { extractText, getDocumentProxy, getResolvedPDFJS } from 'unpdf';

export const IMG_MARKER = '#img';

// A custom error lets the controller tell "bad input" apart from "server problem"
export class InvalidPdfError extends Error {}

function assertPdf(buffer) {
  // every PDF starts with "%PDF"
  if (!Buffer.isBuffer(buffer) || buffer.subarray(0, 4).toString('latin1') !== '%PDF') {
    throw new InvalidPdfError('Not a valid PDF');
  }
}

// 2D matrix multiplication (PDF convention): applies m on top of c
const mul = (m, c) => [
  m[0] * c[0] + m[1] * c[2], m[0] * c[1] + m[1] * c[3],
  m[2] * c[0] + m[3] * c[2], m[2] * c[1] + m[3] * c[3],
  m[4] * c[0] + m[5] * c[2] + c[4], m[4] * c[1] + m[5] * c[3] + c[5],
];

// Finds the images of one page and where they sit. Tiny ones (icons, masks) are ignored.
async function findImages(page, OPS, minSize = 20) {
  const imageOps = new Set([
    OPS.paintImageXObject,
    OPS.paintInlineImageXObject,
    OPS.paintImageMaskXObject,
  ]);
  const { fnArray, argsArray } = await page.getOperatorList();

  let ctm = [1, 0, 0, 1, 0, 0]; // current position/scale of the drawing
  const stack = [];
  const found = [];

  for (let i = 0; i < fnArray.length; i++) {
    const fn = fnArray[i];
    if (fn === OPS.save) stack.push(ctm);
    else if (fn === OPS.restore) ctm = stack.pop() ?? ctm;
    else if (fn === OPS.transform) ctm = mul(argsArray[i], ctm);
    else if (fn === OPS.paintFormXObjectBegin) {
      stack.push(ctm);
      if (argsArray[i][0]) ctm = mul(argsArray[i][0], ctm);
    } else if (fn === OPS.paintFormXObjectEnd) ctm = stack.pop() ?? ctm;
    else if (imageOps.has(fn)) {
      // an image is drawn inside a 1x1 square; (0.5, 0.5) is its center
      const w = Math.hypot(ctm[0], ctm[1]);
      const h = Math.hypot(ctm[2], ctm[3]);
      if (w >= minSize && h >= minSize) {
        found.push({
          x: 0.5 * (ctm[0] + ctm[2]) + ctm[4],
          y: 0.5 * (ctm[1] + ctm[3]) + ctm[5],
          w,
          h,
          // a string = name of an image stored in the page; otherwise the image data itself (inline)
          ref: argsArray[i][0],
        });
      }
    }
  }
  return found;
}

// Puts the text pieces and the image markers in reading order.
// Also returns the images in that same order, so marker N <-> images[N].
function mergePage(texts, images) {
  const blocks = [
    ...texts.map(t => ({ ...t, kind: 'text' })),
    ...images.map(i => ({ ...i, kind: 'img' })),
  ];

  // group into lines by vertical position (3 units of tolerance)
  const lines = [];
  for (const b of blocks) {
    const line = lines.find(l => Math.abs(l.y - b.y) < 3);
    if (line) line.items.push(b);
    else lines.push({ y: b.y, items: [b] });
  }

  const ordered = [];
  const text = lines
    .sort((a, b) => b.y - a.y)                       // top of the page first
    .map(l =>
      l.items
        .sort((a, b) => a.x - b.x)                   // left to right
        .map(i => {
          if (i.kind === 'img') {
            ordered.push(i);
            return ` ${IMG_MARKER} `;
          }
          return i.str;
        })
        .join('')
        .replace(/ +/g, ' ')
        .trim()
    )
    .join('\n');

  return { text, images: ordered };
}

// Reads an image object from the page (async: pdf.js may still be decoding it)
function getImageObject(page, ref, timeoutMs = 5000) {
  if (typeof ref !== 'string') return Promise.resolve(ref); // inline image: already data
  const store = ref.startsWith('g_') ? page.commonObjs : page.objs;
  return new Promise(resolve => {
    const timer = setTimeout(() => resolve(null), timeoutMs);
    try {
      store.get(ref, obj => {
        clearTimeout(timer);
        resolve(obj);
      });
    } catch {
      clearTimeout(timer);
      resolve(null);
    }
  });
}

// pdf.js raw pixels -> PNG buffer (null if the format is not supported)
async function imageToPng(img) {
  try {
    const { width, height, data } = img ?? {};
    if (!data || !width || !height) return null;

    const px = width * height;
    let raw = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
    let channels;

    if (raw.length === px * 4) channels = 4;
    else if (raw.length === px * 3) channels = 3;
    else if (raw.length === px) channels = 1;
    else if (raw.length === Math.ceil(width / 8) * height) {
      // 1 bit per pixel: unpack to 8-bit grey
      const rowBytes = Math.ceil(width / 8);
      const grey = Buffer.alloc(px);
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const bit = (raw[y * rowBytes + (x >> 3)] >> (7 - (x & 7))) & 1;
          grey[y * width + x] = bit ? 255 : 0;
        }
      }
      raw = grey;
      channels = 1;
    } else {
      return null;
    }

    return await sharp(raw, { raw: { width, height, channels } }).png().toBuffer();
  } catch {
    return null;
  }
}

// Plain text only (images ignored)
export async function extractPdfText(buffer) {
  assertPdf(buffer);
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { totalPages, text } = await extractText(pdf, { mergePages: true });
  return { totalPages, text };
}

// Text with an #img marker where each image is. Takes the file's buffer, not a path.
// With { includeImages: true }, each page also gets `images`: one entry per marker, in
// marker order -> { key, png } (png is null if the image could not be decoded).
export async function extractWithImageMarkers(buffer, { includeImages = false } = {}) {
  assertPdf(buffer);
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { OPS } = await getResolvedPDFJS();

  const pages = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);

    const content = await page.getTextContent();
    const texts = content.items
      .filter(it => 'str' in it && it.str !== '')
      .map(it => ({ x: it.transform[4], y: it.transform[5], str: it.str }));

    const found = await findImages(page, OPS);
    const { text, images: ordered } = mergePage(texts, found);

    const entry = {
      page: n,
      text,
      imageCount: found.length,
      // images but almost no real text: probably a scan, needs OCR
      needsOcr: found.length > 0 && text.replaceAll(IMG_MARKER, '').trim().length < 30,
    };

    if (includeImages) {
      entry.images = [];
      for (const img of ordered) {
        const obj = await getImageObject(page, img.ref);
        entry.images.push({
          // same image reused several times (logo...) shares a key, so it is described once
          key: typeof img.ref === 'string' ? (img.ref.startsWith('g_') ? img.ref : `${n}:${img.ref}`) : null,
          png: await imageToPng(obj),
        });
      }
    }

    pages.push(entry);
  }
  return pages;
}

export function replaceImageMarkers(text, replacements) {
  if (typeof text !== 'string') return text;

  const parts = text.split(IMG_MARKER);
  if (parts.length === 1) return text; // no marker found: skip

  const pick = i => {
    if (typeof replacements === 'string') return replacements;
    if (Array.isArray(replacements)) return replacements[i];
    return undefined;
  };

  let result = parts[0];
  for (let i = 1; i < parts.length; i++) {
    const r = pick(i - 1);
    result += (r == null ? IMG_MARKER : String(r)) + parts[i];
  }
  return result;
}
