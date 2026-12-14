varying float vAlpha;
varying float vSeed;

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);

  // 雪片 = 实心核 + 柔晕，单层柔点看起来像"尘埃"，加核才有雪花的分量感
  float core = smoothstep(0.30, 0.02, d);
  float halo = smoothstep(0.5, 0.14, d);
  float a = core * 0.55 + halo * 0.55;

  // 冷暖交界：近处偏冷白、远处偏蓝，制造空气透视
  vec3 cold = mix(vec3(0.72, 0.82, 1.0), vec3(0.96, 0.98, 1.0), vSeed);
  vec3 warm = vec3(1.0, 0.95, 0.84);
  vec3 col = mix(cold, warm, step(0.93, vSeed) * 0.6);

  gl_FragColor = vec4(col, a * vAlpha);
}
