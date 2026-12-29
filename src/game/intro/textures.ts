import { createNoise2D } from 'simplex-noise';
import * as THREE from 'three';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface IntroTextureSet {
  sandAlbedo: THREE.CanvasTexture;
  sandBump: THREE.CanvasTexture;
  sandRoughness: THREE.CanvasTexture;
  cloakAlbedo: THREE.CanvasTexture;
  cloakBump: THREE.CanvasTexture;
  stoneAlbedo: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  ashSprite: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  footprintSprite: THREE.CanvasTexture;
  eyeStarSprite: THREE.CanvasTexture;
  skyBackdrop: THREE.CanvasTexture;
  dispose: () => void;
}

export function createIntroTextures(maxAnisotropy: number): IntroTextureSet {
  const rand = mulberry32(9021);
  const noise2D = createNoise2D(rand);
  const created: THREE.CanvasTexture[] = [];

  const register = (
    canvas: HTMLCanvasElement,
    color: boolean,
    repeatX = 1,
    repeatY = 1
  ): THREE.CanvasTexture => {
    const tex = new THREE.CanvasTexture(canvas);
    if (color) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
    if (repeatX > 1 || repeatY > 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    tex.needsUpdate = true;
    created.push(tex);
    return tex;
  };

  // 1. Pale moonlit ash desert sand (NOT pitch black): silver-taupe ash dust & cool slate ripples
  //    so sculpted dunes, golden city bounce light, and deep footprints read vividly.
  const sandSize = 512;
  const sandAlbC = document.createElement('canvas');
  sandAlbC.width = sandSize;
  sandAlbC.height = sandSize;
  const sCtx = sandAlbC.getContext('2d')!;

  const sandBumpC = document.createElement('canvas');
  sandBumpC.width = sandSize;
  sandBumpC.height = sandSize;
  const sbCtx = sandBumpC.getContext('2d')!;

  const sandRoughC = document.createElement('canvas');
  sandRoughC.width = sandSize;
  sandRoughC.height = sandSize;
  const srCtx = sandRoughC.getContext('2d')!;

  const albImg = sCtx.createImageData(sandSize, sandSize);
  const bumpImg = sbCtx.createImageData(sandSize, sandSize);
  const roughImg = srCtx.createImageData(sandSize, sandSize);

  for (let y = 0; y < sandSize; y++) {
    for (let x = 0; x < sandSize; x++) {
      const u = x / sandSize;
      const v = y / sandSize;
      // Seamless periodic wind-blown ripple waves warped by gentle noise
      const warp =
        Math.sin(u * Math.PI * 2 + v * Math.PI * 2) * 0.42 +
        noise2D(Math.cos(u * Math.PI * 2) * 1.45, Math.sin(v * Math.PI * 2) * 1.45) * 0.48;
      const ripple = 0.5 + 0.5 * Math.sin((v * 20 + warp * 0.85) * Math.PI * 2);
      const sharpCrest = Math.pow(ripple, 1.45);
      const fineNoise = noise2D(u * 14, v * 14) * 0.5 + 0.5;
      const grain = (rand() - 0.5) * 0.22;
      const mica = rand() > 0.992 ? 0.45 : 0; // faint volcanic quartz/ash sparkle

      const idx = (y * sandSize + x) * 4;
      // Elegant muted volcanic-ash sand: warm pale bone-taupe crests over cool slate-charcoal troughs
      const base = 72 + sharpCrest * 56 + fineNoise * 16 + grain * 20 + mica * 85;
      albImg.data[idx] = Math.max(0, Math.min(255, base * 1.02 + sharpCrest * 8));
      albImg.data[idx + 1] = Math.max(0, Math.min(255, base * 0.98 + sharpCrest * 4));
      albImg.data[idx + 2] = Math.max(0, Math.min(255, base * 0.92 + (1 - sharpCrest) * 16));
      albImg.data[idx + 3] = 255;

      const bVal = Math.max(0, Math.min(255, Math.round(sharpCrest * 225 + grain * 42 + 16)));
      bumpImg.data[idx] = bVal;
      bumpImg.data[idx + 1] = bVal;
      bumpImg.data[idx + 2] = bVal;
      bumpImg.data[idx + 3] = 255;

      // Soft matte volcanic ash in troughs, gently shimmering silica crests
      const rVal = Math.max(105, Math.min(250, Math.round(238 - sharpCrest * 46 - mica * 110)));
      roughImg.data[idx] = rVal;
      roughImg.data[idx + 1] = rVal;
      roughImg.data[idx + 2] = rVal;
      roughImg.data[idx + 3] = 255;
    }
  }
  sCtx.putImageData(albImg, 0, 0);
  sbCtx.putImageData(bumpImg, 0, 0);
  srCtx.putImageData(roughImg, 0, 0);

  const sandAlbedo = register(sandAlbC, true, 16, 18);
  const sandBump = register(sandBumpC, false, 16, 18);
  const sandRoughness = register(sandRoughC, false, 16, 18);

  // 2. Woven crimson cloak fabric texture with fine herringbone weave & ash weathering at bottom
  const cloakC = document.createElement('canvas');
  cloakC.width = 256;
  cloakC.height = 256;
  const cCtx = cloakC.getContext('2d')!;
  const cg = cCtx.createLinearGradient(0, 0, 0, 256);
  cg.addColorStop(0, '#cf3644');
  cg.addColorStop(0.54, '#921a26');
  cg.addColorStop(0.82, '#5a111a');
  cg.addColorStop(1, '#36161b');
  cCtx.fillStyle = cg;
  cCtx.fillRect(0, 0, 256, 256);

  const cloakBC = document.createElement('canvas');
  cloakBC.width = 256;
  cloakBC.height = 256;
  const cbCtx = cloakBC.getContext('2d')!;
  cbCtx.fillStyle = '#808080';
  cbCtx.fillRect(0, 0, 256, 256);

  // Fine woven cross-threads
  for (let y = 0; y < 256; y += 3) {
    cCtx.fillStyle = y % 6 === 0 ? 'rgba(255,150,150,0.035)' : 'rgba(18,6,10,0.06)';
    cCtx.fillRect(0, y, 256, 1);
    cbCtx.fillStyle = y % 6 === 0 ? '#9e9e9e' : '#646464';
    cbCtx.fillRect(0, y, 256, 1);
  }
  for (let x = 0; x < 256; x += 3) {
    cCtx.fillStyle = x % 6 === 0 ? 'rgba(255,150,150,0.03)' : 'rgba(18,6,10,0.05)';
    cCtx.fillRect(x, 0, 1, 256);
    cbCtx.fillStyle = x % 6 === 0 ? '#9a9a9a' : '#686868';
    cbCtx.fillRect(x, 0, 1, 256);
  }
  for (let i = 0; i < 720; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    cCtx.fillStyle = y > 186 ? 'rgba(146,138,132,0.22)' : 'rgba(244,120,120,0.05)';
    cCtx.fillRect(x, y, 1 + rand() * 2.5, 4 + rand() * 14);
  }
  const cloakAlbedo = register(cloakC, true);
  const cloakBump = register(cloakBC, false);

  // 3. Carved gothic insect-carapace masonry stone with vertical ribs & ash mortar
  const stoneC = document.createElement('canvas');
  stoneC.width = 256;
  stoneC.height = 256;
  const stCtx = stoneC.getContext('2d')!;
  stCtx.fillStyle = '#1d2130';
  stCtx.fillRect(0, 0, 256, 256);

  const stoneBC = document.createElement('canvas');
  stoneBC.width = 256;
  stoneBC.height = 256;
  const stbCtx = stoneBC.getContext('2d')!;
  stbCtx.fillStyle = '#606060';
  stbCtx.fillRect(0, 0, 256, 256);

  for (let row = 0; row < 16; row++) {
    const y = row * 16;
    stCtx.fillStyle = row % 2 === 0 ? 'rgba(16,18,28,0.28)' : 'rgba(42,48,68,0.22)';
    stCtx.fillRect(0, y, 256, 15);
    stCtx.strokeStyle = 'rgba(7,8,14,0.82)';
    stCtx.lineWidth = 1.6;
    stCtx.beginPath();
    stCtx.moveTo(0, y);
    stCtx.lineTo(256, y);
    stCtx.stroke();

    // Vertical masonry ashlar joints staggered per row
    const stagger = (row % 2) * 16;
    for (let x = stagger; x < 256; x += 32) {
      stCtx.beginPath();
      stCtx.moveTo(x, y);
      stCtx.lineTo(x, y + 16);
      stCtx.stroke();
    }

    stbCtx.strokeStyle = '#1a1a1a';
    stbCtx.lineWidth = 2.2;
    stbCtx.beginPath();
    stbCtx.moveTo(0, y);
    stbCtx.lineTo(256, y);
    stbCtx.stroke();

    // Pale moonlit limestone-ash highlight rim along course edges
    stCtx.strokeStyle = 'rgba(196,208,228,0.16)';
    stCtx.beginPath();
    stCtx.moveTo(0, y + 2);
    stCtx.lineTo(256, y + 2);
    stCtx.stroke();
  }
  // Ornate gothic vertical fluted stone ribs
  for (let rx = 0; rx < 256; rx += 64) {
    stCtx.fillStyle = 'rgba(180,192,216,0.09)';
    stCtx.fillRect(rx, 0, 5, 256);
    stbCtx.fillStyle = '#c0c0c0';
    stbCtx.fillRect(rx, 0, 5, 256);
  }
  const stoneAlbedo = register(stoneC, true, 2, 4);
  const stoneBump = register(stoneBC, false, 2, 4);

  // 4. Soft drifting ash mote sprite
  const ashC = document.createElement('canvas');
  ashC.width = 64;
  ashC.height = 64;
  const aCtx = ashC.getContext('2d')!;
  const ag = aCtx.createRadialGradient(32, 32, 1, 32, 32, 28);
  ag.addColorStop(0, 'rgba(244,238,226,0.95)');
  ag.addColorStop(0.45, 'rgba(210,206,200,0.42)');
  ag.addColorStop(1, 'rgba(210,206,200,0)');
  aCtx.fillStyle = ag;
  aCtx.fillRect(0, 0, 64, 64);
  const ashSprite = register(ashC, true);

  // 5. Soft radial glow sprite (for amber lanterns, city halo, crimson eye rim)
  const glowC = document.createElement('canvas');
  glowC.width = 128;
  glowC.height = 128;
  const glCtx = glowC.getContext('2d')!;
  const gg = glCtx.createRadialGradient(64, 64, 2, 64, 64, 62);
  gg.addColorStop(0, 'rgba(255,255,255,1)');
  gg.addColorStop(0.28, 'rgba(255,232,190,0.58)');
  gg.addColorStop(0.65, 'rgba(220,148,78,0.16)');
  gg.addColorStop(1, 'rgba(220,148,78,0)');
  glCtx.fillStyle = gg;
  glCtx.fillRect(0, 0, 128, 128);
  const glowSprite = register(glowC, true);

  // 6. High-contrast boot depression decal sprite for pale volcanic ash sand
  const fpC = document.createElement('canvas');
  fpC.width = 64;
  fpC.height = 128;
  const fCtx = fpC.getContext('2d')!;
  const fg = fCtx.createRadialGradient(32, 64, 4, 32, 64, 42);
  fg.addColorStop(0, 'rgba(14, 15, 22, 0.92)');
  fg.addColorStop(0.58, 'rgba(24, 26, 36, 0.56)');
  fg.addColorStop(1, 'rgba(24, 26, 36, 0)');
  fCtx.fillStyle = fg;
  fCtx.beginPath();
  fCtx.ellipse(32, 54, 15, 34, 0, 0, Math.PI * 2);
  fCtx.fill();
  // Soft pale displaced-ash rim around heel
  fCtx.strokeStyle = 'rgba(218, 214, 206, 0.28)';
  fCtx.lineWidth = 3.5;
  fCtx.beginPath();
  fCtx.ellipse(32, 50, 18, 37, 0, Math.PI * 1.05, Math.PI * 1.95);
  fCtx.stroke();
  const footprintSprite = register(fpC, true);

  // 7. Eye-shaped false star sprite
  const eyeC = document.createElement('canvas');
  eyeC.width = 128;
  eyeC.height = 128;
  const eCtx = eyeC.getContext('2d')!;
  const eg = eCtx.createRadialGradient(64, 64, 2, 64, 64, 58);
  eg.addColorStop(0, 'rgba(239,231,214,0.85)');
  eg.addColorStop(0.35, 'rgba(182,208,226,0.28)');
  eg.addColorStop(1, 'rgba(182,208,226,0)');
  eCtx.fillStyle = eg;
  eCtx.fillRect(0, 0, 128, 128);
  eCtx.fillStyle = '#f5eedc';
  eCtx.beginPath();
  eCtx.ellipse(64, 64, 24, 12, 0, 0, Math.PI * 2);
  eCtx.fill();
  eCtx.fillStyle = '#07080d';
  eCtx.beginPath();
  eCtx.arc(64, 64, 5.5, 0, Math.PI * 2);
  eCtx.fill();
  const eyeStarSprite = register(eyeC, true);

  // 8. Painted atmospheric dusk-obsidian sky dome gradient with subtle twilight horizon glow
  const skyC = document.createElement('canvas');
  skyC.width = 512;
  skyC.height = 512;
  const skCtx = skyC.getContext('2d')!;
  const skg = skCtx.createLinearGradient(0, 0, 0, 512);
  skg.addColorStop(0, '#04050a');
  skg.addColorStop(0.32, '#080b16');
  skg.addColorStop(0.50, '#131728');
  skg.addColorStop(0.57, '#221c2c');
  skg.addColorStop(0.62, '#3d2830'); // faint warm dusk glow behind the city spires
  skg.addColorStop(0.68, '#171522');
  skg.addColorStop(1, '#050508');
  skCtx.fillStyle = skg;
  skCtx.fillRect(0, 0, 512, 512);

  // Faint silky atmospheric cloud wisps across upper sky
  for (let i = 0; i < 40; i++) {
    const x = rand() * 512;
    const y = 110 + rand() * 190;
    const r = 36 + rand() * 90;
    const wg = skCtx.createRadialGradient(x, y, 4, x, y, r);
    wg.addColorStop(0, i % 3 === 0 ? 'rgba(130,90,82,0.06)' : 'rgba(138,162,196,0.05)');
    wg.addColorStop(1, 'rgba(0,0,0,0)');
    skCtx.fillStyle = wg;
    skCtx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const skyBackdrop = register(skyC, true);

  return {
    sandAlbedo,
    sandBump,
    sandRoughness,
    cloakAlbedo,
    cloakBump,
    stoneAlbedo,
    stoneBump,
    ashSprite,
    glowSprite,
    footprintSprite,
    eyeStarSprite,
    skyBackdrop,
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}
