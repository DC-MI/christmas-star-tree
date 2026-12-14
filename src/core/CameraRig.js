import { damp, lerpFrames } from './math.js';
import { CONFIG } from '../config.js';

const TAU = Math.PI * 2;

// 关键机位。0.56~0.86 是文字阅读窗口，机位几乎完全静止，
// 否则文字会随视差漂移，看着"不实"。
//
// 环绕段（0.44~0.56）的距离和视线高度是有讲究的：树高 9.6、顶星在 9.95，
// 相机若压到 r=13、视线盯在 4.5，顶星会正好卡在画面上边缘被切掉。
// 所以环绕段拉远到 r≈14、视线抬到树的中线（≈5.0），顶星与树底都留有余量。
const CAM_FRAMES = [
  { p: 0.0, yaw: -0.35, r: 18.0, h: 11.0, lookY: 5.2 },
  { p: 0.2, yaw: -0.15, r: 16.5, h: 8.2, lookY: 5.0 },
  { p: 0.3, yaw: 0.0, r: 16.0, h: 6.4, lookY: 4.9 },
  { p: 0.42, yaw: 1.7, r: 14.3, h: 4.85, lookY: 5.0 },
  { p: 0.54, yaw: TAU, r: 14.0, h: 4.85, lookY: 5.0 },
  { p: 0.83, yaw: TAU + 0.05, r: 13.6, h: 4.85, lookY: 4.72 },
  { p: 1.0, yaw: TAU + 0.16, r: 14.8, h: 5.3, lookY: 4.7 },
];

export function cameraStateAt(p) {
  return lerpFrames(p, CAM_FRAMES);
}

export class CameraRig {
  constructor(camera) {
    this.camera = camera;
    this.parYaw = 0;
    this.parH = 0;
  }

  update(camState, input, dt) {
    this.parYaw = damp(this.parYaw, input.mx * 0.05, 4, dt);
    this.parH = damp(this.parH, input.my * 0.35, 4, dt);

    const yaw = camState.yaw + this.parYaw;
    // 竖屏水平视场窄：按比例拉远相机，保证整棵树入画
    const aspect = this.camera.aspect;
    const pull =
      aspect < 1 ? Math.min(CONFIG.camera.portraitPullBack, Math.pow(1 / aspect, 0.75)) : 1;
    const r = camState.r * pull;
    this.camera.position.set(
      Math.sin(yaw) * r,
      camState.h + this.parH,
      Math.cos(yaw) * r
    );
    this.camera.lookAt(0, camState.lookY, 0);
  }
}
