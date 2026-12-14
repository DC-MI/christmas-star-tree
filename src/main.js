import './style.css';
import '@fontsource/poppins/latin-400.css';
// 艺术字用衬线斜体展示字：中文标题是宋体系，英文配衬线斜体才像贺卡
import '@fontsource/playfair-display/latin-500-italic.css';
import '@fontsource/playfair-display/latin-600-italic.css';
import '@fontsource/poppins/latin-600.css';
import '@fontsource/poppins/latin-900.css';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';

import { App } from './core/App.js';
import { PostFX } from './core/PostFX.js';
import { CameraRig } from './core/CameraRig.js';
import { ScrollDirector, deriveState } from './core/ScrollDirector.js';
import { Input } from './core/Input.js';
import { createSkyDome } from './core/SkyDome.js';
import { createGround } from './core/Ground.js';
import { quality, maxDPR } from './core/context.js';
import { damp } from './core/math.js';
import { nebulaTexture, starFlareTexture, snowflakeTexture, softDotTexture } from './core/textures.js';
import { buildParticleData, buildTextTargets } from './shapes/buildParticleData.js';
import { ParticleField } from './particles/ParticleField.js';
import { Snow } from './particles/Snow.js';
import { Bokeh } from './particles/Bokeh.js';
import { Starfield } from './particles/Starfield.js';
import { Updraft } from './particles/Updraft.js';
import { FestiveElements } from './particles/FestiveElements.js';
import { SnowAccum } from './particles/SnowAccum.js';
import { Overlay } from './ui/Overlay.js';
import { MusicEngine } from './audio/MusicEngine.js';
import { CONFIG } from './config.js';

gsap.registerPlugin(ScrollToPlugin);

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

function applyCopy() {
  for (const el of document.querySelectorAll('[data-copy]')) {
    const value = CONFIG.copy[el.dataset.copy];
    if (value != null) el.textContent = value;
  }
  if (CONFIG.copy.pageTitle) document.title = CONFIG.copy.pageTitle;
}

async function init() {
  applyCopy();
  const app = new App(document.getElementById('scene'));
  const postfx = new PostFX(app.renderer, app.scene, app.camera);
  app.setPostFX(postfx);

  // 渐变天穹替代纯色清屏：银河、极光、地平线余晖与远处林线
  const sky = createSkyDome();
  app.scene.add(sky);

  // 接光的雪地：给树一个落点，是"立体感"的地基
  const ground = createGround();
  app.scene.add(ground);

  const starfield = new Starfield(quality.starCount);
  const snow = new Snow(quality.snowCount);
  const updraft = new Updraft(quality.updraftCount);
  starfield.setPixelRatio(maxDPR());
  snow.setPixelRatio(maxDPR());
  updraft.setPixelRatio(maxDPR());
  app.scene.add(starfield.points, snow.points, updraft.points);

  // 近景虚焦雪挂在相机下，负责画面最前面的景深
  const bokeh = CONFIG.snow.bokeh.enabled ? new Bokeh(quality.bokehCount) : null;
  if (bokeh) {
    bokeh.setPixelRatio(maxDPR());
    app.camera.add(bokeh.points);
  }

  const festive = new FestiveElements();
  festive.setPixelRatio(maxDPR());
  app.scene.add(festive.group);

  const nebulae = [
    { color: [109, 93, 252], pos: [-30, 22, -52], scale: 84, opacity: 0.02 },
    { color: [59, 130, 246], pos: [36, 10, -60], scale: 96, opacity: 0.016 },
    { color: [230, 180, 90], pos: [8, -16, -42], scale: 62, opacity: 0.012 },
  ].map((cfg, i) => {
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: nebulaTexture(...cfg.color),
        transparent: true,
        opacity: cfg.opacity,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: false,
      })
    );
    sprite.position.set(...cfg.pos);
    sprite.scale.setScalar(cfg.scale);
    sprite.renderOrder = 1;
    sprite.userData.spin = 0.006 + i * 0.004;
    app.scene.add(sprite);
    return sprite;
  });

  const flareTex = starFlareTexture();
  const snowTex = snowflakeTexture();
  const makeFlare = (tex) =>
    new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: tex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: false,
        opacity: 0,
      })
    );

  // 树底的光雾：树身的冷光洒进近地空气，底部才不会是一块"黑地 + 亮树"的拼接
  const baseGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: softDotTexture(),
      color: 0x4d8ff0,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      opacity: 0,
    })
  );
  baseGlow.position.set(0, 0.9, 0);
  baseGlow.scale.setScalar(12);
  baseGlow.renderOrder = 2;
  app.scene.add(baseGlow);

  const topStar = makeFlare(flareTex);
  const endFlare = makeFlare(snowTex);
  topStar.position.set(0, CONFIG.topStar.y, 0);
  topStar.scale.setScalar(CONFIG.topStar.baseScale);
  topStar.renderOrder = 4;
  endFlare.position.set(0, 4.55, 0.8);
  endFlare.scale.setScalar(2.6);
  endFlare.renderOrder = 4;
  // 顶星背后的暖金柔光晕层，让星光有纵深而不是单一贴片
  const topStarGlow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: softDotTexture(),
      color: 0xffdf8a,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      opacity: 0,
    })
  );
  topStarGlow.position.set(0, CONFIG.topStar.y, 0);
  topStarGlow.renderOrder = 3;
  app.scene.add(topStar, endFlare, topStarGlow);

  let data = await buildParticleData(quality.particleCount);
  const field = new ParticleField(data, quality);
  field.setPixelRatio(maxDPR());
  app.scene.add(field.points);

  const snowAccum = new SnowAccum(data);
  snowAccum.setPixelRatio(maxDPR());
  app.scene.add(snowAccum.group);
  snow.setTextTopMap(snowAccum.textTopMap, snowAccum.textTopMeta);

  let crystalDrag = 0; // 晶体转角的阻尼跟随值（星尘滞后于晶体）
  const rig = new CameraRig(app.camera);
  const scroll = new ScrollDirector();
  const input = new Input();
  const overlay = new Overlay();
  new MusicEngine();

  // 宽高比跨过竖屏阈值后重建文字布局（单行 ↔ 双行）及关联的字顶高度图/积雪层
  let relayoutTimer = 0;
  let relayoutBusy = false;
  async function relayoutText(twoLine) {
    if (relayoutBusy || twoLine === data.twoLine) return;
    relayoutBusy = true;
    try {
      const targets = await buildTextTargets(quality.particleCount, twoLine);
      data = { ...data, ...targets };
      field.setTextTargets(targets);
      snowAccum.rebuildText(data);
      snow.setTextTopMap(snowAccum.textTopMap, snowAccum.textTopMeta);
    } finally {
      relayoutBusy = false;
    }
  }

  app.onResize(() => {
    const ratio = maxDPR();
    field.setPixelRatio(ratio);
    snow.setPixelRatio(ratio);
    updraft.setPixelRatio(ratio);
    starfield.setPixelRatio(ratio);
    festive.setPixelRatio(ratio);
    snowAccum.setPixelRatio(ratio);
    if (bokeh) bokeh.setPixelRatio(ratio);

    clearTimeout(relayoutTimer);
    relayoutTimer = setTimeout(() => {
      relayoutText(window.innerWidth / window.innerHeight < 0.85);
    }, 300);
  });

  app.onDegrade((level) => postfx.degrade(level));

  app.onFrame((time, dt) => {
    const p = scroll.update(dt);
    const state = deriveState(p);

    input.update(app.camera, dt);
    rig.update(state.cam, input, dt);

    field.update(state, app.camera, time, dt, input);
    snowAccum.update(state, app.camera, time);
    snow.update(state, time, field.material.uniforms.uTextScale.value);
    updraft.update(state, time);
    festive.update(state, time, app.camera);
    starfield.update(time);
    if (bokeh) bokeh.update(state, time);
    for (const neb of nebulae) neb.material.rotation += dt * neb.userData.spin;
    ground.material.uniforms.uTime.value = time;
    // 树散成文字之后地面不再受光：留一个暗底，暖光池随树一起收掉
    ground.material.uniforms.uFade.value = 1 - Math.min(1, Math.max(0, (state.p - 0.5) / 0.1));
    // 文字阶段：字的光落在雪面上，把下半屏的空灰撑起来
    if (ground.material.uniforms.uTextGlow) {
      ground.material.uniforms.uTextGlow.value = state.textSettled;
    }

    // 顶星：慢呼吸明暗 + 摇曳光晕（替代快闪，更沉稳）
    const starBreath = 0.5 + 0.5 * Math.sin(time * 1.1);
    // 光晕收到 3 个单位左右：它原来铺到 5.6，等于半个屏幕的柔光，
    // 会把天空压成一片灰紫，星星的对比度也跟着掉
    topStarGlow.material.opacity = state.starTop * (0.11 + 0.07 * starBreath);
    topStarGlow.scale.setScalar(3.0 + state.starTop * 0.9 + starBreath * 0.5);
    topStar.material.opacity = state.starTop * (0.8 + 0.2 * starBreath);
    topStar.scale.setScalar(
      CONFIG.topStar.baseScale +
        state.starTop * CONFIG.topStar.scaleGain +
        starBreath * CONFIG.topStar.pulse * state.starTop
    );
    topStar.material.rotation = Math.sin(time * 0.3) * 0.12;

    // 终章雪花晶体：慢旋转 + 慢呼吸
    const flareBreath = 0.5 + 0.5 * Math.sin(time * 0.45);
    endFlare.material.opacity = state.flare * (0.78 + 0.22 * flareBreath);
    endFlare.scale.setScalar(2.7 + state.flare * (1.8 + flareBreath * 0.5));
    // 自转 + 一点慢摆动：只有转角有起伏，周围的星尘才会被"搅"出黏滞的滞后感
    const crystalSpin = time * 0.06 + Math.sin(time * 0.31) * 0.34;
    endFlare.material.rotation = crystalSpin;

    // 阻尼跟随器：星尘的转角滞后于晶体，差值就是被拖出来的黏滞感
    crystalDrag = damp(crystalDrag, crystalSpin, 2.0, dt);
    const cu = field.material.uniforms;
    cu.uCrystalSpin.value = crystalDrag * 2.2;
    cu.uCrystalDrag.value = state.flare;
    cu.uCrystalPos.value.set(0, 4.55, 0.8);
    app.camera.updateMatrixWorld();
    cu.uCrystalRight.value.setFromMatrixColumn(app.camera.matrixWorld, 0);
    cu.uCrystalUp.value.setFromMatrixColumn(app.camera.matrixWorld, 1);

    overlay.update(state);

    // 天穹：极光缓慢流动
    if (sky.material.uniforms.uTime) sky.material.uniforms.uTime.value = time;

    // 树底光雾：随树成形亮起，树散成文字后随地面暖光一起收掉
    const baseBreath = 0.5 + 0.5 * Math.sin(time * 0.7);
    baseGlow.material.opacity =
      state.uTree * (0.062 + 0.028 * baseBreath) * (1 - Math.min(1, state.uText * 1.2));
    baseGlow.scale.setScalar(11 + state.uTree * 2.0 + baseBreath * 0.8);

    if (!scroll.locked && gate.isConnected) {
      gate.classList.toggle('hide', Boolean(autoTween) || scroll.p > 0.012);
    }
  });

  const params = new URLSearchParams(window.location.search);
  if (import.meta.env.DEV) {
    window.__app = { scroll, field, app, updraft, festive, snowAccum, snow, autoplay: startAutoPlay, relayoutText };
    window.__gsap = gsap;
  }

  const gate = document.getElementById('gate');
  const gateEnter = document.getElementById('gateEnter');
  let autoTween = null;

  function startAutoPlay() {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const track = document.getElementById('track');
    const maxScroll = track.offsetHeight - window.innerHeight;
    const yFor = (progress) => Math.round(maxScroll * progress);

    const segments = CONFIG.enter.timeline;
    const endProgress =
      [...segments].reverse().find((seg) => seg.to != null)?.to ?? 0.8;

    function interrupt() {
      if (autoTween) autoTween.kill();
      autoTween = null;
      detach();
    }
    function detach() {
      window.removeEventListener('wheel', interrupt);
      window.removeEventListener('touchstart', interrupt);
      window.removeEventListener('keydown', interrupt);
    }

    const tl = gsap.timeline({
      onComplete: () => {
        autoTween = null;
        detach();
      },
    });
    if (reduced) {
      tl.to(window, {
        scrollTo: { y: yFor(endProgress) },
        duration: CONFIG.enter.reducedDuration,
        ease: 'power1.inOut',
      });
    } else {
      for (const seg of segments) {
        if (seg.hold) tl.to({}, { duration: seg.hold });
        else
          tl.to(window, {
            scrollTo: { y: yFor(seg.to) },
            duration: seg.duration,
            ease: 'power1.inOut',
          });
      }
    }
    autoTween = tl;
    if (import.meta.env.DEV) window.__app.getAutoTween = () => autoTween;
    window.addEventListener('wheel', interrupt, { passive: true });
    window.addEventListener('touchstart', interrupt, { passive: true });
    window.addEventListener('keydown', interrupt);
  }

  if (scroll.locked || params.has('debug')) {
    document.documentElement.classList.remove('gated');
    gate.remove();
  } else {
    gateEnter.addEventListener('click', () => {
      gate.classList.add('hide');
      document.documentElement.classList.remove('gated');
      startAutoPlay();
    });
  }

  if (import.meta.env.DEV && params.has('debug')) {
    const panel = document.createElement('div');
    panel.className = 'debug-panel';
    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '1';
    slider.step = '0.001';
    slider.value = String(scroll.p);
    slider.addEventListener('input', () => scroll.setProgress(parseFloat(slider.value)));
    const label = document.createElement('span');
    label.textContent = 'fps --';
    panel.append(slider, label);
    document.body.append(panel);

    let acc = 0;
    let frames = 0;
    app.onFrame((t, dt) => {
      acc += dt;
      frames++;
      if (acc >= 0.5) {
        label.textContent = `fps ${Math.round(frames / acc)}`;
        acc = 0;
        frames = 0;
      }
    });
  }

  app.start();
  requestAnimationFrame(() => requestAnimationFrame(() => overlay.hideLoader()));
}

init().catch((err) => {
  console.error(err);
  const loader = document.getElementById('loader');
  if (loader) loader.innerHTML = '<p>星光没能点亮，请打开控制台查看错误信息</p>';
});
