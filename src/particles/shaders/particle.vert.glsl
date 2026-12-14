uniform float uTree;
uniform float uText;
uniform float uDust;
uniform float uTime;
uniform float uDustTime;
uniform float uSwirl;
uniform float uPulse;
uniform float uPixelRatio;
uniform float uSize;
uniform float uTextScale;
uniform float uTextCenterY;
uniform float uMouseStrength;
uniform float uMouseRadius;
uniform vec3 uMouseOrigin;
uniform vec3 uMouseDir;

// 终章雪花晶体：旋转时带动周围粒子
uniform vec3 uCrystalPos;
uniform vec3 uCrystalRight;
uniform vec3 uCrystalUp;
uniform float uCrystalSpin;   // 阻尼跟随后的转角（滞后于晶体本身）
uniform float uCrystalDrag;   // 拖拽强度

attribute vec3 aTree;
attribute vec3 aText;
attribute vec3 aDust;
attribute vec3 aColor;
attribute float aSize;
attribute float aDelay;
attribute float aSeed;
attribute float aGlow;
attribute float aShape;

varying vec3 vColor;
varying float vAlpha;
varying float vGlow;
varying float vShape;

float staged(float u, float d, float S) {
  return clamp((u - d * S) / (1.0 - S), 0.0, 1.0);
}

float easeOutCubic(float t) {
  return 1.0 - pow(1.0 - t, 3.0);
}

void main() {
  const float PI = 3.14159265;

  float hN = clamp((aTree.y - 0.2) / 9.6, 0.0, 1.0);
  float dSeed = fract(aSeed * 13.7 + aGlow * 0.31);
  float dTree = clamp(hN * 0.9 + dSeed * 0.1, 0.0, 1.0);
  float tT = easeOutCubic(staged(uTree, dTree, 0.3));
  float tX = easeOutCubic(staged(uText, aDelay * 0.5, 0.45));
  float tD = easeOutCubic(staged(uDust, aDelay * 0.4, 0.5));

  vec3 p = mix(position, aTree, tT);

  float ang = (1.0 - tT) * (1.2 + hN * 3.2 + dSeed * 1.4) * uSwirl;
  float c = cos(ang);
  float s = sin(ang);
  p.xz = mat2(c, -s, s, c) * p.xz;

  p.xz *= 1.0 + 0.015 * sin(uTime * 1.2 + p.y * 0.8) * uPulse;

  vec3 textP = (aText - vec3(0.0, uTextCenterY, 0.0)) * uTextScale + vec3(0.0, uTextCenterY, 0.0);
  textP.z += sin(PI * tX) * aDelay * 1.6;
  p = mix(p, textP, tX);

  vec3 dustP = aDust;
  dustP += vec3(
    sin(uTime * 0.2 + aSeed * 6.283),
    sin(uTime * 0.13 + aSeed * 9.4),
    cos(uTime * 0.17 + aSeed * 3.14)
  ) * 0.35 * tD;
  dustP.y += tD * min(uDustTime, 8.0) * 0.12 * (0.2 + aSeed * 1.8);
  p = mix(p, dustP, tD);

  // ---------- 雪花晶体的阻尼拖拽 ----------
  // 晶体自转时会带动附近的星尘一起转，但星尘有惯性，转角用一个阻尼跟随器滞后于晶体，
  // 于是粒子总是"落后半拍"地跟着转 —— 这就是被搅动时的黏滞感
  if (uCrystalDrag > 0.001) {
    vec3 rel = p - uCrystalPos;
    float rx = dot(rel, uCrystalRight);
    float ry = dot(rel, uCrystalUp);
    float r2 = rx * rx + ry * ry;
    float infl = exp(-r2 / 16.0) * uCrystalDrag;
    if (infl > 0.002) {
      float a = uCrystalSpin * infl;
      float ca = cos(a);
      float sa = sin(a);
      float nrx = rx * ca - ry * sa;
      float nry = rx * sa + ry * ca;
      p += uCrystalRight * (nrx - rx) + uCrystalUp * (nry - ry);
    }
  }

  // 鼠标/触摸：镜头射线近处的粒子被推开，同时轻微提亮，形成"拨开星尘"的手感
  vec3 op = p - uMouseOrigin;
  float proj = dot(op, uMouseDir);
  vec3 closest = uMouseOrigin + uMouseDir * proj;
  float md = length(p - closest);
  float mf = exp(-md * md / (uMouseRadius * uMouseRadius)) * uMouseStrength;
  p += normalize(p - closest + vec3(0.0001)) * mf;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float vz = max(-mv.z, 0.1);

  vec3 cloudCol = vec3(0.33, 0.4, 0.9) * 0.3;
  vec3 col = mix(cloudCol, aColor, tT);

  // 文字阶段：饰品（星/圆灯）原本是大尺寸高亮粒子，直接参与重组会把笔画
  // 糊成彩色噪点。这里把尺寸、星形、亮度统一收敛成细小冰白光点。
  float uniSize = 0.95 + 0.45 * fract(aSeed * 17.13);
  float effSize = mix(aSize, uniSize, tX);
  float effGlow = aGlow * (1.0 - tX);

  // 单点亮度必须压得很低：7 万点在字面上叠加十余次，任何"看上去合理"的
  // 亮度都会直接过曝成白块，笔画也会被光晕糊粗
  vec3 textCol = vec3(0.58, 0.7, 1.0) * (0.29 + 0.1 * fract(aSeed * 7.7));
  // 少量暖金星点负责泛光：它们单独在阈值之上，带出柔和光晕
  textCol += vec3(1.0, 0.92, 0.72) * step(0.955, fract(aSeed * 31.7)) * 1.0;
  col = mix(col, textCol, tX);
  col = mix(col, col * vec3(1.0, 0.9, 0.75) + vec3(0.02, 0.012, 0.0), tD * 0.5);
  col += col * mf * 0.85;

  // ---- 纵深（大气透视）----
  // 锥体在视线方向上有 ~7 世界单位的厚度，若前后粒子等亮，点云会被读成
  // 一张平面贴图。远处压暗并偏冷、近处留亮，体积才立得起来。
  float depthK = smoothstep(9.0, 26.0, vz) * (1.0 - 0.55 * tX);
  col *= mix(1.0, 0.72, depthK);
  col = mix(col, col * vec3(0.82, 0.92, 1.18), depthK * 0.7);

  // ---- 轮廓光 ----
  // 径向法线越接近垂直于视线，粒子越靠锥体边缘。勾一道冷边，
  // 人眼立刻把它读成"有正反面的实体"，而不是一团发光尘埃。
  vec3 nrm = normalize(vec3(p.x, p.y * 0.22, p.z) + vec3(0.0001));
  vec3 vdir = normalize(cameraPosition - p);
  float rim = pow(1.0 - abs(dot(nrm, vdir)), 4.0);
  rim *= smoothstep(0.15, 1.1, length(p.xz)) * (1.0 - tX) * (1.0 - tD);
  col += vec3(0.5, 0.66, 1.0) * rim * 0.2;

  float twinkleBase = 0.78 + 0.22 * sin(uTime * (0.8 + aSeed * 2.0) + aSeed * 40.0);
  float ornamentPulse = 0.5 + 0.5 * sin(uTime * (1.6 + aSeed * 1.8) + aSeed * 40.0);
  float twinkle = mix(twinkleBase, 0.6 + 0.4 * ornamentPulse, aGlow);

  // 星尘阶段：粒子独立快闪 → 缓慢扫过整个光场的呼吸光浪（更沉稳）
  float shimmerWave = 0.86 + 0.14 * sin(uDustTime * 0.35 + dustP.y * 0.4 + dustP.x * 0.15);
  twinkle = mix(twinkle, shimmerWave, tD);
  // 文字阶段收敛闪烁幅度，笔画要稳得住才认得出字
  twinkle = mix(twinkle, 0.96 + 0.04 * sin(uTime * 1.4 + aSeed * 40.0), tX);

  float alphaBase = mix(0.36, 1.0, effGlow);
  alphaBase = mix(alphaBase, 0.82, tX);

  vColor = col;
  vGlow = effGlow;
  // 树散成文字/星尘之后不该还挂着五角星轮廓，统一退回圆点
  vShape = aShape * (1.0 - tX) * (1.0 - 0.85 * tD);
  vAlpha = twinkle * alphaBase * smoothstep(2.0, 6.5, -mv.z);

  float sizeMul = mix(0.55, 1.0, tT) * (1.0 + 0.3 * effGlow * ornamentPulse);
  gl_PointSize = uSize * effSize * sizeMul * uPixelRatio * (300.0 / max(-mv.z, 0.1));
  gl_PointSize = clamp(gl_PointSize, 1.0, 64.0);
}
