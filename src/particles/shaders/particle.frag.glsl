varying vec3 vColor;
varying float vAlpha;
varying float vGlow;
varying float vShape;

// 正五角星有向距离场：把一侧反复折回，就只需要算一条边。
// rf 越大星角越"胖"，0.45 是经典五角星比例
float sdStar5(vec2 p, float r, float rf) {
  const vec2 k1 = vec2(0.809016994, -0.587785252);
  const vec2 k2 = vec2(-0.809016994, -0.587785252);
  p.x = abs(p.x);
  p -= 2.0 * max(dot(k1, p), 0.0) * k1;
  p -= 2.0 * max(dot(k2, p), 0.0) * k2;
  p.x = abs(p.x);
  p.y -= r;
  vec2 ba = rf * vec2(-k1.y, k1.x) - vec2(0.0, 1.0);
  float h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}

void main() {
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);

  vec3 col = vColor * vAlpha;
  // 中心提亮原来给到 0.6，叠加混合下会额外堆高能量，是最容易被压成白块的一环
  col += vColor * smoothstep(0.20, 0.0, d) * 0.34;

  // 普通粒子：柔边圆点（pow 1.5 让边缘更细腻，避免硬质贴片感）
  float disc = pow(smoothstep(0.5, 0.1, d), 1.5);

  // 饰品粒子：四芒 + 斜向弱芒的星形
  float ax = abs(uv.x);
  float ay = abs(uv.y);
  vec2 rot = vec2(uv.x + uv.y, uv.x - uv.y) * 0.7071;
  float rx = abs(rot.x);
  float ry = abs(rot.y);
  float ray =
    smoothstep(0.5, 0.0, ax) * pow(smoothstep(0.11, 0.0, ay), 2.0) +
    smoothstep(0.5, 0.0, ay) * pow(smoothstep(0.11, 0.0, ax), 2.0) +
    (smoothstep(0.4, 0.0, rx) * pow(smoothstep(0.09, 0.0, ry), 2.0) +
     smoothstep(0.4, 0.0, ry) * pow(smoothstep(0.09, 0.0, rx), 2.0)) * 0.4;
  float star = clamp(smoothstep(0.16, 0.0, d) * 1.1 + ray, 0.0, 1.0);

  // 黄色小五角星：真正的五角轮廓，而不是四芒光斑那种"伪星"。
  // 分支在整个 sprite 内是一致的（vShape 是 varying），只要不是五角星就直接跳过 SDF
  float s5 = 0.0;
  float shapeK = clamp(vShape, 0.0, 1.0);
  if (shapeK > 0.01) s5 = 1.0 - smoothstep(-0.035, 0.005, sdStar5(uv, 0.44, 0.45));

  float shapeMix = smoothstep(0.9, 0.99, vGlow);
  float mask = mix(disc, star, shapeMix);
  mask = mix(mask, s5, shapeK);

  gl_FragColor = vec4(col, mask);
}
