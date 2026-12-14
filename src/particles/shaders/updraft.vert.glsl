uniform float uTime;
uniform float uPixelRatio;
uniform float uOpacity;
uniform float uSize;
uniform float uHeight;
uniform float uRadius;
uniform float uYBase;
uniform float uTurns;
uniform float uGrowth;

attribute float aStrand;
attribute float aOffset;
attribute float aSpeed;
attribute float aJitter;
attribute float aSeed;
attribute float aScale;

varying vec3 vColor;
varying float vAlpha;

const float PI = 3.141592653589793;
const float TWO_PI = 6.283185307179586;

void main() {
  float h = fract(aOffset + uTime * aSpeed);
  float grow = mix(0.05, 1.0, uGrowth);

  float ang = aStrand * PI + h * uTurns * TWO_PI + uTime * 0.1 + (aJitter - 0.5) * 0.14;
  float r = uRadius * (1.0 - h * grow) * 1.1;
  r *= 1.0 + (aJitter - 0.5) * 0.1 + 0.02 * sin(uTime * 0.9 + h * 9.0 + aStrand * PI);

  vec3 p = vec3(
    cos(ang) * r,
    uYBase + h * uHeight * grow + (aJitter - 0.5) * 0.1,
    sin(ang) * r
  );

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;

  float envIn = smoothstep(0.0, 0.06, h);
  float envOut = 1.0 - smoothstep(0.78, 0.97, h);
  float flow = 0.86 + 0.14 * sin(h * 14.0 - uTime * 3.0 + aStrand * PI);
  float flicker = 0.7 + 0.3 * sin(uTime * (2.0 + aSeed * 3.0) + aSeed * 40.0);

  vec3 gold = vec3(1.0, 0.72, 0.28) * 1.05;
  vec3 ice = vec3(0.35, 0.8, 1.0) * 0.95;
  vColor = mix(gold, ice, aStrand);
  vAlpha = uOpacity * envIn * envOut * flow * flicker * 0.6;

  gl_PointSize = uSize * aScale * uPixelRatio * (300.0 / max(-mv.z, 0.1));
  gl_PointSize = clamp(gl_PointSize, 1.0, 34.0);
}
