import { lerp } from '../core/math.js';
import { CONFIG } from '../config.js';
import { quality } from '../core/context.js';

export const TREE = {
  height: CONFIG.tree.height,
  radius: CONFIG.tree.radius,
  yBase: CONFIG.tree.yBase,
};

const BAND_TURNS = [4.2, 4.6, 5.0];
const COL_BOTTOM = [0.08, 0.24, 1.0];
const COL_TOP = [0.30, 0.56, 1.0];
const COL_CYAN = [0.15, 0.8, 0.9];
// 灯带走冰白青：整棵树定冷调后，金色灯带会立刻把画面拉回"商场彩灯"。
// 冷白灯带在深蓝树体上对比更干净，高级感来自克制而不是加色
const COL_ICE = [0.58, 0.86, 1.0];
// 五角星单独一色：暖黄。它比灯珠更小更亮，是树上的"金粉"，不能用饰品色板里的红/蓝
const COL_STAR5 = [1.0, 0.8, 0.26];
// 挂饰色板收敛成 冰蓝 / 青 / 珍珠白 / 香槟金：
// 前三色占 88% 把树定成冷调，只留一成香槟金做点缀，
// 全冷会显得平，全暖会显得俗，全冷 + 一点暖金才像"设计过的"
const ORNAMENT_COLORS = [
  [0.45, 0.78, 1.0], // 冰蓝
  [0.25, 0.95, 0.95], // 青
  [0.92, 0.95, 1.0], // 珍珠白
  [1.0, 0.82, 0.45], // 香槟金
];
const ORNAMENT_WEIGHTS = [0.34, 0.26, 0.28, 0.12];

// 枝层轮廓：让圆锥侧面出现一圈圈内凹的枝叶层，
// 否则纯圆锥在点云里就是一个光滑的发光三角，缺少"树"的结构
function tierRadius(h, H, depth) {
  if (depth <= 0) return 1;
  const phase = (h / H) * CONFIG.tree.tiers * Math.PI * 2;
  const wave = 0.5 + 0.5 * Math.cos(phase);
  // 层与层之间做一点不对称，避免机械的等距波纹
  const skew = 0.06 * Math.sin((h / H) * Math.PI * 7.3);
  return 1 - depth * (wave + skew);
}

export function buildTreeTargets(count, rand) {
  const cfg = CONFIG.tree;
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const glow = new Float32Array(count);
  // 0 = 圆点/四芒（按 aGlow 区分），1 = 五角星，片元里按 SDF 裁剪
  const shapes = new Float32Array(count);

  const bandCount = Math.round(count * cfg.bandShare);
  const ornamentCount = Math.round(count * cfg.ornamentShare);
  const star5Count = Math.round(count * cfg.star5Share);
  const bodyCount = count - bandCount - ornamentCount - star5Count;
  const perBand = Math.round(bandCount / BAND_TURNS.length);
  const { height: H, radius: R, yBase } = TREE;

  let i = 0;

  for (let b = 0; b < bodyCount; b++, i++) {
    const h = H * Math.pow(rand(), 1.1);
    const t = h / H;
    const rMax = R * (1 - t) * tierRadius(h, H, cfg.tierDepth);
    const shell = rand() < cfg.shellShare;
    const r = shell
      ? rMax * (cfg.shellMin + (1 - cfg.shellMin) * rand())
      : rMax * Math.sqrt(rand()) * 0.9;
    const theta = rand() * Math.PI * 2 + h * 0.35;
    const jitter = 0.03;

    positions[i * 3] = Math.cos(theta) * r + (rand() - 0.5) * jitter;
    positions[i * 3 + 1] = yBase + h + (rand() - 0.5) * jitter;
    positions[i * 3 + 2] = Math.sin(theta) * r + (rand() - 0.5) * jitter;

    let cr = lerp(COL_BOTTOM[0], COL_TOP[0], t);
    let cg = lerp(COL_BOTTOM[1], COL_TOP[1], t);
    let cb = lerp(COL_BOTTOM[2], COL_TOP[2], t);
    let size = cfg.bodySizeMin + rand() * cfg.bodySizeRange;

    if (rand() < 0.12) {
      cr = lerp(cr, COL_CYAN[0], 0.7);
      cg = lerp(cg, COL_CYAN[1], 0.7);
      cb = lerp(cb, COL_CYAN[2], 0.7);
      size += 0.45;
    }

    // 枝层明暗：凸出的枝层外沿受光、凹陷处压暗。只有轮廓的锯齿不够，
    // 明暗也跟着枝层走，点云才会显出一层层的枝叶体积
    const tierPhase = (h / H) * CONFIG.tree.tiers * Math.PI * 2;
    const tierWave = 0.5 + 0.5 * Math.cos(tierPhase);
    // 方向光：朝光面提亮、背光面压暗，强化锥体体积感
    const facing = Math.cos(theta - cfg.shadeDir);
    let shade = (1 - cfg.shadeStrength * (1 - facing) * 0.5) * (1 - cfg.tierShade * tierWave);
    // 树尖补偿：锥面在屏幕上的投影面积随 (1-t) 收缩，而粒子数几乎不随高度减少，
    // 顶点附近的叠加层数呈 1/(1-t) 爆炸，不做衰减树尖就是一根白柱
    shade *= 1 - cfg.apexDim * Math.pow(t, cfg.apexPow);
    size *= 1 - cfg.apexSizeDim * t * t * t;
    if (!shell) shade *= cfg.interiorDim;

    const bodyK = cfg.bodyBrightness * quality.brightBoost;
    colors[i * 3] = cr * bodyK * shade;
    colors[i * 3 + 1] = cg * bodyK * shade;
    colors[i * 3 + 2] = cb * bodyK * shade;
    sizes[i] = size;
  }

  // 黄金角 + 高度分层：饰品用纯随机撒点会成团，两三个叠在一起就会越过
  // bloom 阈值，糊成一团白色棉球。分层后每个饰品都能单独看见
  const GOLDEN_ANGLE = 2.399963229728653;
  for (let k = 0; k < ornamentCount; k++, i++) {
    const u = (k + 0.15 + rand() * 0.7) / ornamentCount;
    const tt = 1 - Math.pow(u, 0.62);
    const h = H * Math.min(0.06 + 0.88 * tt, 0.93);
    const t = h / H;
    const rMax = R * (1 - t) * tierRadius(h, H, cfg.tierDepth);
    const r = rMax * cfg.ornamentProtrude + (rand() - 0.5) * 0.06;
    const theta = k * GOLDEN_ANGLE + rand() * 0.2;

    positions[i * 3] = Math.cos(theta) * r;
    positions[i * 3 + 1] = yBase + h;
    positions[i * 3 + 2] = Math.sin(theta) * r;

    let pick = rand();
    let ci = 0;
    for (; ci < ORNAMENT_WEIGHTS.length - 1; ci++) {
      pick -= ORNAMENT_WEIGHTS[ci];
      if (pick <= 0) break;
    }
    const oc = ORNAMENT_COLORS[ci];
    const isStar = rand() < cfg.starShare;
    const bright = (isStar
      ? cfg.starBrightMin + rand() * cfg.starBrightRange
      : cfg.bulbBrightMin + rand() * cfg.bulbBrightRange) * quality.brightBoost;
    // 靠近树尖的饰品同样收一点，避免顶点堆成白斑
    const apex = 1 - 0.25 * t * t;
    colors[i * 3] = oc[0] * bright * apex;
    colors[i * 3 + 1] = oc[1] * bright * apex;
    colors[i * 3 + 2] = oc[2] * bright * apex;

    if (isStar) {
      sizes[i] = (cfg.starSizeMin + rand() * cfg.starSizeRange) * cfg.ornamentSizeMul;
      glow[i] = 1.0;
    } else {
      sizes[i] = (cfg.bulbSizeMin + rand() * cfg.bulbSizeRange) * cfg.ornamentSizeMul;
      glow[i] = 0.84;
    }
  }

  // 黄色小五角星：单点 sprite 直接在片元里裁成五角星，比"四芒光斑"更像挂上去的
  // 星星。分布同样用黄金角 + 高度分层，保证每颗都单独可辨、不成团
  for (let k = 0; k < star5Count; k++, i++) {
    const u = (k + 0.4) / star5Count;
    const tt = 1 - Math.pow(u, 0.72);
    const h = H * Math.min(0.09 + 0.85 * tt, 0.93);
    const t = h / H;
    const rMax = R * (1 - t) * tierRadius(h, H, cfg.tierDepth);
    const r = rMax * cfg.star5Protrude + (rand() - 0.5) * 0.05;
    const theta = k * GOLDEN_ANGLE * 1.37 + rand() * 0.25;

    positions[i * 3] = Math.cos(theta) * r;
    positions[i * 3 + 1] = yBase + h;
    positions[i * 3 + 2] = Math.sin(theta) * r;

    const sb = (cfg.star5BrightMin + rand() * cfg.star5BrightRange) * (1 - 0.3 * t * t) * quality.brightBoost;
    colors[i * 3] = COL_STAR5[0] * sb;
    colors[i * 3 + 1] = COL_STAR5[1] * sb;
    colors[i * 3 + 2] = COL_STAR5[2] * sb;
    sizes[i] = (cfg.star5SizeMin + rand() * cfg.star5SizeRange) * (1 - 0.2 * t);
    glow[i] = 0.5; // 中等闪烁：星星该眨，但别跳
    shapes[i] = 1.0;
  }

  for (let band = 0; band < BAND_TURNS.length; band++) {
    const turns = BAND_TURNS[band];
    const phase = (band * Math.PI * 2) / BAND_TURNS.length;
    const bandSize = band === BAND_TURNS.length - 1 ? bandCount - perBand * band : perBand;

    for (let k = 0; k < bandSize; k++, i++) {
      // 灯串沿长度等距分布：越靠近树尖走一圈所需的长度越短，
      // 均匀取 t 会让顶部灯珠过密
      const t = Math.pow(rand(), 1.35) * 0.97;
      const theta = t * turns * Math.PI * 2 + phase;
      const h = H * t;
      // 灯带贴着枝层外侧走，随层起伏而不是一条光滑螺旋线
      const r = R * (1 - t) * tierRadius(h, H, cfg.tierDepth) * 1.005 + (rand() - 0.5) * 0.05;

      positions[i * 3] = Math.cos(theta) * r;
      positions[i * 3 + 1] = yBase + h;
      positions[i * 3 + 2] = Math.sin(theta) * r;

      const cool = 0.9 + rand() * 0.35;
      const bandShade = 1 - 0.32 * t; // 灯带顶端同样衰减
      const bandK = cfg.bandBrightness * quality.brightBoost;
      colors[i * 3] = COL_ICE[0] * bandK * cool * bandShade;
      colors[i * 3 + 1] = COL_ICE[1] * bandK * cool * bandShade;
      colors[i * 3 + 2] = COL_ICE[2] * bandK * cool * bandShade;
      sizes[i] = (cfg.bandSizeMin + rand() * cfg.bandSizeRange) * (1 - 0.25 * t);
      glow[i] = 0.35;
    }
  }

  return { positions, colors, sizes, glow, shapes };
}
