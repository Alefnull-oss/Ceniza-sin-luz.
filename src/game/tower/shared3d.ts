import * as THREE from 'three';

export function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function drawSeedPattern(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  color: string,
  lineWidth: number
): void {
  ctx.strokeStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, r * 2.02, 0, Math.PI * 2);
  ctx.stroke();
}

export function createSeedEmblemTexture(bg = '#1b2030', stroke = '#f2f7ff'): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);
  drawSeedPattern(ctx, size / 2, size / 2, 108, stroke, 9);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Soft radial particle texture so PointsMaterial dust, spores, and sandstorm motes
 * render as organic glowing spheres instead of harsh WebGL square pixels.
 */
export function createSoftCircleTexture(
  innerColor = 'rgba(246, 250, 255, 1)',
  midColor = 'rgba(220, 234, 255, 0.45)',
  outerColor = 'rgba(220, 234, 255, 0)'
): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size / 2);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.38, midColor);
  grad.addColorStop(1, outerColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural almond eye sclera texture for the False Stars (stars that are secretly eyes).
 * Paired with a separate moving iris+pupil mesh so the eyes can swivel and stare at a target.
 */
export function createEyeScleraTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 144;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  // Soft outer starlight glow
  const glow = ctx.createRadialGradient(w / 2, h / 2, 16, w / 2, h / 2, w * 0.48);
  glow.addColorStop(0, 'rgba(240, 246, 255, 0.65)');
  glow.addColorStop(0.5, 'rgba(182, 206, 242, 0.18)');
  glow.addColorStop(1, 'rgba(182, 206, 242, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Almond eye outline
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(22, h / 2);
  ctx.quadraticCurveTo(w / 2, 4, w - 22, h / 2);
  ctx.quadraticCurveTo(w / 2, h - 4, 22, h / 2);
  ctx.closePath();

  const scleraGrad = ctx.createRadialGradient(w / 2, h / 2, 12, w / 2, h / 2, w * 0.42);
  scleraGrad.addColorStop(0, '#fcfdff');
  scleraGrad.addColorStop(0.68, '#d9e0ee');
  scleraGrad.addColorStop(1, '#70788d');
  ctx.fillStyle = scleraGrad;
  ctx.fill();
  ctx.clip();

  // Faint eerie starlight capillaries around corners
  ctx.strokeStyle = 'rgba(110, 74, 86, 0.32)';
  ctx.lineWidth = 1.6;
  const veins = [
    [[24, h / 2], [58, h / 2 - 12], [82, h / 2 - 8]],
    [[24, h / 2 + 2], [62, h / 2 + 16], [88, h / 2 + 12]],
    [[w - 24, h / 2], [w - 58, h / 2 - 11], [w - 84, h / 2 - 7]],
    [[w - 24, h / 2 + 2], [w - 60, h / 2 + 15], [w - 88, h / 2 + 10]],
  ];
  for (const v of veins) {
    ctx.beginPath();
    ctx.moveTo(v[0][0], v[0][1]);
    ctx.quadraticCurveTo(v[1][0], v[1][1], v[2][0], v[2][1]);
    ctx.stroke();
  }

  // Subtle upper eyelid cast shadow for depth
  const lidShadow = ctx.createLinearGradient(0, 10, 0, h * 0.45);
  lidShadow.addColorStop(0, 'rgba(14, 18, 28, 0.58)');
  lidShadow.addColorStop(1, 'rgba(14, 18, 28, 0)');
  ctx.fillStyle = lidShadow;
  ctx.fillRect(0, 0, w, h * 0.48);
  ctx.restore();

  // Thin crisp dark rim
  ctx.strokeStyle = 'rgba(16, 20, 32, 0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(22, h / 2);
  ctx.quadraticCurveTo(w / 2, 4, w - 22, h / 2);
  ctx.quadraticCurveTo(w / 2, h - 4, 22, h / 2);
  ctx.closePath();
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Procedural iris & dark staring pupil texture for the False Stars.
 */
export function createEyePupilTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  // Cold pale silver-blue iris ring
  const irisGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 46);
  irisGrad.addColorStop(0, '#04060c');
  irisGrad.addColorStop(0.54, '#0c1322');
  irisGrad.addColorStop(0.76, '#6f87ad');
  irisGrad.addColorStop(0.92, '#c8daef');
  irisGrad.addColorStop(1, 'rgba(200, 218, 239, 0)');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.fill();

  // Radial striations
  ctx.strokeStyle = 'rgba(220, 235, 255, 0.35)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26);
    ctx.lineTo(cx + Math.cos(a) * 41, cy + Math.sin(a) * 41);
    ctx.stroke();
  }

  // Deep dilated void pupil
  ctx.fillStyle = '#030408';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 19, 22, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cold wet pinpoint catchlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.arc(cx - 10, cy - 11, 5.2, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Combined static eye sprite texture for distant sky false stars (in TowerGateIntroScene)
 * so every star reads as a tiny eerie blinking eye rather than a square pixel.
 */
export function createTinyEyeStarTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 80;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w * 0.48);
  glow.addColorStop(0, 'rgba(246, 250, 255, 0.9)');
  glow.addColorStop(0.45, 'rgba(202, 222, 252, 0.35)');
  glow.addColorStop(1, 'rgba(182, 206, 242, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#f8fbff';
  ctx.beginPath();
  ctx.moveTo(20, h / 2);
  ctx.quadraticCurveTo(w / 2, 10, w - 20, h / 2);
  ctx.quadraticCurveTo(w / 2, h - 10, 20, h / 2);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#070a14';
  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(w / 2 - 3.5, h / 2 - 3.5, 3, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCrackedSilverTexture(): {
  map: THREE.CanvasTexture;
  emissiveMap: THREE.CanvasTexture;
} {
  const size = 512;
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const actx = albedo.getContext('2d')!;

  const grad = actx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#eef3fb');
  grad.addColorStop(0.5, '#a8b4ca');
  grad.addColorStop(1, '#586278');
  actx.fillStyle = grad;
  actx.fillRect(0, 0, size, size);

  for (let i = 0; i < 360; i++) {
    const x = (i * 137) % size;
    const y = (i * 293) % size;
    actx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(20,26,38,0.1)';
    actx.beginPath();
    actx.arc(x, y, 4 + (i % 9), 0, Math.PI * 2);
    actx.fill();
  }

  const emissive = document.createElement('canvas');
  emissive.width = size;
  emissive.height = size;
  const ectx = emissive.getContext('2d')!;
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  const cracks = [
    [[80, 90], [160, 175], [140, 260], [220, 345]],
    [[390, 70], [315, 165], [335, 250], [250, 320]],
    [[180, 40], [240, 145], [225, 225]],
    [[420, 340], [320, 380], [260, 450]],
  ];
  for (const path of cracks) {
    actx.strokeStyle = '#181c26';
    actx.lineWidth = 6;
    actx.beginPath();
    path.forEach(([x, y], idx) => (idx === 0 ? actx.moveTo(x, y) : actx.lineTo(x, y)));
    actx.stroke();

    ectx.strokeStyle = '#f2f7ff';
    ectx.lineWidth = 3.8;
    ectx.beginPath();
    path.forEach(([x, y], idx) => (idx === 0 ? ectx.moveTo(x, y) : ectx.lineTo(x, y)));
    ectx.stroke();
  }

  const map = new THREE.CanvasTexture(albedo);
  map.colorSpace = THREE.SRGBColorSpace;
  const emissiveMap = new THREE.CanvasTexture(emissive);
  emissiveMap.colorSpace = THREE.SRGBColorSpace;
  return { map, emissiveMap };
}
