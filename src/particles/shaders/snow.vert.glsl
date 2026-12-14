uniform float uTime;
uniform float uPixelRatio;
uniform float uOpacity;
uniform float uSpeed;
uniform float uSway;
uniform float uSize;

uniform float uTreePin;
uniform float uTreeYBase;
uniform float uTreeH;
uniform float uTreeR;

uniform float uTextPin;
uniform float uTextScale;
uniform float uTextCenterY;
uniform float uTextMinX;
uniform float uTextMaxX;
uniform float uTextMinY;
uniform float uTextSpanY;
uniform sampler2D uTextTopMap;

attribute float aSize;
attribute float aSpeed;
attribute float aSeed;
attribute float aAlpha;
attribute float aType;

varying float vAlpha;
varying float vSeed;

void main() {
  vec3 p = position;
  float fall = mod(position.y - uTime * aSpeed * uSpeed, 26.0);
  p.y = fall - 3.0;
  p.x += sin(uTime * 0.4 + aSeed * 6.283) * 0.9 * uSway;
  p.z += cos(uTime * 0.3 + aSeed * 4.7) * 0.5 * uSway;

  // 吸附雪花不做位移停驻：接近表面时原地淡出，随后在堆积点淡入停留，
  // 位置切换只发生在完全不可见的间隙，因此没有任何跳变
  float w = 0.0;
  float contact = -1.0;
  float pileY = p.y;

  if (aType > 0.5 && aType < 1.5) {
    w = uTreePin;
    float rHz = length(position.xz);
    if (rHz < uTreeR * 0.995) {
      float yHit = uTreeYBase + uTreeH * (1.0 - rHz / uTreeR) + 0.08 + aSeed * 0.12;
      pileY = yHit;
      contact = yHit + 3.0;
    } else {
      w = 0.0;
    }
  } else if (aType > 1.5) {
    w = uTextPin;
    if (abs(position.z) < 1.1) {
      float lx = position.x / uTextScale;
      if (lx > uTextMinX && lx < uTextMaxX) {
        float uSum = (lx - uTextMinX) / (uTextMaxX - uTextMinX);
        float vRaw = texture2D(uTextTopMap, vec2(uSum, 0.5)).r;
        if (vRaw > 0.03) {
          float lTop = uTextMinY + ((vRaw - 0.04) / 0.96) * uTextSpanY;
          pileY = lTop * uTextScale + uTextCenterY + 0.05 + aSeed * 0.05;
          contact = pileY + 3.0;
        } else {
          w = 0.0;
        }
      } else {
        w = 0.0;
      }
    } else {
      w = 0.0;
    }
  }

  float inPile = 1.0 - step(contact, fall);
  // 飘落段：接触点上方 0.7 内淡出
  float fallAlpha = smoothstep(contact, contact + 0.7, fall);
  // 堆积段：接触后淡入（带一点下沉坐落），周期末尾淡出以便回卷不可见
  float settle = smoothstep(contact - 0.8, contact - 0.2, fall);
  float pileAlpha = (1.0 - settle) * smoothstep(0.0, 1.0, fall);

  float posW = inPile * smoothstep(0.45, 0.75, w);
  float fallSide = mix(1.0, fallAlpha, w);
  fallSide = mix(fallSide, (1.0 - w) * (1.0 - w), inPile);
  float pileSide = pileAlpha * smoothstep(0.45, 0.95, w);
  float alphaMul = mix(fallSide, pileSide, posW);

  vec3 pileP = vec3(position.x, pileY + 0.12 * settle, position.z);
  p = mix(p, pileP, posW);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  gl_PointSize = aSize * uSize * (1.0 + 0.25 * posW) * uPixelRatio * (140.0 / max(-mv.z, 0.1));
  gl_PointSize = clamp(gl_PointSize, 1.0, 26.0);

  float pileTwinkle = mix(1.0, 0.8 + 0.2 * sin(uTime * 2.0 + aSeed * 40.0), posW);
  vAlpha = uOpacity * aAlpha * alphaMul * pileTwinkle * (1.0 + 0.3 * posW);
  vSeed = aSeed;
}
