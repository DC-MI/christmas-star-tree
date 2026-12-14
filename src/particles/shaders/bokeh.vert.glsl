uniform float uTime;
uniform float uPixelRatio;
uniform float uOpacity;
uniform float uSpread;

attribute float aSize;
attribute float aSeed;
attribute float aSpeed;

varying float vAlpha;
varying float vSeed;

void main() {
  vec3 p = position;

  // 文字阶段把近景雪往画面四周推（横向推得更远，因为屏幕比相机视野宽），
  // 让开画面中央的字
  p.x *= uSpread;
  p.y *= 1.0 + (uSpread - 1.0) * 0.55;

  float span = 9.0;
  float halfSpan = span * 0.5;
  float y = mod(p.y - uTime * aSpeed + halfSpan, span) - halfSpan;
  p.y = y;
  p.x += sin(uTime * 0.16 + aSeed * 6.283) * 0.3;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  gl_PointSize = aSize * uPixelRatio * (210.0 / max(-mv.z, 0.1));
  // 上限收到 120px：再大就是一块糊在画面上的白饼，不是"焦外光斑"
  gl_PointSize = clamp(gl_PointSize, 2.0, 120.0);

  // 上下边界淡出，避免循环回卷时突然出现
  float env = smoothstep(halfSpan, halfSpan - 1.2, abs(y));
  vAlpha = uOpacity * (0.13 + 0.20 * aSeed) * env;
  vSeed = aSeed;
}
