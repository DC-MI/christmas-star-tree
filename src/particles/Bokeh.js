import * as THREE from 'three';
import vertexShader from './shaders/bokeh.vert.glsl?raw';
import fragmentShader from './shaders/bokeh.frag.glsl?raw';
import { mulberry32 } from '../core/math.js';
import { CONFIG } from '../config.js';

// 近景虚焦雪：挂在相机下的一层大而柔的光斑。
// 它不参与"飘雪"，只负责给画面最前面加一层空气与景深，
// 否则 2500 颗小雪点全落在中远景，镜头看起来是"平的"。
//
// 注意：它贴着镜头，字也贴在镜头前的画面中央，两者必然重叠。
// 所以文字阅读窗口里要把它推开 + 压暗，否则字上会浮着一圈白色圆珠。
export class Bokeh {
  constructor(count) {
    const rand = mulberry32(601123);
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const seeds = new Float32Array(count);
    const speeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (rand() - 0.5) * 13;
      positions[i * 3 + 1] = (rand() - 0.5) * 9;
      positions[i * 3 + 2] = -2.2 - rand() * 3.4;
      sizes[i] = 0.22 + rand() * 0.75;
      seeds[i] = rand();
      speeds[i] = 0.25 + rand() * 0.45;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));

    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uOpacity: { value: 1 },
        uSpread: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(geometry, this.material);
    this.points.frustumCulled = false;
    // 挂在相机下：无论机位怎么动，虚焦雪始终贴在镜头前
    this.points.renderOrder = 5;
  }

  setPixelRatio(ratio) {
    this.material.uniforms.uPixelRatio.value = ratio;
  }

  update(state, time) {
    const u = this.material.uniforms;
    u.uTime.value = time;
    const cfg = CONFIG.snow.bokeh;
    // 文字阅读窗口：近景雪压到极低并向画面四周推开，
    // 否则这层贴镜头的柔光斑会正好落在字上，看着像浮着一圈白珠子
    const keep = cfg.fadeWithText;
    const textK = state.textSettled;
    u.uOpacity.value = state.uSnow * (1 - (1 - keep) * textK) * cfg.opacity;
    u.uSpread.value = 1 + textK * 2.6;
  }
}
