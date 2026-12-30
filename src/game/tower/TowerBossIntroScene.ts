import gsap from 'gsap';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { animateProtagonistWalk, createProtagonistRig, type ProtagonistRig } from './protagonist3d';
import { createRootMaterial } from './rootMaterial';
import {
  createCrackedSilverTexture,
  createSeedEmblemTexture,
  createSoftCircleTexture,
  detectSoftwareGl,
} from './shared3d';

export interface TowerBossCaption {
  title: string;
  subtitle?: string;
}

export interface TowerBossIntroCallbacks {
  onCaptionChange: (caption: TowerBossCaption | null) => void;
  onFadeChange: (alpha: number) => void;
  onBellToll: (pitch: number) => void;
  onHammerSlam: () => void;
  onSlashImpact?: () => void;
  onFootstep?: () => void;
  onComplete: () => void;
  onInfantCry?: () => void;
}

const _camPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();

/**
 * Act 1.5 — Santuario del Campanario 3D cinematic scene.
 *
 * Supports two modes:
 *  - 'intro': The protagonist walks into the sanctuary hall. The Campanario de la
 *    Estrella Lejana rises, turns, and slams its Bell-Hammer onto the stone floor.
 *    The protagonist tilts their head sideways and raises their serrated greatsword,
 *    pointing straight at the knight's neck as battle begins.
 *  - 'outro': After defeating the boss, the protagonist strides up to the broken,
 *    kneeling knight and drives the greatsword through its cracked neck/visor in 3D,
 *    shattering it into pale white spores before it collapses.
 */
export class TowerBossIntroScene {
  private container: HTMLElement;
  private callbacks: TowerBossIntroCallbacks;
  private mode: 'intro' | 'outro';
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
  private headGroup = new THREE.Group();
  private cape: THREE.Mesh | null = null;
  private protagonist: ProtagonistRig;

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
    camX: -3.6,
    camY: 1.8,
    camZ: 10.6,
    lookX: 0,
    lookY: 2.0,
    lookZ: 0,
    knightRise: 0,
    knightTurn: 1,
    knightCollapse: 0,
    hammerAngle: -0.35,
    slamGlow: 0,
    visorFlicker: 0,
    fadeAlpha: 1,
    // Protagonist choreography
    heroZ: 7.4,
    heroX: -0.8,
    heroWalk: 0,
    heroPoint: 0,
    heroHeadTilt: 0,
    heroSlash: 0,
    heroBodyY: 0,
  };

  private heroWalkPhase = 0;
  private lastStepSign = 1;
  private disposed = false;
  private finishing = false;
  private elapsed = 0;
  private lastTs = 0;
  private frameId = 0;
  private pendingTimer: number | null = null;
  private disposables: Array<{ dispose: () => void }> = [];

  constructor(
    container: HTMLElement,
    callbacks: TowerBossIntroCallbacks,
    mode: 'intro' | 'outro' = 'intro'
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.mode = mode;
    this.isSoftwareGl = detectSoftwareGl();

    const w = Math.max(320, container.clientWidth || window.innerWidth);
    const h = Math.max(240, container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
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
    this.scene.fog = new THREE.FogExp2('#0d101b', 0.028);

    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 100);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.7;

    this.scene.add(new THREE.HemisphereLight('#c4d6f5', '#171a26', 0.52));
    const keyLight = new THREE.DirectionalLight('#f2f7ff', 2.05);
    keyLight.position.set(5.5, 11, 8.5);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#a8c4f0', 1.75);
    rimLight.position.set(-4, 7.5, -8.5);
    this.scene.add(rimLight);

    this.slamLight = new THREE.PointLight('#ffffff', 0, 22, 2);
    this.slamLight.position.set(0.6, 1.4, 2.0);
    this.scene.add(this.slamLight);

    const { map: silverMap, emissiveMap: crackEmissive } = createCrackedSilverTexture();
    const seedSealTex = createSeedEmblemTexture('#242b3f', '#f4f8ff');
    const roseTex = createSeedEmblemTexture('#121826', '#dceaff');
    const softGlowTex = createSoftCircleTexture(
      'rgba(255, 255, 255, 1)',
      'rgba(220, 234, 255, 0.5)',
      'rgba(200, 220, 255, 0)'
    );
    this.disposables.push(silverMap, crackEmissive, seedSealTex, roseTex, softGlowTex);

    const silverMat = new THREE.MeshStandardMaterial({
      color: '#dfe6f5',
      map: silverMap,
      emissive: '#e8f1ff',
      emissiveMap: crackEmissive,
      emissiveIntensity: mode === 'outro' ? 1.85 : 0.72,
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
      emissive: '#eef5ff',
      emissiveMap: seedSealTex,
      emissiveIntensity: mode === 'outro' ? 0.9 : 0.5,
      metalness: 0.65,
      roughness: 0.35,
    });
    this.visorMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#ffffff',
      emissiveIntensity: mode === 'outro' ? 4.2 : 3.0,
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

    const floorSealGeo = new THREE.CircleGeometry(3.8, 48);
    const floorSealMat = new THREE.MeshStandardMaterial({
      map: roseTex,
      transparent: true,
      opacity: 0.48,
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
      emissive: '#cfe3ff',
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

    // The great cracked bell behind the rose window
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
      emissive: '#eef5ff',
      emissiveIntensity: 0.14,
    });
    const greatBell = new THREE.Mesh(greatBellGeo, greatBellMat);
    greatBell.position.set(0, 6.4, -10.6);
    this.scene.add(greatBell);
    this.disposables.push(greatBellGeo, greatBellMat);

    const crackGeo = new THREE.BoxGeometry(0.12, 2.4, 0.12);
    const crackMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 2.4 });
    const crack = new THREE.Mesh(crackGeo, crackMat);
    crack.position.set(0.6, 6.0, -9.5);
    crack.rotation.z = 0.35;
    this.scene.add(crack);
    this.disposables.push(crackGeo, crackMat);

    // White roots pressing against the outside of the rose window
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

    // Nave pillars, vigil candles & dangling chains
    const pillarGeo = new THREE.CylinderGeometry(0.42, 0.55, 13, 12);
    this.disposables.push(pillarGeo);
    const candleGeo = new THREE.CylinderGeometry(0.09, 0.11, 0.5, 8);
    const candleMat = new THREE.MeshStandardMaterial({ color: '#f0e6d2', emissive: '#b9cce8', emissiveIntensity: 0.35 });
    const flameGeo = new THREE.SphereGeometry(0.08, 8, 8);
    const flameMat = new THREE.MeshBasicMaterial({ color: '#e6f0ff' });
    this.disposables.push(candleGeo, candleMat, flameGeo, flameMat);
    for (const px of [-5.8, 5.8]) {
      for (const pz of [-5.5, 0.5]) {
        const p = new THREE.Mesh(pillarGeo, darkMetalMat);
        p.position.set(px, 6.4, pz);
        this.scene.add(p);
        for (let k = 0; k < 3; k++) {
          const cx = px + (px > 0 ? -0.9 : 0.9) + (k - 1) * 0.26;
          const candle = new THREE.Mesh(candleGeo, candleMat);
          candle.position.set(cx, 0.25 + (k % 2) * 0.1, pz + 0.3);
          this.scene.add(candle);
          const flame = new THREE.Mesh(flameGeo, flameMat);
          flame.position.set(cx, 0.58 + (k % 2) * 0.1, pz + 0.3);
          this.scene.add(flame);
        }
        const light = new THREE.PointLight('#dceaff', 1.25, 7, 2);
        light.position.set(px + (px > 0 ? -0.9 : 0.9), 0.9, pz + 0.5);
        this.scene.add(light);
        this.candleLights.push(light);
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

    // Hanging sanctuary bells
    const bellLathePts = [
      new THREE.Vector2(0.18, 0.7),
      new THREE.Vector2(0.32, 0.58),
      new THREE.Vector2(0.46, 0.15),
      new THREE.Vector2(0.76, -0.45),
      new THREE.Vector2(0.92, -0.62),
    ];
    const bellGeo = new THREE.LatheGeometry(bellLathePts, 24);
    const clapperGeo = new THREE.SphereGeometry(0.1, 8, 8);
    this.disposables.push(bellGeo, clapperGeo);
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

    // Composite 3D Bell Knight
    this.buildBellKnight(silverMat, darkMetalMat, cloakMat, sealMat);
    this.scene.add(this.knightGroup);

    // 3D Red-Cloaked Protagonist
    this.protagonist = createProtagonistRig(this.disposables);
    this.protagonist.root.rotation.y = Math.PI; // Facing -Z toward the boss
    this.protagonist.root.scale.setScalar(1.06);
    this.scene.add(this.protagonist.root);

    // Soft circular drifting silver dust motes (NO square pixels)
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
      map: softGlowTex,
      color: '#e8f1ff',
      size: 0.22,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    this.dust = new THREE.Points(dustGeo, dustMat);
    this.scene.add(this.dust);
    this.disposables.push(dustGeo, dustMat);

    // Soft circular impact/execution burst
    const burstCount = 150;
    this.burstPositions = new Float32Array(burstCount * 3);
    this.burstVel = new Float32Array(burstCount * 3);
    for (let i = 0; i < burstCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 4.2;
      this.burstVel[i * 3] = Math.cos(a) * spd;
      this.burstVel[i * 3 + 1] = 1.2 + Math.random() * 3.8;
      this.burstVel[i * 3 + 2] = Math.sin(a) * spd * 0.7;
    }
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(this.burstPositions, 3));
    const burstMat = new THREE.PointsMaterial({
      map: softGlowTex,
      color: '#ffffff',
      size: 0.34,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.slamBurst = new THREE.Points(burstGeo, burstMat);
    this.scene.add(this.slamBurst);
    this.disposables.push(burstGeo, burstMat);

    // Mode-specific choreography
    this.timeline = gsap.timeline({ onComplete: () => this.finish() });
    if (mode === 'intro') {
      this.buildIntroTimeline();
    } else {
      this.buildOutroTimeline();
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.lastTs = performance.now();
    this.scheduleNext();
  }

  private buildIntroTimeline(): void {
    this.anim.knightRise = 0;
    this.anim.knightTurn = 1;
    this.anim.heroZ = 8.4;
    this.anim.heroX = -0.3;
    this.anim.camX = 2.2;
    this.anim.camY = 2.4;
    this.anim.camZ = 12.2;
    this.anim.lookX = 0;
    this.anim.lookY = 2.0;
    this.anim.lookZ = -1.0;

    this.timeline
      .to(this.anim, { fadeAlpha: 0, duration: 0.85, ease: 'power2.out' }, 0)
      .call(() => this.callbacks.onBellToll(0.85), [], 0.25)
      // Protagonist walks into the sanctuary hall
      .to(this.anim, { heroWalk: 1, duration: 0.15 }, 0.15)
      .to(this.anim, { heroZ: 4.1, duration: 2.35, ease: 'power1.inOut' }, 0.2)
      .to(this.anim, { heroWalk: 0, duration: 0.2 }, 2.5)
      .call(
        () =>
          this.callbacks.onCaptionChange({
            title: 'Bajo la bóveda de plata agrietada…',
            subtitle: 'Santuario del Campanario',
          }),
        [],
        0.55
      )
      // Knight rises & turns toward the intruder
      .to(this.anim, { knightRise: 1, duration: 2.1, ease: 'power2.out' }, 1.2)
      .to(this.anim, { knightTurn: 0, duration: 0.85, ease: 'power2.inOut' }, 2.7)
      .to(
        this.anim,
        { camX: -2.4, camY: 2.6, camZ: 8.8, lookX: 0, lookY: 2.5, lookZ: 0.2, duration: 2.4, ease: 'power2.inOut' },
        1.1
      )
      .call(() => this.callbacks.onBellToll(1.0), [], 2.75)
      .call(
        () =>
          this.callbacks.onCaptionChange({
            title: 'Campanario de la Estrella Lejana',
            subtitle: 'El Caballero de la Campana Agrietada',
          }),
        [],
        3.2
      )
      // Raises Bell-Hammer & slams the stone floor!
      .to(this.anim, { hammerAngle: -1.48, duration: 0.85, ease: 'power2.out' }, 3.35)
      .to(this.anim, { hammerAngle: 1.18, duration: 0.2, ease: 'power4.in' }, 4.32)
      .call(() => this.triggerBurst(1.2, 0.2, 0.8, 8.2), [], 4.54)
      .to(this.anim, { slamGlow: 0, duration: 1.0, ease: 'power2.out' }, 4.58)
      // Cut to dramatic angle: protagonist tilts head sideways & points greatsword straight at the boss's neck!
      .call(() => this.callbacks.onCaptionChange(null), [], 5.25)
      .to(
        this.anim,
        { camX: 2.4, camY: 2.25, camZ: 5.5, lookX: -0.15, lookY: 2.05, lookZ: 2.8, duration: 0.95, ease: 'power3.inOut' },
        5.0
      )
      .to(this.anim, { heroPoint: 1, heroHeadTilt: 1, duration: 0.65, ease: 'power3.out' }, 5.55)
      .to(this.anim, { visorFlicker: 1, duration: 0.45, ease: 'power2.in' }, 5.95)
      .call(() => this.callbacks.onInfantCry?.(), [], 6.05)
      .to(this.anim, { visorFlicker: 0, duration: 1.1, ease: 'power2.out' }, 6.45)
      .to(this.anim, { camZ: 5.0, duration: 1.1, ease: 'power1.out' }, 6.2)
      .to(this.anim, { fadeAlpha: 1, duration: 0.68, ease: 'power2.in' }, 7.05);
  }

  private buildOutroTimeline(): void {
    // Broken knight kneeling facing the camera, white light bleeding from armor cracks
    this.anim.knightRise = 0.22;
    this.anim.knightTurn = 0;
    this.anim.knightCollapse = 0;
    this.anim.hammerAngle = 1.28;
    this.anim.visorFlicker = 0.7;
    this.anim.heroX = 0.1;
    this.anim.heroZ = 4.6;
    this.anim.heroPoint = 0.3;
    this.anim.camX = 3.2;
    this.anim.camY = 2.4;
    this.anim.camZ = 6.2;
    this.anim.lookX = 0;
    this.anim.lookY = 2.0;
    this.anim.lookZ = 0.6;

    this.timeline
      .to(this.anim, { fadeAlpha: 0, duration: 0.55, ease: 'power2.out' }, 0)
      .call(() => this.callbacks.onBellToll(0.62), [], 0.2)
      .call(
        () =>
          this.callbacks.onCaptionChange({
            title: 'El último tañido.',
          }),
        [],
        0.4
      )
      // Protagonist strides steadily straight toward the kneeling boss
      .to(this.anim, { heroWalk: 1, duration: 0.15 }, 0.35)
      .to(this.anim, { heroZ: 2.05, duration: 1.5, ease: 'power1.inOut' }, 0.4)
      .to(this.anim, { heroWalk: 0, heroPoint: 0, duration: 0.15 }, 1.9)
      // Swing up & leap-drive the greatsword straight through the knight's cracked neck/visor!
      .to(this.anim, { heroSlash: 0.32, heroBodyY: 0.55, duration: 0.42, ease: 'power2.out' }, 1.95)
      .to(
        this.anim,
        { camX: -2.4, camY: 2.2, camZ: 4.8, lookX: 0, lookY: 2.2, lookZ: 0.3, duration: 0.85, ease: 'power2.inOut' },
        1.6
      )
      .to(this.anim, { heroSlash: 1.0, heroBodyY: 0.0, heroZ: 1.45, duration: 0.16, ease: 'power4.in' }, 2.42)
      .call(() => {
        this.callbacks.onSlashImpact?.();
        this.callbacks.onHammerSlam();
        this.triggerBurst(0, 2.55, 0.35, 11.5);
      }, [], 2.58)
      .call(() => this.callbacks.onInfantCry?.(), [], 2.75)
      .to(this.anim, { slamGlow: 0, visorFlicker: 0, duration: 1.45, ease: 'power2.out' }, 2.68)
      // The knight collapses forward in defeat as white spores scatter upward
      .to(this.anim, { knightCollapse: 1, knightRise: 0, duration: 1.55, ease: 'power3.inOut' }, 2.95)
      .to(this.anim, { heroSlash: 0.15, heroZ: 2.15, duration: 0.8, ease: 'power2.out' }, 3.45)
      .call(() => this.callbacks.onCaptionChange(null), [], 4.35)
      .to(this.anim, { camZ: 6.4, camY: 2.8, duration: 1.4, ease: 'power1.out' }, 3.8)
      .to(this.anim, { fadeAlpha: 1, duration: 0.85, ease: 'power2.in' }, 4.6);
  }

  private triggerBurst(x: number, y: number, z: number, glow: number): void {
    this.anim.slamGlow = glow;
    this.slamLight.position.set(x, y + 0.5, z + 0.6);
    if (this.mode === 'intro') {
      this.callbacks.onHammerSlam();
    }
    const bp = this.burstPositions;
    for (let i = 0; i < bp.length; i += 3) {
      bp[i] = x;
      bp[i + 1] = y;
      bp[i + 2] = z;
    }
    (this.slamBurst.material as THREE.PointsMaterial).opacity = 0.92;
    this.slamBurst.geometry.attributes.position.needsUpdate = true;
    this.slamBurst.userData.life = 1.25;
  }

  private buildBellKnight(
    silverMat: THREE.Material,
    darkMetalMat: THREE.Material,
    cloakMat: THREE.Material,
    sealMat: THREE.Material
  ): void {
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

    const fauldGeo = new THREE.CylinderGeometry(0.95, 0.62, 0.6, 12, 1, true);
    const fauld = new THREE.Mesh(fauldGeo, darkMetalMat);
    fauld.position.set(0, 1.6, 0);
    this.knightGroup.add(fauld);
    this.disposables.push(fauldGeo);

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

    const sealGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.12, 24);
    const seal = new THREE.Mesh(sealGeo, sealMat);
    seal.rotation.x = Math.PI / 2;
    seal.position.set(0, 2.48, 0.5);
    this.knightGroup.add(seal);
    this.disposables.push(sealGeo);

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

    const offArmGeo = new THREE.CylinderGeometry(0.14, 0.16, 0.85, 10);
    const offArm = new THREE.Mesh(offArmGeo, silverMat);
    offArm.position.set(0, -0.3, 0);
    offArm.rotation.z = -0.5;
    this.offArmPivot.add(offArm);
    this.offArmPivot.position.set(-1.0, 2.75, 0.1);
    this.knightGroup.add(this.offArmPivot);
    this.disposables.push(offArmGeo);

    // Cathedral crown helm
    this.headGroup.position.set(0, 3.25, 0.05);
    const helmGeo = new THREE.CylinderGeometry(0.34, 0.48, 0.92, 12);
    const helm = new THREE.Mesh(helmGeo, silverMat);
    helm.position.set(0, 0.43, 0);
    this.headGroup.add(helm);
    const crownGeo = new THREE.TorusGeometry(0.36, 0.05, 8, 18);
    const crown = new THREE.Mesh(crownGeo, silverMat);
    crown.rotation.x = Math.PI / 2;
    crown.position.set(0, 0.85, 0);
    this.headGroup.add(crown);
    const spireGeo = new THREE.ConeGeometry(0.28, 0.72, 8);
    const spire = new THREE.Mesh(spireGeo, silverMat);
    spire.position.set(0, 1.21, 0);
    this.headGroup.add(spire);
    const visorGeo = new THREE.BoxGeometry(0.11, 0.44, 0.12);
    const visor = new THREE.Mesh(visorGeo, this.visorMat);
    visor.position.set(0, 0.45, 0.41);
    this.headGroup.add(visor);
    this.knightGroup.add(this.headGroup);
    this.disposables.push(helmGeo, crownGeo, spireGeo, visorGeo);

    const capeGeo = new THREE.PlaneGeometry(1.75, 2.9, 6, 8);
    this.cape = new THREE.Mesh(capeGeo, cloakMat);
    this.cape.position.set(0, 1.95, -0.58);
    this.cape.rotation.x = 0.16;
    this.knightGroup.add(this.cape);
    this.disposables.push(capeGeo);

    const haloGeo = new THREE.TorusGeometry(0.82, 0.035, 8, 36);
    const halo = new THREE.Mesh(haloGeo, sealMat);
    halo.position.set(0, 3.9, -0.35);
    this.knightGroup.add(halo);
    this.disposables.push(haloGeo);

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

    // Knight posture
    const riseY = -0.82 * (1 - this.anim.knightRise) - this.anim.knightCollapse * 0.65;
    this.knightGroup.position.y = riseY;
    this.knightGroup.rotation.x = 0.22 * (1 - this.anim.knightRise) + this.anim.knightCollapse * 1.15;
    this.knightGroup.rotation.y = Math.PI * this.anim.knightTurn;
    this.hammerPivot.rotation.x = this.anim.hammerAngle;
    this.offArmPivot.rotation.x = this.anim.hammerAngle * 0.5 - 0.3;
    this.headGroup.rotation.z = this.mode === 'outro' ? Math.sin(this.elapsed * 18) * 0.04 * (1 - this.anim.knightCollapse) : 0;
    if (this.cape) {
      this.cape.rotation.x = 0.16 + Math.sin(this.elapsed * 1.8) * 0.045 + this.anim.knightRise * 0.1;
    }

    // Protagonist choreography: walking, pointing at boss's neck with sideways head tilt, or execution lunge!
    this.protagonist.root.position.set(this.anim.heroX, this.anim.heroBodyY, this.anim.heroZ);
    if (this.anim.heroWalk > 0.1) {
      this.heroWalkPhase += dt * 7.2;
      const stepSign = Math.sin(this.heroWalkPhase) >= 0 ? 1 : -1;
      if (stepSign !== this.lastStepSign) {
        this.lastStepSign = stepSign;
        this.callbacks.onFootstep?.();
      }
      animateProtagonistWalk(this.protagonist, this.heroWalkPhase, this.anim.heroWalk, this.elapsed);
    } else {
      animateProtagonistWalk(this.protagonist, this.heroWalkPhase, 0.05, this.elapsed);
    }

    // Head cocked sideways menacingly pointing toward the boss's neck
    const tilt = this.anim.heroHeadTilt;
    this.protagonist.headPivot.rotation.set(-0.22 * tilt, 0.28 * tilt, -0.34 * tilt);

    // Sword arm: pointing straight toward boss's neck OR driving execution strike
    if (this.anim.heroSlash > 0.02) {
      const s = this.anim.heroSlash;
      // Raise high overhead (0..0.35), then slam forward straight through the knight's throat/visor (0.35..1.0)!
      if (s < 0.35) {
        const k = s / 0.35;
        this.protagonist.swordArmPivot.rotation.set(-1.35 * k, 0.15, -0.1);
      } else {
        const k = Math.min(1, (s - 0.35) / 0.65);
        this.protagonist.swordArmPivot.rotation.set(-1.35 + k * 1.48, 0.06, -0.05);
      }
    } else {
      const pt = this.anim.heroPoint;
      // Point forward & angled upward toward the giant knight's neck
      this.protagonist.swordArmPivot.rotation.set(0.45 - pt * 1.15, 0.12 - pt * 0.18, -0.18 + pt * 0.18);
    }

    // Ambient sanctuary motion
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
      this.candleLights[i].intensity = 1.15 + Math.sin(this.elapsed * 11 + i * 2.3) * 0.22;
    }

    // Pale white visor flicker (NO orange!)
    const flick = this.anim.visorFlicker;
    this.visorMat.emissive.setRGB(0.95 + flick * 0.05, 0.97 + flick * 0.03, 1.0);
    this.visorMat.emissiveIntensity =
      (this.mode === 'outro' ? 1.2 + flick * 4.5 : 2.8 + flick * 3.8) * (0.72 + Math.sin(this.elapsed * 10) * 0.28);

    // Drift dust gently
    const pos = this.dustPositions;
    for (let i = 0; i < pos.length; i += 3) {
      pos[i + 1] -= dt * 0.22;
      if (pos[i + 1] < 0) pos[i + 1] = 8.8;
    }
    this.dust.geometry.attributes.position.needsUpdate = true;

    // Slam / execution spore burst
    const burstLife = (this.slamBurst.userData.life as number | undefined) ?? 0;
    if (burstLife > 0) {
      const nl = Math.max(0, burstLife - dt * 0.85);
      this.slamBurst.userData.life = nl;
      const bp = this.burstPositions;
      for (let i = 0; i < bp.length; i += 3) {
        bp[i] += this.burstVel[i] * dt;
        bp[i + 1] += this.burstVel[i + 1] * dt;
        bp[i + 2] += this.burstVel[i + 2] * dt;
        this.burstVel[i + 1] -= dt * 5.2;
      }
      this.slamBurst.geometry.attributes.position.needsUpdate = true;
      (this.slamBurst.material as THREE.PointsMaterial).opacity = Math.min(1, nl * 0.82);
    }

    this.slamLight.intensity = this.anim.slamGlow;
    const shake = this.anim.slamGlow > 0.4 ? (Math.random() - 0.5) * 0.16 : 0;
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
