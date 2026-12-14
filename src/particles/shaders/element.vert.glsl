uniform float uTime;
uniform float uPixelRatio;
uniform float uOpacity;
uniform float uSize;

attribute vec3 aColor;
attribute float aSize;
attribute float aGlow;
attribute float aSeed;

varying vec3 vColor;
varying float vAlpha;
varying float vGlow;
// 与 particle.frag.glsl 共用片元着色器，这里必须给出同名 varying（元素不做星形裁剪）
varying float vShape;

void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;

  float twinkle = 0.78 + 0.22 * sin(uTime * (1.1 + aSeed * 2.2) + aSeed * 40.0);
  gl_PointSize = clamp(uSize * aSize * uPixelRatio * (300.0 / max(-mv.z, 0.1)), 1.0, 64.0);

  vColor = aColor;
  vGlow = aGlow;
  vShape = 0.0;
  vAlpha = uOpacity * twinkle * mix(0.55, 1.0, aGlow);
}
