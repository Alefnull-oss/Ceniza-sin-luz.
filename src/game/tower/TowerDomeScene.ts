import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createRootMaterial, createTaperedRoot } from './rootMaterial';
import {
  type ProtagonistRig,
  animateProtagonistWalk,
  createProtagonistRig,
} from './protagonist3d';
import {
  createEyePupilTexture,
  createEyeScleraTexture,
  createSoftCircleTexture,
  detectSoftwareGl,
  drawSeedPattern,
} from './shared3d';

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

/** Soft vertical fade texture for the sterile false-white light beam cone. */
function createBeamAlphaTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, 'rgba(255,255,255,0.92)');
  grad.addColorStop(0.28, 'rgba(244,248,255,0.52)');
  grad.addColorStop(0.75, 'rgba(232,240,255,0.18)');
  grad.addColorStop(1.0, 'rgba(232,240,255,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);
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
  ctx.save();
  ctx.translate(150, -42);
  drawSeedPattern(ctx, 0, 0, 9, 'rgba(60, 66, 84, 0.8)', 1.6);
  ctx.restore();
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface FalseStarEye {
  group: THREE.Group;
  sclera: THREE.Mesh;
  pupil: THREE.Mesh;
  basePos: THREE.Vector3;
  scale: number;
  phase: number;
  driftSpeed: number;
}

const _camPos = new THREE.Vector3();
const _target = new THREE.Vector3();
const _eyeToNpc = new THREE.Vector3();
const _eyeRight = new THREE.Vector3();
const _eyeUp = new THREE.Vector3();
const _eyeForward = new THREE.Vector3();
const _vigiaHeadPos = new THREE.Vector3();
const _protagonistHeadPos = new THREE.Vector3();
const _eyeFocusPos = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);
const _bellWorldPos = new THREE.Vector3();

export type TowerDomeMode = 'dialogue' | 'execution';

export interface TowerDomeSceneOptions {
  mode?: TowerDomeMode;
  onFatalStrike?: () => void;
  onExecutionComplete?: () => void;
}

/**
 * Grand 3D vaulted Cathedral Dome at the apex of La Atalaya — Act 1.5.
 * In 'dialogue' mode, false-star eyes lock onto El Vigía under harsh false white light.
 * In 'execution' mode, El Vigía attempts to ring his bell, bursts with light, and the
 * Pilgrim autonomously cuts him down—dropping the room into total dead silence as
 * every false-star eye rotates to stare fixedly at the Pilgrim.
 */
export class TowerDomeScene {
  private container: HTMLElement;
  private mode: TowerDomeMode;
  private onFatalStrike?: () => void;
  private onExecutionComplete?: () => void;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private resizeObserver: ResizeObserver;
  private hemiLight: THREE.HemisphereLight;
  private starLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private oculusLight: THREE.PointLight;
  private rootLight: THREE.PointLight;
  private falseWhiteSpot: THREE.SpotLight;
  private spotBeamMat: THREE.MeshBasicMaterial;
  private spotBeamInnerMat: THREE.MeshBasicMaterial;
  private spotPoolMat: THREE.MeshBasicMaterial;
  private faceMat: THREE.MeshStandardMaterial;
  private faceLight: THREE.PointLight;
  private oculusMat: THREE.MeshStandardMaterial;
  private npcGroup = new THREE.Group();
  private wings: THREE.Mesh[] = [];
  private antennae: THREE.Mesh[] = [];
  private stalks: THREE.Mesh[] = [];
  private armGroup = new THREE.Group();
  private handBell!: THREE.Mesh;
  private droppedBell!: THREE.Mesh;
  private protagonist!: ProtagonistRig;
  private hoodGroup!: THREE.Group;
  private slashArc!: THREE.Mesh;
  private slashMat!: THREE.MeshBasicMaterial;
  private slashArcCrimson!: THREE.Mesh;
  private slashCrimsonMat!: THREE.MeshBasicMaterial;
  private impactFlashLight!: THREE.PointLight;
  private collapseRing!: THREE.Mesh;
  private collapseRingMat!: THREE.MeshBasicMaterial;
  private bellWaveRings: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }> = [];
  private execBurst!: THREE.Points;
  private execBurstMat!: THREE.PointsMaterial;
  private execBurstPos!: Float32Array;
  private execBurstVel!: Float32Array;
  private halo: THREE.Mesh;
  private haloMat!: THREE.MeshStandardMaterial;
  private spores: THREE.Points;
  private sporePositions: Float32Array;
  private rootsOutside: THREE.Group[] = [];
  private rootsInside: THREE.Group[] = [];
  private peripheralWatchers: THREE.Group[] = [];
  private falseStarEyes: FalseStarEye[] = [];
  private chainBells: THREE.Group[] = [];
  private dialogueStage = 0;
  private prevStage = 0;
  private glowLevel = 0.35;
  private syncBlinkTimer = 0;
  private nextSyncBlink = 6.2;
  private whiteBeamLevel = 0.08;
  private eyeLockBlend = 0;
  private execTimer = 0;
  private fatalFired = false;
  private completeFired = false;
  private execBlinkFired = false;
  private collapseDustFired = false;
  private pointerX = 0;
  private pointerY = 0;
  private elapsed = 0;
  private lastTs = 0;
  private frameId = 0;
  private pendingTimer: number | null = null;
  private disposed = false;
  private disposables: Array<{ dispose: () => void }> = [];

  constructor(container: HTMLElement, options: TowerDomeSceneOptions = {}) {
    this.container = container;
    this.mode = options.mode ?? 'dialogue';
    this.onFatalStrike = options.onFatalStrike;
    this.onExecutionComplete = options.onExecutionComplete;
    this.isSoftwareGl = detectSoftwareGl();

    const w = Math.max(320, container.clientWidth || window.innerWidth);
    const h = Math.max(240, container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.24;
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
    this.scene.background = new THREE.Color('#06080f');
    this.scene.fog = new THREE.FogExp2('#090d17', 0.012);

    this.camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 160);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.65;

    this.hemiLight = new THREE.HemisphereLight('#bfd3f5', '#141824', 0.42);
    this.scene.add(this.hemiLight);
    this.starLight = new THREE.DirectionalLight('#dceaff', 2.0);
    this.starLight.position.set(0, 16, -14);
    this.scene.add(this.starLight);
    this.rimLight = new THREE.DirectionalLight('#9ab8eb', 1.0);
    this.rimLight.position.set(-6, 4, 6);
    this.scene.add(this.rimLight);
    this.oculusLight = new THREE.PointLight('#dceeff', 4.2, 22, 2);
    this.oculusLight.position.set(0, 7.4, 0);
    this.scene.add(this.oculusLight);
    this.rootLight = new THREE.PointLight('#eef2ff', 2.1, 16, 2);
    this.rootLight.position.set(4.5, 3.5, -3.5);
    this.scene.add(this.rootLight);

    // Sterile overhead false white spotlight aimed directly onto El Vigía
    this.falseWhiteSpot = new THREE.SpotLight('#ffffff', 0.5, 22, Math.PI * 0.145, 0.48, 1.3);
    this.falseWhiteSpot.position.set(0, 8.2, -1.35);
    this.falseWhiteSpot.target.position.set(0, 1.2, -1.6);
    this.scene.add(this.falseWhiteSpot);
    this.scene.add(this.falseWhiteSpot.target);

    const oculusTex = createOculusSeedTexture();
    const beamTex = createBeamAlphaTexture();
    const scleraTex = createEyeScleraTexture();
    const pupilTex = createEyePupilTexture();
    const softDotTex = createSoftCircleTexture(
      'rgba(255,255,255,0.95)',
      'rgba(220,236,255,0.45)',
      'rgba(180,208,248,0)'
    );
    this.disposables.push(oculusTex, beamTex, scleraTex, pupilTex, softDotTex);

    const silverMat = new THREE.MeshStandardMaterial({ color: '#cfd8eb', metalness: 0.85, roughness: 0.3 });
    const darkStoneMat = new THREE.MeshStandardMaterial({ color: '#171b28', roughness: 0.82, metalness: 0.15 });
    const rootMat = createRootMaterial(this.disposables);
    const watcherMat = new THREE.MeshStandardMaterial({
      color: '#1b2030',
      roughness: 0.94,
      metalness: 0.05,
    });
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
      emissive: '#ffffff',
      emissiveIntensity: 0.85,
      roughness: 0.22,
    });
    this.disposables.push(
      silverMat,
      darkStoneMat,
      rootMat,
      watcherMat,
      robeMat,
      mantleMat,
      wingMat,
      this.faceMat
    );

    // Stepped sanctuary dais (central altar stays at y=0 so actors/bell remain grounded; outer ring drops slightly)
    const floorGeo = new THREE.CylinderGeometry(7.8, 8.2, 0.56, 36);
    const floor = new THREE.Mesh(floorGeo, darkStoneMat);
    floor.position.y = -0.52;
    this.scene.add(floor);
    const daisGeo = new THREE.CylinderGeometry(4.6, 4.95, 0.24, 36);
    const dais = new THREE.Mesh(daisGeo, darkStoneMat);
    dais.position.y = -0.12;
    this.scene.add(dais);
    const daisRimGeo = new THREE.TorusGeometry(4.62, 0.06, 8, 48);
    const daisRim = new THREE.Mesh(daisRimGeo, silverMat);
    daisRim.rotation.x = Math.PI / 2;
    daisRim.position.y = 0.0;
    this.scene.add(daisRim);
    this.disposables.push(floorGeo, daisGeo, daisRimGeo);

    const inlayGeo = new THREE.CircleGeometry(4.2, 48);
    const inlayMat = new THREE.MeshStandardMaterial({
      map: oculusTex,
      emissive: '#cfe3ff',
      emissiveMap: oculusTex,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.55,
    });
    const inlay = new THREE.Mesh(inlayGeo, inlayMat);
    inlay.rotation.x = -Math.PI / 2;
    inlay.position.y = 0.02;
    this.scene.add(inlay);
    this.disposables.push(inlayGeo, inlayMat);

    // False white spotlight pool on the floor directly beneath El Vigía
    const poolGeo = new THREE.CircleGeometry(2.05, 36);
    this.spotPoolMat = new THREE.MeshBasicMaterial({
      map: softDotTex,
      color: '#ffffff',
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const poolMesh = new THREE.Mesh(poolGeo, this.spotPoolMat);
    poolMesh.rotation.x = -Math.PI / 2;
    poolMesh.position.set(0, 0.035, -1.6);
    this.scene.add(poolMesh);
    this.disposables.push(poolGeo, this.spotPoolMat);

    // Translucent layered false-white light beam cone pouring down from oculus onto El Vigía
    const beamOuterGeo = new THREE.CylinderGeometry(0.55, 2.15, 8.2, 28, 1, true);
    this.spotBeamMat = new THREE.MeshBasicMaterial({
      map: beamTex,
      color: '#f6f9ff',
      transparent: true,
      opacity: 0.05,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const beamOuter = new THREE.Mesh(beamOuterGeo, this.spotBeamMat);
    beamOuter.position.set(0, 4.1, -1.55);
    this.scene.add(beamOuter);

    const beamInnerGeo = new THREE.CylinderGeometry(0.28, 1.18, 8.2, 24, 1, true);
    this.spotBeamInnerMat = new THREE.MeshBasicMaterial({
      map: beamTex,
      color: '#ffffff',
      transparent: true,
      opacity: 0.04,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const beamInner = new THREE.Mesh(beamInnerGeo, this.spotBeamInnerMat);
    beamInner.position.set(0, 4.1, -1.55);
    this.scene.add(beamInner);
    this.disposables.push(beamOuterGeo, this.spotBeamMat, beamInnerGeo, this.spotBeamInnerMat);

    // Silver outer balustrade rim anchored by 12 carved Neo-Gothic stone pilasters
    const railGeo = new THREE.TorusGeometry(7.55, 0.14, 10, 48);
    const rail = new THREE.Mesh(railGeo, silverMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = 0.92;
    this.scene.add(rail);
    const baseWallGeo = new THREE.CylinderGeometry(7.65, 7.75, 0.36, 36, 1, true);
    const baseWall = new THREE.Mesh(baseWallGeo, darkStoneMat);
    baseWall.position.y = -0.06;
    this.scene.add(baseWall);
    const pilasterGeo = new THREE.BoxGeometry(0.46, 1.38, 0.46);
    const capGeo = new THREE.ConeGeometry(0.32, 0.42, 4);
    this.disposables.push(railGeo, baseWallGeo, pilasterGeo, capGeo);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      const px = Math.cos(a) * 7.55;
      const pz = Math.sin(a) * 7.55;
      const pilaster = new THREE.Mesh(pilasterGeo, darkStoneMat);
      pilaster.position.set(px, 0.42, pz);
      pilaster.rotation.y = -a;
      this.scene.add(pilaster);
      const cap = new THREE.Mesh(capGeo, silverMat);
      cap.position.set(px, 1.28, pz);
      cap.rotation.y = -a + Math.PI / 4;
      this.scene.add(cap);
    }

    // Colossal carved stone celestial mandala halo framing the rear dome arch (restrained Asura's Wrath relief)
    const mandalaGroup = new THREE.Group();
    mandalaGroup.position.set(0, 3.05, -6.15);
    const mOuterGeo = new THREE.TorusGeometry(4.15, 0.16, 10, 48);
    const mInnerGeo = new THREE.TorusGeometry(3.45, 0.08, 8, 48);
    const mSpokeGeo = new THREE.BoxGeometry(0.11, 1.25, 0.12);
    this.disposables.push(mOuterGeo, mInnerGeo, mSpokeGeo);
    mandalaGroup.add(new THREE.Mesh(mOuterGeo, darkStoneMat));
    mandalaGroup.add(new THREE.Mesh(mInnerGeo, silverMat));
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      const spoke = new THREE.Mesh(mSpokeGeo, i % 2 === 0 ? silverMat : darkStoneMat);
      spoke.position.set(Math.cos(a) * 3.82, Math.sin(a) * 3.82, 0);
      spoke.rotation.z = a + Math.PI / 2;
      mandalaGroup.add(spoke);
    }
    this.scene.add(mandalaGroup);

    // Vaulted silver rib arches
    const ribGeo = new THREE.TorusGeometry(7.8, 0.15, 8, 48, Math.PI);
    this.disposables.push(ribGeo);
    for (let i = 0; i < 6; i++) {
      const rib = new THREE.Mesh(ribGeo, silverMat);
      rib.rotation.y = (i * Math.PI) / 6;
      rib.position.y = 0.2;
      this.scene.add(rib);
    }
    const ringGeo = new THREE.TorusGeometry(5.6, 0.09, 8, 48);
    const ring = new THREE.Mesh(ringGeo, silverMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 5.2;
    this.scene.add(ring);
    this.disposables.push(ringGeo);

    // Glowing Seed of Life Oculus crowned at the top of the dome
    const oculusGeo = new THREE.CircleGeometry(2.6, 40);
    this.oculusMat = new THREE.MeshStandardMaterial({
      map: oculusTex,
      emissive: '#e8f2ff',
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

    // Colossal white roots outside the dome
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

    // Thick roots breaching inside the dome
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

    // 3 faint peripheral watcher silhouettes swaying unnaturally slowly at the dark outer edges
    const watcherDefs = [
      { x: -3.9, z: -2.2, h: 3.1 },
      { x: 4.3, z: -2.8, h: 3.5 },
      { x: -2.6, z: -4.9, h: 2.8 },
    ];
    const wBodyGeo = new THREE.CylinderGeometry(0.11, 0.34, 1, 8);
    const wHeadGeo = new THREE.SphereGeometry(0.19, 10, 10);
    this.disposables.push(wBodyGeo, wHeadGeo);
    for (const def of watcherDefs) {
      const wg = new THREE.Group();
      wg.position.set(def.x, 0, def.z);
      const body = new THREE.Mesh(wBodyGeo, watcherMat);
      body.scale.set(1, def.h, 1);
      body.position.y = def.h * 0.5;
      wg.add(body);
      const head = new THREE.Mesh(wHeadGeo, watcherMat);
      head.position.y = def.h + 0.12;
      wg.add(head);
      this.peripheralWatchers.push(wg);
      this.scene.add(wg);
    }

    // Hanging chains with small bells from the ribs
    const bellLathe = [
      new THREE.Vector2(0.06, 0.22),
      new THREE.Vector2(0.14, 0.16),
      new THREE.Vector2(0.22, 0.02),
      new THREE.Vector2(0.3, -0.18),
    ];
    const bellGeo = new THREE.LatheGeometry(bellLathe, 20);
    const chainGeo = new THREE.CylinderGeometry(0.025, 0.025, 2.4, 6);
    this.disposables.push(bellGeo, chainGeo);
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

    // --------------------------------------------------------- False-Star EYES
    // Actual watchful eyes (sclera + separate tracking pupil) replacing square dots!
    const eyeScleraGeo = new THREE.PlaneGeometry(1.0, 0.56);
    const eyePupilGeo = new THREE.PlaneGeometry(0.34, 0.34);
    const threadGeo = new THREE.CylinderGeometry(0.006, 0.006, 1.0, 4);
    const eyeScleraMat = new THREE.MeshBasicMaterial({
      map: scleraTex,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const eyePupilMat = new THREE.MeshBasicMaterial({
      map: pupilTex,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const threadMat = new THREE.MeshBasicMaterial({
      color: '#cfdcf2',
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
    });
    this.disposables.push(eyeScleraGeo, eyePupilGeo, threadGeo, eyeScleraMat, eyePupilMat, threadMat);

    const addEye = (x: number, y: number, z: number, scale: number, withThread: boolean, idx: number) => {
      const group = new THREE.Group();
      group.position.set(x, y, z);

      const sclera = new THREE.Mesh(eyeScleraGeo, eyeScleraMat);
      sclera.scale.setScalar(scale);
      group.add(sclera);

      const pupil = new THREE.Mesh(eyePupilGeo, eyePupilMat);
      pupil.scale.setScalar(scale);
      pupil.position.z = 0.015;
      group.add(pupil);

      if (withThread) {
        const threadLen = Math.max(0.8, 9.2 - y);
        const thread = new THREE.Mesh(threadGeo, threadMat);
        thread.scale.set(1, threadLen, 1);
        thread.position.y = threadLen * 0.5 + scale * 0.12;
        group.add(thread);
      }

      this.falseStarEyes.push({
        group,
        sclera,
        pupil,
        basePos: new THREE.Vector3(x, y, z),
        scale,
        phase: idx * 0.87,
        driftSpeed: 0.25 + (idx % 5) * 0.08,
      });
      this.scene.add(group);
    };

    // Inner ring of hanging eyes inside the upper dome vault watching down at El Vigía
    for (let i = 0; i < 24; i++) {
      const angle = Math.PI * 0.08 + (i / 23) * Math.PI * 0.84;
      const r = 3.2 + (i % 3) * 1.45;
      const x = Math.cos(angle) * r * (i % 2 === 0 ? 1 : -1) * 0.92;
      const z = -Math.sin(angle) * r - 1.1;
      const y = 3.4 + (i % 4) * 0.82;
      addEye(x, y, z, 0.34 + (i % 3) * 0.08, true, i);
    }

    // Distant constellation of larger false-star eyes across the night void behind the dome
    for (let i = 0; i < 58; i++) {
      const theta = (Math.random() - 0.5) * Math.PI * 0.92;
      const dist = 11 + Math.random() * 24;
      const x = Math.sin(theta) * dist;
      const z = -Math.cos(theta) * dist - 4.5;
      const y = 0.6 + Math.random() * 14.5;
      addEye(x, y, z, 0.52 + Math.random() * 0.66, false, 24 + i);
    }

    // ------------------------------------------------------------------ El Vigía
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

    const hoodProfile = [
      new THREE.Vector2(0.4, 0),
      new THREE.Vector2(0.38, 0.14),
      new THREE.Vector2(0.32, 0.32),
      new THREE.Vector2(0.22, 0.5),
      new THREE.Vector2(0.1, 0.6),
      new THREE.Vector2(0.02, 0.64),
    ];
    const hoodGeo = new THREE.LatheGeometry(hoodProfile, 18);
    this.hoodGroup = new THREE.Group();
    const hoodGroup = this.hoodGroup;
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

    const upperWingGeo = new THREE.PlaneGeometry(1.6, 1.3);
    const lowerWingGeo = new THREE.PlaneGeometry(1.15, 1.05);
    this.disposables.push(upperWingGeo, lowerWingGeo);
    for (const side of [-1, 1]) {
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
    this.handBell = new THREE.Mesh(handBellGeo, silverMat);
    this.handBell.position.set(-0.48, 1.04, 0.46);
    this.armGroup.add(this.handBell);
    this.npcGroup.add(this.armGroup);

    this.droppedBell = new THREE.Mesh(handBellGeo, silverMat);
    this.droppedBell.position.set(-0.56, 0.14, -1.16);
    this.droppedBell.rotation.set(Math.PI * 0.48, 0.4, 0.9);
    this.droppedBell.visible = false;
    this.scene.add(this.droppedBell);
    this.disposables.push(armGeo, handBellGeo);

    const haloGeo = new THREE.TorusGeometry(0.56, 0.024, 8, 32);
    this.haloMat = new THREE.MeshStandardMaterial({
      color: '#eaf4ff',
      emissive: '#ffffff',
      emissiveIntensity: 1.4,
      transparent: true,
      opacity: 1,
    });
    this.halo = new THREE.Mesh(haloGeo, this.haloMat);
    this.halo.position.set(0, 1.92, -0.2);
    this.npcGroup.add(this.halo);
    this.disposables.push(haloGeo, this.haloMat);

    this.faceLight = new THREE.PointLight('#f4f8ff', 1.4, 9.5, 2);
    this.faceLight.position.set(0, 2.0, 0.72);
    this.npcGroup.add(this.faceLight);

    this.npcGroup.position.set(0, 0, -1.6);
    this.npcGroup.rotation.y = 0.32;
    this.scene.add(this.npcGroup);

    // --------------------------------------------------------- Autonomous Pilgrim
    this.protagonist = createProtagonistRig(this.disposables);
    this.protagonist.root.position.set(-3.05, 0, 0.25);
    this.protagonist.root.rotation.y = 2.55;
    this.protagonist.root.visible = this.mode === 'execution';
    this.scene.add(this.protagonist.root);

    // Double-layered 3D slash ribbons (ivory-silver core + wider crimson smear trail)
    const slashGeo = new THREE.TorusGeometry(1.22, 0.068, 8, 36, Math.PI * 0.92);
    this.slashMat = new THREE.MeshBasicMaterial({
      color: '#f7fbff',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.slashArc = new THREE.Mesh(slashGeo, this.slashMat);
    this.slashArc.position.set(-0.04, 1.56, -1.35);
    this.slashArc.rotation.set(0.32, 0.24, -0.78);
    this.slashArc.visible = false;
    this.scene.add(this.slashArc);

    const slashCrimsonGeo = new THREE.TorusGeometry(1.32, 0.105, 8, 36, Math.PI * 0.96);
    this.slashCrimsonMat = new THREE.MeshBasicMaterial({
      color: '#d9384a',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.slashArcCrimson = new THREE.Mesh(slashCrimsonGeo, this.slashCrimsonMat);
    this.slashArcCrimson.position.set(-0.06, 1.54, -1.42);
    this.slashArcCrimson.rotation.set(0.35, 0.24, -0.82);
    this.slashArcCrimson.visible = false;
    this.scene.add(this.slashArcCrimson);

    // Expanding harmonic bell-ring shockwaves during the pre-execution ritual
    const waveRingGeo = new THREE.TorusGeometry(0.45, 0.02, 8, 36);
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#e8f2ff',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(waveRingGeo, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.bellWaveRings.push({ mesh, mat, phase: i / 3 });
      this.disposables.push(mat);
    }

    // Subtle stone altar dust ring when El Vigía's body strikes the floor
    const collapseRingGeo = new THREE.RingGeometry(0.35, 0.9, 36);
    this.collapseRingMat = new THREE.MeshBasicMaterial({
      color: '#cfd8eb',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.collapseRing = new THREE.Mesh(collapseRingGeo, this.collapseRingMat);
    this.collapseRing.rotation.x = -Math.PI / 2;
    this.collapseRing.position.set(0.18, 0.05, -1.65);
    this.collapseRing.visible = false;
    this.scene.add(this.collapseRing);

    // Sharp micro-flash point light at the fatal cleave
    this.impactFlashLight = new THREE.PointLight('#eef6ff', 0, 14, 2);
    this.impactFlashLight.position.set(0, 1.65, -1.1);
    this.scene.add(this.impactFlashLight);

    // 3D particle burst along the execution cut (pale spores + silver ash shards)
    const burstCount = 56;
    this.execBurstPos = new Float32Array(burstCount * 3);
    this.execBurstVel = new Float32Array(burstCount * 3);
    const burstGeo = new THREE.BufferGeometry();
    burstGeo.setAttribute('position', new THREE.BufferAttribute(this.execBurstPos, 3));
    this.execBurstMat = new THREE.PointsMaterial({
      map: softDotTex,
      color: '#f2f7ff',
      size: 0.22,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.execBurst = new THREE.Points(burstGeo, this.execBurstMat);
    this.execBurst.visible = false;
    this.scene.add(this.execBurst);

    this.disposables.push(
      slashGeo,
      this.slashMat,
      slashCrimsonGeo,
      this.slashCrimsonMat,
      waveRingGeo,
      collapseRingGeo,
      this.collapseRingMat,
      burstGeo,
      this.execBurstMat
    );

    // Floating pale circular spores (NO square dots)
    const count = 210;
    this.sporePositions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      this.sporePositions[i * 3] = (Math.random() - 0.5) * 32;
      this.sporePositions[i * 3 + 1] = Math.random() * 14 - 2;
      this.sporePositions[i * 3 + 2] = -Math.random() * 26 + 5;
    }
    const sporeGeo = new THREE.BufferGeometry();
    sporeGeo.setAttribute('position', new THREE.BufferAttribute(this.sporePositions, 3));
    const sporeMat = new THREE.PointsMaterial({
      map: softDotTex,
      color: '#f2f6ff',
      size: 0.24,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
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
    if (stage !== this.prevStage) {
      // Hyper-synchronous blink snap whenever the Star shifts attention
      if (stage >= 1) {
        this.syncBlinkTimer = 0.17;
      }
      this.prevStage = stage;
    }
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

    const stage = this.dialogueStage;
    const isExec = this.mode === 'execution';
    if (isExec) {
      this.execTimer += dt;
    }

    const et = this.execTimer;
    const strikeTime = 2.22;
    const struck = isExec && et >= strikeTime;

    if (isExec) {
      // Autonomous execution sequence (7.6s total)
      if (!struck) {
        // Phase 0..2.22s: El Vigía raises hand-bell in feverish ecstasy as blinding light & harmonic rings erupt
        const bellLift = Math.min(1, et / 1.25);
        const easeBell = 1 - Math.pow(1 - bellLift, 2.2);
        this.glowLevel = 1.35 + easeBell * 4.8;
        const flarePulse = 1 + Math.sin(this.elapsed * 30) * (0.1 + 0.1 * easeBell);
        this.faceMat.emissiveIntensity = this.glowLevel * flarePulse;
        this.faceLight.intensity = 2.4 + this.glowLevel * 3.1;
        this.npcGroup.position.set(Math.sin(this.elapsed * 42) * 0.03 * easeBell, 0, -1.6);
        this.npcGroup.rotation.set(-0.14 * easeBell, 0.32 + Math.sin(this.elapsed * 1.4) * 0.05, Math.sin(this.elapsed * 19) * 0.025 * easeBell);
        this.hoodGroup.rotation.x = -0.22 - 0.16 * easeBell;
        this.halo.rotation.z = this.elapsed * (1.8 + 2.6 * easeBell);
        this.halo.scale.setScalar(1 + easeBell * 0.16 + Math.sin(this.elapsed * 14) * 0.04);
        this.armGroup.rotation.x = -1.72 * easeBell + Math.sin(this.elapsed * 36) * (et > 0.7 ? 0.16 : 0.03);
        this.armGroup.rotation.z = 0.35 * easeBell;

        // Expanding translucent bell-ring shockwaves radiating from the raised hand-bell
        this.npcGroup.updateMatrixWorld(true);
        this.handBell.getWorldPosition(_bellWorldPos);
        for (let i = 0; i < this.bellWaveRings.length; i++) {
          const wr = this.bellWaveRings[i];
          const pRing = (et * 0.92 + wr.phase) % 1;
          const show = et > 0.35;
          wr.mesh.visible = show;
          if (show) {
            wr.mesh.position.copy(_bellWorldPos);
            wr.mesh.lookAt(this.camera.position);
            wr.mesh.scale.setScalar(0.55 + pRing * 3.8);
            wr.mat.opacity = (1 - pRing) * Math.min(1, (et - 0.35) * 1.6) * 0.52 * easeBell;
          }
        }

        // Autonomous Pilgrim steps out of left foreground shadow, draws greatsword high, coils before strike
        const walkP = Math.max(0, Math.min(1, (et - 0.95) / 1.02));
        const easeWalk = walkP < 0.5 ? 2 * walkP * walkP : 1 - Math.pow(-2 * walkP + 2, 2) / 2;
        const crouchP = Math.max(0, Math.min(1, (et - 1.98) / 0.24));
        this.protagonist.root.position.set(
          THREE.MathUtils.lerp(-3.05, -0.78, easeWalk),
          0,
          THREE.MathUtils.lerp(0.25, -1.04, easeWalk)
        );
        const dxV = this.npcGroup.position.x - this.protagonist.root.position.x;
        const dzV = this.npcGroup.position.z - this.protagonist.root.position.z;
        this.protagonist.root.rotation.y = Math.atan2(dxV, dzV);
        const walkAmt = et > 0.95 && et < 1.98 ? 1.0 : 0.06;
        animateProtagonistWalk(this.protagonist, et * 9.8, walkAmt, this.elapsed);

        // Head locked up toward El Vigía's throat; torso coils back during anticipation beat
        this.protagonist.headPivot.rotation.set(-0.18 * easeWalk, -0.1 * crouchP, 0);
        this.protagonist.bodyPivot.rotation.set(0.14 * crouchP, -0.45 * crouchP, 0);
        this.protagonist.bodyPivot.position.y -= 0.09 * crouchP;

        const raiseSword = Math.max(0, Math.min(1, (et - 1.48) / 0.48));
        const easeRaise = 1 - Math.pow(1 - raiseSword, 2.5);
        this.protagonist.swordArmPivot.rotation.set(
          THREE.MathUtils.lerp(0.45, -1.55, easeRaise) - 0.18 * crouchP,
          THREE.MathUtils.lerp(0.12, -0.72, easeRaise),
          THREE.MathUtils.lerp(-0.18, 0.48, easeRaise)
        );
        this.protagonist.offArmPivot.rotation.set(
          THREE.MathUtils.lerp(0.25, -0.4, easeRaise),
          0,
          THREE.MathUtils.lerp(0.18, -0.35, easeRaise)
        );
        // Subtle billowing whip as he closes in
        this.protagonist.capeMesh.rotation.x += 0.16 * easeWalk + 0.12 * crouchP;

        this.whiteBeamLevel = 0.48 + easeBell * 1.48;
        this.eyeLockBlend = 1.0;
        _vigiaHeadPos.set(this.npcGroup.position.x, 1.9, this.npcGroup.position.z + 0.1);
        _eyeFocusPos.copy(_vigiaHeadPos);
      } else {
        // Fatal slash landed at t = 2.22s!
        if (!this.fatalFired) {
          this.fatalFired = true;
          this.syncBlinkTimer = 0.16;
          this.handBell.visible = false;
          this.droppedBell.visible = true;
          this.impactFlashLight.intensity = 18.0;
          for (const wr of this.bellWaveRings) wr.mesh.visible = false;

          // Seed explosive spore + silver ash burst diagonally across the slash plane
          const bp = this.execBurstPos;
          const bv = this.execBurstVel;
          for (let i = 0; i < bp.length; i += 3) {
            const u = (Math.random() - 0.5) * 1.4;
            bp[i] = 0.05 + u * 0.45;
            bp[i + 1] = 1.42 + u * 0.35 + (Math.random() - 0.5) * 0.25;
            bp[i + 2] = -1.48 + (Math.random() - 0.5) * 0.35;
            const spd = 2.0 + Math.random() * 4.4;
            bv[i] = 0.72 * spd + (Math.random() - 0.5) * 1.8;
            bv[i + 1] = -0.34 * spd + (Math.random() - 0.35) * 2.2;
            bv[i + 2] = (Math.random() - 0.5) * 1.9;
          }
          this.execBurst.geometry.attributes.position.needsUpdate = true;
          this.execBurst.visible = true;
          this.execBurstMat.opacity = 0.95;

          this.onFatalStrike?.();
        }
        if (et >= 7.6 && !this.completeFired) {
          this.completeFired = true;
          this.onExecutionComplete?.();
        }
        if (et >= 4.05 && !this.execBlinkFired) {
          this.execBlinkFired = true;
          this.syncBlinkTimer = 0.19;
        }

        const postT = et - strikeTime;

        // Sharp decaying strike micro-flash
        this.impactFlashLight.intensity = 18.0 * Math.exp(-postT * 14.0);

        // Double layered sweeping slash ribbons (0..0.34s)
        if (postT < 0.34) {
          const sp = postT / 0.34;
          const inv = 1 - sp;
          this.slashArc.visible = true;
          this.slashArc.scale.setScalar(0.92 + sp * 0.38);
          this.slashArc.rotation.set(0.32, 0.24, -0.78 - sp * 1.15);
          this.slashMat.opacity = Math.pow(inv, 1.35) * 0.98;

          this.slashArcCrimson.visible = true;
          this.slashArcCrimson.scale.setScalar(0.96 + sp * 0.48);
          this.slashArcCrimson.rotation.set(0.35, 0.24, -0.82 - sp * 1.02);
          this.slashCrimsonMat.opacity = Math.pow(inv, 1.6) * 0.72;
        } else {
          this.slashArc.visible = false;
          this.slashArcCrimson.visible = false;
          this.slashMat.opacity = 0;
          this.slashCrimsonMat.opacity = 0;
        }

        // Update burst particles: burst fast, then abruptly decelerate into oppressive stillness
        const burstDrag = postT < 0.28 ? 1.8 : 6.2;
        const bp = this.execBurstPos;
        const bv = this.execBurstVel;
        for (let i = 0; i < bp.length; i += 3) {
          bp[i] += bv[i] * dt;
          bp[i + 1] += bv[i + 1] * dt;
          bp[i + 2] += bv[i + 2] * dt;
          bv[i] *= Math.exp(-burstDrag * dt);
          bv[i + 1] = bv[i + 1] * Math.exp(-burstDrag * dt) - 0.15 * dt;
          bv[i + 2] *= Math.exp(-burstDrag * dt);
        }
        this.execBurst.geometry.attributes.position.needsUpdate = true;
        this.execBurstMat.opacity = Math.max(0, 0.95 - postT * 0.34);

        // Shattered halo spins off & fades into darkness
        if (postT < 0.95) {
          const hp = postT / 0.95;
          this.halo.position.set(hp * 0.42, 1.92 + hp * 0.35 - hp * hp * 1.65, -0.2 - hp * 0.4);
          this.halo.rotation.set(hp * 2.4, hp * 1.2, hp * 5.2);
          this.halo.scale.setScalar(1.16 + hp * 0.55);
          this.haloMat.opacity = Math.max(0, 1 - hp * 1.25);
          this.haloMat.emissiveIntensity = Math.max(0, 1.4 * (1 - hp));
        } else {
          this.halo.visible = false;
        }

        // Pilgrim lunging follow-through -> heavy hold -> stands tall & tilts head up at the staring eyes
        const lungeP = Math.min(1, postT / 0.16);
        const easeLunge = 1 - Math.pow(1 - lungeP, 3);
        const settleP = Math.max(0, Math.min(1, (postT - 0.95) / 1.05));
        const easeSettle = settleP * settleP * (3 - 2 * settleP);
        const lookUpP = Math.max(0, Math.min(1, (postT - 2.15) / 1.15));
        const easeLookUp = lookUpP * lookUpP * (3 - 2 * lookUpP);

        this.protagonist.root.position.set(
          THREE.MathUtils.lerp(-0.78, -0.24, easeLunge),
          0,
          THREE.MathUtils.lerp(-1.04, -1.26, easeLunge)
        );
        this.protagonist.root.rotation.y = THREE.MathUtils.lerp(0.95, 1.25, easeLunge);
        animateProtagonistWalk(this.protagonist, 0, 0, this.elapsed);

        this.protagonist.bodyPivot.rotation.set(
          THREE.MathUtils.lerp(0.24, 0, easeSettle),
          THREE.MathUtils.lerp(0.68, 0.12, easeSettle),
          THREE.MathUtils.lerp(-0.1, 0, easeSettle)
        );
        this.protagonist.bodyPivot.position.y -= THREE.MathUtils.lerp(0.11, 0, easeSettle);
        this.protagonist.leftLeg.rotation.x = THREE.MathUtils.lerp(-0.34, 0, easeSettle);
        this.protagonist.rightLeg.rotation.x = THREE.MathUtils.lerp(0.42, 0, easeSettle);
        this.protagonist.swordArmPivot.rotation.set(
          THREE.MathUtils.lerp(0.36, 0.56, easeSettle),
          THREE.MathUtils.lerp(1.05, 0.14, easeSettle),
          THREE.MathUtils.lerp(-1.12, -0.2, easeSettle)
        );
        this.protagonist.offArmPivot.rotation.set(
          THREE.MathUtils.lerp(0.48, 0.22, easeSettle),
          0,
          THREE.MathUtils.lerp(0.42, 0.18, easeSettle)
        );
        // Whip the cape sharply at the cut, then let it hang cold and motionless
        const capeWhip = Math.exp(-postT * 3.8) * 0.65;
        this.protagonist.capeMesh.rotation.x = 0.18 + capeWhip;
        this.protagonist.capeMesh.rotation.z = -capeWhip * 0.45;
        // Slowly tilt hood upward to meet the gaze of the false stars
        this.protagonist.headPivot.rotation.set(
          THREE.MathUtils.lerp(0.06, -0.52, easeLookUp),
          THREE.MathUtils.lerp(0.22, -0.18, easeLookUp),
          THREE.MathUtils.lerp(0, 0.08, easeLookUp)
        );

        // Face light stutters violently twice then snaps permanently dead cold at +0.22s
        if (postT < 0.22) {
          const stutter = Math.sin(postT * 68) > 0 ? 1.8 : 0.25;
          this.faceMat.emissiveIntensity = stutter * (1 - postT / 0.22);
          this.faceLight.intensity = stutter * 3.5 * (1 - postT / 0.22);
        } else {
          this.faceMat.emissiveIntensity = 0;
          this.faceLight.intensity = 0;
        }

        // 2-stage collapse: kneel/recoil (0.06..0.72s) -> heavy side-collapse onto cold stone (0.72..1.48s)
        const kneelP = Math.min(1, Math.max(0, (postT - 0.06) / 0.66));
        const easeKneel = 1 - Math.pow(1 - kneelP, 2.2);
        const toppleP = Math.min(1, Math.max(0, (postT - 0.72) / 0.76));
        const easeTopple = toppleP * toppleP * (3 - 2 * toppleP);

        const bodyX = 0.1 * easeKneel + 0.22 * easeTopple;
        const bodyY = -0.32 * easeKneel + 0.5 * easeTopple;
        const bodyZ = -1.6 - 0.1 * easeKneel - 0.08 * easeTopple;
        this.npcGroup.position.set(bodyX, bodyY, bodyZ);
        this.npcGroup.rotation.set(
          -0.14 - 0.28 * easeKneel - 1.04 * easeTopple,
          0.32 + 0.16 * easeTopple,
          0.14 * easeKneel + 0.34 * easeTopple
        );
        this.hoodGroup.rotation.x = -0.22 + 0.52 * easeKneel;
        this.hoodGroup.rotation.z = 0.26 * easeKneel;
        this.armGroup.rotation.set(0.42 * easeKneel + 0.25 * easeTopple, 0, -0.18 * easeTopple);

        // Wings spasm once then hang slack
        for (let i = 0; i < this.wings.length; i++) {
          const w = this.wings[i];
          const side = i % 2 === 0 ? -1 : 1;
          const spasm = Math.exp(-postT * 7.5) * Math.sin(postT * 28) * 0.22;
          const droop = easeKneel * 0.38;
          w.rotation.z = -side * (i < 2 ? 0.5 + droop : 0.9 + droop * 0.6) + spasm;
        }

        // Dust ring puff when the body hits the stone altar
        if (postT >= 1.28 && !this.collapseDustFired) {
          this.collapseDustFired = true;
          this.collapseRing.visible = true;
        }
        if (this.collapseDustFired) {
          const rp = Math.min(1, (postT - 1.28) / 0.85);
          this.collapseRing.scale.setScalar(0.6 + rp * 2.8);
          this.collapseRingMat.opacity = (1 - rp) * 0.38;
        }

        // Dropped bell bounces with realistic spin and decaying arcs across the altar stone
        if (postT < 0.95) {
          const bounce =
            Math.abs(Math.sin(postT * 10.5)) * Math.pow(Math.max(0, 1 - postT / 0.95), 1.65) * 0.42;
          this.droppedBell.position.set(
            -0.48 - postT * 0.34,
            0.13 + bounce,
            -1.14 + postT * 0.22
          );
          this.droppedBell.rotation.set(
            Math.PI * 0.48 + postT * 8.2 * (1 - postT * 0.5),
            0.4 + postT * 3.4,
            0.9 + postT * 5.1 * (1 - postT * 0.5)
          );
        }

        // Oppressive cold blackout
        this.whiteBeamLevel = 0.008;
        this.eyeLockBlend = 1.0;
        _protagonistHeadPos.set(
          this.protagonist.root.position.x,
          this.protagonist.root.position.y + 1.66,
          this.protagonist.root.position.z
        );
        _eyeFocusPos.copy(_protagonistHeadPos);
      }

      if (!struck) {
        for (let i = 0; i < this.wings.length; i++) {
          const w = this.wings[i];
          const side = i % 2 === 0 ? -1 : 1;
          const openWide = Math.min(1, et / 1.2) * 0.28;
          w.rotation.z =
            -side * (i < 2 ? 0.5 - openWide : 0.9 - openWide * 0.7) +
            Math.sin(this.elapsed * 9.5 + i) * 0.08;
        }
      }
    } else {
      // 1. El Vigía's glowing face & manic tremor (Dialogue mode)
      const targetGlow = 0.72 + stage * 1.45;
      this.glowLevel += (targetGlow - this.glowLevel) * Math.min(1, dt * 3.8);
      const pulse = 1 + Math.sin(this.elapsed * (2.4 + stage * 1.9)) * 0.14;
      this.faceMat.emissiveIntensity = this.glowLevel * pulse;
      this.faceLight.intensity = 1.4 + this.glowLevel * 2.1 * pulse;

      const tremor = stage >= 3 ? 0.032 : stage >= 2 ? 0.022 : 0.005;
      this.npcGroup.position.x = Math.sin(this.elapsed * 34) * tremor;
      this.halo.rotation.z = this.elapsed * (0.42 + stage * 0.45);
      this.npcGroup.rotation.y = 0.32 + Math.sin(this.elapsed * 0.28) * 0.045;
      _vigiaHeadPos.set(this.npcGroup.position.x, 1.9, this.npcGroup.position.z + 0.1);
      _eyeFocusPos.copy(_vigiaHeadPos);

      for (let i = 0; i < this.wings.length; i++) {
        const w = this.wings[i];
        const side = i % 2 === 0 ? -1 : 1;
        w.rotation.z = -side * (i < 2 ? 0.5 : 0.9) + Math.sin(this.elapsed * 2.5 + i) * 0.065;
      }
      this.armGroup.rotation.x = Math.sin(this.elapsed * 2.1) * 0.04;
      for (let i = 0; i < this.stalks.length; i++) {
        this.stalks[i].rotation.z = Math.sin(this.elapsed * 1.3 + i) * 0.11;
      }
      for (let i = 0; i < this.antennae.length; i++) {
        this.antennae[i].rotation.z = Math.sin(this.elapsed * 22 + i * 2) * 0.075;
      }

      // 2. False white overhead light beam pouring straight down onto El Vigía
      const targetBeam = stage === 0 ? 0.08 : stage === 1 ? 0.22 : stage === 2 ? 0.62 : stage === 3 ? 1.0 : 1.15;
      this.whiteBeamLevel += (targetBeam - this.whiteBeamLevel) * Math.min(1, dt * 2.4);

      const targetEyeLock = stage >= 1 ? 1.0 : 0.08;
      this.eyeLockBlend += (targetEyeLock - this.eyeLockBlend) * Math.min(1, dt * 3.2);
    }

    const beamFlicker = struck ? 1 : 1 + Math.sin(this.elapsed * 19.3) * 0.025 * this.whiteBeamLevel;
    this.falseWhiteSpot.intensity = struck ? 0 : (0.5 + this.whiteBeamLevel * 22.0) * beamFlicker;
    this.spotBeamMat.opacity = struck ? 0 : (0.04 + this.whiteBeamLevel * 0.34) * beamFlicker;
    this.spotBeamInnerMat.opacity = struck ? 0 : (0.03 + this.whiteBeamLevel * 0.26) * beamFlicker;
    this.spotPoolMat.opacity = struck ? 0 : (0.06 + this.whiteBeamLevel * 0.42) * beamFlicker;

    // Surroundings drop cold & dark
    const darkFactor = struck ? 0.22 : Math.max(0.22, 1 - this.whiteBeamLevel * 0.72);
    this.hemiLight.intensity = 0.42 * darkFactor;
    this.starLight.intensity = (struck ? 0.85 : 2.0) * darkFactor;
    this.rimLight.intensity = 1.0 * Math.max(0.18, darkFactor);
    this.rootLight.intensity = (struck ? 0.58 : 2.1) * darkFactor;
    this.oculusLight.intensity = struck ? 0.95 : 3.8 + this.whiteBeamLevel * 3.6;

    // 3. Uncanny hyper-synchronous blinking + staggered eye-lock wave onto Pilgrim after death
    if (!struck) {
      this.nextSyncBlink -= dt;
      if (this.nextSyncBlink <= 0) {
        this.syncBlinkTimer = 0.16;
        this.nextSyncBlink = 5.4 + Math.random() * 4.2;
      }
    }
    this.syncBlinkTimer = Math.max(0, this.syncBlinkTimer - dt);
    const blinkScaleY =
      this.syncBlinkTimer > 0
        ? Math.max(0.06, Math.abs(this.syncBlinkTimer / 0.08 - 1))
        : 1.0;

    const postStrikeT = struck ? et - strikeTime : 0;
    for (let i = 0; i < this.falseStarEyes.length; i++) {
      const eye = this.falseStarEyes[i];
      eye.group.position.y =
        eye.basePos.y + (struck ? 0 : Math.sin(this.elapsed * 0.42 + eye.phase) * 0.06);
      eye.group.lookAt(this.camera.position);

      _eyeForward.subVectors(this.camera.position, eye.group.position).normalize();
      _eyeRight.crossVectors(_worldUp, _eyeForward).normalize();
      _eyeUp.crossVectors(_eyeForward, _eyeRight).normalize();

      // After the fatal cut, eyes swivel from El Vigía to the Pilgrim in a creeping inner→outer wave
      let focusBlend = this.eyeLockBlend;
      if (struck) {
        const waveDelay = (i / this.falseStarEyes.length) * 0.85;
        const lockWave = Math.max(0, Math.min(1, (postStrikeT - waveDelay) / 0.35));
        _eyeToNpc.subVectors(_eyeFocusPos, eye.group.position).normalize();
        const tx = _eyeToNpc.dot(_eyeRight);
        const ty = _eyeToNpc.dot(_eyeUp);
        _eyeToNpc.subVectors(_vigiaHeadPos, eye.group.position).normalize();
        const vx = _eyeToNpc.dot(_eyeRight);
        const vy = _eyeToNpc.dot(_eyeUp);
        const maxX = eye.scale * 0.21;
        const maxY = eye.scale * 0.11;
        const px = THREE.MathUtils.lerp(vx, tx, lockWave) * 0.34;
        const py = THREE.MathUtils.lerp(vy, ty, lockWave) * 0.26;
        eye.pupil.position.x = THREE.MathUtils.clamp(px * eye.scale, -maxX, maxX);
        eye.pupil.position.y = THREE.MathUtils.clamp(py * eye.scale, -maxY, maxY);
      } else {
        _eyeToNpc.subVectors(_eyeFocusPos, eye.group.position).normalize();
        const lockX = _eyeToNpc.dot(_eyeRight);
        const lockY = _eyeToNpc.dot(_eyeUp);
        const driftX = Math.sin(this.elapsed * eye.driftSpeed + eye.phase) * 0.11;
        const driftY = Math.cos(this.elapsed * eye.driftSpeed * 0.7 + eye.phase) * 0.05;
        const maxX = eye.scale * 0.21;
        const maxY = eye.scale * 0.11;
        const px = THREE.MathUtils.lerp(driftX, lockX * 0.34, focusBlend);
        const py = THREE.MathUtils.lerp(driftY, lockY * 0.26, focusBlend);
        eye.pupil.position.x = THREE.MathUtils.clamp(px * eye.scale, -maxX, maxX);
        eye.pupil.position.y = THREE.MathUtils.clamp(py * eye.scale, -maxY, maxY);
      }

      eye.sclera.scale.set(eye.scale, eye.scale * 0.56 * blinkScaleY, 1);
      eye.pupil.scale.set(eye.scale, eye.scale * blinkScaleY, 1);
      eye.pupil.visible = blinkScaleY > 0.22;
    }

    // 4. Roots, watchers, chain-bells, spores freeze almost totally in deafening aftermath
    const envTimeScale = struck ? 0.03 : 1;
    for (let i = 0; i < this.rootsOutside.length; i++) {
      if (!struck) this.rootsOutside[i].rotation.z = Math.sin(this.elapsed * 0.32 + i * 1.2) * 0.025;
    }
    for (let i = 0; i < this.rootsInside.length; i++) {
      const r = this.rootsInside[i];
      if (!struck) {
        r.rotation.z = Math.sin(this.elapsed * 0.42 + i * 1.7) * 0.045;
        r.rotation.x = Math.cos(this.elapsed * 0.28 + i) * 0.025;
      }
    }
    for (let i = 0; i < this.peripheralWatchers.length; i++) {
      if (!struck) this.peripheralWatchers[i].rotation.z = Math.sin(this.elapsed * 0.21 + i * 2.1) * 0.05;
    }
    this.oculusMat.emissiveIntensity = struck
      ? 0.38
      : 1.45 + Math.sin(this.elapsed * 0.9) * 0.25 + stage * 0.35;
    for (let i = 0; i < this.chainBells.length; i++) {
      if (!struck) this.chainBells[i].rotation.z = Math.sin(this.elapsed * 0.85 + i * 1.9) * 0.07;
    }

    const sp = this.sporePositions;
    for (let i = 0; i < sp.length; i += 3) {
      sp[i + 1] += dt * envTimeScale * (0.28 + this.whiteBeamLevel * 0.16);
      if (sp[i + 1] > 14) sp[i + 1] = -2;
    }
    this.spores.geometry.attributes.position.needsUpdate = true;

    // 5. Camera direction (low-angle anticipation -> sharp impact recoil -> slow haunting pull-back)
    if (isExec) {
      if (!struck) {
        const tighten = Math.max(0, (et - 1.5) / 0.72);
        _camPos.set(
          -1.65 + et * 0.16,
          2.05 - tighten * 0.22,
          5.05 - et * 0.32 - tighten * 0.35
        );
        _target.set(-0.32, 1.58 + tighten * 0.08, -1.5);
        this.camera.position.lerp(_camPos, Math.min(1, dt * 2.8));
        this.camera.lookAt(_target);
        this.camera.rotation.z += 0.052 + tighten * 0.025;
      } else {
        const postT = et - strikeTime;
        const recoil = Math.exp(-postT * 18.0) * 0.26;
        const shakeX = Math.sin(postT * 92) * recoil;
        const shakeY = Math.cos(postT * 110) * recoil * 0.7;
        const pullOut = Math.min(1.65, postT * 0.31);
        _camPos.set(
          -1.15 - pullOut * 0.32 + shakeX,
          2.12 + pullOut * 0.56 + shakeY,
          4.2 + pullOut * 1.15
        );
        _target.set(-0.18, 1.15 + pullOut * 0.42, -1.48);
        this.camera.position.lerp(_camPos, Math.min(1, dt * (postT < 0.2 ? 9.5 : 1.45)));
        this.camera.lookAt(_target);
        this.camera.rotation.z += 0.012 + shakeX * 0.08;
      }
    } else {
      const lookAtRoots = stage === 1;
      const glacialPush = Math.min(0.65, this.elapsed * 0.018);
      const zoom = Math.min(2.15, stage * 0.36 + glacialPush);
      const unmotivatedDriftX = Math.sin(this.elapsed * 0.17) * 0.38;
      const unmotivatedDriftY = Math.cos(this.elapsed * 0.13) * 0.15;

      const targetCamX =
        (lookAtRoots ? -1.4 : -0.7 + this.pointerX * 0.65) + unmotivatedDriftX;
      const targetCamY =
        (lookAtRoots ? 2.85 : 2.38 - this.pointerY * 0.28) + unmotivatedDriftY;
      const targetCamZ = 5.45 - zoom;
      _camPos.set(targetCamX, targetCamY, targetCamZ);

      if (lookAtRoots) {
        _target.set(2.8, 3.6, -3.5);
      } else {
        _target.set(-0.55 + Math.sin(this.elapsed * 0.11) * 0.08, 1.98 + stage * 0.06, -2.55);
      }
      this.camera.position.lerp(_camPos, Math.min(1, dt * 1.9));
      this.camera.lookAt(_target);
      this.camera.rotation.z += 0.042 + Math.sin(this.elapsed * 0.23) * (stage >= 2 ? 0.012 : 0.005);
    }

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
