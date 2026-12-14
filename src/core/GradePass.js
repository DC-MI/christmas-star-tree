import * as THREE from 'three';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

// 显示空间的最终调色：径向渐晕 + 胶片颗粒 + 抖动去色带 + 轻微冷暖分离。
// 放在 OutputPass 之后，直接作用于已 tone map / sRGB 编码的画面。
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uVignette: { value: 1.0 },
    uGrain: { value: 0.013 },
    uDither: { value: 1.6 / 255.0 },
    uAspect: { value: 1.0 },
    uTemperature: { value: 0.06 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uDither;
    uniform float uAspect;
    uniform float uTemperature;
    varying vec2 vUv;

    float hash(vec2 p) {
      p = fract(p * vec2(443.897, 441.423));
      p += dot(p, p.yx + 19.19);
      return fract((p.x + p.y) * p.x);
    }

    void main() {
      vec4 src = texture2D(tDiffuse, vUv);
      vec3 col = src.rgb;

      // 径向渐晕：中心保持，边缘压暗，让画面收拢在树上
      // 纵向留得比横向大一圈：等半径压下来时，最先黑掉的正好是树底那片暖光，
      // 而那正是"底部灯光"要看清的地方
      vec2 d = vUv - 0.5;
      float r = length(vec2(d.x / 0.5, d.y / 0.62));
      float vig = 1.0 - 0.38 * pow(smoothstep(0.42, 1.05, r), 1.25) * uVignette;
      col *= vig;

      // 冷调分离：亮部微冷、暗部压深蓝，避免整体发灰。
      // 亮部留一点点暖（vec3(0.02,0.008,0) 的权重），冷场里那点暖就是"贵气"的来源
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col += vec3(-0.006, 0.008, 0.026) * (lum * lum) * uTemperature;
      col += vec3(-0.010, -0.002, 0.032) * (1.0 - lum) * uTemperature;

      // 高光柔化：接近纯白的区域压一点，防止叠成硬白块
      col = mix(col, col / (1.0 + max(col - 0.86, 0.0) * 0.9), 0.85);

      // 颗粒 + 抖动（抖动幅度约 1/255，专治暗部渐变的色带）
      // 颗粒在暗部要收敛：夜空本身只有几十个灰阶，颗粒一重整片天就是雪花屏
      float n = hash(vUv * vec2(1920.0, 1080.0) + fract(uTime) * 137.0) - 0.5;
      col += n * (uGrain * (0.45 + 0.55 * (1.0 - lum)) + uDither);

      gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
    }
  `,
};

export class GradePass extends ShaderPass {
  constructor() {
    super(GradeShader);
    this.uniforms.uAspect.value = window.innerWidth / Math.max(window.innerHeight, 1);
  }

  setSize(w, h) {
    this.uniforms.uAspect.value = w / Math.max(h, 1);
  }

  render(renderer, writeBuffer, readBuffer, deltaTime) {
    this.uniforms.uTime.value += deltaTime || 0.016;
    super.render(renderer, writeBuffer, readBuffer, deltaTime);
  }
}
