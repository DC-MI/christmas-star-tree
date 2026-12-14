import { mulberry32 } from '../core/math.js';
import { buildCloudTargets } from './cloudShape.js';
import { buildTreeTargets } from './treeShape.js';
import { loadTextFont, sampleTextPoints } from './textShape.js';

// 星尘目标：从字形向斜上方飘散。
// z 方向必须有足够的离散度，否则整片尘云是一张垂直于视线的薄板，
// 会在画面上缘切出一条生硬的水平边
function buildDust(text, count, rand) {
  const dust = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const tx = text[i * 3];
    const ty = text[i * 3 + 1];
    const tz = text[i * 3 + 2];

    const dx = (rand() - 0.5) * 1.5 + tx * 0.1;
    // dy 允许为负：全部向上飘会让尘云的下边缘是一条笔直的水平线
    const dy = (rand() - 0.32) * 1.7;
    const dz = (rand() - 0.5) * 1.9;
    const len = Math.hypot(dx, dy, dz) || 1;
    const spread = Math.pow(rand(), 1.7) * (2.0 + rand() * 6.0);

    dust[i * 3] = tx + (dx / len) * spread;
    dust[i * 3 + 1] = ty + (dy / len) * spread + rand() * 1.6;
    dust[i * 3 + 2] = tz + (dz / len) * spread;
  }
  return dust;
}

// 仅重建文字/星尘目标（横竖屏切换时响应式换行用），不影响 cloud/tree/delay/seed
export async function buildTextTargets(count, twoLine) {
  await loadTextFont();
  const rand = mulberry32(777431);

  const text = sampleTextPoints(count, { twoLine });
  const textCenterY = 4.55;
  for (let i = 0; i < count; i++) {
    text.positions[i * 3 + 1] += textCenterY;
  }

  const dust = buildDust(text.positions, count, rand);

  return {
    text: text.positions,
    dust,
    textWidth: text.width,
    textHeight: text.height,
    textCenterY,
    twoLine,
  };
}

export async function buildParticleData(count) {
  await loadTextFont();

  const rand = mulberry32(20251225);

  const cloud = buildCloudTargets(count, rand);
  const tree = buildTreeTargets(count, rand);

  const twoLine = window.innerWidth / window.innerHeight < 0.85;
  const text = sampleTextPoints(count, { twoLine });

  const textCenterY = 4.55;
  for (let i = 0; i < count; i++) {
    text.positions[i * 3 + 1] += textCenterY;
  }

  const dust = buildDust(text.positions, count, rand);

  const delay = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const cx = cloud.positions[i * 3];
    const cy = cloud.positions[i * 3 + 1];
    const cz = cloud.positions[i * 3 + 2];
    const dist = Math.hypot(cx, cy - 5, cz);
    delay[i] = 0.65 * rand() + 0.35 * Math.min(dist / 28, 1);
  }

  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) seed[i] = rand();

  return {
    count,
    cloud: cloud.positions,
    tree: tree.positions,
    text: text.positions,
    dust,
    color: tree.colors,
    size: tree.sizes,
    glow: tree.glow,
    shape: tree.shapes,
    delay,
    seed,
    textWidth: text.width,
    textHeight: text.height,
    textCenterY,
    twoLine,
  };
}
