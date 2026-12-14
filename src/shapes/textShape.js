import { mulberry32 } from '../core/math.js';

const FONT_FAMILY = '"Poppins", system-ui, sans-serif';
const FONT_SIZE = 220;
const LETTER_SPACING = 14;

export async function loadTextFont() {
  try {
    await document.fonts.load(`900 ${FONT_SIZE}px "Poppins"`, 'MERRY CHRISTMAS');
    await document.fonts.ready;
    if (!document.fonts.check(`900 ${FONT_SIZE}px "Poppins"`, 'MERRY')) {
      console.warn('[text] Poppins 未加载，使用系统字体兜底');
    }
  } catch (err) {
    console.warn('[text] 字体加载失败，使用系统字体兜底', err);
  }
}

export function sampleTextPoints(count, { twoLine, seed = 20251225 } = {}) {
  const rand = mulberry32(seed);
  const lines = twoLine ? ['MERRY', 'CHRISTMAS'] : ['MERRY CHRISTMAS'];
  const lineHeight = FONT_SIZE * 1.28;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });

  ctx.font = `900 ${FONT_SIZE}px ${FONT_FAMILY}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${LETTER_SPACING}px`;

  const widths = lines.map((line) => ctx.measureText(line).width);
  const pad = FONT_SIZE * 0.35;
  canvas.width = Math.ceil(Math.max(...widths) + pad * 2);
  canvas.height = Math.ceil(lineHeight * lines.length + pad * 2);

  ctx.font = `900 ${FONT_SIZE}px ${FONT_FAMILY}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${LETTER_SPACING}px`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const cx = canvas.width / 2;
  const blockTop = (canvas.height - lineHeight * lines.length) / 2;
  lines.forEach((line, idx) => {
    const metrics = ctx.measureText(line);
    const ascent = metrics.actualBoundingBoxAscent;
    const descent = metrics.actualBoundingBoxDescent;
    const cy = blockTop + lineHeight * (idx + 0.5) + (ascent - descent) / 2 - FONT_SIZE * 0.06;
    ctx.fillText(line, cx, cy);
  });

  const { width, height } = canvas;
  const data = ctx.getImageData(0, 0, width, height).data;
  const alpha = new Uint8Array(width * height);
  for (let i = 0; i < alpha.length; i++) alpha[i] = data[i * 4 + 3];

  const isInk = (x, y) => alpha[y * width + x] > 128;
  const isEdge = (x, y) =>
    !isInk(x - 1, y) || !isInk(x + 1, y) || !isInk(x, y - 1) || !isInk(x, y + 1);

  let step = count > 40000 ? 1 : 2;
  let inkPoints = [];
  for (; step <= 3; step++) {
    inkPoints = [];
    for (let y = 1; y < height - 1; y += step) {
      for (let x = 1; x < width - 1; x += step) {
        if (isInk(x, y)) inkPoints.push([x, y]);
      }
    }
    if (inkPoints.length >= count * 1.05) break;
  }

  const edgePoints = [];
  const innerPoints = [];
  for (const pt of inkPoints) {
    if (isEdge(pt[0], pt[1])) edgePoints.push(pt);
    else innerPoints.push(pt);
  }

  shuffle(edgePoints, rand);
  shuffle(innerPoints, rand);

  const edgeQuota = Math.floor(count * 0.3);
  const picked = edgePoints.slice(0, edgeQuota);
  const rest = Math.min(count - picked.length, innerPoints.length);
  picked.push(...innerPoints.slice(0, rest));
  let fillIdx = 0;
  while (picked.length < count) {
    const src = inkPoints[(fillIdx++) % inkPoints.length];
    picked.push([src[0] + (rand() - 0.5) * 1.2, src[1] + (rand() - 0.5) * 1.2]);
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [x, y] of picked) {
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }

  const targetHeight = twoLine ? 2.9 : 1.5;
  const scale = targetHeight / (maxY - minY);
  const midX = (minX + maxX) / 2;
  const midY = (minY + maxY) / 2;

  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const [x, y] = picked[i];
    positions[i * 3] = (x - midX) * scale;
    positions[i * 3 + 1] = -(y - midY) * scale;
    positions[i * 3 + 2] = (rand() - 0.5) * 0.12;
  }

  return {
    positions,
    width: (maxX - minX) * scale,
    height: targetHeight,
  };
}

function shuffle(arr, rand) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = (rand() * (i + 1)) | 0;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}
