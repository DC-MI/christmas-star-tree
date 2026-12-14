import * as THREE from 'three';
import { damp } from './math.js';

export class Input {
  constructor() {
    this.mx = 0;
    this.my = 0;
    this.rawX = 0;
    this.rawY = 0;
    this.inside = false;
    this.strength = 0;

    this.ndc = new THREE.Vector2();
    this.raycaster = new THREE.Raycaster();
    this.rayOrigin = new THREE.Vector3(0, 0, 100);
    this.rayDir = new THREE.Vector3(0, 0, -1);

    window.addEventListener(
      'pointermove',
      (e) => {
        this.rawX = e.clientX;
        this.rawY = e.clientY;
        this.inside = true;
      },
      { passive: true }
    );
    document.addEventListener('pointerleave', () => {
      this.inside = false;
    });
    window.addEventListener('blur', () => {
      this.inside = false;
    });
  }

  update(camera, dt) {
    const tx = this.inside ? (this.rawX / window.innerWidth) * 2 - 1 : 0;
    const ty = this.inside ? -((this.rawY / window.innerHeight) * 2 - 1) : 0;
    this.mx = damp(this.mx, tx, 3, dt);
    this.my = damp(this.my, ty, 3, dt);
    this.strength = damp(this.strength, this.inside ? 0.95 : 0, 3, dt);

    this.ndc.set(this.mx, this.my);
    this.raycaster.setFromCamera(this.ndc, camera);
    this.rayOrigin.copy(this.raycaster.ray.origin);
    this.rayDir.copy(this.raycaster.ray.direction);
  }
}
