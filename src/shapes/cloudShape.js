export function buildCloudTargets(count, rand) {
  const positions = new Float32Array(count * 3);

  const clumps = [];
  for (let c = 0; c < 5; c++) {
    const a = rand() * Math.PI * 2;
    const r = 9 + rand() * 14;
    clumps.push({
      x: Math.cos(a) * r,
      y: 4 + rand() * 10,
      z: Math.sin(a) * r,
      s: 2.2 + rand() * 3.2,
    });
  }

  for (let i = 0; i < count; i++) {
    let x, y, z;
    if (rand() < 0.55) {
      const a = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);
      const r = 12 + rand() * 14;
      x = Math.sin(phi) * Math.cos(a) * r;
      y = 5.5 + Math.cos(phi) * r * 0.55;
      z = Math.sin(phi) * Math.sin(a) * r;
    } else {
      const clump = clumps[(rand() * clumps.length) | 0];
      x = clump.x + gauss(rand) * clump.s;
      y = clump.y + gauss(rand) * clump.s;
      z = clump.z + gauss(rand) * clump.s;
    }

    const dist = Math.hypot(x, y - 6, z);
    if (dist > 28) {
      const k = 28 / dist;
      x *= k;
      y = (y - 6) * k + 6;
      z *= k;
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
  }

  return { positions };
}

function gauss(rand) {
  let u = 0;
  let v = 0;
  while (u === 0) u = rand();
  while (v === 0) v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) * 0.6;
}
