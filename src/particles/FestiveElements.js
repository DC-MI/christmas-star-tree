import * as THREE from 'three';
import vertexShader from './shaders/element.vert.glsl?raw';
import fragmentShader from './shaders/particle.frag.glsl?raw';
import { smoothRange } from '../core/math.js';
import { quality } from '../core/context.js';
import { CONFIG } from '../config.js';
import { makeCapsMaterial } from './SnowAccum.js';

const WHITE_HAT = [0.94, 0.97, 1.0, 1.3];
// 圣诞老人的帽子必须是真的红：红帽是全画面的语义符号，改成别的颜色就认不出来了
const RED_HAT = [1.0, 0.14, 0.16, 1.35];

function inTriangle(px, py, ax, ay, bx, by, cx, cy) {
  const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
  const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
  const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

// 圣诞老人（雪橇 + 腾跃驯鹿，侧视），像素采样成光点星座
function drawSanta(ctx) {
  ctx.strokeStyle = '#fff';
  ctx.fillStyle = '#fff';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 雪橇滑板（前端上卷）
  ctx.beginPath();
  ctx.moveTo(148, 172);
  ctx.quadraticCurveTo(214, 182, 268, 154);
  ctx.quadraticCurveTo(290, 142, 284, 122);
  ctx.stroke();
  // 滑板连接柱
  ctx.beginPath();
  ctx.moveTo(206, 140);
  ctx.lineTo(200, 172);
  ctx.moveTo(246, 148);
  ctx.lineTo(242, 166);
  ctx.stroke();
  // 雪橇底板与靠背
  ctx.beginPath();
  ctx.moveTo(204, 138);
  ctx.lineTo(272, 146);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(204, 138);
  ctx.quadraticCurveTo(186, 132, 180, 112);
  ctx.quadraticCurveTo(176, 94, 192, 92);
  ctx.stroke();

  // 圣诞老人：身体
  ctx.beginPath();
  ctx.ellipse(226, 104, 21, 17, -0.12, 0, Math.PI * 2);
  ctx.fill();
  // 手臂拉缰绳
  ctx.beginPath();
  ctx.moveTo(240, 98);
  ctx.quadraticCurveTo(262, 94, 280, 102);
  ctx.stroke();
  // 头
  ctx.beginPath();
  ctx.arc(245, 80, 10, 0, Math.PI * 2);
  ctx.fill();
  // 圣诞帽（帽檐 + 帽身 + 绒球）
  ctx.beginPath();
  ctx.roundRect(233, 68, 28, 10, 5);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(238, 70);
  ctx.lineTo(222, 48);
  ctx.lineTo(258, 68);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(219, 45, 7, 0, Math.PI * 2);
  ctx.fill();

  // 驯鹿：身体
  ctx.beginPath();
  ctx.ellipse(362, 112, 32, 14, -0.08, 0, Math.PI * 2);
  ctx.fill();
  // 颈 + 头
  ctx.beginPath();
  ctx.moveTo(382, 104);
  ctx.quadraticCurveTo(396, 92, 402, 82);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(408, 76, 13, 7.5, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(418, 72);
  ctx.lineTo(428, 70);
  ctx.stroke();
  // 鹿角
  ctx.beginPath();
  ctx.moveTo(404, 66);
  ctx.lineTo(400, 50);
  ctx.lineTo(390, 42);
  ctx.moveTo(400, 50);
  ctx.lineTo(410, 44);
  ctx.moveTo(408, 68);
  ctx.lineTo(416, 52);
  ctx.lineTo(426, 47);
  ctx.stroke();
  // 腾跃四肢
  ctx.beginPath();
  ctx.moveTo(382, 120);
  ctx.quadraticCurveTo(400, 136, 396, 152);
  ctx.moveTo(372, 122);
  ctx.quadraticCurveTo(384, 140, 378, 156);
  ctx.moveTo(342, 120);
  ctx.quadraticCurveTo(322, 138, 326, 154);
  ctx.moveTo(352, 122);
  ctx.quadraticCurveTo(338, 142, 330, 158);
  ctx.stroke();
  // 尾巴
  ctx.beginPath();
  ctx.moveTo(332, 106);
  ctx.quadraticCurveTo(322, 100, 318, 92);
  ctx.stroke();
  // 缰绳
  ctx.beginPath();
  ctx.moveTo(284, 132);
  ctx.quadraticCurveTo(310, 124, 336, 118);
  ctx.moveTo(286, 120);
  ctx.quadraticCurveTo(310, 114, 334, 108);
  ctx.stroke();
}

// 雪地车（侧视）：履带轮毂 + 流线车身 + 挡风 + 前后灯，座椅上搭圣诞帽
function drawSnowmobile(ctx) {
  ctx.strokeStyle = '#fff';
  ctx.fillStyle = '#fff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // 履带（圆角带）+ 轮毂
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(64, 98, 168, 20, 10);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(78, 108);
  ctx.lineTo(218, 108);
  ctx.stroke();
  for (const wx of [98, 140, 182]) {
    ctx.beginPath();
    ctx.arc(wx, 108, 7, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 流线车身
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(64, 96);
  ctx.quadraticCurveTo(52, 82, 62, 68);
  ctx.quadraticCurveTo(74, 60, 94, 58);
  ctx.lineTo(138, 55);
  ctx.quadraticCurveTo(180, 52, 212, 62);
  ctx.quadraticCurveTo(240, 70, 254, 86);
  ctx.lineTo(246, 93);
  ctx.quadraticCurveTo(180, 97, 64, 96);
  ctx.closePath();
  ctx.fill();

  // 挡风玻璃
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(206, 60);
  ctx.quadraticCurveTo(197, 44, 193, 36);
  ctx.quadraticCurveTo(210, 44, 224, 53);
  ctx.stroke();

  // 车把
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(198, 58);
  ctx.lineTo(186, 40);
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(172, 40);
  ctx.lineTo(190, 40);
  ctx.stroke();

  // 前雪板 + 支柱（板头微卷）
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(240, 90);
  ctx.lineTo(232, 112);
  ctx.stroke();
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(206, 118);
  ctx.lineTo(258, 113);
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(258, 113);
  ctx.quadraticCurveTo(268, 110, 270, 100);
  ctx.stroke();

  // 排气 / 尾灯
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(56, 76);
  ctx.lineTo(50, 70);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(56, 82);
  ctx.lineTo(48, 78);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(60, 76, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // 头灯
  ctx.beginPath();
  ctx.arc(247, 81, 5.5, 0, Math.PI * 2);
  ctx.fill();

  // 座椅上的圣诞帽（帽檐 + 帽身 + 绒球）
  ctx.beginPath();
  ctx.roundRect(86, 40, 52, 15, 7.5);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(92, 46);
  ctx.quadraticCurveTo(108, 26, 136, 17);
  ctx.quadraticCurveTo(146, 14, 143, 23);
  ctx.quadraticCurveTo(130, 40, 134, 48);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(146, 17, 9, 0, Math.PI * 2);
  ctx.fill();
}

function santaColor(x, y) {
  if (Math.hypot(x - 219, y - 45) < 10) return WHITE_HAT;
  if (x >= 231 && x <= 263 && y >= 66 && y <= 80) return WHITE_HAT;
  if (inTriangle(x, y, 238, 70, 258, 68, 222, 48)) return RED_HAT;
  return Math.random() < 0.68
    ? [0.78 + Math.random() * 0.08, 0.84 + Math.random() * 0.08, 0.95 + Math.random() * 0.05]
    : [0.42, 0.62, 0.95];
}

const SNOW_HAT_WHITE = [0.82, 0.86, 0.94, 0.95];
const SNOW_HAT_RED = [0.16, 0.42, 0.9, 1.0];

function snowmobileColor(x, y) {
  if (Math.hypot(x - 146, y - 17) < 12) return SNOW_HAT_WHITE;
  if (x >= 84 && x <= 140 && y >= 38 && y <= 56) return SNOW_HAT_WHITE;
  if (y < 38 && x >= 88 && x <= 152) return SNOW_HAT_RED;
  if (Math.hypot(x - 247, y - 81) < 8) return [1, 0.9, 0.6, 1.15, 0.85];
  if (Math.hypot(x - 60, y - 76) < 7) return [0.8, 0.18, 0.16, 0.95, 0.75];
  if (inTriangle(x, y, 206, 60, 193, 36, 224, 53)) return [0.32, 0.5, 0.7];
  if (y >= 96) {
    return Math.random() < 0.15 ? [0.42, 0.5, 0.62] : [0.26, 0.38, 0.54];
  }
  const roll = Math.random();
  if (roll < 0.14) return [0.6, 0.5, 0.34];
  if (roll < 0.38) return [0.24, 0.36, 0.56];
  return [0.34, 0.44, 0.6];
}

const GIFT_PALETTES = [
  { body: [0.06, 0.16, 0.58], ribbon: [0.92, 0.96, 1.0] }, // 钴蓝 + 珍珠白
  { body: [0.04, 0.28, 0.42], ribbon: [0.88, 0.96, 1.0] }, // 深青 + 白
  { body: [0.20, 0.12, 0.58], ribbon: [0.94, 0.95, 1.0] }, // 靛紫 + 白
  { body: [0.60, 0.08, 0.13], ribbon: [1.0, 0.84, 0.48] }, // 深红 + 香槟金（把红点缀落到地面，稳住构图）
  { body: [0.05, 0.12, 0.48], ribbon: [1.0, 0.84, 0.48] }, // 深蓝 + 香槟金（全场唯一一处暖点缀）
  { body: [0.10, 0.42, 0.56], ribbon: [0.94, 0.97, 1.0] }, // 冰青 + 白
  { body: [0.24, 0.30, 0.62], ribbon: [0.95, 0.97, 1.0] }, // 雾蓝 + 白
];

// 礼物盒（正视）：盖子 + 箱体 + 竖丝带 + 蝴蝶结双环 + 飘带尾；颜色由 colorAt 按区域给
function drawGift(ctx) {
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.roundRect(34, 58, 132, 92, 6); // 箱体
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(26, 44, 148, 24, 7); // 盖子
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(86, 30, 20, 12, -0.45, 0, Math.PI * 2); // 左环
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(114, 30, 20, 12, 0.45, 0, Math.PI * 2); // 右环
  ctx.fill();
  ctx.beginPath();
  ctx.arc(100, 36, 9, 0, Math.PI * 2); // 结心
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(88, 42);
  ctx.quadraticCurveTo(76, 54, 80, 62);
  ctx.lineTo(92, 60);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(112, 42);
  ctx.quadraticCurveTo(124, 54, 120, 62);
  ctx.lineTo(108, 60);
  ctx.closePath();
  ctx.fill();
}

function giftColorAt(x, y, palette) {
  const jitter = 0.9 + Math.random() * 0.2;
  if (y < 44) return [...scale3(palette.ribbon, 1.3 * jitter), 1.1]; // 蝴蝶结更亮
  if (x >= 91 && x <= 109) return [...scale3(palette.ribbon, 1.1 * jitter), 1.0]; // 竖丝带
  const lid = y < 68 ? 1.1 : 0.85; // 盖子略亮于箱体
  return [...scale3(palette.body, 0.8 * lid * jitter), 1.0];
}

// 拐杖糖：粗线钩形，红白螺旋纹由 colorAt 沿长度交替
function drawCane(ctx, flip) {
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 17;
  ctx.lineCap = 'round';
  ctx.save();
  if (flip) {
    ctx.translate(70, 0);
    ctx.scale(-1, 1);
  }
  ctx.beginPath();
  ctx.moveTo(30, 160);
  ctx.lineTo(30, 62);
  ctx.quadraticCurveTo(29, 26, 54, 28);
  ctx.stroke();
  ctx.restore();
}

function caneColorAt(x, y) {
  const red = [0.24, 0.52, 1.0];
  const white = [0.9, 0.94, 1.0];
  const isRed = y >= 62 ? Math.floor((160 - y) / 20) % 2 === 0 : Math.floor(x / 18) % 2 === 0;
  return [...scale3(isRed ? red : white, isRed ? 0.85 : 0.6), 1.0];
}

function scale3(c, k) {
  return [c[0] * k, c[1] * k, c[2] * k];
}

// 树底礼物盒摆放：a = 绕树方位角（0 = 正对镜头），r = 距树轴半径，s = 世界宽度
const GIFT_SPOTS = [
  { a: 0.35, r: 4.4, s: 1.15, p: 0 },
  { a: -0.55, r: 4.0, s: 0.85, p: 1 },
  { a: 1.35, r: 4.3, s: 0.95, p: 2 },
  { a: -1.5, r: 4.4, s: 1.0, p: 3 },
  { a: 2.4, r: 4.1, s: 0.8, p: 4 },
  { a: -2.45, r: 4.2, s: 0.9, p: 5 },
  { a: 0.95, r: 4.7, s: 0.7, p: 6 },
];

const CANE_SPOTS = [
  { a: -0.35, r: 3.8, s: 0.55, flip: false },
  { a: 0.85, r: 3.75, s: 0.48, flip: true },
  { a: -1.9, r: 3.9, s: 0.5, flip: true },
];

// 挂在树枝上的圣诞袜：t = 树高比例，a = 方位角，s = 世界宽度，phase = 摇晃相位
// 只留一只袜子：挂件多了会变成"商品陈列"，单只反而像特意挂上去的
// 挂件只有 ~60px，轮廓全靠滚边勾。滚边亮一点才认得出是袜子，但尺寸别大，
// 太大就压过树本身、抢走主视觉
const STOCKING_SPOTS = [{ t: 0.27, a: 0.5, s: 0.86, flip: false, phase: 0.0 }];

// 只留一顶帽子：挂在树的上半段（t=0.7），与低处的袜子拉开层次，两者都在首屏可见
const HAT_SPOTS = [{ t: 0.7, a: -0.58, s: 1.16, flip: true, phase: 1.1 }];

// 铃铛：挂在枝沿上的一串小铃铛。挂件都是大件时画面层次太单调，
// 小铃铛负责补中景的细节密度（比铃铛再小就读不出来了）
// 蝴蝶结礼带：贴在锥面各层枝沿上，t = 挂高，a = 方位角，s = 世界宽度
const BOW_SPOTS = [
  // 底部那只上移一点并斜着挂（tilt 是绕视线轴的倾角），
  // 丝带挂在斜枝上才有"随手一系"的感觉，正着挂像贴在树上
  { t: 0.22, a: -0.32, s: 1.36, phase: 0.4, tilt: 0.42 },
  { t: 0.44, a: 1.18, s: 1.28, phase: 1.9, tilt: -0.22 },
  { t: 0.6, a: -0.45, s: 1.14, phase: 3.1, tilt: 0.18 },
];

// 圣诞帽（正视）：弯锥红色帽身 + 右倾帽尖绒球 + 白色帽檐
function drawHat(ctx, flip) {
  ctx.fillStyle = '#fff';
  ctx.save();
  if (flip) {
    ctx.translate(130, 0);
    ctx.scale(-1, 1);
  }
  ctx.beginPath(); // 帽身
  ctx.moveTo(30, 80);
  ctx.quadraticCurveTo(38, 30, 88, 16);
  ctx.quadraticCurveTo(72, 42, 68, 80);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(92, 20, 13, 0, Math.PI * 2); // 绒球
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(18, 74, 92, 26, 13); // 帽檐
  ctx.fill();
  ctx.restore();
}

function hatColorAt(x, y) {
  const jitter = 0.9 + Math.random() * 0.2;
  // 白色部件压低到 0.6：加法混合下密集点叠加很容易顶到纯白并触发 bloom 泛光
  if (y > 74) return [...scale3([0.88, 0.93, 1.0], 0.84 * jitter), 1.0]; // 帽檐
  if (Math.hypot(x - 92, y - 20) < 15) return [...scale3([0.88, 0.93, 1.0], 0.92 * jitter), 1.0]; // 绒球
  return [...scale3([0.86, 0.14, 0.20], 1.0 * jitter), 1.0]; // 圣诞红帽身
}

// 圣诞袜（正视）：白绒袜口 + 红色袜身 + 横向脚掌 + 白色趾尖
// 比例按 1.3:1 来定：袜筒原来 80px 高、整只 130px 长，挂上去像一根红香肠；
// 缩短袜筒并加宽袜身/脚掌，才像一只塞得鼓鼓的袜子
function drawStocking(ctx, flip) {
  ctx.fillStyle = '#fff';
  ctx.save();
  if (flip) {
    ctx.translate(110, 0);
    ctx.scale(-1, 1);
  }
  ctx.beginPath();
  ctx.roundRect(36, 28, 48, 58, 7); // 袜筒
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(10, 74, 78, 42, 20); // 脚掌
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(30, 8, 60, 26, 9); // 袜口
  ctx.fill();
  ctx.beginPath();
  ctx.arc(24, 96, 18, 0, Math.PI * 2); // 趾尖绒毛
  ctx.fill();
  ctx.restore();
}

function stockingColorAt(x, y) {
  const jitter = 0.9 + Math.random() * 0.2;
  if (y < 36) return [...scale3([0.88, 0.93, 1.0], 0.82 * jitter), 1.0]; // 袜口
  if (x < 34 && y > 76) return [...scale3([0.88, 0.93, 1.0], 0.74 * jitter), 1.0]; // 趾尖
  // 高蓝低红：饱和的天蓝，低于 bloom 阈值不会泛白
  return [...scale3([0.90, 0.12, 0.18], 0.95 * jitter), 1.0]; // 圣诞红袜身
}

// 蝴蝶结礼带（正视）：左右两个环 + 中间金结 + 两条带缺口的飘带。
// 画布 170×140，结心在 (85, 56)，飘带垂到 y≈134
const BOW_W = 170;
const BOW_H = 140;
const BOW_KNOT_Y = 56;

function drawBow(ctx) {
  ctx.fillStyle = '#fff';
  const cx = BOW_W / 2;

  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.translate(cx, 0);
    ctx.scale(dir, 1);
    ctx.translate(-cx, 0);

    // 环：两个向上翘的椭圆，内端在腰处交叠 —— 和礼物盒上的蝴蝶结同一套画法，
    // 形状一致才像"同一种丝带扎的"。陆离的水滴/圆环都不如椭圆好认
    ctx.beginPath();
    ctx.ellipse(53, 44, 33, 19, 0.38, 0, Math.PI * 2);
    ctx.fill();

    // 飘带：从腰下垂出去，末端剪 V 口
    ctx.beginPath();
    ctx.moveTo(79, 64);
    ctx.bezierCurveTo(70, 92, 57, 110, 38, 130);
    ctx.lineTo(58, 121);
    ctx.lineTo(64, 136);
    ctx.bezierCurveTo(81, 110, 91, 88, 94, 66);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  // 腰结：竖向小圆柱，压住两个环的交叠处
  ctx.beginPath();
  ctx.roundRect(cx - 10, 44, 20, 25, 8);
  ctx.fill();
}

function bowColorAt(x, y) {
  const cx = BOW_W / 2;
  const jitter = 0.9 + Math.random() * 0.2;

  // 腰结：香槟金。整只都红的话结构会和红饰品糊在一起，需要一处亮部把腰"点"出来
  if (Math.abs(x - cx) < 10 && y > 44 && y < 68) {
    return [...scale3([1.0, 0.88, 0.62], 0.3 * jitter), 1.0];
  }

  // 飘带在后层，压暗
  if (y > 72) return [...scale3([0.55, 0.05, 0.09], 0.34 * jitter), 1.0];

  // 环：把坐标镜像回左半，换算到椭圆的局部坐标系。
  // u 沿长轴、v 沿短轴 —— v 接近 0 是丝带的折痕，|v| 接近 1 是卷到外沿的亮面。
  // 一条折痕 + 一道亮边，环才有"绕了一圈"的转折，否则就是一块红
  const lx = x < cx ? x : BOW_W - x;
  const dx = lx - 53;
  const dy = y - 44;
  const ca = Math.cos(0.38);
  const sa = Math.sin(0.38);
  const u = (dx * ca - dy * sa) / 33;
  const v = (dx * sa + dy * ca) / 19;
  const r = Math.hypot(u, v);
  const av = Math.abs(v);

  if (r > 0.94) return [...scale3([0.55, 0.05, 0.09], 0.30 * jitter), 1.0]; // 边缘收暗
  if (av > 0.62) return [...scale3([1.0, 0.52, 0.46], 0.55 * jitter), 1.0]; // 外沿高光
  if (av < 0.26) return [...scale3([0.32, 0.02, 0.05], 0.26 * jitter), 1.0]; // 折痕阴影
  return [...scale3([0.85, 0.10, 0.15], (0.42 - 0.12 * av) * jitter), 1.0];
}

function samplePoints({ width, height, step, draw, scale, colorAt, sizeAt, glowAt, collectCaps }) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  draw(ctx);
  const data = ctx.getImageData(0, 0, width, height).data;

  const pts = { pos: [], col: [], size: [], glow: [], seed: [] };
  const caps = collectCaps ? { pos: [], col: [], size: [], glow: [], seed: [], delay: [] } : null;

  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (data[(y * width + x) * 4 + 3] < 90) continue;
      const c = colorAt(x, y);
      const boost = c[3] || 1;
      const lx = (x - width / 2 + (Math.random() - 0.5) * step) * scale;
      const ly = (height / 2 - y + (Math.random() - 0.5) * step) * scale;
      const lz = (Math.random() - 0.5) * scale * 1.6;

      pts.pos.push(lx, ly, lz);
      pts.col.push(c[0], c[1], c[2]);
      pts.size.push(sizeAt() * boost);
      pts.glow.push(c[4] != null ? c[4] : glowAt());
      pts.seed.push(Math.random());

      if (caps) {
        const above = y >= 5 ? data[((y - 5) * width + x) * 4 + 3] : 0;
        if (above < 60 && Math.random() < 0.45) {
          caps.pos.push(lx + (Math.random() - 0.5) * scale * 3, ly + scale * 3.5, lz + scale * 1.5);
          caps.col.push(0.9, 0.96, 1.08);
          caps.size.push(0.65 + Math.random() * 0.5);
          caps.glow.push(0);
          caps.seed.push(Math.random());
          caps.delay.push(Math.random() * 0.8);
        }
      }
    }
  }

  return { geometry: toGeometry(pts), capsGeometry: caps ? toGeometry(caps) : null };
}

function toGeometry(pts) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts.pos, 3));
  geometry.setAttribute('aColor', new THREE.Float32BufferAttribute(pts.col, 3));
  geometry.setAttribute('aSize', new THREE.Float32BufferAttribute(pts.size, 1));
  geometry.setAttribute('aGlow', new THREE.Float32BufferAttribute(pts.glow, 1));
  geometry.setAttribute('aSeed', new THREE.Float32BufferAttribute(pts.seed, 1));
  if (pts.delay) {
    geometry.setAttribute('aDelay', new THREE.Float32BufferAttribute(pts.delay, 1));
  }
  return geometry;
}

function makeMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uOpacity: { value: 0 },
      uSize: { value: quality.pointSize },
    },
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
}

export class FestiveElements {
  constructor() {
    this.cfg = CONFIG.elements;
    this.group = new THREE.Group();
    this.items = [];
    this.pixelRatio = 1;
    this.wideBuilt = false;
    this.groundBuilt = false;
    this.ornamentsBuilt = false;
    if (this.cfg.enabled) this.build();
  }

  // 竖屏时只跳过「树外两侧」的大件（雪橇/雪地车），
  // 贴身元素（礼物盒/拐杖糖/袜子/帽子）在竖屏同样成立，保留。
  build() {
    const narrow = window.innerWidth / window.innerHeight < 0.85;
    if (!this.groundBuilt) {
      this.groundBuilt = true;
      this.buildGifts();
      this.buildCanes();
    }
    if (this.cfg.enabled && !(narrow && this.cfg.hideOnNarrow) && !this.wideBuilt) {
      this.wideBuilt = true;
      this.santa = this.buildSanta();
      this.snowmobile = this.buildSnowmobile();
    }
    if (this.cfg.enabled && !this.ornamentsBuilt) {
      this.ornamentsBuilt = true;
      if (this.cfg.stockings.enabled) this.buildStockings();
      if (this.cfg.hats.enabled) this.buildHats();
      if (this.cfg.bows.enabled) this.buildBows();
    }
    for (const item of this.items) {
      item.material.uniforms.uPixelRatio.value = this.pixelRatio;
      if (item.caps) item.caps.material.uniforms.uPixelRatio.value = this.pixelRatio;
    }
  }

  setPixelRatio(ratio) {
    this.pixelRatio = ratio;
    for (const item of this.items) {
      item.material.uniforms.uPixelRatio.value = ratio;
      if (item.caps) item.caps.material.uniforms.uPixelRatio.value = ratio;
    }
  }

  addBillboard(geometry, cfg, capsGeometry) {
    const material = makeMaterial();
    // 小挂件（袜子/帽子）在屏幕上只有几十像素，若沿用全局点尺寸，
    // 单个 sprite 就接近挂件本身的直径，叠几层直接糊成白团。
    // 按 cfg.sizeMul 缩小 sprite，让密集小点去「描」出轮廓。
    if (cfg.sizeMul != null) material.uniforms.uSize.value *= cfg.sizeMul;
    const points = new THREE.Points(geometry, material);
    points.position.set(cfg.x, cfg.y, cfg.z);
    points.frustumCulled = false;
    points.renderOrder = 2;
    this.group.add(points);

    const item = { points, material, cfg };
    if (capsGeometry) {
      const capsMaterial = makeCapsMaterial();
      const capsPoints = new THREE.Points(capsGeometry, capsMaterial);
      capsPoints.frustumCulled = false;
      capsPoints.renderOrder = 2;
      points.add(capsPoints);
      item.caps = { points: capsPoints, material: capsMaterial };
    }
    this.items.push(item);
    return points;
  }

  buildSanta() {
    const cfg = this.cfg.santa;
    const { geometry, capsGeometry } = samplePoints({
      width: 512,
      height: 256,
      step: 3,
      draw: drawSanta,
      scale: cfg.scale / 512,
      colorAt: santaColor,
      sizeAt: () => 1.3 + Math.random() * 1.3,
      glowAt: () => (Math.random() < 0.06 ? 0.95 : 0),
      collectCaps: true,
    });
    return this.addBillboard(geometry, cfg, capsGeometry);
  }

  buildSnowmobile() {
    const cfg = this.cfg.snowmobile;
    const { geometry } = samplePoints({
      width: 320,
      height: 160,
      step: 3,
      draw: drawSnowmobile,
      scale: cfg.scale / 320,
      colorAt: snowmobileColor,
      sizeAt: () => 1.0 + Math.random() * 0.9,
      glowAt: () => (Math.random() < 0.05 ? 0.9 : 0),
    });
    return this.addBillboard(geometry, cfg);
  }

  buildGifts() {
    const cfg = this.cfg.gifts;
    for (const spot of GIFT_SPOTS) {
      const palette = GIFT_PALETTES[spot.p];
      const { geometry, capsGeometry } = samplePoints({
        width: 200,
        height: 170,
        step: 3,
        draw: drawGift,
        scale: spot.s / 200,
        colorAt: (x, y) => giftColorAt(x, y, palette),
        sizeAt: () => 1.1 + Math.random() * 0.9,
        glowAt: () => (Math.random() < 0.07 ? 0.9 : 0),
        collectCaps: true,
      });
      this.addBillboard(geometry, {
        x: Math.sin(spot.a) * spot.r,
        y: 0.25 + (65 * spot.s) / 200, // 画布底部(150px)落在地面 y≈0.25
        z: Math.cos(spot.a) * spot.r,
        opacity: cfg.opacity,
        fadeOut: cfg.fadeOut,
        capReveal: cfg.capReveal,
      }, capsGeometry);
    }
  }

  buildCanes() {
    const cfg = this.cfg.canes;
    for (const spot of CANE_SPOTS) {
      const { geometry, capsGeometry } = samplePoints({
        width: 70,
        height: 170,
        step: 2,
        draw: (ctx) => drawCane(ctx, spot.flip),
        scale: spot.s / 70,
        colorAt: caneColorAt,
        sizeAt: () => 0.9 + Math.random() * 0.7,
        glowAt: () => (Math.random() < 0.05 ? 0.85 : 0),
        collectCaps: true,
      });
      this.addBillboard(geometry, {
        x: Math.sin(spot.a) * spot.r,
        y: 0.25 + (83 * spot.s) / 70, // 画布底部(168px)落在地面 y≈0.25
        z: Math.cos(spot.a) * spot.r,
        opacity: cfg.opacity,
        fadeOut: cfg.fadeOut,
        capReveal: cfg.capReveal,
      }, capsGeometry);
    }
  }

  buildStockings() {
    const cfg = this.cfg.stockings;
    for (const spot of STOCKING_SPOTS) {
      const { geometry, capsGeometry } = samplePoints({
        width: 110,
        height: 150,
        step: 2,
        draw: (ctx) => drawStocking(ctx, spot.flip),
        scale: spot.s / 110,
        colorAt: stockingColorAt,
        sizeAt: () => 1.0 + Math.random() * 0.8,
        glowAt: () => (Math.random() < 0.06 ? 0.85 : 0),
        collectCaps: true,
      });
      // 挂点在袜口顶端（画布顶部 ~8px），半径贴锥面略外凸
      const r = CONFIG.tree.radius * (1 - spot.t) * 1.16;
      const attachY = CONFIG.tree.yBase + CONFIG.tree.height * spot.t;
      this.addBillboard(geometry, {
        x: Math.sin(spot.a) * r,
        y: attachY - (67 * spot.s) / 110, // 画布中心到袜口顶(75-8px)的偏移
        z: Math.cos(spot.a) * r,
        opacity: cfg.opacity,
        fadeOut: cfg.fadeOut,
        capReveal: cfg.capReveal,
        swayPhase: spot.phase,
      }, capsGeometry);
    }
  }

  buildHats() {
    const cfg = this.cfg.hats;
    for (const spot of HAT_SPOTS) {
      const { geometry, capsGeometry } = samplePoints({
        width: 130,
        height: 110,
        step: 2,
        draw: (ctx) => drawHat(ctx, spot.flip),
        scale: spot.s / 130,
        colorAt: hatColorAt,
        sizeAt: () => 1.0 + Math.random() * 0.8,
        glowAt: () => (Math.random() < 0.06 ? 0.85 : 0),
        collectCaps: true,
      });
      // 帽檐底部（画布底部 ~102px）搭在锥面枝点上
      const r = CONFIG.tree.radius * (1 - spot.t) * 1.16;
      const attachY = CONFIG.tree.yBase + CONFIG.tree.height * spot.t;
      this.addBillboard(geometry, {
        x: Math.sin(spot.a) * r,
        y: attachY + (47 * spot.s) / 130, // 画布中心(55px)到帽檐底(102px)的偏移
        z: Math.cos(spot.a) * r,
        opacity: cfg.opacity,
        fadeOut: cfg.fadeOut,
        capReveal: cfg.capReveal,
        swayPhase: spot.phase,
      }, capsGeometry);
    }
  }

  buildBows() {
    const cfg = this.cfg.bows;
    for (const spot of BOW_SPOTS) {
      const { geometry } = samplePoints({
        width: BOW_W,
        height: BOW_H,
        step: 2, // 蝴蝶结在屏幕上只有 ~70px，点稀了就散成红沙
        draw: drawBow,
        scale: spot.s / BOW_W,
        colorAt: bowColorAt,
        sizeAt: () => 1.0 + Math.random() * 0.9,
        glowAt: () => (Math.random() < 0.05 ? 0.8 : 0),
      });
      // 结心（画布 y=56）对准枝层高度，整只蝴蝶结自然搭在枝沿上
      const r = CONFIG.tree.radius * (1 - spot.t) * 1.12;
      const attachY = CONFIG.tree.yBase + CONFIG.tree.height * spot.t;
      this.addBillboard(geometry, {
        x: Math.sin(spot.a) * r,
        y: attachY - ((BOW_H / 2 - BOW_KNOT_Y) * spot.s) / BOW_W,
        z: Math.cos(spot.a) * r,
        opacity: cfg.opacity,
        fadeOut: cfg.fadeOut,
        swayPhase: spot.phase,
        tilt: spot.tilt ?? 0,
      });
    }
  }

  update(state, time, camera) {
    if (!this.cfg.enabled) {
      this.group.visible = false;
      return;
    }
    // 竖屏构图放不下侧边元素（圣诞老人/雪地车），礼物盒/拐杖糖靠近树体仍显示
    const narrowNow = camera ? camera.aspect < 0.85 : false;
    // 转横屏后补建大件；树身挂件在竖屏已建好，这里不会重复构建
    if (!this.wideBuilt && !(narrowNow && this.cfg.hideOnNarrow)) this.build();
    const { fadeIn } = this.cfg;

    if (this.santa) {
      this.santa.position.x = this.cfg.santa.x + Math.sin(time * 0.23) * this.cfg.santa.drift;
      this.santa.position.y = this.cfg.santa.y + Math.sin(time * 0.5) * this.cfg.santa.bob;
    }

    let anyVisible = false;
    for (const item of this.items) {
      const { cfg } = item;
      const narrowHidden = this.cfg.hideOnNarrow && narrowNow && cfg.hideNarrow;
      // 淡出与瓦解同步：随进度在 fadeOut 窗口内缩小收拢，看起来像被卷入粒子重组
      const foK = smoothRange(state.p, cfg.fadeOut[0], cfg.fadeOut[1]);
      const opacity = narrowHidden
        ? 0
        : smoothRange(state.p, fadeIn[0], fadeIn[1]) * (1 - foK) * (cfg.opacity ?? 1);
      item.points.scale.setScalar(1 - 0.8 * foK);
      if (cfg.swayPhase != null) {
        item.points.rotation.z = (cfg.tilt ?? 0) + Math.sin(time * 1.1 + cfg.swayPhase) * 0.09;
      }
      item.material.uniforms.uTime.value = time;
      item.material.uniforms.uOpacity.value = opacity;
      item.points.visible = opacity > 0.002;
      if (item.points.visible && camera) {
        item.points.rotation.y = Math.atan2(
          camera.position.x - item.points.position.x,
          camera.position.z - item.points.position.z
        );
      }
      if (item.caps) {
        const gather = smoothRange(state.p, cfg.capReveal[0], cfg.capReveal[1]);
        item.caps.material.uniforms.uTime.value = time;
        item.caps.material.uniforms.uOpacity.value = opacity;
        item.caps.material.uniforms.uReveal.value = gather;
      }
      anyVisible = anyVisible || item.points.visible;
    }
    this.group.visible = anyVisible;
  }
}
