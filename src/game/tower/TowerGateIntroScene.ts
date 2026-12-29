import gsap from 'gsap';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createRootMaterial, createTaperedRoot } from './rootMaterial';

export interface TowerGateCaption {
  title: string;
  subtitle?: string;
}

export interface TowerGateIntroCallbacks {
  onCaptionChange: (caption: TowerGateCaption | null) => void;
  onFadeChange: (alpha: number) => void;
  onBellToll: (pitch: number) => void;
  onComplete: () => void;
}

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

function createSeedEmblemTexture(bg: string, stroke: string): THREE.CanvasTexture {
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

const _camPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();

/**
 * Act 1.5 — "Ascenso a la Atalaya": the real entrance to the spire.
 *
 * Low under the sewn sky, the silver spire rises toward the Distant Star while
 * its white roots curl upward in the distance. The camera tilts down the spire
 * to the Great Seed Door at its foot; seven circles light one by one with seven
 * ascending bell notes, the leaves split the Seed of Life apart, and pale light
 * and tendrils spill out as we walk in.
 */
export class TowerGateIntroScene {
  private container: HTMLElement;
  private callbacks: TowerGateIntroCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private resizeObserver: ResizeObserver;
  private timeline: gsap.core.Timeline;
  private leftLeaf = new THREE.Group();
  private rightLeaf = new THREE.Group();
  private seedRings: THREE.MeshStandardMaterial[] = [];
  private doorLight: THREE.PointLight;
  private thresholdGlow: THREE.MeshBasicMaterial | null = null;
  private innerTendrils: THREE.Mesh[] = [];
  private stars: THREE.Points;
  private starPositions: Float32Array;
  private spores: THREE.Points;
  private sporePositions: Float32Array;
  private roots: THREE.Group[] = [];
  private anim = {
    camX: 0,
    camY: 1.4,
    camZ: 27,
    lookY: 34,
    lookZ: -14,
    doorOpen: 0,
    innerLight: 0,
    tendrilReach: 0,
    fadeAlpha: 1,
  };
  private disposed = false;
  private finishing = false;
  private elapsed = 0;
  private lastTs = 0;
  private frameId = 0;
  private pendingTimer: number | null = null;
  private disposables: Array<{ dispose: () => void }> = [];

  constructor(container: HTMLElement, callbacks: TowerGateIntroCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    const w = Math.max(320, container.clientWidth || window.innerWidth);
    const h = Math.max(240, container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.skip();
    });

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#06080f');
    this.scene.fog = new THREE.FogExp2('#0a0e18', 0.016);

    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 260);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.6;

    // Cold starlight from above, faint warm vigil light at the door
    this.scene.add(new THREE.HemisphereLight('#b9ccec', '#0c0e16', 0.5));
    const starLight = new THREE.DirectionalLight('#dceaff', 2.1);
    starLight.position.set(-6, 30, 10);
    this.scene.add(starLight);
    const rimLight = new THREE.DirectionalLight('#9ab8eb', 1.1);
    rimLight.position.set(8, 10, -14);
    this.scene.add(rimLight);
    // Fill light from the player's side so the silvered spire reads at night
    const fillLight = new THREE.DirectionalLight('#cfe0ff', 1.3);
    fillLight.position.set(6, 20, 30);
    this.scene.add(fillLight);
    this.doorLight = new THREE.PointLight('#eef4ff', 0, 16, 2);
    this.doorLight.position.set(0, 3.8, -6.3);
    this.scene.add(this.doorLight);

    const silverMat = new THREE.MeshStandardMaterial({ color: '#b9c3d7', metalness: 0.42, roughness: 0.48 });
    const darkStoneMat = new THREE.MeshStandardMaterial({ color: '#15192a', roughness: 0.86, metalness: 0.1 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#c9d2e4', metalness: 0.8, roughness: 0.3 });
    const rootMat = createRootMaterial(this.disposables);
    this.disposables.push(silverMat, darkStoneMat, leafMat, rootMat);

    // Black salt flat
    const groundGeo = new THREE.PlaneGeometry(220, 220);
    const ground = new THREE.Mesh(groundGeo, darkStoneMat);
    ground.rotation.x = -Math.PI / 2;
    this.scene.add(ground);
    this.disposables.push(groundGeo);

    // The silver spire: tapered shaft with ribs, lancet windows and a Seed rose window
    const shaftGeo = new THREE.CylinderGeometry(2.6, 6.2, 72, 24, 1, true);
    const shaft = new THREE.Mesh(shaftGeo, silverMat);
    shaft.position.set(0, 36, -14);
    this.scene.add(shaft);
    this.disposables.push(shaftGeo);

    const ribGeo = new THREE.BoxGeometry(0.28, 72, 0.5);
    this.disposables.push(ribGeo);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      // Each rib follows the shaft's taper: a straight rod from (r=6.3, y=0) to (r=2.7, y=72)
      const pivot = new THREE.Group();
      pivot.position.set(0, 0, -14);
      pivot.rotation.y = a;
      const rib = new THREE.Mesh(ribGeo, silverMat);
      rib.position.set(4.5, 36, 0);
      rib.rotation.z = Math.atan(3.6 / 72);
      pivot.add(rib);
      this.scene.add(pivot);
    }
    const spireTopGeo = new THREE.ConeGeometry(2.6, 10, 24);
    const spireTop = new THREE.Mesh(spireTopGeo, silverMat);
    spireTop.position.set(0, 77, -14);
    this.scene.add(spireTop);
    this.disposables.push(spireTopGeo);

    // Glowing lancet windows climbing the spire
    const lancetGeo = new THREE.PlaneGeometry(0.9, 3.6);
    const lancetMat = new THREE.MeshStandardMaterial({
      color: '#dceaff',
      emissive: '#cfe3ff',
      emissiveIntensity: 1.4,
    });
    this.disposables.push(lancetGeo, lancetMat);
    for (let i = 0; i < 7; i++) {
      const y = 9 + i * 8.5;
      const rr = 6.2 - (y / 72) * 3.6 + 0.05;
      const a = -Math.PI / 2 + (i % 2 ? 0.55 : -0.55);
      const win = new THREE.Mesh(lancetGeo, lancetMat);
      win.position.set(Math.cos(a) * rr, y, -14 + Math.sin(a) * rr);
      win.rotation.y = -a - Math.PI / 2;
      this.scene.add(win);
    }

    // Seed of Life rose window on the spire face
    const roseTex = createSeedEmblemTexture('#121826', '#dceaff');
    this.disposables.push(roseTex);
    const roseGeo = new THREE.CircleGeometry(2.4, 40);
    const roseMat = new THREE.MeshStandardMaterial({
      map: roseTex,
      emissive: '#bcd6ff',
      emissiveMap: roseTex,
      emissiveIntensity: 1.1,
      transparent: true,
    });
    this.disposables.push(roseGeo, roseMat);
    const rose = new THREE.Mesh(roseGeo, roseMat);
    rose.position.set(0, 18, -7.6);
    this.scene.add(rose);

    // THE GREAT SEED DOOR at the foot of the spire.
    // A stone facade with a 5.6-wide opening; the silvered leaves slide sideways BEHIND
    // the facade piers when they open, and the Seed of Life split across them parts in half.
    const pierGeo = new THREE.BoxGeometry(9.2, 12, 1.0);
    this.disposables.push(pierGeo);
    for (const side of [-1, 1]) {
      const pier = new THREE.Mesh(pierGeo, darkStoneMat);
      pier.position.set(side * 7.4, 6, -7.6);
      this.scene.add(pier);
    }
    const lintelGeo = new THREE.BoxGeometry(5.6, 4.4, 1.0);
    const lintel = new THREE.Mesh(lintelGeo, darkStoneMat);
    lintel.position.set(0, 9.8, -7.6);
    this.scene.add(lintel);
    this.disposables.push(lintelGeo);
    // Dark vestibule beyond the door
    const doorwayGeo = new THREE.PlaneGeometry(5.6, 7.6);
    const doorwayMat = new THREE.MeshBasicMaterial({ color: '#020307' });
    const doorway = new THREE.Mesh(doorwayGeo, doorwayMat);
    doorway.position.set(0, 3.8, -8.05);
    this.scene.add(doorway);
    this.disposables.push(doorwayGeo, doorwayMat);
    // Silver jambs, lintel and a pointed pediment bearing the Seed of Life
    const jambGeo = new THREE.BoxGeometry(0.5, 7.8, 1.2);
    this.disposables.push(jambGeo);
    for (const side of [-1, 1]) {
      const jamb = new THREE.Mesh(jambGeo, silverMat);
      jamb.position.set(side * 2.95, 3.9, -7.0);
      this.scene.add(jamb);
    }
    const lintelBarGeo = new THREE.BoxGeometry(6.4, 0.5, 1.2);
    const lintelBar = new THREE.Mesh(lintelBarGeo, silverMat);
    lintelBar.position.set(0, 7.95, -7.0);
    this.scene.add(lintelBar);
    this.disposables.push(lintelBarGeo);
    const pedimentGeo = new THREE.CylinderGeometry(0.1, 3.6, 1.7, 4);
    const pediment = new THREE.Mesh(pedimentGeo, silverMat);
    pediment.position.set(0, 9.05, -7.0);
    pediment.rotation.y = Math.PI / 4;
    this.scene.add(pediment);
    this.disposables.push(pedimentGeo);
    const pedimentSeedGeo = new THREE.CircleGeometry(0.9, 32);
    const pedimentSeed = new THREE.Mesh(pedimentSeedGeo, roseMat);
    pedimentSeed.position.set(0, 10.8, -6.7);
    this.scene.add(pedimentSeed);
    this.disposables.push(pedimentSeedGeo);

    // Leaves: 2.8 wide each, parked inside the opening; they slide 2.9 sideways when opened
    const leafGeo = new THREE.BoxGeometry(2.8, 7.6, 0.42);
    this.disposables.push(leafGeo);
    for (const side of [-1, 1]) {
      const leaf = side < 0 ? this.leftLeaf : this.rightLeaf;
      const leafMesh = new THREE.Mesh(leafGeo, leafMat);
      leafMesh.position.set(side * 1.4, 3.8, -7.45);
      leaf.add(leafMesh);
      // Hinge-side plating detail
      this.scene.add(leaf);
    }
    // The Seed of Life, one lit ring per circle, split between the two leaves
    const ringGeo = new THREE.TorusGeometry(0.6, 0.055, 10, 36);
    this.disposables.push(ringGeo);
    const seedCentres: Array<[number, number]> = [[0, 3.9]];
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3 - Math.PI / 2;
      seedCentres.push([Math.cos(a) * 0.6, 3.9 + Math.sin(a) * 0.6]);
    }
    for (const [cxr, cyr] of seedCentres) {
      const ringMat = new THREE.MeshStandardMaterial({
        color: '#f2f6ff',
        emissive: '#cfe3ff',
        emissiveIntensity: 0.25,
        metalness: 0.4,
        roughness: 0.3,
      });
      this.disposables.push(ringMat);
      const ring = new THREE.Mesh(ringGeo, ringMat);
      // Rings sit proud of the leaf but still behind the facade piers, so they vanish when it opens
      ring.position.set(cxr, cyr, -7.2);
      (cxr <= 0.0001 ? this.leftLeaf : this.rightLeaf).add(ring);
      this.seedRings.push(ringMat);
    }

    // Vigil lancets on the facade piers
    for (const side of [-1, 1]) {
      const win = new THREE.Mesh(lancetGeo, lancetMat);
      win.position.set(side * 4.6, 5.2, -7.05);
      this.scene.add(win);
      const win2 = new THREE.Mesh(lancetGeo, lancetMat);
      win2.position.set(side * 7.6, 3.4, -7.05);
      this.scene.add(win2);
    }
    // Steps
    const stepGeo = new THREE.BoxGeometry(9.2, 0.4, 1.6);
    this.disposables.push(stepGeo);
    for (let i = 0; i < 3; i++) {
      const step = new THREE.Mesh(stepGeo, darkStoneMat);
      step.position.set(0, 0.2 + i * 0.4, -4.6 - i * 1.2);
      this.scene.add(step);
    }

    // Pale light waiting inside the threshold (fades in as the leaves part)
    const glowGeo = new THREE.PlaneGeometry(5.6, 7.6);
    const glowMat = new THREE.MeshBasicMaterial({ color: '#d6e4ff', transparent: true, opacity: 0 });
    this.thresholdGlow = glowMat;
    const glowPlane = new THREE.Mesh(glowGeo, glowMat);
    glowPlane.position.set(0, 3.8, -7.98);
    this.scene.add(glowPlane);
    this.disposables.push(glowGeo, glowMat);

    // Tendrils waiting inside the doorway — they reach out once the door opens
    const tendrilCurves = [
      [[-1.6, 0.4, -8.0], [-1.2, 2.2, -6.8], [-1.8, 4.4, -5.8], [-0.8, 6.4, -5.0]],
      [[0.2, 0.2, -8.1], [0.6, 2.4, -7.0], [-0.4, 4.6, -6.0], [0.6, 6.8, -5.2]],
      [[1.7, 0.4, -8.0], [1.3, 2.0, -6.9], [1.9, 4.2, -5.9], [1.0, 6.2, -5.1]],
    ];
    for (const curvePts of tendrilCurves) {
      const pts = curvePts.map(([x, y, z]) => new THREE.Vector3(x, y, z));
      const curve = new THREE.CatmullRomCurve3(pts);
      const tGeo = new THREE.TubeGeometry(curve, 20, 0.14, 7, false);
      const mesh = new THREE.Mesh(tGeo, rootMat);
      mesh.scale.set(1, 0.05, 1);
      this.innerTendrils.push(mesh);
      this.scene.add(mesh);
      this.disposables.push(tGeo);
    }

    // The sewn sky: false stars with their hanging threads
    const starCount = 320;
    this.starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.46;
      const r = 120;
      this.starPositions[i * 3] = Math.cos(theta) * Math.sin(phi) * r;
      this.starPositions[i * 3 + 1] = Math.cos(phi) * r * 0.6 + 6;
      this.starPositions[i * 3 + 2] = -Math.abs(Math.sin(theta) * Math.sin(phi) * r) - 10;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(this.starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: '#f4f7ff',
      size: 0.55,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    this.stars = new THREE.Points(starGeo, starMat);
    this.scene.add(this.stars);
    this.disposables.push(starGeo, starMat);

    const threadGeo = new THREE.BufferGeometry();
    const threadVerts: number[] = [];
    for (let i = 0; i < 26; i++) {
      const x = (Math.random() - 0.5) * 120;
      const z = -20 - Math.random() * 70;
      threadVerts.push(x, 40, z, x, -2, z);
    }
    threadGeo.setAttribute('position', new THREE.Float32BufferAttribute(threadVerts, 3));
    const threadMat = new THREE.LineBasicMaterial({ color: '#9fb3d6', transparent: true, opacity: 0.12 });
    const threads = new THREE.LineSegments(threadGeo, threadMat);
    this.scene.add(threads);
    this.disposables.push(threadGeo, threadMat);

    // The Distant Star blazing above the horizon
    const starBallGeo = new THREE.SphereGeometry(2.6, 24, 24);
    const starBallMat = new THREE.MeshBasicMaterial({ color: '#f6f9ff' });
    const distantStar = new THREE.Mesh(starBallGeo, starBallMat);
    distantStar.position.set(-18, 62, -118);
    this.scene.add(distantStar);
    this.disposables.push(starBallGeo, starBallMat);

    // Colossal white roots rising from the salt toward the Distant Star
    const rootCurves = [
      [[-40, -2, -60], [-36, 14, -56], [-30, 30, -60], [-24, 48, -64]],
      [[-16, -2, -70], [-12, 18, -66], [-18, 38, -70], [-10, 56, -74]],
      [[18, -2, -68], [14, 16, -64], [20, 36, -68], [12, 54, -72]],
      [[42, -2, -58], [38, 12, -55], [32, 28, -59], [26, 44, -63]],
      [[-60, -2, -40], [-56, 10, -38], [-50, 22, -41], [-46, 34, -44]],
      [[62, -2, -42], [58, 10, -40], [52, 22, -43], [48, 32, -46]],
    ];
    for (let i = 0; i < rootCurves.length; i++) {
      const pts = rootCurves[i].map(([x, y, z]) => new THREE.Vector3(x, y, z));
      const curve = new THREE.CatmullRomCurve3(pts);
      const group = createTaperedRoot(curve, rootMat, 1.2 + (i % 2) * 0.5, 0.45, 6, this.disposables);
      this.roots.push(group);
      this.scene.add(group);
    }

    // Pale spores drifting up through the air
    const sporeCount = 200;
    this.sporePositions = new Float32Array(sporeCount * 3);
    for (let i = 0; i < sporeCount; i++) {
      this.sporePositions[i * 3] = (Math.random() - 0.5) * 70;
      this.sporePositions[i * 3 + 1] = Math.random() * 30;
      this.sporePositions[i * 3 + 2] = -Math.random() * 50 + 10;
    }
    const sporeGeo = new THREE.BufferGeometry();
    sporeGeo.setAttribute('position', new THREE.BufferAttribute(this.sporePositions, 3));
    const sporeMat = new THREE.PointsMaterial({
      color: '#f2f6ff',
      size: 0.14,
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    });
    this.spores = new THREE.Points(sporeGeo, sporeMat);
    this.scene.add(this.spores);
    this.disposables.push(sporeGeo, sporeMat);

    // Cinematic timeline (~9.5s): tilt down the spire → seven tolls → the door splits → walk in
    this.timeline = gsap.timeline({ onComplete: () => this.finish() });
    this.timeline
      .to(this.anim, { fadeAlpha: 0, duration: 1.1, ease: 'power2.out' }, 0)
      .call(
        () =>
          this.callbacks.onCaptionChange({
            title: 'Más allá de la bóveda de los falsos astros…',
            subtitle: 'La Atalaya de la Estrella Lejana · Acto 1.5',
          }),
        [],
        0.8
      )
      .to(this.anim, { camY: 4.6, camZ: 14.5, lookY: 4.2, lookZ: -7.4, duration: 3.6, ease: 'power2.inOut' }, 0.4)
      .call(() => this.callbacks.onCaptionChange(null), [], 4.0);
    for (let i = 0; i < 7; i++) {
      const pitch = 0.78 + i * 0.07;
      this.timeline.call(
        () => {
          this.callbacks.onBellToll(pitch);
          const mat = this.seedRings[i];
          if (mat) {
            gsap.fromTo(mat, { emissiveIntensity: 3.2 }, { emissiveIntensity: 1.6, duration: 1.2, ease: 'power2.out' });
          }
          gsap.fromTo(this.doorLight, { intensity: 1.4 }, { intensity: 0.4, duration: 0.6 });
        },
        [],
        1.1 + i * 0.32
      );
    }
    this.timeline
      .call(
        () =>
          this.callbacks.onCaptionChange({
            title: 'Siete círculos, siete notas.',
            subtitle: 'La Puerta conoce a los suyos',
          }),
        [],
        3.5
      )
      .to(this.anim, { doorOpen: 1, innerLight: 1, duration: 1.9, ease: 'power3.inOut' }, 3.7)
      .to(this.anim, { tendrilReach: 1, duration: 1.6, ease: 'power2.out' }, 4.3)
      .call(() => this.callbacks.onBellToll(1.3), [], 3.7)
      .to(this.anim, { camY: 3.4, camZ: 6.2, lookY: 3.8, duration: 2.2, ease: 'power2.inOut' }, 5.6)
      .call(() => this.callbacks.onCaptionChange(null), [], 7.6)
      .to(this.anim, { fadeAlpha: 1, duration: 0.95, ease: 'power2.in' }, 8.2);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.lastTs = performance.now();
    this.scheduleNext();
  }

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

    // Leaves slide apart, splitting the Seed of Life
    this.leftLeaf.position.x = -this.anim.doorOpen * 2.95;
    this.rightLeaf.position.x = this.anim.doorOpen * 2.95;
    this.doorLight.intensity += (this.anim.innerLight * 7.5 - this.doorLight.intensity) * Math.min(1, dt * 3);
    if (this.thresholdGlow) this.thresholdGlow.opacity = this.anim.innerLight * 0.55;
    for (let i = 0; i < this.innerTendrils.length; i++) {
      const t = this.innerTendrils[i];
      t.scale.set(1, Math.max(0.05, this.anim.tendrilReach), 1);
      t.rotation.z = Math.sin(this.elapsed * 0.9 + i * 1.4) * 0.08 * this.anim.tendrilReach;
    }

    // Living sway in the distant roots and a slow pulse in the false stars
    for (let i = 0; i < this.roots.length; i++) {
      this.roots[i].rotation.z = Math.sin(this.elapsed * 0.35 + i * 1.2) * 0.03;
    }
    const sp = this.sporePositions;
    for (let i = 0; i < sp.length; i += 3) {
      sp[i + 1] += dt * 0.32;
      sp[i] += Math.sin(this.elapsed * 0.4 + i) * dt * 0.18;
      if (sp[i + 1] > 32) sp[i + 1] = -1;
    }
    this.spores.geometry.attributes.position.needsUpdate = true;

    // Gentle breathing camera (handheld feel) plus the scripted move
    const breathe = Math.sin(this.elapsed * 0.7) * 0.06;
    _camPos.set(this.anim.camX + Math.sin(this.elapsed * 0.23) * 0.25, this.anim.camY + breathe, this.anim.camZ);
    _lookTarget.set(0, this.anim.lookY, this.anim.lookZ);
    this.camera.position.copy(_camPos);
    this.camera.lookAt(_lookTarget);

    this.callbacks.onFadeChange(this.anim.fadeAlpha);
    this.renderer.render(this.scene, this.camera);
    this.scheduleNext();
  }

  public skip(): void {
    if (this.finishing) return;
    this.finishing = true;
    this.timeline.kill();
    gsap.to(this.anim, {
      fadeAlpha: 1,
      duration: 0.28,
      onUpdate: () => this.callbacks.onFadeChange(this.anim.fadeAlpha),
      onComplete: () => this.callbacks.onComplete(),
    });
  }

  private finish(): void {
    if (this.finishing) return;
    this.finishing = true;
    this.callbacks.onComplete();
  }

  public dispose(): void {
    this.disposed = true;
    this.timeline.kill();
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
