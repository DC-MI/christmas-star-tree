import * as THREE from 'three';

function canvasTexture(size, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  draw(ctx, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function softDotTexture() {
  return canvasTexture(64, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.6)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  });
}

export function starFlareTexture() {
  return canvasTexture(512, (ctx, s) => {
    const cx = s / 2;
    const cy = s / 2;

    const halo = ctx.createRadialGradient(cx, cy, s * 0.02, cx, cy, s * 0.36);
    halo.addColorStop(0, 'rgba(255,232,150,0.55)');
    halo.addColorStop(0.22, 'rgba(255,212,94,0.2)');
    halo.addColorStop(0.55, 'rgba(255,196,60,0.06)');
    halo.addColorStop(1, 'rgba(255,186,46,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, s, s);

    const ray = (angle, len, width, alpha) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      const g = ctx.createLinearGradient(0, 0, len, 0);
      g.addColorStop(0, `rgba(255,230,130,${alpha})`);
      g.addColorStop(0.28, `rgba(255,210,80,${alpha * 0.42})`);
      g.addColorStop(1, 'rgba(255,198,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, -width / 2);
      ctx.lineTo(len, 0);
      ctx.lineTo(0, width / 2);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    for (let k = 0; k < 4; k++) ray((k * Math.PI) / 2, s * 0.48, s * 0.012, 0.7);
    for (let k = 0; k < 4; k++) ray(Math.PI / 4 + (k * Math.PI) / 2, s * 0.3, s * 0.007, 0.3);

    const R = s * 0.168;
    const r = R * 0.42;
    const starPath = (outer, inner) => {
      ctx.beginPath();
      for (let k = 0; k < 10; k++) {
        const rad = k % 2 === 0 ? outer : inner;
        const a = -Math.PI / 2 + (k * Math.PI) / 5;
        const x = cx + Math.cos(a) * rad;
        const y = cy + Math.sin(a) * rad;
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    };

    ctx.save();
    ctx.filter = `blur(${Math.round(s * 0.016)}px)`;
    starPath(R * 1.06, r * 1.06);
    ctx.fillStyle = 'rgba(255,204,80,0.5)';
    ctx.fill();
    ctx.restore();

    starPath(R, r);
    const sg = ctx.createRadialGradient(cx, cy, 0, cx, cy, R);
    sg.addColorStop(0, 'rgba(255,251,232,1)');
    sg.addColorStop(0.32, 'rgba(255,238,158,1)');
    sg.addColorStop(0.68, 'rgba(255,216,96,0.97)');
    sg.addColorStop(1, 'rgba(255,200,60,0.88)');
    ctx.fillStyle = sg;
    ctx.fill();

    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 0.62);
    core.addColorStop(0, 'rgba(255,255,244,0.95)');
    core.addColorStop(0.4, 'rgba(255,244,190,0.4)');
    core.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, s, s);
  });
}

// 终章中央的发光雪花晶体（六重对称冰晶，柔光羽化 + 锐利主干两层）
export function snowflakeTexture() {
  return canvasTexture(512, (ctx, s) => {
    const cx = s / 2;
    const cy = s / 2;

    const halo = ctx.createRadialGradient(cx, cy, s * 0.03, cx, cy, s * 0.44);
    halo.addColorStop(0, 'rgba(214,238,255,0.45)');
    halo.addColorStop(0.3, 'rgba(178,216,250,0.14)');
    halo.addColorStop(1, 'rgba(150,200,245,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, s, s);

    const arm = (blur) => {
      ctx.save();
      if (blur) ctx.filter = `blur(${Math.round(s * 0.014)}px)`;
      ctx.translate(cx, cy);
      ctx.lineCap = 'round';
      for (let k = 0; k < 6; k++) {
        ctx.save();
        ctx.rotate((k * Math.PI) / 3);
        ctx.strokeStyle = blur ? 'rgba(224,244,255,0.5)' : 'rgba(240,250,255,0.95)';
        ctx.lineWidth = s * (blur ? 0.016 : 0.009);
        ctx.beginPath();
        ctx.moveTo(0, s * 0.07);
        ctx.lineTo(0, s * 0.4);
        ctx.stroke();
        const branch = (r, len, w, alpha) => {
          ctx.lineWidth = w;
          ctx.strokeStyle = blur
            ? `rgba(214,238,255,${alpha * 0.6})`
            : `rgba(230,246,255,${alpha})`;
          for (const dir of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(0, r);
            ctx.lineTo(dir * len, r + len * 0.85);
            ctx.stroke();
          }
        };
        branch(s * 0.13, s * 0.075, s * (blur ? 0.014 : 0.007), 0.85);
        branch(s * 0.21, s * 0.06, s * (blur ? 0.012 : 0.006), 0.8);
        branch(s * 0.29, s * 0.045, s * (blur ? 0.01 : 0.005), 0.75);
        branch(s * 0.35, s * 0.03, s * (blur ? 0.009 : 0.0045), 0.7);
        ctx.restore();
      }
      ctx.restore();
    };

    arm(true);
    arm(false);

    const hex = (rad) => {
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        const x = cx + Math.cos(a) * rad;
        const y = cy + Math.sin(a) * rad;
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
    };
    ctx.save();
    ctx.filter = `blur(${Math.round(s * 0.01)}px)`;
    hex(s * 0.075);
    ctx.fillStyle = 'rgba(226,246,255,0.75)';
    ctx.fill();
    ctx.restore();
    hex(s * 0.05);
    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, s * 0.05);
    core.addColorStop(0, 'rgba(255,255,255,1)');
    core.addColorStop(1, 'rgba(214,238,255,0.9)');
    ctx.fillStyle = core;
    ctx.fill();
  });
}

export function nebulaTexture(r, g, b) {
  return canvasTexture(256, (ctx, s) => {
    const cx = s / 2;
    const base = ctx.createRadialGradient(cx, cx, 0, cx, cx, s / 2);
    base.addColorStop(0, `rgba(${r},${g},${b},0.55)`);
    base.addColorStop(0.45, `rgba(${r},${g},${b},0.18)`);
    base.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, s, s);

    let seed = r * 7 + g * 13 + b * 29;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < 14; i++) {
      const x = rand() * s;
      const y = rand() * s;
      const rad = (0.06 + rand() * 0.16) * s;
      const a = 0.04 + rand() * 0.07;
      const blot = ctx.createRadialGradient(x, y, 0, x, y, rad);
      blot.addColorStop(0, `rgba(${r},${g},${b},${a})`);
      blot.addColorStop(1, `rgba(${r},${g},${b},0)`);
      ctx.fillStyle = blot;
      ctx.fillRect(0, 0, s, s);
    }
  });
}
