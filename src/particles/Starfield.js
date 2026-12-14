import * as THREE from 'three';
import vertexShader from './shaders/starfield.vert.glsl?raw';
import fragmentShader from './shaders/starfield.frag.glsl?raw';
import { mulberry32 } from '../core/math.js';

export class Starfield {
  constructor(count) {
    const rand = mulberry32(777001);
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const seeds = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = 55 + rand() * 40;
      positions[i * 3] = Math.sin(phi) * Math.cos(a) * r;
      positions[i * 3 + 1] = Math.cos(phi) * r * 0.7 + 8;
      positions[i * 3 + 2] = Math.sin(phi) * Math.sin(a) * r;

      const warm = rand() < 0.12;
      colors[i * 3] = warm ? 1.0 : 0.72 + rand() * 0.2;
      colors[i * 3 + 1] = warm ? 0.88 : 0.82 + rand() * 0.15;
      colors[i * 3 + 2] = warm ? 0.7 : 1.0;

      sizes[i] = 0.8 + rand() * 1.4;
      seeds[i] = rand();
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(geometry, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 0;
  }

  setPixelRatio(ratio) {
    this.material.uniforms.uPixelRatio.value = ratio;
  }

  update(time) {
    this.material.uniforms.uTime.value = time;
  }
}
