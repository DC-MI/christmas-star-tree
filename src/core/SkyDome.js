import * as THREE from 'three';
import { quality } from './context.js';

// 深空天穹：整幅背景都在这里生成。
// 分层思路（从暗到亮）：天顶近黑 → 深靛蓝 → 地平线紫蓝 → 一侧暖金余晖；
// 上面再叠银河尘带、缓慢流动的极光、地平线上的远处林线剪影。
// 全部用极低亮度的线性色值，交给 ACES 统一压暗，保证星点对比度不被吃掉。
const vertexShader = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  precision highp float;

  uniform float uTime;
  varying vec3 vDir;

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

  // 移动端的廉价"噪声"：正弦叠加，同样能破掉规律感，但比 hash 噪声便宜得多
  float cheapNoise(vec2 p) {
    return 0.5 + 0.5 * sin(p.x * 1.7 + sin(p.y * 2.3) * 1.4) * sin(p.y * 1.9 - sin(p.x * 1.1));
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * vnoise(p);
      p = p * 2.07 + 11.3;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec3 d = normalize(vDir);
    float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
    float az = atan(d.x, d.z);

    // 噪声一律在"环面"上采样：直接用 az 当坐标会在 az=±π 处断出一条竖直接缝，
    // 而 az=π 恰好就是镜头正前方，这个缝会正对着观众
    vec2 ring = vec2(cos(az), sin(az));

    // ---------- 基础渐变 ----------
    vec3 zenith  = vec3(0.0026, 0.0040, 0.0125);
    vec3 upper   = vec3(0.0070, 0.0120, 0.0345);
    vec3 mid     = vec3(0.0145, 0.0205, 0.0590);
    vec3 horizon = vec3(0.0290, 0.0320, 0.0730);
    vec3 nadir   = vec3(0.0050, 0.0070, 0.0180);

    vec3 col = mix(nadir, horizon, smoothstep(0.26, 0.50, h));
    col = mix(col, mid, smoothstep(0.50, 0.61, h));
    col = mix(col, upper, smoothstep(0.59, 0.76, h));
    col = mix(col, zenith, smoothstep(0.74, 1.00, h));

    // ---------- 银河尘带 ----------
    // 一条斜穿夜空的带子，亮度很低，靠 fbm 打出颗粒感，避免变成一条死板的色带
    vec3 mwAxis = normalize(vec3(0.42, 0.62, -0.66));
    float mw = exp(-pow(dot(d, mwAxis) / 0.34, 2.0));
    // 用 smoothstep 收口而不是 if 硬切：硬切会在天穹上留下一条横贯画面的接缝
    float mwK = smoothstep(0.004, 0.030, mw);
    if (mwK > 0.0) {
#ifdef MOBILE
      float tex = cheapNoise(ring * 5.0 + vec2(h * 7.0, h * 3.0));
#else
      float tex = fbm(ring * 4.5 + vec2(h * 7.0, h * 3.0) + 4.7);
#endif
      col += vec3(0.030, 0.026, 0.054) * mwK * (0.30 + 1.0 * tex) * smoothstep(0.44, 0.66, h);
    }

    // ---------- 极光 ----------
    // 一条挂在天穹上的极光帘幕：底青绿、顶紫罗兰，竖向条纹就是极光的"光帘"。
    // 方位权重以 az=π（镜头初始朝向）为心：相机绕树一圈时，它会从视野里慢慢转出去
    float azw = pow(0.5 + 0.5 * cos(az - 3.14), 1.1);
    float auWin = smoothstep(0.500, 0.565, h) * smoothstep(0.905, 0.845, h);
    if (azw * auWin > 0.003) {
      float au = 0.0;
      for (int i = 0; i < 3; i++) {
        float fi = float(i);
        float c = 0.655
          + 0.070 * sin(az * 1.0 + fi * 1.9 + uTime * 0.05)
          + 0.026 * sin(az * 3.0 - uTime * 0.035 + fi * 2.3);
        float w = 0.075 + 0.025 * fi;
        float rib = exp(-pow((h - c) / w, 2.0));
        // 竖向条纹：沿方位高频变化、沿高度缓慢变化，整条帘幕随时间漂移
#ifdef MOBILE
        float rays = 0.28 + 0.85 * cheapNoise(ring * 22.0 + vec2(uTime * 0.05 + fi * 9.0, h * 22.0));
#else
        float rays = 0.28 + 0.85 * vnoise(ring * 26.0 + vec2(uTime * 0.05 + fi * 9.0, h * 26.0));
#endif
        au += rib * rays * (1.0 - 0.22 * fi);
      }
      // 底青绿、顶紫罗兰：极光的经典配色
      vec3 auCol = mix(vec3(0.020, 0.085, 0.055), vec3(0.105, 0.040, 0.125), smoothstep(0.60, 0.78, h));
      col += auCol * au * azw * auWin * 0.42;
    }

    // ---------- 地平线余晖 ----------
    // 一侧的冷紫蓝余晖，给天地之间一条有颜色的分界（整场定冷调，这里不能再用暖金）
    float g = exp(-pow((h - 0.505) / 0.055, 2.0));
    float dirw = pow(0.5 + 0.5 * cos(az - 2.6), 2.5);
    col += vec3(0.030, 0.030, 0.072) * g * dirw;
    col += vec3(0.022, 0.024, 0.062) * g * (0.35 + 0.65 * dirw);

    // ---------- 远处原野 ----------
    // 地面平面在远处会淡出，天穹下半部先压成与地面同色的原野色，两者才接得上。
    // 原野要"接住"地平线的余晖（glowBleed），否则天空与原野之间会有一条硬边
    float mist = 0.80 + 0.26 * sin(az * 6.0 + 1.1) * sin(az * 2.0 - 0.4);
    float glowBleed = exp(-pow((h - 0.497) / 0.038, 2.0));
    vec3 plain = mix(vec3(0.0135, 0.0165, 0.0320) * mist, col, glowBleed * 0.80);
    plain *= mix(0.55, 1.20, smoothstep(0.32, 0.50, h));
    float plainMask = smoothstep(0.5030, 0.4955, h);
    col = mix(col, plain, plainMask);

    // ---------- 远处林线 ----------
    // 地平线上的一排针叶树剪影 + 树梢一线雪光。
    // 高频尖刺是关键：低频正弦叠出来的是"山脊"，不是"树"
    float sp = 0.0;
    sp += 0.0085 * pow(0.5 + 0.5 * sin(az * 47.0 + 1.3), 1.5);
    sp += 0.0055 * pow(0.5 + 0.5 * sin(az * 83.0 + 4.7), 1.8);
    sp += 0.0030 * pow(0.5 + 0.5 * sin(az * 131.0 + 0.9), 2.2);
    sp += 0.0022 * sin(az * 173.0 + 2.7);
    float ridge = 0.5012 + sp;
    // 树脚的底部要化进雾里：一条笔直的硬边会让它变成一堵墙
    float trees = smoothstep(ridge + 0.0008, ridge - 0.0008, h) * smoothstep(0.4820, 0.4975, h);
    col = mix(col, vec3(0.0035, 0.0050, 0.0130), trees * 0.96);
    float rim = exp(-pow((h - ridge) / 0.0014, 2.0));
    col += vec3(0.028, 0.034, 0.056) * rim * (0.30 + 0.70 * dirw);

    // 抖动不在这里做：天穹是线性空间的暗部，逐像素加噪声会被 sRGB 放大成雪花点。
    // 抖动统一放在 GradePass（显示空间）里做，那里才不会被非线性放大。

    gl_FragColor = vec4(max(col, 0.0), 1.0);
  }
`;

export function createSkyDome() {
  const geometry = new THREE.SphereGeometry(240, 128, 64);
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    defines: quality.isMobile ? { MOBILE: '' } : {},
    uniforms: { uTime: { value: 0 } },
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    transparent: false,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.renderOrder = -100;
  mesh.frustumCulled = false;
  mesh.name = 'skyDome';
  return mesh;
}
