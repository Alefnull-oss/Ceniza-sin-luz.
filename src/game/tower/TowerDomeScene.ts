import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createRootMaterial, createTaperedRoot } from './rootMaterial';

function detectSoftwareGl(): boolean {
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

function drawSeedPattern(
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

function createOculusSeedTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#090c16';
  ctx.fillRect(0, 0, size, size);
  drawSeedPattern(ctx, size / 2, size / 2, 104, '#e8f2ff', 8);
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 104 * 2.08, 0, Math.PI * 2);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Transparent moth wing with veins and a Seed-of-Life eye-spot (for El Vigía). */
function createWingTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(12, 128);
  const grad = ctx.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0, '#aab4c8');
  grad.addColorStop(0.55, '#e4e9f2');
  grad.addColorStop(1, 'rgba(120,130,150,0.85)');
  ctx.fillStyle = grad;
  // Torn upper lobe
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(40, -120, 200, -120, 236, -58);
  ctx.lineTo(206, -48);
  ctx.lineTo(224, -26);
  ctx.lineTo(190, -14);
  ctx.lineTo(206, 10);
  ctx.lineTo(160, 22);
  ctx.bezierCurveTo(120, 36, 40, 30, 0, 12);
  ctx.closePath();
  ctx.fill();
  // Lower lobe
  ctx.fillStyle = 'rgba(150,160,184,0.9)';
  ctx.beginPath();
  ctx.moveTo(0, 12);
  ctx.bezierCurveTo(50, 20, 130, 60, 150, 112);
  ctx.lineTo(118, 96);
  ctx.lineTo(108, 116);
  ctx.lineTo(70, 86);
  ctx.bezierCurveTo(30, 60, 10, 40, 0, 24);
  ctx.closePath();
  ctx.fill();
  // Veins
  ctx.strokeStyle = 'rgba(50, 56, 72, 0.6)';
  ctx.lineWidth = 2.4;
  const veins = [
    [[0, 0], [90, -70], [210, -56]],
    [[0, 4], [100, -30], [196, -20]],
    [[0, 8], [80, 8], [150, 20]],
    [[0, 18], [50, 40], [110, 100]],
    [[0, 20], [30, 60], [70, 84]],
  ];
  for (const v of veins) {
    ctx.beginPath();
    ctx.moveTo(v[0][0], v[0][1]);
    ctx.quadraticCurveTo(v[1][0], v[1][1], v[2][0], v[2][1]);
    ctx.stroke();
  }
  // Eye-spot
  ctx.save();
  ctx.translate(150, -42);
  drawSeedPattern(ctx, 0, 0, 9, 'rgba(60, 66, 84, 0.8)', 1.6);
  ctx.restore();
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const _camPos = new THREE.Vector3();
const _target = new THREE.Vector3();

/**
 * Grand 3D vaulted Cathedral Dome at the apex of La Atalaya — Act 1.5.
 * The white tentacles of the Distant Star have BREACHED the vault: thick roots hang
 * inside the dome beside the silver ribs, more rise outside the lancet openings
 * toward the blazing star above the oculus. El Vigía de la Cúpula kneels in his torn
 * moth wings, stalks growing from his cracked bell-hood; his face blazes brighter
 * with every line the Star speaks through him.
 */
export class TowerDomeScene {
  private container: HTMLElement;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private resizeObserver: ResizeObserver;
  private faceMat: THREE.MeshStandardMaterial;
  private faceLight: THREE.PointLight;
  private oculusMat: THREE.MeshStandardMaterial;
  private npcGroup = new THREE.Group();
  private wings: THREE.Mesh[] = [];
  private antennae: THREE.Mesh[] = [];
  private stalks: THREE.Mesh[] = [];
  private armGroup = new THREE.Group();
  private halo: THREE.Mesh;
  private spores: THREE.Points;
  private sporePositions: Float32Array;
  private rootsOutside: THREE.Group[] = [];
  private rootsInside: THREE.Group[] = [];
  private chainBells: THREE.Group[] = [];
  private dialogueStage = 0;
  private glowLevel = 0.35;
  private pointerX = 0;
  private pointerY = 0;
  private elapsed = 0;
  private lastTs = 0;
  private frameId = 0;
  private pendingTimer: number | null = null;
  private disposed = false;
  private disposables: Array<{ dispose: () => void }> = [];

  constructor(container: HTMLElement) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareGl();

    const w = Math.max(320, container.clientWidth || window.innerWidth);
    const h = Math.max(240, container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#070910');
    // Thin fog: the roots must be SEEN from inside the dome
    this.scene.fog = new THREE.FogExp2('#0c111c', 0.011);

    this.camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 160);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.7;

    this.scene.add(new THREE.HemisphereLight('#bfd3f5', '#141824', 0.42));
    const starLight = new THREE.DirectionalLight('#dceaff', 2.2);
    starLight.position.set(0, 16, -14);
    this.scene.add(starLight);
    const rimLight = new THREE.DirectionalLight('#9ab8eb', 1.1);
    rimLight.position.set(-6, 4, 6);
    this.scene.add(rimLight);
    // Pale light pouring from the oculus and from the roots themselves
    const oculusLight = new THREE.PointLight('#dceeff', 4.5, 22, 2);
    oculusLight.position.set(0, 7.4, 0);
    this.scene.add(oculusLight);
    const rootLight = new THREE.PointLight('#eef2ff', 2.2, 16, 2);
    rootLight.position.set(4.5, 3.5, -3.5);
    this.scene.add(rootLight);

    const oculusTex = createOculusSeedTexture();
    this.disposables.push(oculusTex);

    const silverMat = new THREE.MeshStandardMaterial({ color: '#cfd8eb', metalness: 0.85, roughness: 0.3 });
    const darkStoneMat = new THREE.MeshStandardMaterial({ color: '#191d2b', roughness: 0.82, metalness: 0.15 });
    const rootMat = createRootMaterial(this.disposables);
    const robeMat = new THREE.MeshStandardMaterial({ color: '#d4dce9', roughness: 0.88, metalness: 0.08 });
    const mantleMat = new THREE.MeshStandardMaterial({ color: '#8d97ad', roughness: 0.9, metalness: 0.05 });
    const wingTex = createWingTexture();
    this.disposables.push(wingTex);
    const wingMat = new THREE.MeshStandardMaterial({
      map: wingTex,
      transparent: true,
      alphaTest: 0.15,
      side: THREE.DoubleSide,
      roughness: 0.85,
      metalness: 0.05,
    });
    this.faceMat = new THREE.MeshStandardMaterial({
      color: '#fffdf7',
      emissive: '#dceeff',
      emissiveIntensity: 0.85,
      roughness: 0.22,
    });
    this.disposables.push(silverMat, darkStoneMat, rootMat, robeMat, mantleMat, wingMat, this.faceMat);

    // Circular stone altar floor with an inlaid Seed of Life
    const floorGeo = new THREE.CylinderGeometry(7.8, 8.2, 0.7, 36);
    const floor = new THREE.Mesh(floorGeo, darkStoneMat);
    floor.position.y = -0.35;
    this.scene.add(floor);
    this.disposables.push(floorGeo);
    const inlayGeo = new THREE.CircleGeometry(4.2, 48);
    const inlay = new THREE.Mesh(inlayGeo, new THREE.MeshStandardMaterial({
      map: oculusTex,
      emissive: '#cfe3ff',
      emissiveMap: oculusTex,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.55,
    }));
    inlay.rotation.x = -Math.PI / 2;
    inlay.position.y = 0.02;
    this.scene.add(inlay);
    this.disposables.push(inlayGeo, inlay.material as THREE.Material);

    // Silver outer balustrade rim
    const railGeo = new THREE.TorusGeometry(7.55, 0.12, 10, 48);
    const rail = new THREE.Mesh(railGeo, silverMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = 0.92;
    this.scene.add(rail);
    this.disposables.push(railGeo);

    // Vaulted silver rib arches forming the open 3D cathedral dome + two latitude rings
    const ribGeo = new THREE.TorusGeometry(7.8, 0.13, 8, 48, Math.PI);
    this.disposables.push(ribGeo);
    for (let i = 0; i < 6; i++) {
      const rib = new THREE.Mesh(ribGeo, silverMat);
      rib.rotation.y = (i * Math.PI) / 6;
      rib.position.y = 0.2;
      this.scene.add(rib);
    }
    // A single thin latitude ring high up in the vault
    const ringGeo = new THREE.TorusGeometry(5.6, 0.07, 8, 48);
    const ring = new THREE.Mesh(ringGeo, silverMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 5.2;
    this.scene.add(ring);
    this.disposables.push(ringGeo);

    // Glowing Seed of Life Oculus crowned at the top of the dome
    const oculusGeo = new THREE.CircleGeometry(2.6, 40);
    this.oculusMat = new THREE.MeshStandardMaterial({
      map: oculusTex,
      emissive: '#cfe3ff',
      emissiveMap: oculusTex,
      emissiveIntensity: 1.45,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
    });
    const oculus = new THREE.Mesh(oculusGeo, this.oculusMat);
    oculus.rotation.x = Math.PI / 2;
    oculus.position.y = 7.75;
    this.scene.add(oculus);
    this.disposables.push(oculusGeo, this.oculusMat);

    // Distant Star blazing beyond the dome
    const starGeo = new THREE.SphereGeometry(1.5, 24, 24);
    const starMat = new THREE.MeshBasicMaterial({ color: '#f6f9ff' });
    const distantStar = new THREE.Mesh(starGeo, starMat);
    distantStar.position.set(0, 13.5, -44);
    this.scene.add(distantStar);
    this.disposables.push(starGeo, starMat);
    const starHaloGeo = new THREE.SphereGeometry(3.4, 24, 24);
    const starHaloMat = new THREE.MeshBasicMaterial({ color: '#cfe3ff', transparent: true, opacity: 0.22 });
    const starHalo = new THREE.Mesh(starHaloGeo, starHaloMat);
    starHalo.position.copy(distantStar.position);
    this.scene.add(starHalo);
    this.disposables.push(starHaloGeo, starHaloMat);

    // Colossal white roots OUTSIDE the dome, rising from the abyss toward the Star
    const rootCurves = [
      [[-24, -10, -28], [-19, 2, -26], [-13, 9, -24], [-8, 16, -29]],
      [[24, -10, -28], [18, 1, -25], [12, 10, -23], [7, 17, -28]],
      [[-15, -14, -36], [-10, -2, -33], [-6, 8, -32], [-2, 15, -36]],
      [[16, -14, -35], [11, -1, -32], [5, 7, -33], [3, 14, -37]],
      [[-31, -8, -22], [-25, 3, -20], [-20, 12, -19]],
      [[31, -8, -22], [25, 4, -20], [19, 13, -19]],
      [[-9, -12, -30], [-6, 4, -28], [-4, 12, -31], [1, 19, -34]],
    ];
    for (let i = 0; i < rootCurves.length; i++) {
      const pts = rootCurves[i].map(([x, y, z]) => new THREE.Vector3(x, y, z));
      const curve = new THREE.CatmullRomCurve3(pts);
      const group = createTaperedRoot(curve, rootMat, 0.95 + (i % 2) * 0.35, 0.3, 6, this.disposables);
      this.rootsOutside.push(group);
      this.scene.add(group);
    }

    // Tentacles that have BREACHED the vault: thick roots hanging INSIDE the dome
    const breachCurves = [
      [[-6.4, 6.6, -3.4], [-5.4, 5.0, -3.2], [-5.9, 3.0, -3.8], [-5.0, 1.0, -4.2], [-4.5, 0.05, -4.6]],
      [[6.5, 6.8, -2.6], [5.6, 4.8, -3.2], [6.1, 2.8, -2.6], [5.3, 1.0, -3.2], [4.8, 0.05, -3.8]],
      [[-1.4, 7.5, -4.6], [-0.8, 6.0, -5.2], [-1.6, 4.2, -5.6], [-0.6, 2.2, -5.9], [0.2, 0.05, -6.2]],
    ];
    for (let i = 0; i < breachCurves.length; i++) {
      const pts = breachCurves[i].map(([x, y, z]) => new THREE.Vector3(x, y, z));
      const curve = new THREE.CatmullRomCurve3(pts);
      const group = createTaperedRoot(curve, rootMat, 0.24 + (i % 2) * 0.06, 0.05, 6, this.disposables);
      this.rootsInside.push(group);
      this.scene.add(group);
      // Side rootlets
      for (let k = 0; k < 2; k++) {
        const base = pts[2 + k];
        const sideCurve = new THREE.CatmullRomCurve3([
          base,
          new THREE.Vector3(base.x + (i === 1 ? -1 : 1) * 0.7, base.y - 0.2, base.z + 0.3),
          new THREE.Vector3(base.x + (i === 1 ? -1.4 : 1.4), base.y - 0.9, base.z + 0.1),
        ]);
        const sGeo = new THREE.TubeGeometry(sideCurve, 10, 0.05, 6, false);
        const side = new THREE.Mesh(sGeo, rootMat);
        this.scene.add(side);
        this.disposables.push(sGeo);
      }
    }

    // Hanging chains with small bells from the ribs
    const bellLathe = [
      new THREE.Vector2(0.06, 0.22),
      new THREE.Vector2(0.14, 0.16),
      new THREE.Vector2(0.22, 0.02),
      new THREE.Vector2(0.3, -0.18),
    ];
    const bellGeo = new THREE.LatheGeometry(bellLathe, 20);
    this.disposables.push(bellGeo);
    const chainGeo = new THREE.CylinderGeometry(0.025, 0.025, 2.4, 6);
    this.disposables.push(chainGeo);
    for (const [bx, bz] of [
      [-4.2, -1.5],
      [4.2, -1.5],
    ] as const) {
      const g = new THREE.Group();
      g.position.set(bx, 6.9, bz);
      const chain = new THREE.Mesh(chainGeo, silverMat);
      chain.position.y = -1.2;
      g.add(chain);
      const bell = new THREE.Mesh(bellGeo, silverMat);
      bell.position.y = -2.6;
      g.add(bell);
      this.chainBells.push(g);
      this.scene.add(g);
    }

    // ------------------------------------------------------------------ El Vigía
    // Robe with soft folds (lathe profile)
    const robeProfile = [
      new THREE.Vector2(0.74, 0.0),
      new THREE.Vector2(0.7, 0.25),
      new THREE.Vector2(0.6, 0.7),
      new THREE.Vector2(0.5, 1.15),
      new THREE.Vector2(0.36, 1.5),
      new THREE.Vector2(0.28, 1.66),
    ];
    const robeGeo = new THREE.LatheGeometry(robeProfile, 18);
    const robe = new THREE.Mesh(robeGeo, robeMat);
    this.npcGroup.add(robe);
    // Mantle over the shoulders
    const mantleProfile = [
      new THREE.Vector2(0.62, 0.9),
      new THREE.Vector2(0.5, 1.2),
      new THREE.Vector2(0.4, 1.5),
      new THREE.Vector2(0.3, 1.64),
    ];
    const mantleGeo = new THREE.LatheGeometry(mantleProfile, 18);
    const mantle = new THREE.Mesh(mantleGeo, mantleMat);
    this.npcGroup.add(mantle);
    this.disposables.push(robeGeo, mantleGeo);

    // Bell-shaped hood, tilted up toward the Distant Star
    const hoodProfile = [
      new THREE.Vector2(0.4, 0),
      new THREE.Vector2(0.38, 0.14),
      new THREE.Vector2(0.32, 0.32),
      new THREE.Vector2(0.22, 0.5),
      new THREE.Vector2(0.1, 0.6),
      new THREE.Vector2(0.02, 0.64),
    ];
    const hoodGeo = new THREE.LatheGeometry(hoodProfile, 18);
    const hoodGroup = new THREE.Group();
    hoodGroup.position.set(0, 1.6, 0);
    hoodGroup.rotation.x = -0.22;
    const hood = new THREE.Mesh(hoodGeo, robeMat);
    hoodGroup.add(hood);
    this.npcGroup.add(hoodGroup);
    this.disposables.push(hoodGeo);

    const faceGeo = new THREE.SphereGeometry(0.24, 16, 16);
    const face = new THREE.Mesh(faceGeo, this.faceMat);
    face.position.set(0, 0.3, 0.3);
    face.scale.set(0.85, 1.05, 0.5);
    hoodGroup.add(face);
    this.disposables.push(faceGeo);

    // Stalks growing out of the hood crack
    for (let k = 0; k < 3; k++) {
      const sx = (k - 1) * 0.08;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 0.6, 0.02),
        new THREE.Vector3(sx + 0.06, 0.8, 0.05 + k * 0.02),
        new THREE.Vector3(sx + (k - 1) * 0.12, 0.98, 0.02),
      ]);
      const sGeo = new THREE.TubeGeometry(curve, 8, 0.02, 6, false);
      const stalk = new THREE.Mesh(sGeo, rootMat);
      hoodGroup.add(stalk);
      this.stalks.push(stalk);
      this.disposables.push(sGeo);
    }

    // Antennae
    for (const side of [-1, 1]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.08, 0.58, 0.08),
        new THREE.Vector3(side * 0.26, 0.82, 0.2),
        new THREE.Vector3(side * 0.42, 0.9, 0.28),
      ]);
      const aGeo = new THREE.TubeGeometry(curve, 10, 0.012, 5, false);
      const antenna = new THREE.Mesh(aGeo, robeMat);
      hoodGroup.add(antenna);
      this.antennae.push(antenna);
      this.disposables.push(aGeo);
    }

    // Torn moth wings (two pairs) draped like a cloak behind him
    const upperWingGeo = new THREE.PlaneGeometry(1.6, 1.3);
    const lowerWingGeo = new THREE.PlaneGeometry(1.15, 1.05);
    this.disposables.push(upperWingGeo, lowerWingGeo);
    for (const side of [-1, 1]) {
      // Wing texture runs root→tip along +x; flip the left wing so both extend outward
      const upper = new THREE.Mesh(upperWingGeo, wingMat);
      upper.position.set(side * 0.66, 1.42, -0.28);
      upper.rotation.set(0.2, side < 0 ? Math.PI : 0, -side * 0.5);
      this.npcGroup.add(upper);
      this.wings.push(upper);
      const lower = new THREE.Mesh(lowerWingGeo, wingMat);
      lower.position.set(side * 0.52, 0.98, -0.32);
      lower.rotation.set(0.25, side < 0 ? Math.PI : 0, -side * 0.9);
      this.npcGroup.add(lower);
      this.wings.push(lower);
    }

    // Thin arm holding a small hand-bell against his chest
    const armGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.55, 8);
    const arm = new THREE.Mesh(armGeo, robeMat);
    arm.rotation.z = 1.1;
    arm.rotation.x = 0.5;
    arm.position.set(-0.3, 1.28, 0.38);
    this.armGroup.add(arm);
    const handBellGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.02, 0.12),
        new THREE.Vector2(0.08, 0.08),
        new THREE.Vector2(0.12, -0.04),
        new THREE.Vector2(0.15, -0.14),
      ],
      14
    );
    const handBell = new THREE.Mesh(handBellGeo, silverMat);
    handBell.position.set(-0.48, 1.04, 0.46);
    this.armGroup.add(handBell);
    this.npcGroup.add(this.armGroup);
    this.disposables.push(armGeo, handBellGeo);

    const haloGeo = new THREE.TorusGeometry(0.56, 0.024, 8, 32);
    const haloMat = new THREE.MeshStandardMaterial({
      color: '#eaf4ff',
      emissive: '#cfe3ff',
      emissiveIntensity: 1.4,
    });
    this.halo = new THREE.Mesh(haloGeo, haloMat);
    this.halo.position.set(0, 1.92, -0.2);
    this.npcGroup.add(this.halo);
    this.disposables.push(haloGeo, haloMat);

    this.faceLight = new THREE.PointLight('#dceeff', 1.4, 9.5, 2);
    this.faceLight.position.set(0, 2.0, 0.72);
    this.npcGroup.add(this.faceLight);

    this.npcGroup.position.set(0, 0, -1.6);
    this.npcGroup.rotation.y = 0.35;
    this.scene.add(this.npcGroup);

    // Floating fungal pale spores drifting up toward the Star
    const count = 240;
    this.sporePositions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      this.sporePositions[i * 3] = (Math.random() - 0.5) * 36;
      this.sporePositions[i * 3 + 1] = Math.random() * 14 - 2;
      this.sporePositions[i * 3 + 2] = -Math.random() * 30 + 5;
    }
    const sporeGeo = new THREE.BufferGeometry();
    sporeGeo.setAttribute('position', new THREE.BufferAttribute(this.sporePositions, 3));
    const sporeMat = new THREE.PointsMaterial({
      color: '#f2f6ff',
      size: 0.11,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    });
    this.spores = new THREE.Points(sporeGeo, sporeMat);
    this.scene.add(this.spores);
    this.disposables.push(sporeGeo, sporeMat);

    container.addEventListener('pointermove', this.onPointerMove);
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.lastTs = performance.now();
    this.scheduleNext();
  }

  public setDialogueStage(stage: number): void {
    this.dialogueStage = stage;
  }

  private onPointerMove = (e: PointerEvent): void => {
    const rect = this.container.getBoundingClientRect();
    this.pointerX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    this.pointerY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
  };

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(320, this.container.clientWidth || window.innerWidth);
    const h = Math.max(240, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private scheduleNext(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.pendingTimer = window.setTimeout(() => {
        if (!this.disposed) this.tick(performance.now());
      }, 65);
    } else {
      this.frameId = requestAnimationFrame((ts) => this.tick(ts));
    }
  }

  private tick(ts: number): void {
    if (this.disposed) return;
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.elapsed += dt;

    // His face blazes ever brighter as he falls deeper into the melody madness!
    const targetGlow = 0.8 + this.dialogueStage * 1.5;
    this.glowLevel += (targetGlow - this.glowLevel) * Math.min(1, dt * 3.8);
    const pulse = 1 + Math.sin(this.elapsed * (2.6 + this.dialogueStage * 1.8)) * 0.14;
    this.faceMat.emissiveIntensity = this.glowLevel * pulse;
    this.faceLight.intensity = 1.6 + this.glowLevel * 2.2 * pulse;

    // Subtle manic tremor when speaking the star-voice line
    const tremor = this.dialogueStage >= 2 ? 0.025 : 0.006;
    this.npcGroup.position.x = Math.sin(this.elapsed * 32) * tremor;
    this.halo.rotation.z = this.elapsed * (0.45 + this.dialogueStage * 0.42);
    this.npcGroup.rotation.y = 0.35 + Math.sin(this.elapsed * 0.3) * 0.05;
    // Wings flutter feebly; the arm-bell sways; the stalks lean with his tremor
    for (let i = 0; i < this.wings.length; i++) {
      const w = this.wings[i];
      const side = i % 2 === 0 ? -1 : 1;
      w.rotation.z = -side * (i < 2 ? 0.5 : 0.9) + Math.sin(this.elapsed * 2.6 + i) * 0.07;
    }
    this.armGroup.rotation.x = Math.sin(this.elapsed * 2.2) * 0.04;
    for (let i = 0; i < this.stalks.length; i++) {
      this.stalks[i].rotation.z = Math.sin(this.elapsed * 1.4 + i) * 0.12;
    }
    for (let i = 0; i < this.antennae.length; i++) {
      this.antennae[i].rotation.z = Math.sin(this.elapsed * 23 + i * 2) * 0.08;
    }

    // Gentle living sway in the roots (outside and the ones that breached the vault)
    for (let i = 0; i < this.rootsOutside.length; i++) {
      this.rootsOutside[i].rotation.z = Math.sin(this.elapsed * 0.35 + i * 1.2) * 0.03;
    }
    for (let i = 0; i < this.rootsInside.length; i++) {
      const r = this.rootsInside[i];
      r.rotation.z = Math.sin(this.elapsed * 0.45 + i * 1.7) * 0.05;
      r.rotation.x = Math.cos(this.elapsed * 0.3 + i) * 0.03;
    }
    // Oculus pulses with the dialogue
    this.oculusMat.emissiveIntensity = 1.45 + Math.sin(this.elapsed * 0.9) * 0.25 + this.dialogueStage * 0.25;
    for (let i = 0; i < this.chainBells.length; i++) {
      this.chainBells[i].rotation.z = Math.sin(this.elapsed * 0.9 + i * 1.9) * 0.08;
    }

    // Drift spores upward toward the Distant Star
    const sp = this.sporePositions;
    for (let i = 0; i < sp.length; i += 3) {
      sp[i + 1] += dt * 0.34;
      if (sp[i + 1] > 14) sp[i + 1] = -2;
    }
    this.spores.geometry.attributes.position.needsUpdate = true;

    // Camera: rest on the Vigía, pan to the breached tentacles when he points at them,
    // then push in closer as his face lights up
    const stage = this.dialogueStage;
    const lookAtRoots = stage === 1;
    const zoom = Math.min(1.9, stage * 0.42);
    const targetCamX = (lookAtRoots ? -1.6 : this.pointerX * 1.15) + Math.sin(this.elapsed * 0.25) * 0.45;
    const targetCamY = (lookAtRoots ? 2.9 : 2.55) - this.pointerY * 0.45 + Math.sin(this.elapsed * 0.19) * 0.18;
    const targetCamZ = 5.1 - zoom;
    _camPos.set(targetCamX, targetCamY, targetCamZ);
    if (lookAtRoots) {
      _target.set(3.2, 3.6, -3.4);
    } else {
      _target.set(0, 1.92 + stage * 0.08, -2.6);
    }
    this.camera.position.lerp(_camPos, Math.min(1, dt * 2.2));
    this.camera.lookAt(_target);

    this.renderer.render(this.scene, this.camera);
    this.scheduleNext();
  }

  public dispose(): void {
    this.disposed = true;
    this.container.removeEventListener('pointermove', this.onPointerMove);
    if (this.frameId) cancelAnimationFrame(this.frameId);
    if (this.pendingTimer !== null) window.clearTimeout(this.pendingTimer);
    this.resizeObserver.disconnect();
    for (const d of this.disposables) d.dispose();
    this.envRT.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
