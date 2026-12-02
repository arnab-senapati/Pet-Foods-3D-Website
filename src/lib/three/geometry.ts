import * as THREE from 'three';
import { BH, SHAPE } from '@/data/recipes';
import { clamp } from '@/lib/easing';

export interface PackGeometries {
  front: THREE.PlaneGeometry;
  back: THREE.PlaneGeometry;
  shadow: THREE.PlaneGeometry;
}

export function createPackGeometries(): PackGeometries {
  const front = new THREE.PlaneGeometry(1, BH, 30, 64);
  const back = new THREE.PlaneGeometry(1, BH, 30, 64);

  const applyPuff = (geo: THREE.PlaneGeometry, sign: 1 | -1) => {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      const ex = Math.abs(2 * u - 1);
      const top = 1 - v;
      const bottom = v;

      let z: number;
      if (top <= SHAPE.crTop || bottom <= SHAPE.crBot) {
        z = 0.006 + 0.006 * Math.abs(Math.sin(u * Math.PI * 34));
      } else {
        const ev = Math.min(top - SHAPE.crTop, bottom - SHAPE.crBot);
        const across = Math.pow(Math.max(0, 1 - Math.pow(ex, 2.6)), 0.62);
        const along = Math.pow(clamp(ev / 0.11, 0, 1), 0.7);
        z =
          0.012 +
          SHAPE.puff * across * along +
          0.004 * Math.sin(23 * u + 31 * v) * across;
      }

      pos.setZ(i, sign * z);
    }
    pos.needsUpdate = true;
  };

  applyPuff(front, 1);
  applyPuff(back, -1);

  // Mirror UVs horizontally on the back surface after computing z
  const backUv = back.attributes.uv;
  for (let i = 0; i < backUv.count; i++) {
    backUv.setX(i, 1 - backUv.getX(i));
  }
  backUv.needsUpdate = true;

  // Reverse triangle winding on back geometry so normals face outward (-Z)
  const index = back.getIndex();
  if (index) {
    for (let i = 0; i < index.count; i += 3) {
      const b = index.getX(i + 1);
      const c = index.getX(i + 2);
      index.setX(i + 1, c);
      index.setX(i + 2, b);
    }
    index.needsUpdate = true;
  }

  front.computeVertexNormals();
  back.computeVertexNormals();

  const shadow = new THREE.PlaneGeometry(1.25, 1.04 * BH);

  return { front, back, shadow };
}
