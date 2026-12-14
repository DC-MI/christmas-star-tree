import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { damp, smoothRange, windowRange } from './math.js';
import { cameraStateAt } from './CameraRig.js';
import { CONFIG } from '../config.js';

gsap.registerPlugin(ScrollTrigger);

const B = CONFIG.beats;
// 系统开启"减少动态效果"时把旋涡幅度压下来，避免大片粒子高速旋转引起眩晕
const REDUCED = typeof window !== 'undefined'
  && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// 把滚动进度翻译成各层动画参数。所有窗口都取自 CONFIG.beats，
// 改节拍只需改 config，不会出现某层提前/滞后的错位
export function deriveState(p) {
  const settleK = smoothRange(p, B.settle[0], B.settle[1]);
  const textK = smoothRange(p, B.text[0], B.text[1]);
  const holdK = smoothRange(p, B.text[0], B.textHold);

  return {
    p,
    uTree: smoothRange(p, B.tree[0], B.tree[1]),
    uText: textK,
    uDust: smoothRange(p, B.dust[0], B.dust[1]),
    uSnow: smoothRange(p, B.snowIn[0], B.snowIn[1]) * (1 - 0.55 * smoothRange(p, 0.54, 0.62)),
    uSwirl: REDUCED ? 0.3 : 1,
    uPulse: 1 - settleK,
    uRise: smoothRange(p, B.rise[0], B.rise[1]) * (1 - settleK),
    cam: cameraStateAt(p),
    starTop: smoothRange(p, B.starTop[0], B.starTop[1]) * (1 - smoothRange(p, 0.56, 0.62)),
    flare: smoothRange(p, B.flare[0], B.flare[1]),
    // 文字停留窗口内保持 1，方便其他层（近景雪/积雪）跟着收敛亮度
    textSettled: holdK * (1 - smoothRange(p, B.dust[0], B.dust[0] + 0.04)),
    ui: {
      title: 1 - smoothRange(p, B.ui.titleOut[0], B.ui.titleOut[1]),
      caption: windowRange(p, B.ui.caption[0], B.ui.caption[1], B.ui.caption[2], B.ui.caption[3]),
      card: smoothRange(p, B.ui.card[0], B.ui.card[1]),
    },
  };
}

export class ScrollDirector {
  constructor() {
    this.targetP = 0;
    this.p = 0;
    this.locked = false;

    const param = new URLSearchParams(window.location.search).get('p');
    const parsed = param === null ? NaN : parseFloat(param);
    if (!Number.isNaN(parsed)) {
      this.targetP = Math.min(1, Math.max(0, parsed));
      this.p = this.targetP;
      this.locked = true;
    } else {
      ScrollTrigger.create({
        trigger: '#track',
        start: 'top top',
        end: 'bottom bottom',
        scrub: 0.5,
        onUpdate: (self) => {
          this.targetP = self.progress;
        },
      });
    }
  }

  setProgress(v) {
    this.targetP = Math.min(1, Math.max(0, v));
  }

  update(dt) {
    this.p = damp(this.p, this.targetP, this.locked ? 12 : 7, dt);
    if (Math.abs(this.p - this.targetP) < 1e-5) this.p = this.targetP;
    return this.p;
  }
}
