import gsap from 'gsap';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createRootMaterial } from './rootMaterial';

export interface TowerBossCaption {
  title: string;
  subtitle?: string;
}

export interface TowerBossIntroCallbacks {
  onCaptionChange: (caption: TowerBossCaption | null) => void;
  onFadeChange: (alpha: number) => void;
  onBellToll: (pitch: number) => void;
  onHammerSlam: () => void;
  onComplete: () => void;
  /** Optional: the faint echo of a crying child behind the helm (Act 1.5 foreshadowing) */
  onInfantCry?: () => void;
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

function createCrackedSilverTexture(): { map: THREE.CanvasTexture; emissiveMap: THREE.CanvasTexture } {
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

  // Fine hammered silver patina
  for (let i = 0; i < 360; i++) {
    const x = (i * 137) % size;
    const y = (i * 293) % size;
    actx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(20,26,38,0.1)';
    actx.beginPath();
    actx.arc(x, y, 4 + (i % 9), 0, Math.PI * 2);
    actx.fill();
  }

  // Deep armor fissure cracks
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

    ectx.strokeStyle = '#dcebff';
    ectx.lineWidth = 3.5;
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

function createSeedEmblemTexture(bg = '#1b2030', stroke = '#f2f7ff'): THREE.CanvasTexture {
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
 * Act 1.5 — presentation of the Campanario de la Estrella Lejana.
 *
 * The Santuario del Campanario: the great cracked bell that once answered hangs
 * behind the Seed rose window while white roots press against the glass from
 * outside; vigil candles gutter on the pillars; chains dangle from the vault.
 * The knight rises from its kneel, turns, lifts the bell-hammer… and for a
 * heartbeat something behind the visor cries like a child.
 */
export class TowerBossIntroScene {
  private container: HTMLElement;
  private callbacks: TowerBossIntroCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private resizeObserver: ResizeObserver;
  private timeline: gsap.core.Timeline;
  private knightGroup = new THREE.Group();
  private hammerPivot = new THREE.Group();
  private offArmPivot = new THREE.Group();
  private cape: THREE.Mesh | null = null;
  private bells: THREE.Group[] = [];
  private chains: THREE.Group[] = [];
  private roots: THREE.Mesh[] = [];
  private dust: THREE.Points;
  private dustPositions: Float32Array;
  private slamBurst: THREE.Points;
  private burstPositions: Float32Array;
  private burstVel: Float32Array;
  private slamLight: THREE.PointLight;
  private visorMat: THREE.MeshStandardMaterial;
  private candleLights: THREE.PointLight[] = [];
  private anim = {
    camX: -3.2,
    camY: 1.1,
    camZ: 9.5,
    lookX: 0,
    lookY: 1.6,
    lookZ: 0,
    knightRise: 0,
    knightTurn: 1,
    hammerAngle: -0.35,
    slamGlow: 0,
    visorFlicker: 0,
    fadeAlpha: 1,
  };
  private disposed = false;
  private finishing = false;
  private elapsed = 0;
  private lastTs = 0;
  private frameId = 0;
  private pendingTimer: number | null = null;
  private disposables: Array<{ dispose: () => void }> = [];

  constructor(container: HTMLElement, callbacks: TowerBossIntroCallbacks) {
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
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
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
    this.scene.background = new THREE.Color('#090b12');
    this.scene.fog = new THREE.FogExp2('#0d101b', 0.03);

    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 100);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.68;

    // Dramatic cool liturgical key light + silver rim backlight + slam burst light
    this.scene.add(new THREE.HemisphereLight('#bfd2f2', '#171a26', 0.5));
    const keyLight = new THREE.DirectionalLight('#eef4ff', 2.0);
    keyLight.position.set(5.5, 11, 8.5);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#9ab8eb', 1.65);
    rimLight.position.set(-4, 7.5, -8.5);
    this.scene.add(rimLight);

    this.slamLight = new THREE.PointLight('#dceaff', 0, 18, 2);
    this.slamLight.position.set(1.2, 0.8, 1.8);
    this.scene.add(this.slamLight);

    const { map: silverMap, emissiveMap: crackEmissive } = createCrackedSilverTexture();
    const seedSealTex = createSeedEmblemTexture('#242b3f', '#f4f8ff');
    const roseTex = createSeedEmblemTexture('#121826', '#dceaff');
    this.disposables.push(silverMap, crackEmissive, seedSealTex, roseTex);

    const silverMat = new THREE.MeshStandardMaterial({
      color: '#dfe6f5',
      map: silverMap,
      emissive: '#9dc4ff',
      emissiveMap: crackEmissive,
      emissiveIntensity: 0.72,
      metalness: 0.88,
      roughness: 0.28,
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#2d3448', metalness: 0.72, roughness: 0.45 });
    const cloakMat = new THREE.MeshStandardMaterial({
      color: '#1b2030',
      roughness: 0.92,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    const sealMat = new THREE.MeshStandardMaterial({
      map: seedSealTex,
      emissive: '#d8eaff',
      emissiveMap: seedSealTex,
      emissiveIntensity: 0.5,
      metalness: 0.65,
      roughness: 0.35,
    });
    this.visorMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#e6f2ff',
      emissiveIntensity: 3.1,
    });
    const rootMat = createRootMaterial(this.disposables);
    this.disposables.push(silverMat, darkMetalMat, cloakMat, sealMat, this.visorMat, rootMat);

    // Flagstone cathedral nave floor
    const floorGeo = new THREE.CylinderGeometry(16, 16, 0.6, 36);
    const floorMat = new THREE.MeshStandardMaterial({ color: '#181c28', roughness: 0.72, metalness: 0.18 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.3;
    this.scene.add(floor);
    this.disposables.push(floorGeo, floorMat);

    // Embossed Seed of Life ring inlaid on the arena floor
    const floorSealGeo = new THREE.CircleGeometry(3.8, 48);
    const floorSealMat = new THREE.MeshStandardMaterial({
      map: roseTex,
      transparent: true,
      opacity: 0.45,
      roughness: 0.55,
      metalness: 0.45,
    });
    const floorSeal = new THREE.Mesh(floorSealGeo, floorSealMat);
    floorSeal.rotation.x = -Math.PI / 2;
    floorSeal.position.y = 0.02;
    this.scene.add(floorSeal);
    this.disposables.push(floorSealGeo, floorSealMat);

    // Grand Seed of Life Rose Window backlighting the belfry
    const roseGeo = new THREE.CircleGeometry(5.2, 48);
    const roseMat = new THREE.MeshStandardMaterial({
      map: roseTex,
      emissive: '#bcd6ff',
      emissiveMap: roseTex,
      emissiveIntensity: 0.9,
      roughness: 0.25,
      transparent: true,
      opacity: 0.86,
    });
    const rose = new THREE.Mesh(roseGeo, roseMat);
    rose.position.set(0, 5.2, -9.2);
    this.scene.add(rose);
    this.disposables.push(roseGeo, roseMat);

    const rimTorusGeo = new THREE.TorusGeometry(5.35, 0.22, 12, 48);
    const rimTorus = new THREE.Mesh(rimTorusGeo, silverMat);
    rimTorus.position.set(0, 5.2, -9.0);
    this.scene.add(rimTorus);
    this.disposables.push(rimTorusGeo);

    // The GREAT CRACKED BELL that once answered, hanging behind the rose window
    const greatBellPts = [
      new THREE.Vector2(0.3, 1.6),
      new THREE.Vector2(0.6, 1.3),
      new THREE.Vector2(0.9, 0.4),
      new THREE.Vector2(1.5, -1.0),
      new THREE.Vector2(1.9, -1.4),
      new THREE.Vector2(1.7, -1.5),
    ];
    const greatBellGeo = new THREE.LatheGeometry(greatBellPts, 28);
    const greatBellMat = new THREE.MeshStandardMaterial({
      color: '#9aa6be',
      metalness: 0.85,
      roughness: 0.4,
      emissive: '#dcebff',
      emissiveIntensity: 0.12,
    });
    const greatBell = new THREE.Mesh(greatBellGeo, greatBellMat);
    greatBell.position.set(0, 6.4, -10.6);
    this.scene.add(greatBell);
    this.disposables.push(greatBellGeo, greatBellMat);
    // Pale glow in the crack of the bell
    const crackGeo = new THREE.BoxGeometry(0.12, 2.4, 0.12);
    const crackMat = new THREE.MeshStandardMaterial({ color: '#f6f9ff', emissive: '#eef4ff', emissiveIntensity: 2.2 });
    const crack = new THREE.Mesh(crackGeo, crackMat);
    crack.position.set(0.6, 6.0, -9.5);
    crack.rotation.z = 0.35;
    this.scene.add(crack);
    this.disposables.push(crackGeo, crackMat);

    // White roots pressing against the OUTSIDE of the rose window
    const rootCurves = [
      [[-6.5, -2, -10.2], [-4.5, 2, -10.4], [-5.5, 6, -10.6], [-3.5, 10, -10.8]],
      [[6.4, -2, -10.1], [4.8, 3, -10.5], [5.6, 7, -10.7], [3.2, 11, -10.9]],
      [[-1.5, -2.5, -10.3], [-2.4, 2.5, -10.5], [-0.8, 6.5, -10.7], [-1.6, 10.5, -10.9]],
    ];
    for (const rc of rootCurves) {
      const pts = rc.map(([x, y, z]) => new THREE.Vector3(x, y, z));
      const tGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.32, 8, false);
      const mesh = new THREE.Mesh(tGeo, rootMat);
      this.roots.push(mesh);
      this.scene.add(mesh);
      this.disposables.push(tGeo);
    }

    // Gothic silver nave pillars, vigil candles & dangling chains
    const pillarGeo = new THREE.CylinderGeometry(0.42, 0.55, 13, 12);
    this.disposables.push(pillarGeo);
    const candleGeo = new THREE.CylinderGeometry(0.09, 0.11, 0.5, 8);
    const candleMat = new THREE.MeshStandardMaterial({ color: '#f0e6d2', emissive: '#ff9a4a', emissiveIntensity: 0.4 });
    const flameGeo = new THREE.SphereGeometry(0.08, 8, 8);
    const flameMat = new THREE.MeshBasicMaterial({ color: '#ffcf8a' });
    this.disposables.push(candleGeo, candleMat, flameGeo, flameMat);
    for (const px of [-5.8, 5.8]) {
      for (const pz of [-5.5, 0.5]) {
        const p = new THREE.Mesh(pillarGeo, darkMetalMat);
        p.position.set(px, 6.4, pz);
        this.scene.add(p);
        // Candle cluster at the pillar's base
        for (let k = 0; k < 3; k++) {
          const cx = px + (px > 0 ? -0.9 : 0.9) + (k - 1) * 0.26;
          const candle = new THREE.Mesh(candleGeo, candleMat);
          candle.position.set(cx, 0.25 + (k % 2) * 0.1, pz + 0.3);
          this.scene.add(candle);
          const flame = new THREE.Mesh(flameGeo, flameMat);
          flame.position.set(cx, 0.58 + (k % 2) * 0.1, pz + 0.3);
          this.scene.add(flame);
        }
        const light = new THREE.PointLight('#ff9d52', 1.4, 7, 2);
        light.position.set(px + (px > 0 ? -0.9 : 0.9), 0.9, pz + 0.5);
        this.scene.add(light);
        this.candleLights.push(light);
        // Chain dangling beside each pillar
        const g = new THREE.Group();
        g.position.set(px + (px > 0 ? -0.4 : 0.4), 11.5, pz);
        const linkGeo = new THREE.TorusGeometry(0.12, 0.03, 6, 10);
        this.disposables.push(linkGeo);
        for (let k = 0; k < 12; k++) {
          const link = new THREE.Mesh(linkGeo, darkMetalMat);
          link.position.y = -k * 0.24;
          link.rotation.y = k % 2 ? Math.PI / 2 : 0;
          g.add(link);
        }
        this.chains.push(g);
        this.scene.add(g);
      }
    }

    // Hanging sanctuary bells with clappers
    const bellLathePts = [
      new THREE.Vector2(0.18, 0.7),
      new THREE.Vector2(0.32, 0.58),
      new THREE.Vector2(0.46, 0.15),
      new THREE.Vector2(0.76, -0.45),
      new THREE.Vector2(0.92, -0.62),
    ];
    const bellGeo = new THREE.LatheGeometry(bellLathePts, 24);
    this.disposables.push(bellGeo);
    const clapperGeo = new THREE.SphereGeometry(0.1, 8, 8);
    this.disposables.push(clapperGeo);
    for (const bx of [-3.9, 3.9]) {
      const bg = new THREE.Group();
      bg.position.set(bx, 7.6, -3.5);
      const bellMesh = new THREE.Mesh(bellGeo, silverMat);
      bellMesh.position.y = -2.2;
      bg.add(bellMesh);
      const clapper = new THREE.Mesh(clapperGeo, darkMetalMat);
      clapper.position.y = -2.75;
      bg.add(clapper);
      const chainGeo = new THREE.CylinderGeometry(0.04, 0.04, 2.2, 8);
      const chain = new THREE.Mesh(chainGeo, darkMetalMat);
      chain.position.y = -0.8;
      bg.add(chain);
      this.disposables.push(chainGeo);
      this.bells.push(bg);
      this.scene.add(bg);
    }

    // Build Composite Procedural Knight: Campanario de la Estrella Lejana
    this.buildBellKnight(silverMat, darkMetalMat, cloakMat, sealMat);
    this.scene.add(this.knightGroup);

    // Floating silver dust motes
    const dustCount = 200;
    this.dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      this.dustPositions[i * 3] = (Math.random() - 0.5) * 18;
      this.dustPositions[i * 3 + 1] = Math.random() * 9;
      this.dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 16;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(this.dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: '#e6f0ff',
      size: 0.075,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    this.dust = new THREE.Points(dustGeo, dustMat);
    this.scene.add(this.dust);
    this.disposables.push(dustGeo, dustMat);

    // Slam dust burst (hidden until the hammer lands)
    const burstCount = 120;
    this.burstPositions = new Float32Array(burstCount * 3);
    this.burstVel = new Float32Array(burstCount * 3);
    for (let i = 0; i < burstCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 3.5;
      this.burstVel[i * 3] = Math.cos(a) * spd;
      this.burstVel[i * 3 + 1] = 1 + Math.random() * 3;
      this.burstVel[i * 3 + 2] = Math.sin(a) * spd * 0.6;
    }
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(this.burstPositions, 3));
    const burstMat = new THREE.PointsMaterial({
      color: '#dfe8f6',
      size: 0.12,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.slamBurst = new THREE.Points(burstGeo, burstMat);
    this.scene.add(this.slamBurst);
    this.disposables.push(burstGeo, burstMat);

    // Cinematic timeline (~9s): kneel → rise → turn → tolls → slam → child's echo
    this.timeline = gsap.timeline({ onComplete: () => this.finish() });
    this.timeline
      .to(this.anim, { fadeAlpha: 0, duration: 0.9, ease: 'power2.out' }, 0)
      .call(() => this.callbacks.onBellToll(0.85), [], 0.35)
      .call(
        () =>
          this.callbacks.onCaptionChange({
            title: 'Bajo la bóveda de plata agrietada…',
            subtitle: 'Santuario del Campanario',
          }),
        [],
        0.7
      )
      .to(this.anim, { knightRise: 1, duration: 2.6, ease: 'power2.out' }, 1.3)
      .to(
        this.anim,
        { camX: 0, camY: 3.2, camZ: 8.6, lookX: 0, lookY: 2.5, lookZ: 0, duration: 3.4, ease: 'power2.inOut' },
        1.0
      )
      .call(() => this.callbacks.onBellToll(1.0), [], 3.1)
      .to(this.anim, { knightTurn: 0, duration: 0.9, ease: 'power2.inOut' }, 3.3)
      .call(
        () =>
          this.callbacks.onCaptionChange({
            title: 'Campanario de la Estrella Lejana',
            subtitle: 'El Caballero de la Campana Agrietada',
          }),
        [],
        3.6
      )
      .to(this.anim, { hammerAngle: -1.45, duration: 1.0, ease: 'power2.out' }, 4.2)
      .to(this.anim, { camX: 2.4, camY: 2.6, camZ: 6.4, lookX: 0.4, lookY: 2.4, duration: 1.7, ease: 'power2.inOut' }, 4.2)
      .to(this.anim, { hammerAngle: 1.15, duration: 0.22, ease: 'power4.in' }, 5.5)
      .call(() => this.triggerSlam(), [], 5.74)
      .to(this.anim, { slamGlow: 0, duration: 1.1, ease: 'power2.out' }, 5.78)
      .to(this.anim, { visorFlicker: 1, duration: 0.5, ease: 'power2.in' }, 6.3)
      .call(() => this.callbacks.onInfantCry?.(), [], 6.45)
      .to(this.anim, { visorFlicker: 0, duration: 1.4, ease: 'power2.out' }, 7.0)
      .to(this.anim, { camZ: 5.6, duration: 1.6, ease: 'power1.out' }, 5.9)
      .call(() => this.callbacks.onCaptionChange(null), [], 7.6)
      .to(this.anim, { fadeAlpha: 1, duration: 0.9, ease: 'power2.in' }, 7.7);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.lastTs = performance.now();
    this.scheduleNext();
  }

  private triggerSlam(): void {
    this.anim.slamGlow = 7.5;
    this.callbacks.onHammerSlam();
    // Kick the dust burst outward from the hammer head's landing point
    const bp = this.burstPositions;
    for (let i = 0; i < bp.length; i += 3) {
      bp[i] = 1.4;
      bp[i + 1] = 0.15;
      bp[i + 2] = 0.6;
    }
    (this.slamBurst.material as THREE.PointsMaterial).opacity = 0.85;
    this.slamBurst.geometry.attributes.position.needsUpdate = true;
    this.slamBurst.userData.life = 1;
  }

  private buildBellKnight(
    silverMat: THREE.Material,
    darkMetalMat: THREE.Material,
    cloakMat: THREE.Material,
    sealMat: THREE.Material
  ): void {
    // Greaves with knee cops
    const legGeo = new THREE.CylinderGeometry(0.3, 0.36, 1.2, 12);
    const kneeGeo = new THREE.SphereGeometry(0.3, 10, 8);
    const sabatonGeo = new THREE.BoxGeometry(0.5, 0.22, 0.7);
    for (const lx of [-0.48, 0.48]) {
      const leg = new THREE.Mesh(legGeo, silverMat);
      leg.position.set(lx, 0.72, 0);
      this.knightGroup.add(leg);
      const knee = new THREE.Mesh(kneeGeo, silverMat);
      knee.position.set(lx, 1.28, 0.14);
      this.knightGroup.add(knee);
      const sabaton = new THREE.Mesh(sabatonGeo, darkMetalMat);
      sabaton.position.set(lx, 0.11, 0.18);
      this.knightGroup.add(sabaton);
    }
    this.disposables.push(legGeo, kneeGeo, sabatonGeo);

    // Faulds: flared skirt of plates
    const fauldGeo = new THREE.CylinderGeometry(0.95, 0.62, 0.6, 12, 1, true);
    const fauld = new THREE.Mesh(fauldGeo, darkMetalMat);
    fauld.position.set(0, 1.6, 0);
    this.knightGroup.add(fauld);
    this.disposables.push(fauldGeo);

    // Broad sculpted cuirass with a gorget
    const torsoGeo = new THREE.BoxGeometry(1.55, 1.65, 0.96);
    const torso = new THREE.Mesh(torsoGeo, silverMat);
    torso.position.set(0, 2.35, 0);
    this.knightGroup.add(torso);
    const gorgetGeo = new THREE.TorusGeometry(0.44, 0.1, 8, 20);
    const gorget = new THREE.Mesh(gorgetGeo, silverMat);
    gorget.rotation.x = Math.PI / 2;
    gorget.position.set(0, 3.12, 0.02);
    this.knightGroup.add(gorget);
    this.disposables.push(torsoGeo, gorgetGeo);

    // Seed of Life breastplate seal disc
    const sealGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.12, 24);
    const seal = new THREE.Mesh(sealGeo, sealMat);
    seal.rotation.x = Math.PI / 2;
    seal.position.set(0, 2.48, 0.5);
    this.knightGroup.add(seal);
    this.disposables.push(sealGeo);

    // Flared gothic pauldrons, stacked in two tiers
    const pGeo = new THREE.SphereGeometry(0.62, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.65);
    const pRimGeo = new THREE.TorusGeometry(0.58, 0.05, 6, 20, Math.PI);
    for (const side of [-1, 1]) {
      const pauldron = new THREE.Mesh(pGeo, silverMat);
      pauldron.position.set(side * 1.05, 2.95, 0);
      pauldron.rotation.z = -side * 0.35;
      this.knightGroup.add(pauldron);
      const rim = new THREE.Mesh(pRimGeo, silverMat);
      rim.position.set(side * 1.05, 2.95, 0);
      rim.rotation.set(Math.PI / 2, -side * 0.35, 0);
      this.knightGroup.add(rim);
      // Pale stalk: the bloom has already found the armour
      const stalkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 1.15, 3.1, -0.1),
        new THREE.Vector3(side * 1.3, 3.45, 0.02),
        new THREE.Vector3(side * 1.22, 3.75, 0.1),
      ]);
      const stalkGeo = new THREE.TubeGeometry(stalkCurve, 8, 0.028, 6, false);
      const stalk = new THREE.Mesh(stalkGeo, silverMat);
      this.knightGroup.add(stalk);
      this.disposables.push(stalkGeo);
    }
    this.disposables.push(pGeo, pRimGeo);

    // Off-hand arm gripping the haft lower down
    const offArmGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.85, 10);
    const offArm = new THREE.Mesh(offArmGeo, silverMat);
    offArm.position.set(0, -0.3, 0);
    offArm.rotation.z = -0.5;
    this.offArmPivot.add(offArm);
    this.offArmPivot.position.set(-1.0, 2.75, 0.1);
    this.knightGroup.add(this.offArmPivot);
    this.disposables.push(offArmGeo);

    // Cathedral crown helm with glowing vertical visor
    const helmGeo = new THREE.CylinderGeometry(0.34, 0.48, 0.92, 12);
    const helm = new THREE.Mesh(helmGeo, silverMat);
    helm.position.set(0, 3.68, 0.05);
    this.knightGroup.add(helm);
    const crownGeo = new THREE.TorusGeometry(0.36, 0.05, 8, 18);
    const crown = new THREE.Mesh(crownGeo, silverMat);
    crown.rotation.x = Math.PI / 2;
    crown.position.set(0, 4.1, 0.05);
    this.knightGroup.add(crown);
    const spireGeo = new THREE.ConeGeometry(0.28, 0.72, 8);
    const spire = new THREE.Mesh(spireGeo, silverMat);
    spire.position.set(0, 4.46, 0.05);
    this.knightGroup.add(spire);
    const visorGeo = new THREE.BoxGeometry(0.11, 0.44, 0.12);
    const visor = new THREE.Mesh(visorGeo, this.visorMat);
    visor.position.set(0, 3.7, 0.46);
    this.knightGroup.add(visor);
    this.disposables.push(helmGeo, crownGeo, spireGeo, visorGeo);

    // Tattered cape
    const capeGeo = new THREE.PlaneGeometry(1.75, 2.9, 6, 8);
    this.cape = new THREE.Mesh(capeGeo, cloakMat);
    this.cape.position.set(0, 1.95, -0.58);
    this.cape.rotation.x = 0.16;
    this.knightGroup.add(this.cape);
    this.disposables.push(capeGeo);

    // Halo behind helm
    const haloGeo = new THREE.TorusGeometry(0.82, 0.035, 8, 36);
    const halo = new THREE.Mesh(haloGeo, sealMat);
    halo.position.set(0, 3.9, -0.35);
    this.knightGroup.add(halo);
    this.disposables.push(haloGeo);

    // Articulated hammer arm & colossal Bell-Hammer with Seed of Life emblem
    const armGeo = new THREE.CylinderGeometry(0.15, 0.17, 0.9, 10);
    const arm = new THREE.Mesh(armGeo, silverMat);
    arm.position.set(0, -0.3, 0);
    this.hammerPivot.add(arm);
    this.disposables.push(armGeo);
    this.hammerPivot.position.set(1.18, 2.7, 0.35);
    const shaftGeo = new THREE.CylinderGeometry(0.085, 0.085, 3.45, 10);
    const shaft = new THREE.Mesh(shaftGeo, darkMetalMat);
    shaft.position.set(0, 1.15, 0.1);
    this.hammerPivot.add(shaft);
    this.disposables.push(shaftGeo);

    const bellPts = [
      new THREE.Vector2(0.24, 0.65),
      new THREE.Vector2(0.45, 0.42),
      new THREE.Vector2(0.68, -0.25),
      new THREE.Vector2(0.88, -0.55),
    ];
    const headGeo = new THREE.LatheGeometry(bellPts, 24);
    const head = new THREE.Mesh(headGeo, silverMat);
    head.position.set(0, 2.55, 0.1);
    head.rotation.z = Math.PI / 2;
    this.hammerPivot.add(head);
    this.disposables.push(headGeo);

    const stampGeo = new THREE.CircleGeometry(0.48, 24);
    const stampF = new THREE.Mesh(stampGeo, sealMat);
    stampF.position.set(0, 2.55, 0.78);
    this.hammerPivot.add(stampF);
    const stampB = new THREE.Mesh(stampGeo, sealMat);
    stampB.position.set(0, 2.55, -0.58);
    stampB.rotation.y = Math.PI;
    this.hammerPivot.add(stampB);
    this.disposables.push(stampGeo);

    // Chain dangling from the hammer head back up to the vault
    const linkGeo = new THREE.TorusGeometry(0.1, 0.026, 6, 10);
    this.disposables.push(linkGeo);
    for (let k = 0; k < 9; k++) {
      const link = new THREE.Mesh(linkGeo, darkMetalMat);
      link.position.set(0.82, 2.75 + k * 0.21, -0.1 - k * 0.12);
      link.rotation.y = k % 2 ? Math.PI / 2 : 0;
      this.hammerPivot.add(link);
    }

    this.knightGroup.add(this.hammerPivot);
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

    // Kneeling → towering posture, then turn to face the player
    const riseY = -0.78 * (1 - this.anim.knightRise);
    this.knightGroup.position.y = riseY;
    this.knightGroup.rotation.x = 0.22 * (1 - this.anim.knightRise);
    this.knightGroup.rotation.y = Math.PI * this.anim.knightTurn;
    this.hammerPivot.rotation.x = this.anim.hammerAngle;
    this.offArmPivot.rotation.x = this.anim.hammerAngle * 0.5 - 0.3;
    if (this.cape) {
      this.cape.rotation.x = 0.16 + Math.sin(this.elapsed * 1.6) * 0.04 + this.anim.knightRise * 0.1;
    }

    for (let i = 0; i < this.bells.length; i++) {
      this.bells[i].rotation.z = Math.sin(this.elapsed * 0.9 + i * 1.9) * 0.08;
    }
    for (let i = 0; i < this.chains.length; i++) {
      this.chains[i].rotation.z = Math.sin(this.elapsed * 0.7 + i * 1.3) * 0.05;
    }
    for (let i = 0; i < this.roots.length; i++) {
      this.roots[i].rotation.z = Math.sin(this.elapsed * 0.3 + i * 1.1) * 0.02;
    }
    for (let i = 0; i < this.candleLights.length; i++) {
      this.candleLights[i].intensity = 1.2 + Math.sin(this.elapsed * 11 + i * 2.3) * 0.25 + Math.sin(this.elapsed * 23 + i) * 0.12;
    }

    // The child's echo: the visor flickers pale behind the slit
    const flick = this.anim.visorFlicker;
    this.visorMat.emissive.setRGB(0.9 + flick * 0.1, 0.95, 1);
    this.visorMat.emissiveIntensity = 3.1 + flick * 3.2 * (0.6 + Math.sin(this.elapsed * 9) * 0.4);

    // Drift silver dust gently
    const pos = this.dustPositions;
    for (let i = 0; i < pos.length; i += 3) {
      pos[i + 1] -= dt * 0.22;
      if (pos[i + 1] < 0) pos[i + 1] = 8.8;
    }
    this.dust.geometry.attributes.position.needsUpdate = true;

    // Slam dust burst
    const burstLife = (this.slamBurst.userData.life as number | undefined) ?? 0;
    if (burstLife > 0) {
      const nl = Math.max(0, burstLife - dt * 0.9);
      this.slamBurst.userData.life = nl;
      const bp = this.burstPositions;
      for (let i = 0; i < bp.length; i += 3) {
        bp[i] += this.burstVel[i] * dt;
        bp[i + 1] += this.burstVel[i + 1] * dt;
        bp[i + 2] += this.burstVel[i + 2] * dt;
        this.burstVel[i + 1] -= dt * 6;
      }
      this.slamBurst.geometry.attributes.position.needsUpdate = true;
      (this.slamBurst.material as THREE.PointsMaterial).opacity = nl * 0.85;
    }

    this.slamLight.intensity = this.anim.slamGlow;
    const shake = this.anim.slamGlow > 0.4 ? (Math.random() - 0.5) * 0.14 : 0;
    _camPos.set(this.anim.camX + shake, this.anim.camY + shake, this.anim.camZ);
    _lookTarget.set(this.anim.lookX, this.anim.lookY, this.anim.lookZ);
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
