uniform float uTime;
uniform float uPixelRatio;
uniform float uOpacity;
uniform float uSize;
uniform float uReveal;
uniform float uScale;

attribute vec3 aColor;
attribute float aSize;
attribute float aGlow;
attribute float aSeed;
attribute float aDelay;

varying vec3 vColor;
varying float vAlpha;
varying float vGlow;
// particle.frag 会按 vShape 裁五角星轮廓，这个 varying 必须声明，否则程序链接失败
varying float vShape;

void main() {
  vec3 p = position * uScale;

  float rv = smoothstep(aDelay * 0.85, aDelay * 0.85 + 0.15, uReveal);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  float twinkle = 0.82 + 0.18 * sin(uTime * (0.9 + aSeed * 1.6) + aSeed * 40.0);
  gl_PointSize = clamp(
    uSize * aSize * mix(0.35, 1.0, rv) * uPixelRatio * (300.0 / max(-mv.z, 0.1)),
    1.0,
    32.0
  );

  vColor = aColor;
  vGlow = aGlow;
  vAlpha = uOpacity * rv * twinkle;
  vShape = 0.0;
}
