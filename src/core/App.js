import * as THREE from 'three';
import { maxDPR, quality } from './context.js';

export class App {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(maxDPR());
    // updateStyle = false：尺寸交给 CSS（#scene 已是 inset:0 / 100%），
    // 避免 setSize 写入内联 px 后在某些视口下露出画布边缘
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    // 移动端叠加混合更易过曝：整体曝光略降
    this.renderer.toneMappingExposure = quality.isMobile ? 0.92 : 1.02;
    this.renderer.setClearColor(0x02040a, 1);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      45,
      window.innerWidth / window.innerHeight,
      0.1,
      320
    );
    this.camera.position.set(-5.5, 10.5, 15);
    // 近景虚焦雪挂在相机下，需要相机进入场景图
    this.scene.add(this.camera);

    this.startTime = performance.now();
    this.lastTime = this.startTime;
    this.updaters = [];
    this.resizeCallbacks = [];
    this.postfx = null;
    this.degradeCallback = null;

    this.perfFrames = 0;
    this.perfTime = 0;
    this.perfBadWindows = 0;
    this.degradeLevel = 0;
    this.paused = false;

    window.addEventListener('resize', () => this.resize());

    // 切到后台时彻底停帧，避免空转耗电；回到前台重新校准 dt
    document.addEventListener('visibilitychange', () => {
      this.paused = document.hidden;
      this.lastTime = performance.now();
    });
  }

  setPostFX(postfx) {
    this.postfx = postfx;
    postfx.setSize(window.innerWidth, window.innerHeight);
  }

  onFrame(fn) {
    this.updaters.push(fn);
  }

  onResize(fn) {
    this.resizeCallbacks.push(fn);
  }

  onDegrade(fn) {
    this.degradeCallback = fn;
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(maxDPR());
    this.renderer.setSize(w, h, false);
    if (this.postfx) this.postfx.setSize(w, h);
    for (const cb of this.resizeCallbacks) cb(w, h);
  }

  start() {
    const loop = () => {
      requestAnimationFrame(loop);
      const now = performance.now();
      if (this.paused) {
        this.lastTime = now;
        return;
      }
      const dt = Math.min((now - this.lastTime) / 1000, 0.05);
      this.lastTime = now;
      const time = (now - this.startTime) / 1000;
      for (const fn of this.updaters) fn(time, dt);
      if (this.postfx) this.postfx.render(dt);
      else this.renderer.render(this.scene, this.camera);
      this.trackPerf(dt);
    };
    loop();
  }

  // 分档降级：先关泛光，再降渲染分辨率。连续两个 2 秒窗口掉到 45fps 以下才降一档
  trackPerf(dt) {
    if (this.degradeLevel >= 2) return;
    this.perfFrames++;
    this.perfTime += dt;
    if (this.perfTime < 2) return;
    const avg = this.perfTime / this.perfFrames;
    this.perfFrames = 0;
    this.perfTime = 0;
    if (avg > 0.022) {
      this.perfBadWindows++;
      if (this.perfBadWindows >= 2) {
        this.perfBadWindows = 0;
        this.degradeLevel++;
        if (this.degradeCallback) this.degradeCallback(this.degradeLevel);
      }
    } else {
      this.perfBadWindows = 0;
    }
  }
}
