varying float vAlpha;
varying float vSeed;

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);

  // 虚焦光斑：中心平缓、边缘略亮一圈，接近真实镜头的 bokeh 轮廓
  float body = smoothstep(0.5, 0.18, d);
  float rim = smoothstep(0.5, 0.42, d) * smoothstep(0.34, 0.44, d) * 0.28;
  float a = clamp(body * 0.62 + rim, 0.0, 1.0);

  // 冷白偏蓝而不是纯白：纯白在这种大面积柔光上会被读成"白珠子"
  vec3 cold = mix(vec3(0.46, 0.58, 0.86), vec3(0.68, 0.76, 0.95), vSeed);
  vec3 warm = vec3(0.92, 0.76, 0.54);
  vec3 col = mix(cold, warm, step(0.90, vSeed));

  gl_FragColor = vec4(col, a * vAlpha);
}
