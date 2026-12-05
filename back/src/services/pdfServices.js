import { readFile } from 'node:fs/promises';
import { getDocumentProxy, getResolvedPDFJS } from 'unpdf';

// 2D matrix multiplication (PDF convention): applies m on top of c
const mul = (m, c) => [
  m[0] * c[0] + m[1] * c[2], m[0] * c[1] + m[1] * c[3],
  m[2] * c[0] + m[3] * c[2], m[2] * c[1] + m[3] * c[3],
  m[4] * c[0] + m[5] * c[2] + c[4], m[4] * c[1] + m[5] * c[3] + c[5],
];

async function findImages(page, OPS) {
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
      // an image is drawn inside a 1x1 square transformed by the current matrix
      found.push({
        x: 0.5 * ctm[2] + ctm[4],
        y: 0.5 * ctm[3] + ctm[5],          // vertical center of the image
        w: Math.hypot(ctm[0], ctm[1]),     // width on the page
        h: Math.hypot(ctm[2], ctm[3]),     // height on the page
      });
    }
  }
  return found;
}

function mergePage(texts, images, minSize = 20) {
  const blocks = [
    ...texts.map(t => ({ ...t, kind: 'text' })),
    ...images
      .filter(i => i.w >= minSize && i.h >= minSize) // ignore tiny icons and masks
      .map(i => ({ ...i, kind: 'img' })),
  ];

  // group into lines by vertical position (3 units of tolerance)
  const lines = [];
  for (const b of blocks) {
    const line = lines.find(l => Math.abs(l.y - b.y) < 3);
    if (line) line.items.push(b);
    else lines.push({ y: b.y, items: [b] });
  }

  return lines
    .sort((a, b) => b.y - a.y)                       // top of the page first
    .map(l =>
      l.items
        .sort((a, b) => a.x - b.x)                   // left to right
        .map(i => (i.kind === 'img' ? ' #img ' : i.str))
        .join('')
        .replace(/ +/g, ' ')
        .trim()
    )
    .join('\n');
}

export async function extractWithImageMarkers(path) {
  const buffer = await readFile(path);
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { OPS } = await getResolvedPDFJS();

  const pages = [];
  for (let n = 1; n <= pdf.numPages; n++) {
    const page = await pdf.getPage(n);

    const content = await page.getTextContent();
    const texts = content.items
      .filter(it => 'str' in it && it.str !== '')
      .map(it => ({ x: it.transform[4], y: it.transform[5], str: it.str }));

    const images = await findImages(page, OPS);
    const text = mergePage(texts, images);

    pages.push({
      page: n,
      text,
      imageCount: images.length,
      // little text but images present: probably a scan, needs OCR
      needsOcr: images.length > 0 && text.replace(/#img/g, '').trim().length < 30,
    });
  }
  return pages;
}