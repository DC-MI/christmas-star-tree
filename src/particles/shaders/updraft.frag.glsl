varying vec3 vColor;
varying float vAlpha;

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  float a = smoothstep(0.5, 0.1, d);
  a = pow(a, 1.5);
  gl_FragColor = vec4(vColor, a * vAlpha);
}
