uniform float uTime;
uniform float uPixelRatio;

attribute float aSize;
attribute float aSeed;
attribute vec3 aColor;

varying vec3 vColor;
varying float vAlpha;

void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;

  gl_PointSize = aSize * uPixelRatio * (220.0 / max(-mv.z, 0.1));
  gl_PointSize = clamp(gl_PointSize, 1.0, 4.0);

  float tw = 0.55 + 0.45 * sin(uTime * (0.4 + aSeed * 1.4) + aSeed * 50.0);
  vColor = aColor;
  vAlpha = tw;
}
