import * as THREE from 'three';
import { quality } from './context.js';

// 树下的雪地：树原本悬在虚空里，没有任何"落点"，点云再密也只被读成一张
// 发光贴图。加一层接光的暗地面 + 树根处的一池暖金，纵深和"实体感"立刻成立。
// 这一版把"底部灯光"补齐：核心亮 + 外晕软两层暖光池、雪面随机闪点、
// 远处融进夜空的冷雾，地面才有材质而不是一块灰板。
const vertexShader = /* glsl */ `
  varying vec3 vWorld;
  void main() {
    vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform float uFade;
  uniform float uTextGlow;
  varying vec3 vWorld;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
  }

  void main() {
    vec2 p = vWorld.xz;
    float r = length(p);

    // 雪面不是绝对平的：低频起伏让光池边缘有雪丘的形状
    // 远处的雪丘看不出来，噪声只算近处，省一半算力
    float rr = r;
    if (r < 45.0) {
#ifdef MOBILE
      float drift = (vnoise(p * 0.28) - 0.5) * 2.6;
#else
      float drift = (vnoise(p * 0.28) - 0.5) * 2.6 + (vnoise(p * 0.9) - 0.5) * 0.8;
#endif
      rr = max(r + drift, 0.0);
    }

    // ---------- 灯下雪地 ----------
    // 树根一池暖金：核心亮、外晕软，两层叠加才不会像贴了个圆
    float core = exp(-pow(rr / 3.4, 2.0));
    float halo = exp(-pow(rr / 9.5, 2.0));
    float wide = exp(-pow(rr / 20.0, 2.0));

    vec3 col = vec3(0.0040, 0.0055, 0.0125);              // 雪地冷底
    col += vec3(0.16, 0.42, 0.88) * core * 0.50 * uFade;   // 核心：钴蓝灯光
    col += vec3(0.10, 0.26, 0.62) * halo * 0.22 * uFade;   // 外晕
    col += vec3(0.05, 0.11, 0.30) * wide * 0.035 * uFade;  // 摊开的余光

    // 天光的冷反射：雪面不该只有一种颜色
    col += vec3(0.020, 0.028, 0.055) * halo * 0.55;
    col += vec3(0.012, 0.017, 0.036) * wide * 0.55;

    // ---------- 雪面闪点 ----------
    // 把地面切成小格，每格随机一个闪点随时间呼吸。没有它，雪地就是一块死板色块
    float glintFade = smoothstep(34.0, 9.0, r);
    if (glintFade > 0.01) {
      vec2 gp = p * 1.7;
      vec2 cell = floor(gp);
      vec2 f = fract(gp) - 0.5;
      float h1 = hash21(cell);
      vec2 off = (vec2(hash21(cell + 3.1), hash21(cell + 7.7)) - 0.5) * 0.62;
      float d = length(f - off);
      float tw = 0.5 + 0.5 * sin(uTime * 1.9 + h1 * 61.0);
      float glint = exp(-pow(d / 0.06, 2.0)) * smoothstep(0.80, 1.0, tw) * step(0.62, h1);
      // 灯池里的雪偏冷青（被蓝灯照到），远处的雪是天光的银灰
      vec3 gcol = mix(vec3(0.46, 0.56, 0.78), vec3(0.66, 0.90, 1.0), clamp(core * 2.2, 0.0, 1.0));
      col += gcol * glint * glintFade * (0.30 + 0.70 * uFade) * 0.55;
    }

    // ---------- 文字阶段：字落在雪面上的光 ----------
    // 画面下半个屏都是雪地，没有这层光就是一块平的灰；
    // 字是画面里唯一亮的东西，它落在雪上的影子般的辉光能把下半屏撑住
    if (uTextGlow > 0.01) {
      float under = exp(-pow(p.y / 5.0, 2.0)) * exp(-pow(p.x / 11.0, 2.0));
      col += vec3(0.30, 0.40, 0.62) * under * uTextGlow * 0.26;
    }

    // ---------- 远处融进夜空 ----------
    // 地面不能永远亮着：远处压进夜空色，否则下半屏是一块发灰的板。
    // 这个颜色必须与天穹里的"原野色"一致，两者的接缝才看不见
    float haze = smoothstep(12.0, 46.0, r);
    col = mix(col, vec3(0.0135, 0.0165, 0.0320), haze * 0.95);

    // 远处必须完全融进夜空，否则会看到一条硬地平线
    float alpha = smoothstep(105.0, 10.0, r);
    alpha *= alpha;
    gl_FragColor = vec4(col, alpha);
  }
`;

export function createGround() {
  const geometry = new THREE.PlaneGeometry(420, 420, 1, 1);
  geometry.rotateX(-Math.PI / 2);
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    defines: quality.isMobile ? { MOBILE: '' } : {},
    uniforms: { uTime: { value: 0 }, uFade: { value: 1 }, uTextGlow: { value: 0 } },
    transparent: true,
    depthWrite: false,
    depthTest: false,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = 0;
  mesh.renderOrder = -50;
  mesh.frustumCulled = false;
  mesh.name = 'ground';
  return mesh;
}
