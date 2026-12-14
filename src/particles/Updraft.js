import * as THREE from 'three';
import vertexShader from './shaders/updraft.vert.glsl?raw';
import fragmentShader from './shaders/updraft.frag.glsl?raw';
import { mulberry32 } from '../core/math.js';
import { TREE } from '../shapes/treeShape.js';

export class Updraft {
  constructor(count) {
    const rand = mulberry32(4417);
    const strand = new Float32Array(count);
    const offset = new Float32Array(count);
    const speed = new Float32Array(count);
    const jitter = new Float32Array(count);
    const seed = new Float32Array(count);
    const scale = new Float32Array(count);
    const positions = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      strand[i] = rand() < 0.5 ? 0 : 1;
      offset[i] = rand();
      speed[i] = 0.13 * (0.9 + rand() * 0.2);
      jitter[i] = rand();
      seed[i] = rand();
      scale[i] = 0.6 + rand() * 0.8;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aStrand', new THREE.BufferAttribute(strand, 1));
    geometry.setAttribute('aOffset', new THREE.BufferAttribute(offset, 1));
    geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
    geometry.setAttribute('aJitter', new THREE.BufferAttribute(jitter, 1));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
    geometry.setAttribute('aScale', new THREE.BufferAttribute(scale, 1));

    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
        uOpacity: { value: 0 },
        uSize: { value: 0.22 },
        uHeight: { value: TREE.height },
        uRadius: { value: TREE.radius },
        uYBase: { value: TREE.yBase },
        uTurns: { value: 2.4 },
        uGrowth: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 2;
  }

  setPixelRatio(ratio) {
    this.material.uniforms.uPixelRatio.value = ratio;
  }

  update(state, time) {
    this.material.uniforms.uTime.value = time;
    this.material.uniforms.uOpacity.value = state.uRise;
    this.material.uniforms.uGrowth.value = state.uTree;
  }
}
