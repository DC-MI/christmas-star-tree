import * as THREE from 'three';
import vertexShader from './shaders/snow.vert.glsl?raw';
import fragmentShader from './shaders/snow.frag.glsl?raw';
import { mulberry32, windowRange } from '../core/math.js';
import { CONFIG } from '../config.js';

const SIZES = [0.62, 0.42, 0.3];
const SPEEDS = [1.7, 1.05, 0.6];
const ALPHAS = [0.5, 0.36, 0.24];

export class Snow {
  constructor(count) {
    const rand = mulberry32(983214);
    const positions = new Float32Array(count * 3);
    const size = new Float32Array(count);
    const speed = new Float32Array(count);
    const seed = new Float32Array(count);
    const alpha = new Float32Array(count);
    const type = new Float32Array(count);

    const pinCfg = CONFIG.snow.pin;
    const tree = CONFIG.tree;

    for (let i = 0; i < count; i++) {
      const layer = i % 3;
      const roll = rand();
      if (roll < pinCfg.treeShare) {
        // 树区吸附雪：只在树柱范围内循环下落，碰到锥面就停住
        type[i] = 1;
        const r = Math.sqrt(rand()) * tree.radius * 1.05;
        const th = rand() * Math.PI * 2;
        positions[i * 3] = Math.cos(th) * r;
        positions[i * 3 + 2] = Math.sin(th) * r;
      } else if (roll < pinCfg.treeShare + pinCfg.textShare) {
        // 文字区吸附雪：落在文字正前方薄层，吸附到笔画顶部
        type[i] = 2;
        positions[i * 3] = (rand() * 2 - 1) * 9;
        positions[i * 3 + 2] = -0.35 + rand() * 0.8;
      } else {
        positions[i * 3] = (rand() - 0.5) * 52;
        positions[i * 3 + 2] = -18 + rand() * 28;
      }
      positions[i * 3 + 1] = rand() * 26;
      size[i] = SIZES[layer] * (0.7 + rand() * 0.6);
      speed[i] = SPEEDS[layer] * (0.8 + rand() * 0.4);
      seed[i] = rand();
      alpha[i] = ALPHAS[layer] * (0.7 + rand() * 0.6);
    }

    const dummyTop = new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat, THREE.UnsignedByteType);
    dummyTop.needsUpdate = true;

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    geometry.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
    geometry.setAttribute('aType', new THREE.BufferAttribute(type, 1));

    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uOpacity: { value: 0 },
        uSpeed: { value: CONFIG.snow.speed },
        uSway: { value: CONFIG.snow.sway },
        uSize: { value: CONFIG.snow.size },
        uTreePin: { value: 0 },
        uTreeYBase: { value: tree.yBase },
        uTreeH: { value: tree.height },
        uTreeR: { value: tree.radius },
        uTextPin: { value: 0 },
        uTextScale: { value: 1 },
        uTextCenterY: { value: 4.55 },
        uTextMinX: { value: -1 },
        uTextMaxX: { value: 1 },
        uTextMinY: { value: 0 },
        uTextSpanY: { value: 1 },
        uTextTopMap: { value: dummyTop },
      },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 3;
  }

  setPixelRatio(ratio) {
    this.material.uniforms.uPixelRatio.value = ratio;
  }

  setTextTopMap(texture, meta) {
    const u = this.material.uniforms;
    u.uTextTopMap.value = texture;
    u.uTextMinX.value = meta.minX;
    u.uTextMaxX.value = meta.maxX;
    u.uTextMinY.value = meta.minY;
    u.uTextSpanY.value = meta.spanY;
    u.uTextCenterY.value = meta.centerY;
  }

  update(state, time, textScale = 1) {
    const u = this.material.uniforms;
    const pin = CONFIG.snow.pin;
    u.uTime.value = time;
    u.uOpacity.value = state.uSnow * CONFIG.snow.opacity;
    u.uTreePin.value = windowRange(state.p, pin.tree[0], pin.tree[1], pin.tree[2], pin.tree[3]);
    u.uTextPin.value = windowRange(state.p, pin.text[0], pin.text[1], pin.text[2], pin.text[3]);
    u.uTextScale.value = textScale;
  }
}
