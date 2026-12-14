import * as THREE from 'three';
import vertexShader from './shaders/particle.vert.glsl?raw';
import fragmentShader from './shaders/particle.frag.glsl?raw';

export class ParticleField {
  constructor(data, quality) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(data.cloud, 3));
    geometry.setAttribute('aTree', new THREE.BufferAttribute(data.tree, 3));
    geometry.setAttribute('aText', new THREE.BufferAttribute(data.text, 3));
    geometry.setAttribute('aDust', new THREE.BufferAttribute(data.dust, 3));
    geometry.setAttribute('aColor', new THREE.BufferAttribute(data.color, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(data.size, 1));
    geometry.setAttribute('aDelay', new THREE.BufferAttribute(data.delay, 1));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(data.seed, 1));
    geometry.setAttribute('aGlow', new THREE.BufferAttribute(data.glow, 1));
    geometry.setAttribute('aShape', new THREE.BufferAttribute(data.shape, 1));

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTree: { value: 0 },
        uText: { value: 0 },
        uDust: { value: 0 },
        uTime: { value: 0 },
        uDustTime: { value: 0 },
        uSwirl: { value: 1 },
        uPulse: { value: 1 },
        uPixelRatio: { value: 1 },
        uSize: { value: quality.pointSize },
        uTextScale: { value: 1 },
        uTextCenterY: { value: data.textCenterY },
        uMouseStrength: { value: 0 },
        uMouseRadius: { value: 2.3 },
        uMouseOrigin: { value: new THREE.Vector3(0, 0, 100) },
        uMouseDir: { value: new THREE.Vector3(0, 0, -1) },
        uCrystalPos: { value: new THREE.Vector3(0, 4.55, 0.8) },
        uCrystalRight: { value: new THREE.Vector3(1, 0, 0) },
        uCrystalUp: { value: new THREE.Vector3(0, 1, 0) },
        uCrystalSpin: { value: 0 },
        uCrystalDrag: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(geometry, material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 2;
    this.material = material;
    this.data = data;
    this.textCenter = new THREE.Vector3(0, data.textCenterY, 0);
  }

  setPixelRatio(ratio) {
    this.material.uniforms.uPixelRatio.value = ratio;
  }

  // 横竖屏切换后替换文字/星尘目标（见 buildTextTargets）
  setTextTargets(targets) {
    const geometry = this.points.geometry;
    geometry.setAttribute('aText', new THREE.BufferAttribute(targets.text, 3));
    geometry.setAttribute('aDust', new THREE.BufferAttribute(targets.dust, 3));
    this.material.uniforms.uTextCenterY.value = targets.textCenterY;
    Object.assign(this.data, targets);
    this.textCenter.set(0, targets.textCenterY, 0);
  }

  update(state, camera, time, dt, input) {
    const u = this.material.uniforms;
    u.uTime.value = time;
    u.uTree.value = state.uTree;
    u.uText.value = state.uText;
    u.uDust.value = state.uDust;
    u.uSwirl.value = state.uSwirl;
    u.uPulse.value = state.uPulse;
    if (state.uDust > 0) u.uDustTime.value += dt;

    const dist = camera.position.distanceTo(this.textCenter);
    const viewH = 2 * dist * Math.tan((camera.fov * Math.PI) / 360);
    const viewW = viewH * camera.aspect;
    u.uTextScale.value = Math.min(
      (viewW * 0.84) / this.data.textWidth,
      (viewH * 0.52) / this.data.textHeight
    );

    u.uMouseOrigin.value.copy(input.rayOrigin);
    u.uMouseDir.value.copy(input.rayDir);
    u.uMouseStrength.value = input.strength;
  }
}
