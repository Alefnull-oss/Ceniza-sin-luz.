import gsap from 'gsap';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { animateProtagonistWalk, createProtagonistRig, type ProtagonistRig } from './protagonist3d';
import { createRootMaterial, createTaperedRoot } from './rootMaterial';
import {
  createSeedEmblemTexture,
  createSoftCircleTexture,
  createTinyEyeStarTexture,
  detectSoftwareGl,
} from './shared3d';

export interface TowerGateCaption {
  title: string;
  subtitle?: string;
}

export interface TowerGateIntroCallbacks {
  onCaptionChange: (caption: TowerGateCaption | null) => void;
  onFadeChange: (alpha: number) => void;
  onBellToll: (pitch: number) => void;
  onFootstep?: () => void;
  onPhaseChange?: (phase: 'approach' | 'cinematic') => void;
  onComplete: () => void;
}

const _camPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();

/**
 * Act 1.5 — "Ascenso a la Atalaya":
 *
 * Phase 1 (Approach): The player actually walks the 3D protagonist forward across a
 * desolate, dust-choked sandstorm wasteland toward the monumental silver spire ahead.
 * Swirling dust sheets and grit whip across the barren plain while the spire's huge
 * cupola/dome — gripped by clinging white fungal tentacles — looms above the storm.
 *
 * Phase 2 (Cinematic): Once close to the stairs, the camera tilts skyward to show the
 * grand building and the fungal tentacles wrapped around its dome, then descends to the
 * Great Seed Door. Seven rings light with seven ascending tolls, the leaves part, pale
 * light and tendrils spill forth, and the protagonist takes deliberate steps up the stairs
 * and walks into the tower.
 */
export class TowerGateIntroScene {
  private container: HTMLElement;
  private callbacks: TowerGateIntroCallbacks;
  private mode: 'enter' | 'exit';
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private resizeObserver: ResizeObserver;
  private timeline: gsap.core.Timeline | null = null;
  private fog: THREE.FogExp2;

  private protagonist: ProtagonistRig;
  private phase: 'approach' | 'cinematic' = 'approach';
  private moveHeld = false;
  private keysHeld = new Set<string>();
  private playerZ = 21.5;
  private walkPhase = 0;
  private lastStepSign = 1;
  private approachProgress = 0;

  private leftLeaf = new THREE.Group();
  private rightLeaf = new THREE.Group();
  private seedRings: THREE.MeshStandardMaterial[] = [];
  private doorLight: THREE.PointLight;
  private thresholdGlow: THREE.MeshBasicMaterial | null = null;
  private innerTendrils: THREE.Mesh[] = [];
  private domeTentacles: THREE.Group[] = [];
  private stars: THREE.Points;
  private spores: THREE.Points;
  private sporePositions: Float32Array;
  private dustStorm: THREE.Points;
  private dustPositions: Float32Array;
  private dustStormMat: THREE.PointsMaterial;
  private dustSheets: THREE.Mesh[] = [];
  private dustSheetMats: THREE.MeshBasicMaterial[] = [];
  private roots: THREE.Group[] = [];

  private anim = {
    camX: 1.6,
    camY: 2.8,
    camZ: 28.5,
    lookX: 0,
    lookY: 5.5,
    lookZ: -12,
    doorOpen: 0,
    innerLight: 0,
    tendrilReach: 0,
    fadeAlpha: 1,
    stormIntensity: 1,
    cinematicPlayerZ: 4.0,
    cinematicWalk: 0,
  };

  private disposed = false;
  private finishing = false;
  private elapsed = 0;
  private lastTs = 0;
  private frameId = 0;
  private pendingTimer: number | null = null;
  private disposables: Array<{ dispose: () => void }> = [];

  constructor(
    container: HTMLElement,
    callbacks: TowerGateIntroCallbacks,
    mode: 'enter' | 'exit' = 'enter'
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
    this.renderer.toneMappingExposure = mode === 'exit' ? 0.88 : 1.12;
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
    this.scene.background = new THREE.Color(mode === 'exit' ? '#04050a' : '#0c0e16');
    this.fog = new THREE.FogExp2(mode === 'exit' ? '#090b12' : '#1b1a1f', mode === 'exit' ? 0.028 : 0.024);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 280);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = mode === 'exit' ? 0.32 : 0.58;

    // Cold starlight from above + hazy dusty wasteland bounce
    this.scene.add(new THREE.HemisphereLight('#c3d3ea', '#3b302a', mode === 'exit' ? 0.24 : 0.58));
    const starLight = new THREE.DirectionalLight('#dceaff', mode === 'exit' ? 0.95 : 2.15);
    starLight.position.set(-8, 42, 12);
    this.scene.add(starLight);
    const rimLight = new THREE.DirectionalLight('#a8c4f0', mode === 'exit' ? 0.72 : 1.25);
    rimLight.position.set(10, 14, -18);
    this.scene.add(rimLight);
    const fillLight = new THREE.DirectionalLight('#e3d4c4', mode === 'exit' ? 0.42 : 1.1);
    fillLight.position.set(6, 18, 32);
    this.scene.add(fillLight);

    this.doorLight = new THREE.PointLight('#eef4ff', 0, 18, 2);
    this.doorLight.position.set(0, 3.8, -6.2);
    this.scene.add(this.doorLight);

    const silverMat = new THREE.MeshStandardMaterial({ color: '#c4cede', metalness: 0.45, roughness: 0.46 });
    const darkStoneMat = new THREE.MeshStandardMaterial({ color: '#1b1d28', roughness: 0.88, metalness: 0.1 });
    const wastelandMat = new THREE.MeshStandardMaterial({ color: '#2b2420', roughness: 0.96, metalness: 0.04 });
    const rockMat = new THREE.MeshStandardMaterial({ color: '#211c1a', roughness: 0.95, metalness: 0.05 });
    const leafMat = new THREE.MeshStandardMaterial({ color: '#cdd6e8', metalness: 0.82, roughness: 0.28 });
    const rootMat = createRootMaterial(this.disposables);
    this.disposables.push(silverMat, darkStoneMat, wastelandMat, rockMat, leafMat, rootMat);

    // Desolate sandstorm wasteland plain
    const groundGeo = new THREE.PlaneGeometry(240, 240, 24, 24);
    const gPos = groundGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < gPos.count; i++) {
      const x = gPos.getX(i);
      const y = gPos.getY(i);
      const distCenter = Math.abs(x);
      // Keep the central approach path flat for footsteps; pile dunes gently along the flanks
      if (distCenter > 5.2) {
        const dune = Math.sin(x * 0.14 + y * 0.09) * 0.9 + Math.cos(y * 0.17) * 0.45;
        gPos.setZ(i, dune * Math.min(1, (distCenter - 5.2) / 14));
      }
    }
    groundGeo.computeVertexNormals();
    const ground = new THREE.Mesh(groundGeo, wastelandMat);
    ground.rotation.x = -Math.PI / 2;
    this.scene.add(ground);
    this.disposables.push(groundGeo);

    // Scattered barren wasteland boulders & broken stone slabs along the walk
    const rockGeo = new THREE.DodecahedronGeometry(1.0, 0);
    const slabGeo = new THREE.BoxGeometry(0.9, 3.2, 0.45);
    this.disposables.push(rockGeo, slabGeo);
    const rockCoords: Array<[number, number, number]> = [
      [-6.5, 19, 1.4], [7.2, 17, 1.7], [-9.2, 12, 2.2], [8.5, 11, 1.5],
      [-5.8, 7, 1.2], [6.4, 5, 1.9], [-12.5, 22, 2.6], [11.8, 23, 2.1],
      [-14, 15, 2.9], [15, 14, 2.5], [-10, 3, 1.6], [11, 2, 1.8],
    ];
    for (const [rx, rz, rs] of rockCoords) {
      const rock = new THREE.Mesh(rockGeo, rockMat);
      rock.position.set(rx, rs * 0.36, rz);
      rock.scale.set(rs * 1.2, rs * 0.65, rs);
      rock.rotation.set(rx * 0.3, rz * 0.7, 0.15);
      this.scene.add(rock);
    }
    // Weathered tilted pilgrim markers flanking the barren approach path
    for (let i = 0; i < 4; i++) {
      for (const side of [-1, 1]) {
        const slab = new THREE.Mesh(slabGeo, darkStoneMat);
        slab.position.set(side * (4.1 + (i % 2) * 0.7), 1.15, 19 - i * 4.8);
        slab.rotation.z = side * (0.12 + (i % 2) * 0.08);
        slab.rotation.y = side * 0.2;
        this.scene.add(slab);
      }
    }

    // ---------------------------------------------------------
    // MONUMENTAL BUILDING: Tall silver spire + Grand Vaulted Dome/Cupola
    // ---------------------------------------------------------
    const towerZ = -14;
    const shaftGeo = new THREE.CylinderGeometry(4.4, 7.6, 48, 24, 1, true);
    const shaft = new THREE.Mesh(shaftGeo, silverMat);
    shaft.position.set(0, 24, towerZ);
    this.scene.add(shaft);
    this.disposables.push(shaftGeo);

    // Flared stepped Neo-Gothic buttress fins framing the tall monumental spire
    const buttressGeo = new THREE.BoxGeometry(1.6, 32, 3.2);
    const midButtressGeo = new THREE.BoxGeometry(1.15, 22, 2.2);
    const spireCapGeo = new THREE.ConeGeometry(1.05, 5.2, 4);
    this.disposables.push(buttressGeo, midButtressGeo, spireCapGeo);
    for (const side of [-1, 1]) {
      const b = new THREE.Mesh(buttressGeo, darkStoneMat);
      b.position.set(side * 7.8, 16, towerZ + 1.8);
      b.rotation.z = side * 0.11;
      this.scene.add(b);
      // Outer stepped flying buttress fin & gothic pinnacle
      const mb = new THREE.Mesh(midButtressGeo, silverMat);
      mb.position.set(side * 10.6, 11, towerZ + 0.6);
      mb.rotation.z = side * 0.14;
      this.scene.add(mb);
      const cap = new THREE.Mesh(spireCapGeo, silverMat);
      cap.position.set(side * 9.2, 24.4, towerZ + 0.6);
      cap.rotation.y = Math.PI / 4;
      this.scene.add(cap);
    }

    // Vertical structural ribs climbing the shaft
    const ribGeo = new THREE.BoxGeometry(0.36, 48, 0.65);
    this.disposables.push(ribGeo);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const pivot = new THREE.Group();
      pivot.position.set(0, 0, towerZ);
      pivot.rotation.y = a;
      const rib = new THREE.Mesh(ribGeo, silverMat);
      rib.position.set(6.0, 24, 0);
      rib.rotation.z = Math.atan(3.2 / 48);
      pivot.add(rib);
      this.scene.add(pivot);
    }

    // Stone cornice collar & carved concentric halo ring supporting the grand dome
    const corniceGeo = new THREE.TorusGeometry(5.1, 0.55, 10, 32);
    const cornice = new THREE.Mesh(corniceGeo, silverMat);
    cornice.rotation.x = Math.PI / 2;
    cornice.position.set(0, 48, towerZ);
    this.scene.add(cornice);

    const haloCollarGeo = new THREE.TorusGeometry(11.4, 0.34, 8, 48);
    const haloCollar = new THREE.Mesh(haloCollarGeo, darkStoneMat);
    haloCollar.position.set(0, 48.0, towerZ - 1.5);
    this.scene.add(haloCollar);
    const haloRayGeo = new THREE.BoxGeometry(0.45, 2.8, 0.35);
    this.disposables.push(corniceGeo, haloCollarGeo, haloRayGeo);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI * 2) / 12;
      const ray = new THREE.Mesh(haloRayGeo, silverMat);
      ray.position.set(Math.cos(a) * 11.4, 48.0 + Math.sin(a) * 11.4, towerZ - 1.5);
      ray.rotation.z = a + Math.PI / 2;
      this.scene.add(ray);
    }

    // GRAND CUPOLA / DOME crowning the building
    const domeCenterY = 48.2;
    const domeRadius = 7.4;
    const domeGeo = new THREE.SphereGeometry(domeRadius, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.54);
    const domeMat = new THREE.MeshStandardMaterial({
      color: '#cfd8eb',
      metalness: 0.52,
      roughness: 0.36,
      side: THREE.DoubleSide,
    });
    const dome = new THREE.Mesh(domeGeo, domeMat);
    dome.scale.set(1, 1.32, 1);
    dome.position.set(0, domeCenterY, towerZ);
    this.scene.add(dome);
    this.disposables.push(domeGeo, domeMat);

    // Ornate exterior silver ribs arching up the dome shell
    const domeRibGeo = new THREE.TorusGeometry(domeRadius + 0.14, 0.22, 8, 28, Math.PI);
    this.disposables.push(domeRibGeo);
    for (let i = 0; i < 6; i++) {
      const dr = new THREE.Mesh(domeRibGeo, silverMat);
      dr.scale.set(1, 1.32, 1);
      dr.position.set(0, domeCenterY, towerZ);
      dr.rotation.y = (i * Math.PI) / 6;
      this.scene.add(dr);
    }

    // Crown ring & blazing needle finial at the peak of the dome
    const oculusCrownGeo = new THREE.TorusGeometry(2.1, 0.28, 8, 24);
    const oculusCrown = new THREE.Mesh(oculusCrownGeo, silverMat);
    oculusCrown.rotation.x = Math.PI / 2;
    oculusCrown.position.set(0, domeCenterY + domeRadius * 1.3, towerZ);
    this.scene.add(oculusCrown);
    const finialGeo = new THREE.ConeGeometry(1.1, 8.5, 16);
    const finial = new THREE.Mesh(finialGeo, silverMat);
    finial.position.set(0, domeCenterY + domeRadius * 1.3 + 4.2, towerZ);
    this.scene.add(finial);
    this.disposables.push(oculusCrownGeo, finialGeo);

    // Pale eerie glow radiating from inside the dome crown
    const crownGlow = new THREE.PointLight('#dceaff', 6.5, 42, 1.5);
    crownGlow.position.set(0, domeCenterY + domeRadius * 1.15, towerZ + 4);
    this.scene.add(crownGlow);

    // FUNGAL TENTACLES CLINGING & WRAPPING AROUND THE DOME!
    const domeTentacleSpecs: Array<Array<[number, number, number]>> = [
      // Left giant clinging root climbing from shaft up & tightly gripping over the dome
      [[-7.2, 34, -12.5], [-6.6, 44, -9.8], [-8.0, 50.5, -9.2], [-5.2, 55.8, -9.5], [-1.8, 58.6, -12.0]],
      // Right giant clinging root coiling across the front curve of the dome
      [[7.2, 36, -12.2], [6.8, 45, -10.2], [7.8, 51.4, -9.8], [4.6, 56.2, -10.2], [1.4, 59.0, -13.0]],
      // Front-left curling tendril hugging the cupola belly
      [[-3.8, 47.2, -7.8], [-5.4, 51.0, -7.1], [-2.8, 54.4, -8.2], [0.8, 56.5, -9.6], [2.2, 60.2, -12.8]],
      // Front-right gripping tendril reaching upward past the finial
      [[4.2, 46.8, -8.2], [5.8, 50.6, -7.4], [3.2, 54.0, -8.6], [0.2, 57.2, -10.6], [-2.4, 61.5, -14.0]],
      // Left side overhanging dangling root spilling off the dome rim
      [[-7.6, 49.0, -11.5], [-9.4, 46.2, -10.8], [-10.2, 41.5, -11.4], [-9.2, 37.0, -12.0]],
      // Right side overhanging dangling root spilling off the dome rim
      [[7.6, 49.2, -11.2], [9.5, 45.8, -10.4], [10.4, 40.8, -11.2], [9.0, 36.2, -11.8]],
      // Rear towering white root emerging past the apex of the dome
      [[-2.2, 52.0, -18.5], [-1.2, 58.0, -17.0], [-2.8, 63.5, -16.0], [-1.5, 68.0, -16.5]],
      [[2.8, 51.5, -18.2], [1.8, 57.5, -16.5], [3.4, 62.8, -15.6], [2.0, 67.2, -16.2]],
    ];
    for (let i = 0; i < domeTentacleSpecs.length; i++) {
      const pts = domeTentacleSpecs[i].map(([x, y, z]) => new THREE.Vector3(x, y, z));
      const curve = new THREE.CatmullRomCurve3(pts);
      const tGroup = createTaperedRoot(curve, rootMat, 0.72 + (i % 3) * 0.16, 0.18, 6, this.disposables);
      this.domeTentacles.push(tGroup);
      this.scene.add(tGroup);
    }

    // Glowing lancet windows climbing the monumental spire
    const lancetGeo = new THREE.PlaneGeometry(1.05, 4.1);
    const lancetMat = new THREE.MeshStandardMaterial({
      color: '#dceaff',
      emissive: '#cfe3ff',
      emissiveIntensity: 1.5,
    });
    this.disposables.push(lancetGeo, lancetMat);
    for (let i = 0; i < 6; i++) {
      const y = 12 + i * 6.2;
      const rr = 7.6 - (y / 48) * 3.2 + 0.08;
      const a = -Math.PI / 2 + (i % 2 ? 0.52 : -0.52);
      const win = new THREE.Mesh(lancetGeo, lancetMat);
      win.position.set(Math.cos(a) * rr, y, towerZ + Math.sin(a) * rr);
      win.rotation.y = -a - Math.PI / 2;
      this.scene.add(win);
    }

    // Seed of Life rose window on the facade
    const roseTex = createSeedEmblemTexture('#121826', '#dceaff');
    this.disposables.push(roseTex);
    const roseGeo = new THREE.CircleGeometry(2.6, 40);
    const roseMat = new THREE.MeshStandardMaterial({
      map: roseTex,
      emissive: '#bcd6ff',
      emissiveMap: roseTex,
      emissiveIntensity: 1.15,
      transparent: true,
    });
    this.disposables.push(roseGeo, roseMat);
    const rose = new THREE.Mesh(roseGeo, roseMat);
    rose.position.set(0, 18.5, -6.9);
    this.scene.add(rose);

    // THE GREAT SEED DOOR at the foot of the spire
    const pierGeo = new THREE.BoxGeometry(9.6, 12.5, 1.2);
    this.disposables.push(pierGeo);
    for (const side of [-1, 1]) {
      const pier = new THREE.Mesh(pierGeo, darkStoneMat);
      pier.position.set(side * 7.6, 6.25, -7.6);
      this.scene.add(pier);
    }
    const lintelGeo = new THREE.BoxGeometry(5.8, 4.6, 1.2);
    const lintel = new THREE.Mesh(lintelGeo, darkStoneMat);
    lintel.position.set(0, 10.1, -7.6);
    this.scene.add(lintel);
    this.disposables.push(lintelGeo);

    const doorwayGeo = new THREE.PlaneGeometry(5.6, 7.6);
    const doorwayMat = new THREE.MeshBasicMaterial({ color: '#020307' });
    const doorway = new THREE.Mesh(doorwayGeo, doorwayMat);
    doorway.position.set(0, 3.8, -8.15);
    this.scene.add(doorway);
    this.disposables.push(doorwayGeo, doorwayMat);

    const jambGeo = new THREE.BoxGeometry(0.55, 7.8, 1.3);
    this.disposables.push(jambGeo);
    for (const side of [-1, 1]) {
      const jamb = new THREE.Mesh(jambGeo, silverMat);
      jamb.position.set(side * 2.95, 3.9, -7.0);
      this.scene.add(jamb);
    }
    const lintelBarGeo = new THREE.BoxGeometry(6.5, 0.55, 1.3);
    const lintelBar = new THREE.Mesh(lintelBarGeo, silverMat);
    lintelBar.position.set(0, 7.95, -7.0);
    this.scene.add(lintelBar);
    this.disposables.push(lintelBarGeo);

    const pedimentGeo = new THREE.CylinderGeometry(0.1, 3.7, 1.8, 4);
    const pediment = new THREE.Mesh(pedimentGeo, silverMat);
    pediment.position.set(0, 9.1, -7.0);
    pediment.rotation.y = Math.PI / 4;
    this.scene.add(pediment);

    // Subtle carved radiating stone halo framing the Great Seed Door (matches 2D drawSeedDoor)
    const doorHaloGeo = new THREE.TorusGeometry(4.4, 0.14, 8, 36, Math.PI);
    const doorHalo = new THREE.Mesh(doorHaloGeo, silverMat);
    doorHalo.position.set(0, 7.6, -7.08);
    this.scene.add(doorHalo);
    const doorPinGeo = new THREE.ConeGeometry(0.42, 1.9, 4);
    for (const side of [-1, 1]) {
      const pin = new THREE.Mesh(doorPinGeo, silverMat);
      pin.position.set(side * 3.1, 9.0, -6.95);
      pin.rotation.y = Math.PI / 4;
      this.scene.add(pin);
    }
    this.disposables.push(pedimentGeo, doorHaloGeo, doorPinGeo);

    const pedimentSeedGeo = new THREE.CircleGeometry(0.95, 32);
    const pedimentSeed = new THREE.Mesh(pedimentSeedGeo, roseMat);
    pedimentSeed.position.set(0, 10.9, -6.65);
    this.scene.add(pedimentSeed);
    this.disposables.push(pedimentSeedGeo);

    // Leaves
    const leafGeo = new THREE.BoxGeometry(2.8, 7.6, 0.42);
    this.disposables.push(leafGeo);
    for (const side of [-1, 1]) {
      const leaf = side < 0 ? this.leftLeaf : this.rightLeaf;
      const leafMesh = new THREE.Mesh(leafGeo, leafMat);
      leafMesh.position.set(side * 1.4, 3.8, -7.45);
      leaf.add(leafMesh);
      this.scene.add(leaf);
    }

    // Seven glowing Seed of Life circles
    const ringGeo = new THREE.TorusGeometry(0.6, 0.058, 10, 36);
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
      ring.position.set(cxr, cyr, -7.18);
      (cxr <= 0.0001 ? this.leftLeaf : this.rightLeaf).add(ring);
      this.seedRings.push(ringMat);
    }

    for (const side of [-1, 1]) {
      const win = new THREE.Mesh(lancetGeo, lancetMat);
      win.position.set(side * 4.8, 5.4, -6.95);
      this.scene.add(win);
      const win2 = new THREE.Mesh(lancetGeo, lancetMat);
      win2.position.set(side * 8.0, 3.5, -6.95);
      this.scene.add(win2);
    }

    // Stone staircase leading up to the Seed Door
    const stepGeo = new THREE.BoxGeometry(9.2, 0.36, 1.5);
    this.disposables.push(stepGeo);
    for (let i = 0; i < 3; i++) {
      const step = new THREE.Mesh(stepGeo, darkStoneMat);
      step.position.set(0, 0.18 + i * 0.36, -4.4 - i * 1.15);
      this.scene.add(step);
    }

    // Pale glowing threshold
    const glowGeo = new THREE.PlaneGeometry(5.6, 7.6);
    const glowMat = new THREE.MeshBasicMaterial({ color: '#ddeaff', transparent: true, opacity: 0 });
    this.thresholdGlow = glowMat;
    const glowPlane = new THREE.Mesh(glowGeo, glowMat);
    glowPlane.position.set(0, 3.8, -8.02);
    this.scene.add(glowPlane);
    this.disposables.push(glowGeo, glowMat);

    // Tendrils reaching out of the open door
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

    // ---------------------------------------------------------
    // THE PROTAGONIST
    // ---------------------------------------------------------
    this.protagonist = createProtagonistRig(this.disposables);
    this.protagonist.root.rotation.y = this.mode === 'exit' ? 0 : Math.PI;
    this.protagonist.root.position.set(0, 0, this.mode === 'exit' ? -7.2 : this.playerZ);
    this.protagonist.root.scale.setScalar(1.08);
    this.scene.add(this.protagonist.root);

    // ---------------------------------------------------------
    // FALSE STARS AS TINY EYES (NO square pixel dots!)
    // ---------------------------------------------------------
    const eyeStarTex = createTinyEyeStarTexture();
    const softDustTex = createSoftCircleTexture(
      'rgba(224, 204, 182, 0.92)',
      'rgba(168, 146, 128, 0.35)',
      'rgba(120, 100, 86, 0)'
    );
    const softSporeTex = createSoftCircleTexture(
      'rgba(246, 250, 255, 0.95)',
      'rgba(206, 224, 252, 0.4)',
      'rgba(180, 205, 240, 0)'
    );
    this.disposables.push(eyeStarTex, softDustTex, softSporeTex);

    const starCount = this.mode === 'exit' ? 245 : 190;
    const starPositions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.46;
      const r = 122;
      starPositions[i * 3] = Math.cos(theta) * Math.sin(phi) * r;
      starPositions[i * 3 + 1] = Math.cos(phi) * r * 0.65 + 10;
      starPositions[i * 3 + 2] = -Math.abs(Math.sin(theta) * Math.sin(phi) * r) - 12;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      map: eyeStarTex,
      color: this.mode === 'exit' ? '#ffffff' : '#f4f8ff',
      size: this.mode === 'exit' ? 3.45 : 2.35,
      transparent: true,
      opacity: this.mode === 'exit' ? 0.98 : 0.92,
      alphaTest: 0.04,
      fog: this.mode !== 'exit',
      depthWrite: false,
    });
    this.stars = new THREE.Points(starGeo, starMat);
    this.scene.add(this.stars);
    this.disposables.push(starGeo, starMat);

    // Hanging threads beneath the sewn sky
    const threadGeo = new THREE.BufferGeometry();
    const threadVerts: number[] = [];
    for (let i = 0; i < 24; i++) {
      const x = (Math.random() - 0.5) * 120;
      const z = -22 - Math.random() * 70;
      threadVerts.push(x, 48, z, x, 0, z);
    }
    threadGeo.setAttribute('position', new THREE.Float32BufferAttribute(threadVerts, 3));
    const threadMat = new THREE.LineBasicMaterial({ color: '#9fb3d6', transparent: true, opacity: 0.14 });
    const threads = new THREE.LineSegments(threadGeo, threadMat);
    this.scene.add(threads);
    this.disposables.push(threadGeo, threadMat);

    // Distant Star blazing above the dome
    const starBallGeo = new THREE.SphereGeometry(2.8, 24, 24);
    const starBallMat = new THREE.MeshBasicMaterial({ color: '#f8fbff' });
    const distantStar = new THREE.Mesh(starBallGeo, starBallMat);
    distantStar.position.set(-16, 78, -118);
    this.scene.add(distantStar);
    this.disposables.push(starBallGeo, starBallMat);

    // Colossal white roots rising far behind the spire
    const rootCurves = [
      [[-40, -2, -60], [-36, 18, -56], [-30, 36, -60], [-24, 56, -64]],
      [[-18, -2, -70], [-14, 22, -66], [-20, 44, -70], [-12, 62, -74]],
      [[18, -2, -68], [14, 20, -64], [20, 42, -68], [12, 60, -72]],
      [[42, -2, -58], [38, 16, -55], [32, 34, -59], [26, 52, -63]],
    ];
    for (let i = 0; i < rootCurves.length; i++) {
      const pts = rootCurves[i].map(([x, y, z]) => new THREE.Vector3(x, y, z));
      const curve = new THREE.CatmullRomCurve3(pts);
      const group = createTaperedRoot(curve, rootMat, 1.3 + (i % 2) * 0.4, 0.4, 6, this.disposables);
      this.roots.push(group);
      this.scene.add(group);
    }

    // ---------------------------------------------------------
    // WASTELAND SANDSTORM DUST & SWIRLING SHEETS
    // ---------------------------------------------------------
    const dustCount = 460;
    this.dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      this.dustPositions[i * 3] = (Math.random() - 0.5) * 44;
      this.dustPositions[i * 3 + 1] = 0.1 + Math.random() * 11;
      this.dustPositions[i * 3 + 2] = -6 + Math.random() * 38;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(this.dustPositions, 3));
    this.dustStormMat = new THREE.PointsMaterial({
      map: softDustTex,
      color: '#c9b39d',
      size: 0.65,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    });
    this.dustStorm = new THREE.Points(dustGeo, this.dustStormMat);
    this.scene.add(this.dustStorm);
    this.disposables.push(dustGeo, this.dustStormMat);

    // Translucent drifting sandstorm fog veils blowing sideways across the barren plain
    const sheetGeo = new THREE.PlaneGeometry(36, 7.5);
    this.disposables.push(sheetGeo);
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: softDustTex,
        color: '#b8a08a',
        transparent: true,
        opacity: 0.17,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      this.dustSheetMats.push(mat);
      this.disposables.push(mat);
      const sheet = new THREE.Mesh(sheetGeo, mat);
      sheet.position.set((i % 2 === 0 ? -1 : 1) * 6, 2.2 + (i % 3) * 1.1, 24 - i * 4.4);
      this.dustSheets.push(sheet);
      this.scene.add(sheet);
    }

    // Pale floating spores near the tower entrance
    const sporeCount = 180;
    this.sporePositions = new Float32Array(sporeCount * 3);
    for (let i = 0; i < sporeCount; i++) {
      this.sporePositions[i * 3] = (Math.random() - 0.5) * 60;
      this.sporePositions[i * 3 + 1] = Math.random() * 52;
      this.sporePositions[i * 3 + 2] = -Math.random() * 38 + 8;
    }
    const sporeGeo = new THREE.BufferGeometry();
    sporeGeo.setAttribute('position', new THREE.BufferAttribute(this.sporePositions, 3));
    const sporeMat = new THREE.PointsMaterial({
      map: softSporeTex,
      color: '#f2f6ff',
      size: 0.42,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    this.spores = new THREE.Points(sporeGeo, sporeMat);
    this.scene.add(this.spores);
    this.disposables.push(sporeGeo, sporeMat);

    if (this.mode === 'exit') {
      this.beginExitCinematic();
    } else {
      // Fade in immediately into the playable dust-storm approach
      gsap.to(this.anim, { fadeAlpha: 0, duration: 0.9, ease: 'power2.out' });
      this.callbacks.onPhaseChange?.('approach');
      this.callbacks.onCaptionChange({
        title: 'El Páramo de Polvo',
        subtitle: 'La Atalaya aguarda tras la tormenta',
      });
    }

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.lastTs = performance.now();
    this.scheduleNext();
  }

  public setWalkHeld(held: boolean): void {
    this.moveHeld = held;
  }

  public startCinematicNow(): void {
    if (this.phase === 'cinematic' || this.finishing) return;
    this.beginCinematic();
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    this.keysHeld.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
  };

  private isWalkingForward(): boolean {
    return (
      this.moveHeld ||
      this.keysHeld.has('KeyW') ||
      this.keysHeld.has('ArrowUp') ||
      this.keysHeld.has('KeyD') ||
      this.keysHeld.has('ArrowRight')
    );
  }

  private beginExitCinematic(): void {
    this.phase = 'cinematic';
    this.callbacks.onPhaseChange?.('cinematic');
    this.anim.doorOpen = 1;
    this.anim.innerLight = 0.28;
    this.anim.tendrilReach = 0.35;
    this.anim.stormIntensity = 0.55;
    this.anim.cinematicPlayerZ = -7.2;
    this.anim.cinematicWalk = 1;
    this.anim.camX = -2.2;
    this.anim.camY = 2.4;
    this.anim.camZ = 3.2;
    this.anim.lookX = 0;
    this.anim.lookY = 3.5;
    this.anim.lookZ = -7.5;

    for (const mat of this.seedRings) {
      mat.emissiveIntensity = 0.85;
    }

    this.timeline = gsap.timeline({ onComplete: () => this.finish() });
    this.timeline
      .to(this.anim, { fadeAlpha: 0, duration: 0.85, ease: 'power2.out' }, 0)
      .call(() => this.callbacks.onBellToll(0.66), [], 0.25)
      .call(
        () =>
          this.callbacks.onCaptionChange({
            title: 'Descenso de la Atalaya',
            subtitle: 'La Estrella no olvida a quien calló su canto',
          }),
        [],
        0.35
      )
      .to(this.anim, { cinematicPlayerZ: 11.5, duration: 5.5, ease: 'power1.inOut' }, 0.15)
      .to(
        this.anim,
        { camX: 2.3, camY: 2.6, camZ: 16.5, lookX: 0, lookY: 24.0, lookZ: -14, duration: 3.1, ease: 'power2.inOut' },
        2.1
      )
      .call(
        () =>
          this.callbacks.onCaptionChange({
            title: 'Decenas de pupilas siguen tus pasos.',
            subtitle: 'Aún en lo oscuro, las luces falsas observan',
          }),
        [],
        2.8
      )
      .to(this.anim, { stormIntensity: 0.95, duration: 2.2, ease: 'power1.in' }, 3.4)
      .call(() => this.callbacks.onCaptionChange(null), [], 5.3)
      .to(this.anim, { fadeAlpha: 1, duration: 0.9, ease: 'power2.in' }, 5.45);
  }

  private beginCinematic(): void {
    if (this.phase === 'cinematic' || this.finishing) return;
    this.phase = 'cinematic';
    this.callbacks.onPhaseChange?.('cinematic');
    this.anim.cinematicPlayerZ = this.playerZ;
    this.anim.camX = this.camera.position.x;
    this.anim.camY = this.camera.position.y;
    this.anim.camZ = this.camera.position.z;
    this.anim.lookX = 0;
    this.anim.lookY = 8.0;
    this.anim.lookZ = -12;

    this.timeline = gsap.timeline({ onComplete: () => this.finish() });
    this.timeline
      // Quiet the sandstorm as we reach the sacred base of the spire
      .to(this.anim, { stormIntensity: 0.25, duration: 2.2, ease: 'power2.out' }, 0)
      .call(
        () =>
          this.callbacks.onCaptionChange({
            title: 'Más allá de la tormenta de sal y polvo…',
            subtitle: 'La Atalaya de la Estrella Lejana · Acto 1.5',
          }),
        [],
        0.3
      )
      // Dramatic tilt UP to reveal the massive tall building and the dome wrapped in fungal tentacles!
      .to(
        this.anim,
        { camX: -2.8, camY: 3.4, camZ: 22.5, lookX: 0, lookY: 50.0, lookZ: -14, duration: 3.4, ease: 'power2.inOut' },
        0.2
      )
      .call(
        () =>
          this.callbacks.onCaptionChange({
            title: 'Raíces blancas abrazan su cúpula.',
            subtitle: 'Donde el canto no se detiene',
          }),
        [],
        2.4
      )
      // Glide back down to the Great Seed Door & protagonist standing at the foot of the stairs
      .to(
        this.anim,
        { camX: 1.8, camY: 3.8, camZ: 12.8, lookX: 0, lookY: 4.5, lookZ: -7.5, duration: 2.6, ease: 'power2.inOut' },
        3.8
      )
      .call(() => this.callbacks.onCaptionChange(null), [], 6.1);

    // Seven Seed rings tolling ascending notes
    for (let i = 0; i < 7; i++) {
      const pitch = 0.78 + i * 0.07;
      this.timeline.call(
        () => {
          this.callbacks.onBellToll(pitch);
          const mat = this.seedRings[i];
          if (mat) {
            gsap.fromTo(mat, { emissiveIntensity: 3.4 }, { emissiveIntensity: 1.65, duration: 1.2, ease: 'power2.out' });
          }
          gsap.fromTo(this.doorLight, { intensity: 1.8 }, { intensity: 0.5, duration: 0.55 });
        },
        [],
        5.0 + i * 0.28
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
        6.9
      )
      .to(this.anim, { doorOpen: 1, innerLight: 1, duration: 1.9, ease: 'power3.inOut' }, 7.0)
      .to(this.anim, { tendrilReach: 1, duration: 1.5, ease: 'power2.out' }, 7.5)
      .call(() => this.callbacks.onBellToll(1.3), [], 7.0)
      // Protagonist takes deliberate steps up the stairs and walks right inside!
      .to(this.anim, { cinematicWalk: 1, duration: 0.25 }, 8.1)
      .to(this.anim, { cinematicPlayerZ: -7.6, duration: 2.6, ease: 'power1.inOut' }, 8.15)
      .to(this.anim, { camX: 0.4, camY: 3.1, camZ: 4.8, lookY: 3.4, lookZ: -8.0, duration: 2.5, ease: 'power2.inOut' }, 8.2)
      .call(() => this.callbacks.onCaptionChange(null), [], 10.2)
      .to(this.anim, { fadeAlpha: 1, duration: 0.95, ease: 'power2.in' }, 10.3);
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

    // ---------------------------------------------------------
    // Approach phase: real player control walking toward the spire
    // ---------------------------------------------------------
    if (this.phase === 'approach') {
      const walking = this.isWalkingForward();
      if (walking) {
        this.playerZ = Math.max(4.0, this.playerZ - dt * 5.2);
        this.walkPhase += dt * 7.8;
        const stepSign = Math.sin(this.walkPhase) >= 0 ? 1 : -1;
        if (stepSign !== this.lastStepSign) {
          this.lastStepSign = stepSign;
          this.callbacks.onFootstep?.();
        }
        this.approachProgress += (1 - this.approachProgress) * Math.min(1, dt * 8);
      } else {
        this.approachProgress += (0 - this.approachProgress) * Math.min(1, dt * 7);
      }

      this.protagonist.root.position.set(0, 0, this.playerZ);
      animateProtagonistWalk(this.protagonist, this.walkPhase, this.approachProgress, this.elapsed);

      // Camera sits close behind & slightly right of the red-cloaked pilgrim in the storm
      const targetX = 1.5 + Math.sin(this.elapsed * 0.45) * 0.35;
      const targetY = 2.65 + Math.sin(this.elapsed * 0.8) * 0.08;
      const targetZ = this.playerZ + 7.2;
      _camPos.set(targetX, targetY, targetZ);
      _lookTarget.set(0, 9.0 + (21.5 - this.playerZ) * 0.14, -14);
      this.camera.position.lerp(_camPos, Math.min(1, dt * 4.5));
      this.camera.lookAt(_lookTarget);

      if (this.playerZ <= 4.15) {
        this.beginCinematic();
      }
    } else {
      // Cinematic phase: protagonist walks up (entry) or down (exit) the stairs of the Seed Door
      const z = this.anim.cinematicPlayerZ;
      let stairY = 0;
      if (z < -3.8 && z >= -5.2) stairY = 0.36;
      else if (z < -5.2 && z >= -6.4) stairY = 0.72;
      else if (z < -6.4) stairY = 1.08;
      this.protagonist.root.position.set(0, stairY, z);

      const activeWalk = this.mode === 'exit' ? z < 11.4 : z > -7.55;
      if (this.anim.cinematicWalk > 0.2 && activeWalk) {
        this.walkPhase += dt * 5.8;
        const stepSign = Math.sin(this.walkPhase) >= 0 ? 1 : -1;
        if (stepSign !== this.lastStepSign) {
          this.lastStepSign = stepSign;
          this.callbacks.onFootstep?.();
        }
        animateProtagonistWalk(this.protagonist, this.walkPhase, 0.85, this.elapsed);
      } else {
        animateProtagonistWalk(this.protagonist, this.walkPhase, 0.08, this.elapsed);
      }

      const breathe = Math.sin(this.elapsed * 0.65) * 0.06;
      _camPos.set(this.anim.camX + Math.sin(this.elapsed * 0.25) * 0.18, this.anim.camY + breathe, this.anim.camZ);
      _lookTarget.set(this.anim.lookX, this.anim.lookY, this.anim.lookZ);
      this.camera.position.copy(_camPos);
      this.camera.lookAt(_lookTarget);
    }

    // Dynamic sandstorm fog & sweeping dust veils
    const storm = this.anim.stormIntensity;
    this.fog.density = (this.mode === 'exit' ? 0.018 : 0.014) + storm * 0.012;
    this.dustStormMat.opacity = 0.18 + storm * 0.42;
    const dp = this.dustPositions;
    for (let i = 0; i < dp.length; i += 3) {
      dp[i] += dt * (8.5 + storm * 7.5);
      dp[i + 1] += Math.sin(this.elapsed * 1.4 + i) * dt * 0.45;
      if (dp[i] > 22) dp[i] = -22;
    }
    this.dustStorm.geometry.attributes.position.needsUpdate = true;
    for (let i = 0; i < this.dustSheets.length; i++) {
      const sheet = this.dustSheets[i];
      sheet.position.x += dt * (2.6 + (i % 3) * 0.9);
      if (sheet.position.x > 26) sheet.position.x = -26;
      this.dustSheetMats[i].opacity = (0.04 + storm * 0.15) * (0.75 + Math.sin(this.elapsed * 0.7 + i) * 0.25);
    }

    // Leaves slide apart, splitting the Seed of Life
    this.leftLeaf.position.x = -this.anim.doorOpen * 2.95;
    this.rightLeaf.position.x = this.anim.doorOpen * 2.95;
    this.doorLight.intensity += (this.anim.innerLight * 8.2 - this.doorLight.intensity) * Math.min(1, dt * 3);
    if (this.thresholdGlow) this.thresholdGlow.opacity = this.anim.innerLight * 0.65;
    for (let i = 0; i < this.innerTendrils.length; i++) {
      const t = this.innerTendrils[i];
      t.scale.set(1, Math.max(0.05, this.anim.tendrilReach), 1);
      t.rotation.z = Math.sin(this.elapsed * 0.9 + i * 1.4) * 0.08 * this.anim.tendrilReach;
    }

    // Subtle living writhe in the clinging dome tentacles and distant roots
    for (let i = 0; i < this.domeTentacles.length; i++) {
      this.domeTentacles[i].rotation.z = Math.sin(this.elapsed * 0.42 + i * 1.1) * 0.018;
    }
    for (let i = 0; i < this.roots.length; i++) {
      this.roots[i].rotation.z = Math.sin(this.elapsed * 0.35 + i * 1.2) * 0.03;
    }

    // Pale spores rising
    const sp = this.sporePositions;
    for (let i = 0; i < sp.length; i += 3) {
      sp[i + 1] += dt * 0.36;
      sp[i] += Math.sin(this.elapsed * 0.4 + i) * dt * 0.18;
      if (sp[i + 1] > 56) sp[i + 1] = -1;
    }
    this.spores.geometry.attributes.position.needsUpdate = true;

    this.callbacks.onFadeChange(this.anim.fadeAlpha);
    this.renderer.render(this.scene, this.camera);
    this.scheduleNext();
  }

  public skip(): void {
    if (this.finishing) return;
    this.finishing = true;
    this.timeline?.kill();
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
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.timeline?.kill();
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
