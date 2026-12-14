import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { quality, maxDPR } from './context.js';
import { GradePass } from './GradePass.js';

export class PostFX {
  constructor(renderer, scene, camera) {
    const size = new THREE.Vector2(window.innerWidth, window.innerHeight);
    this.composer = new EffectComposer(renderer);
    this.composer.setPixelRatio(maxDPR() * quality.composerScale);

    this.bloom = new UnrealBloomPass(
      size,
      quality.bloomStrength,
      quality.bloomRadius,
      quality.bloomThreshold
    );
    this.bloom.enabled = quality.bloom;

    this.grade = new GradePass();

    this.composer.addPass(new RenderPass(scene, camera));
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.composer.addPass(this.grade);
  }

  setSize(w, h) {
    this.composer.setSize(w, h);
    this.bloom.setSize(w, h);
    this.grade.setSize(w, h);
  }

  render(time) {
    this.composer.render(time);
  }

  // 分档降级：第 1 档关泛光，第 2 档再降渲染分辨率。
  // 保留画面结构，只丢掉光泽与像素密度
  degrade(level = 1) {
    if (level <= 1) {
      this.bloom.enabled = false;
      return;
    }
    this.composer.setPixelRatio(Math.min(maxDPR(), 1.25) * quality.composerScale);
    this.setSize(window.innerWidth, window.innerHeight);
  }
}
