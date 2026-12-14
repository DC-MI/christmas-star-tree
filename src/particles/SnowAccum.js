import * as THREE from 'three';
import vertexShader from './shaders/accum.vert.glsl?raw';
import fragmentShader from './shaders/particle.frag.glsl?raw';
import { smoothRange, mulberry32 } from '../core/math.js';
import { quality } from '../core/context.js';
import { CONFIG } from '../config.js';

function buildGeometry(pts) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts.pos, 3));
  geometry.setAttribute('aColor', new THREE.Float32BufferAttribute(pts.col, 3));
  geometry.setAttribute('aSize', new THREE.Float32BufferAttribute(pts.size, 1));
  geometry.setAttribute('aGlow', new THREE.Float32BufferAttribute(pts.glow, 1));
  geometry.setAttribute('aSeed', new THREE.Float32BufferAttribute(pts.seed, 1));
  geometry.setAttribute('aDelay', new THREE.Float32BufferAttribute(pts.delay, 1));
  return geometry;
}

export function makeCapsMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: 1 },
      uOpacity: { value: 0 },
      uSize: { value: quality.pointSize },
      uReveal: { value: 0 },
      uScale: { value: 1 },
    },
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  });
}

// 文字笔画"按列最高点"高度图：雪花吸附到字顶用（0 = 该列没有笔画）
function buildTextTopMap(data) {
  const n = data.count;
  const cols = 256;
  const halfW = data.textWidth / 2;
  const raw = new Float32Array(cols).fill(-Infinity);
  let minY = Infinity;
  let maxY = -Infinity;

  for (let i = 0; i < n; i++) {
    const lx = data.text[i * 3];
    const ly = data.text[i * 3 + 1] - data.textCenterY;
    if (ly < minY) minY = ly;
    if (ly > maxY) maxY = ly;
    const c = Math.floor(((lx + halfW) / (halfW * 2)) * cols);
    if (c >= 0 && c < cols && ly > raw[c]) raw[c] = ly;
  }
  if (!Number.isFinite(minY)) {
    minY = 0;
    maxY = 1;
  }
  const spanY = Math.max(maxY - minY, 1e-3);

  const bytes = new Uint8Array(cols);
  for (let c = 0; c < cols; c++) {
    bytes[c] =
      raw[c] === -Infinity ? 0 : Math.round(255 * (0.04 + 0.96 * ((raw[c] - minY) / spanY)));
  }
  const texture = new THREE.DataTexture(bytes, cols, 1, THREE.RedFormat, THREE.UnsignedByteType);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;

  const meta = { minX: -halfW, maxX: halfW, minY, spanY, centerY: data.textCenterY };
  return { texture, meta };
}

// 落在圣诞树 / 文字表面并逐粒堆积的积雪层
export class SnowAccum {
  constructor(data) {
    this.cfg = CONFIG.snow.accumulate;
    this.group = new THREE.Group();
    this.textMeta = { width: data.textWidth, height: data.textHeight, centerY: data.textCenterY };
    this.textCenter = new THREE.Vector3(0, data.textCenterY, 0);
    const topMap = buildTextTopMap(data);
    this.textTopMap = topMap.texture;
    this.textTopMeta = topMap.meta;
    if (!this.cfg.enabled) return;
    this.tree = this.buildTree();
    this.text = this.buildText(data);
  }

  buildTree() {
    const cfg = this.cfg.tree;
    const { height: H, radius: R, yBase } = CONFIG.tree;
    const count = quality.isMobile ? cfg.countMobile : cfg.countDesktop;
    const rand = mulberry32(908771);
    const pts = { pos: [], col: [], size: [], glow: [], seed: [], delay: [] };

    for (let i = 0; i < count; i++) {
      const f = Math.pow(rand(), 1.15);
      const h = H * f;
      const rMax = R * (1 - h / H);
      const r = rMax * (0.93 + rand() * 0.12);
      const th = rand() * Math.PI * 2;
      const sparkle = rand() < 0.05;
      pts.pos.push(Math.cos(th) * r, yBase + h, Math.sin(th) * r);
      pts.col.push(sparkle ? 1 : 0.86, sparkle ? 1 : 0.94, 1.06);
      pts.size.push((0.55 + rand() * 0.6) * (sparkle ? 1.5 : 1));
      pts.glow.push(sparkle ? 0.9 : 0);
      pts.seed.push(rand());
      pts.delay.push(Math.min(1, 0.55 * (h / H) + 0.45 * rand()));
    }

    const material = makeCapsMaterial();
    const points = new THREE.Points(buildGeometry(pts), material);
    points.frustumCulled = false;
    points.renderOrder = 2;
    this.group.add(points);
    return { points, material };
  }

  buildText(data) {
    const cfg = this.cfg.text;
    const count = quality.isMobile ? cfg.countMobile : cfg.countDesktop;
    const rand = mulberry32(556781);
    const n = data.count;
    const cell = 0.07;

    const occ = new Set();
    // 整数 key 代替模板字符串拼接：7 万次 `${a},${b}` 在低端机上要多花几十毫秒
    const keyOf = (ix, iy) => (ix + 512) * 1024 + (iy + 512);
    const local = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const lx = data.text[i * 3];
      const ly = data.text[i * 3 + 1] - data.textCenterY;
      const lz = data.text[i * 3 + 2];
      local[i * 3] = lx;
      local[i * 3 + 1] = ly;
      local[i * 3 + 2] = lz;
      occ.add(keyOf(Math.round(lx / cell), Math.round(ly / cell)));
    }

    const order = new Uint32Array(n);
    for (let i = 0; i < n; i++) order[i] = i;
    for (let i = n - 1; i > 0; i--) {
      const j = (rand() * (i + 1)) | 0;
      const tmp = order[i];
      order[i] = order[j];
      order[j] = tmp;
    }

    const pts = { pos: [], col: [], size: [], glow: [], seed: [], delay: [] };
    let picked = 0;
    for (let k = 0; k < n && picked < count; k++) {
      const i = order[k];
      const lx = local[i * 3];
      const ly = local[i * 3 + 1];
      const lz = local[i * 3 + 2];
      const iy = Math.round(ly / cell);
      if (occ.has(keyOf(Math.round(lx / cell), iy + 1))) continue;
      const sparkle = rand() < 0.05;
      pts.pos.push(
        lx + (rand() - 0.5) * cell * 0.7,
        ly + cell * 1.15 + rand() * 0.03,
        lz + (rand() - 0.5) * 0.1
      );
      pts.col.push(0.88, 0.95, sparkle ? 1.12 : 1.06);
      pts.size.push((0.7 + rand() * 0.7) * (sparkle ? 1.4 : 1));
      pts.glow.push(sparkle ? 0.9 : 0);
      pts.seed.push(rand());
      pts.delay.push(rand() * 0.85);
      picked++;
    }

    const material = makeCapsMaterial();
    const points = new THREE.Points(buildGeometry(pts), material);
    points.position.set(0, this.textMeta.centerY, 0);
    points.frustumCulled = false;
    points.renderOrder = 2;
    this.group.add(points);
    return { points, material };
  }

  setPixelRatio(ratio) {
    this.pixelRatio = ratio;
    if (this.tree) this.tree.material.uniforms.uPixelRatio.value = ratio;
    if (this.text) this.text.material.uniforms.uPixelRatio.value = ratio;
  }

  // 宽高比跨过竖屏阈值后重建文字积雪层与字顶高度图
  rebuildText(data) {
    const topMap = buildTextTopMap(data);
    if (this.textTopMap) this.textTopMap.dispose();
    this.textTopMap = topMap.texture;
    this.textTopMeta = topMap.meta;
    this.textMeta = { width: data.textWidth, height: data.textHeight, centerY: data.textCenterY };
    this.textCenter.set(0, data.textCenterY, 0);
    if (!this.cfg.enabled) return;
    if (this.text) {
      this.group.remove(this.text.points);
      this.text.points.geometry.dispose();
      this.text.material.dispose();
    }
    this.text = this.buildText(data);
    this.text.material.uniforms.uPixelRatio.value = this.pixelRatio || 1;
  }

  update(state, camera, time) {
    if (!this.cfg.enabled) return;
    const p = state.p;

    const tCfg = this.cfg.tree;
    const tOpacity =
      smoothRange(p, tCfg.fadeIn[0], tCfg.fadeIn[1]) *
      (1 - smoothRange(p, tCfg.fadeOut[0], tCfg.fadeOut[1]));
    this.tree.material.uniforms.uTime.value = time;
    this.tree.material.uniforms.uOpacity.value = tOpacity;
    this.tree.material.uniforms.uReveal.value = smoothRange(p, tCfg.reveal[0], tCfg.reveal[1]);
    this.tree.points.visible = tOpacity > 0.002;

    const xCfg = this.cfg.text;
    const xOpacity =
      smoothRange(p, xCfg.reveal[0], xCfg.reveal[0] + 0.05) *
      (1 - smoothRange(p, xCfg.fadeOut[0], xCfg.fadeOut[1]));
    this.text.material.uniforms.uTime.value = time;
    this.text.material.uniforms.uOpacity.value = xOpacity;
    this.text.material.uniforms.uReveal.value = smoothRange(p, xCfg.reveal[0], xCfg.reveal[1]);
    this.text.points.visible = xOpacity > 0.002;
    this.group.visible = this.tree.points.visible || this.text.points.visible;

    const dist = camera.position.distanceTo(this.textCenter);
    const viewH = 2 * dist * Math.tan((camera.fov * Math.PI) / 360);
    const viewW = viewH * camera.aspect;
    this.text.material.uniforms.uScale.value = Math.min(
      (viewW * 0.84) / this.textMeta.width,
      (viewH * 0.52) / this.textMeta.height
    );
  }
}
