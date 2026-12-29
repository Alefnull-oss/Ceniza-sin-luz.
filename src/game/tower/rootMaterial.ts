import * as THREE from 'three';

/**
 * Shared "white root" material for La Atalaya's 3D scenes (Act 1.5).
 * Ivory cordyceps tissue with subtle darker ring bands along the tube and a
 * faint cold inner glow — the same roots the player sees pressing the lancet
 * windows of the spire in 2D.
 */

export function createRootRingTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d9d3c6';
  ctx.fillRect(0, 0, 32, 256);
  for (let y = 0; y < 256; y += 26) {
    ctx.fillStyle = 'rgba(120, 112, 104, 0.35)';
    ctx.fillRect(0, y, 32, 5);
    ctx.fillStyle = 'rgba(255, 252, 246, 0.25)';
    ctx.fillRect(0, y + 5, 32, 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  return tex;
}

/** Creates the shared root material; pushes its texture into `disposables`. */
export function createRootMaterial(disposables: Array<{ dispose: () => void }>): THREE.MeshStandardMaterial {
  const tex = createRootRingTexture();
  disposables.push(tex);
  return new THREE.MeshStandardMaterial({
    color: '#e2dccf',
    map: tex,
    emissive: '#c9d6f0',
    emissiveIntensity: 0.22,
    roughness: 0.92,
    metalness: 0.0,
  });
}

/** A root/tentacle that tapers toward its tip, built from short tube segments. */
export function createTaperedRoot(
  curve: THREE.CatmullRomCurve3,
  material: THREE.Material,
  r0: number,
  r1: number,
  segments = 6,
  disposables?: Array<{ dispose: () => void }>
): THREE.Group {
  const g = new THREE.Group();
  for (let s = 0; s < segments; s++) {
    const u0 = s / segments;
    const u1 = (s + 1) / segments;
    const pts: THREE.Vector3[] = [];
    const n = 5;
    for (let k = 0; k <= n; k++) pts.push(curve.getPoint(u0 + ((u1 - u0) * k) / n));
    const sub = new THREE.CatmullRomCurve3(pts);
    const r = r0 + (r1 - r0) * ((s + 0.5) / segments);
    const geo = new THREE.TubeGeometry(sub, 8, r, 9, false);
    if (disposables) disposables.push(geo);
    g.add(new THREE.Mesh(geo, material));
  }
  return g;
}
