import gsap from 'gsap';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { animateProtagonistWalk, createProtagonistRig, type ProtagonistRig } from '../tower/protagonist3d';
import { createSoftCircleTexture, detectSoftwareGl } from '../tower/shared3d';

export interface MoonChoirCaption {
  subtitle?: string;
  title: string;
  line?: string;
}

export interface MoonChoirIntroCallbacks {
  onCaptionChange: (caption: MoonChoirCaption | null) => void;
  onFadeChange: (alpha: number) => void;
  onFootstep?: () => void;
  onRingIgnite?: (index: number) => void;
  onChoirPulse?: () => void;
  onComplete: () => void;
}

const _camPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();

interface RingRig {
  pivot: THREE.Group;
  torus: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  nodes: THREE.Mesh[];
  baseTiltX: number;
  baseTiltZ: number;
  orbitSpeed: number;
  isChord: boolean;
  ignited: number; // 0..1 animated
}

/**
 * El Ocular Mayor — 3D cinematic intro for El Coro de Plata.
 *
 * Shows the pilgrim walking into the open-domed Lunar Observatory, finding the
 * sleeping Moon Child suspended in the concave mirror's silver beam while Melchor
 * stands beside the hydraulic scaffold, and the 5 Song Rings igniting one by one
 * around the cradle. Clarifies visually that the fight breaks the 5 silver rings
 * without ever harming the sleeping child.
 */
export class MoonChoirIntroScene {
  private container: HTMLElement;
  private callbacks: MoonChoirIntroCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private resizeObserver: ResizeObserver;
  private timeline: gsap.core.Timeline;

  private protagonist: ProtagonistRig;
  private melchorGroup = new THREE.Group();
  private melchorArm = new THREE.Group();
  private cradleGroup = new THREE.Group();
  private beamMat: THREE.MeshBasicMaterial;
  private ringRigs: RingRig[] = [];
  private shockwaveRings: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; life: number }> = [];
  private dust: THREE.Points;
  private dustPositions: Float32Array;
  private choirLight: THREE.PointLight;

  private anim = {
    camX: -3.2,
    camY: 1.9,
    camZ: 10.8,
    lookX: 0,
    lookY: 2.35,
    lookZ: 0,
    fadeAlpha: 1,
    heroX: -4.4,
    heroZ: 4.4,
    heroWalk: 1,
    heroPoint: 0,
    heroHeadTilt: 0,
    beamIntensity: 0.25,
    choirGlow: 0.8,
    melchorGesture: 0,
    ring0: 0,
    ring1: 0,
    ring2: 0,
    ring3: 0,
    ring4: 0,
  };

  private heroWalkPhase = 0;
  private lastStepSign = 1;
  private disposed = false;
  private finishing = false;
  private elapsed = 0;
  private lastTs = 0;
  private frameId = 0;
  private disposables: Array<{ dispose: () => void }> = [];

  constructor(container: HTMLElement, callbacks: MoonChoirIntroCallbacks) {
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
    this.scene.background = new THREE.Color('#060913');
    this.scene.fog = new THREE.FogExp2('#090f20', 0.024);

    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 110);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.72;

    // Observatory lighting: cool lunar zenith + warm brass bounce + glowing cradle key
    this.scene.add(new THREE.HemisphereLight('#bfd8ff', '#131626', 0.56));
    const moonKey = new THREE.DirectionalLight('#e3f0ff', 1.85);
    moonKey.position.set(2.5, 13, 6.5);
    this.scene.add(moonKey);

    const brassRim = new THREE.DirectionalLight('#f0be7a', 1.15);
    brassRim.position.set(-6.5, 4.5, -5.5);
    this.scene.add(brassRim);

    this.choirLight = new THREE.PointLight('#9fe8ff', 1.5, 22, 1.8);
    this.choirLight.position.set(0, 2.7, 0.4);
    this.scene.add(this.choirLight);

    const softGlowTex = createSoftCircleTexture(
      'rgba(244, 250, 255, 1)',
      'rgba(164, 228, 255, 0.52)',
      'rgba(130, 200, 255, 0)'
    );
    this.disposables.push(softGlowTex);

    // 1) Observatory Floor & Astrolabe Inlays
    const floorGeo = new THREE.CylinderGeometry(14, 14, 0.5, 40);
    const floorMat = new THREE.MeshStandardMaterial({ color: '#141928', roughness: 0.76, metalness: 0.22 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.25;
    this.scene.add(floor);
    this.disposables.push(floorGeo, floorMat);

    const brassMat = new THREE.MeshStandardMaterial({ color: '#cfa05c', metalness: 0.84, roughness: 0.3 });
    const darkStoneMat = new THREE.MeshStandardMaterial({ color: '#222a3d', metalness: 0.3, roughness: 0.72 });
    const silverMat = new THREE.MeshStandardMaterial({ color: '#dde7f8', metalness: 0.9, roughness: 0.22 });
    this.disposables.push(brassMat, darkStoneMat, silverMat);

    for (const r of [2.1, 3.8, 5.8]) {
      const ringGeo = new THREE.RingGeometry(r - 0.04, r + 0.04, 48);
      const ring = new THREE.Mesh(ringGeo, brassMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.015;
      this.scene.add(ring);
      this.disposables.push(ringGeo);
    }

    // 2) Open-Ribbed Observatory Dome & Distant Pale Moon outside the Oculus
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      const archGeo = new THREE.TorusGeometry(9.2, 0.14, 8, 36, Math.PI * 0.82);
      const arch = new THREE.Mesh(archGeo, darkStoneMat);
      arch.rotation.y = angle;
      arch.rotation.z = Math.PI * 0.09;
      arch.position.y = 0.2;
      this.scene.add(arch);
      this.disposables.push(archGeo);
    }

    const moonGeo = new THREE.SphereGeometry(2.3, 28, 24);
    const moonMat = new THREE.MeshBasicMaterial({ color: '#edf4ff' });
    const moonOrb = new THREE.Mesh(moonGeo, moonMat);
    moonOrb.position.set(1.8, 12.2, -16.5);
    this.scene.add(moonOrb);
    this.disposables.push(moonGeo, moonMat);

    // Subtle crisp starfield outside the observatory ribs
    const starCount = this.isSoftwareGl ? 70 : 140;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = ((i * 137.5) % 360) * (Math.PI / 180);
      const phi = 0.25 + ((i * 29) % 100) * 0.008;
      const rad = 22 + (i % 5) * 2.5;
      starPos[i * 3] = Math.cos(theta) * Math.sin(phi) * rad;
      starPos[i * 3 + 1] = Math.cos(phi) * rad + 2.5;
      starPos[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * rad - 4;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: '#dceaff',
      map: softGlowTex,
      size: 0.24,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.scene.add(new THREE.Points(starGeo, starMat));
    this.disposables.push(starGeo, starMat);

    // Flanking Condenser Pillars & Hydraulic Rope Scaffolds
    const pillarGeo = new THREE.CylinderGeometry(0.42, 0.56, 6.2, 12);
    const coilGeo = new THREE.TorusGeometry(0.62, 0.08, 8, 20);
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(pillarGeo, darkStoneMat);
      pillar.position.set(side * 5.6, 3.1, -2.4);
      this.scene.add(pillar);

      const coil = new THREE.Mesh(coilGeo, brassMat);
      coil.rotation.x = Math.PI / 2;
      coil.position.set(side * 5.6, 4.4, -2.4);
      this.scene.add(coil);

      // Side rope scaffold tower
      const scaffoldMat = new THREE.MeshStandardMaterial({ color: '#45382e', roughness: 0.85, metalness: 0.15 });
      this.disposables.push(scaffoldMat);
      const deckGeo = new THREE.BoxGeometry(2.1, 0.14, 1.3);
      const deck = new THREE.Mesh(deckGeo, scaffoldMat);
      deck.position.set(side * 3.85, 2.25, -0.4);
      this.scene.add(deck);
      this.disposables.push(deckGeo);

      const postGeo = new THREE.CylinderGeometry(0.06, 0.07, 2.6, 8);
      for (const px of [-0.88, 0.88]) {
        const post = new THREE.Mesh(postGeo, brassMat);
        post.position.set(side * 3.85 + px, 1.25, -0.4);
        this.scene.add(post);
      }
      this.disposables.push(postGeo);
    }
    this.disposables.push(pillarGeo, coilGeo);

    // 3) Central Concave Mirror Projector ("El Ocular Mayor") & Projected Silver Light Cone
    const baseGeo = new THREE.CylinderGeometry(1.15, 1.45, 0.65, 20);
    const baseMesh = new THREE.Mesh(baseGeo, darkStoneMat);
    baseMesh.position.y = 0.32;
    this.scene.add(baseMesh);
    this.disposables.push(baseGeo);

    const dishPts = [
      new THREE.Vector2(0.05, 0.0),
      new THREE.Vector2(0.7, 0.12),
      new THREE.Vector2(1.3, 0.42),
      new THREE.Vector2(1.55, 0.66),
    ];
    const dishGeo = new THREE.LatheGeometry(dishPts, 28);
    const dishMesh = new THREE.Mesh(dishGeo, silverMat);
    dishMesh.position.y = 0.62;
    this.scene.add(dishMesh);
    this.disposables.push(dishGeo);

    const rimDishGeo = new THREE.TorusGeometry(1.55, 0.07, 8, 32);
    const rimDish = new THREE.Mesh(rimDishGeo, brassMat);
    rimDish.rotation.x = Math.PI / 2;
    rimDish.position.y = 1.28;
    this.scene.add(rimDish);
    this.disposables.push(rimDishGeo);

    const beamGeo = new THREE.CylinderGeometry(1.85, 0.65, 6.2, 24, 1, true);
    this.beamMat = new THREE.MeshBasicMaterial({
      color: '#bfe8ff',
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(beamGeo, this.beamMat);
    beam.position.y = 4.0;
    this.scene.add(beam);
    this.disposables.push(beamGeo, this.beamMat);

    // 4) Suspended Brass Cradle + Glass Dome + Sleeping Moon Child (at y = 2.65)
    this.cradleGroup.position.set(0, 2.65, 0);
    this.scene.add(this.cradleGroup);

    const cradleRimGeo = new THREE.TorusGeometry(0.66, 0.055, 10, 28);
    const cradleRim = new THREE.Mesh(cradleRimGeo, brassMat);
    cradleRim.rotation.x = Math.PI / 2;
    cradleRim.position.y = -0.34;
    this.cradleGroup.add(cradleRim);

    const glassGeo = new THREE.SphereGeometry(0.68, 22, 18);
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#d8f1ff',
      roughness: 0.1,
      metalness: 0.15,
      transparent: true,
      opacity: 0.24,
    });
    const glassDome = new THREE.Mesh(glassGeo, glassMat);
    this.cradleGroup.add(glassDome);

    // Swaddled Moon Child silhouette inside the cradle
    const swaddleGeo = new THREE.CapsuleGeometry(0.19, 0.36, 6, 12);
    const swaddleMat = new THREE.MeshStandardMaterial({ color: '#eef3ff', roughness: 0.78, metalness: 0.04 });
    const swaddle = new THREE.Mesh(swaddleGeo, swaddleMat);
    swaddle.rotation.z = 0.22;
    swaddle.position.y = -0.08;
    this.cradleGroup.add(swaddle);

    const childHeadGeo = new THREE.SphereGeometry(0.17, 14, 12);
    const childFaceMat = new THREE.MeshStandardMaterial({ color: '#f7f9ff', roughness: 0.52, emissive: '#b9dcff', emissiveIntensity: 0.15 });
    const childHead = new THREE.Mesh(childHeadGeo, childFaceMat);
    childHead.position.set(-0.08, 0.18, 0.05);
    this.cradleGroup.add(childHead);
    this.disposables.push(cradleRimGeo, glassGeo, glassMat, swaddleGeo, swaddleMat, childHeadGeo, childFaceMat);

    // 5) The 5 Orbiting Song Rings around the Cradle
    const ringSpecs = [
      { radius: 1.38, tube: 0.042, tiltX: 0.42, tiltZ: 0.35, speed: 0.95, isChord: false },
      { radius: 1.66, tube: 0.042, tiltX: -0.5, tiltZ: -0.32, speed: -1.1, isChord: false },
      { radius: 1.94, tube: 0.045, tiltX: 0.22, tiltZ: -0.68, speed: 0.82, isChord: false },
      { radius: 2.24, tube: 0.056, tiltX: -0.62, tiltZ: 0.48, speed: -0.74, isChord: true },
      { radius: 2.52, tube: 0.058, tiltX: 0.34, tiltZ: 0.6, speed: 0.66, isChord: true },
    ];
    const nodeGeo = new THREE.OctahedronGeometry(0.085, 0);
    this.disposables.push(nodeGeo);
    for (const spec of ringSpecs) {
      const pivot = new THREE.Group();
      pivot.position.copy(this.cradleGroup.position);
      pivot.rotation.set(spec.tiltX, 0, spec.tiltZ);
      this.scene.add(pivot);

      const mat = new THREE.MeshStandardMaterial({
        color: spec.isChord ? '#bfefff' : '#dce7fa',
        emissive: spec.isChord ? '#67dbff' : '#d2e4ff',
        emissiveIntensity: 0.12,
        metalness: 0.88,
        roughness: 0.22,
      });
      const torusGeo = new THREE.TorusGeometry(spec.radius, spec.tube, 10, 48);
      const torus = new THREE.Mesh(torusGeo, mat);
      pivot.add(torus);
      this.disposables.push(torusGeo, mat);

      const nodes: THREE.Mesh[] = [];
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        const node = new THREE.Mesh(nodeGeo, mat);
        node.position.set(Math.cos(a) * spec.radius, Math.sin(a) * spec.radius, 0);
        pivot.add(node);
        nodes.push(node);
      }

      this.ringRigs.push({
        pivot,
        torus,
        mat,
        nodes,
        baseTiltX: spec.tiltX,
        baseTiltZ: spec.tiltZ,
        orbitSpeed: spec.speed,
        isChord: spec.isChord,
        ignited: 0,
      });
    }

    // 6) Melchor beside the left hydraulic scaffold, armored in ivory plates & brass goggles
    this.buildMelchorFigure(brassMat);
    this.melchorGroup.position.set(-3.15, 0, -0.35);
    this.melchorGroup.rotation.y = 0.72;
    this.scene.add(this.melchorGroup);

    // 7) Protagonist Rig walking in from the left observatory stair
    this.protagonist = createProtagonistRig(this.disposables);
    this.protagonist.root.position.set(this.anim.heroX, 0, this.anim.heroZ);
    this.protagonist.root.rotation.y = 0.68;
    this.scene.add(this.protagonist.root);

    // 8) Floating lunar silver dust
    const dustCount = this.isSoftwareGl ? 60 : 120;
    this.dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      this.dustPositions[i * 3] = (Math.random() - 0.5) * 14;
      this.dustPositions[i * 3 + 1] = 0.3 + Math.random() * 6.5;
      this.dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 11;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(this.dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({
      color: '#dceeff',
      map: softGlowTex,
      size: 0.14,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.dust = new THREE.Points(dustGeo, dustMat);
    this.scene.add(this.dust);
    this.disposables.push(dustGeo, dustMat);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.timeline = this.buildTimeline();
    this.lastTs = performance.now();
    this.callbacks.onFadeChange(1);
    this.frameId = requestAnimationFrame(this.loop);
  }

  private buildMelchorFigure(brassMat: THREE.Material): void {
    const robeMat = new THREE.MeshStandardMaterial({ color: '#272f44', roughness: 0.85, metalness: 0.08 });
    const ivoryMat = new THREE.MeshStandardMaterial({ color: '#dcd9cf', roughness: 0.42, metalness: 0.25 });
    const lensMat = new THREE.MeshStandardMaterial({ color: '#78dbff', emissive: '#67d4ff', emissiveIntensity: 0.85 });
    this.disposables.push(robeMat, ivoryMat, lensMat);

    const robeGeo = new THREE.CylinderGeometry(0.24, 0.38, 1.05, 12);
    const robe = new THREE.Mesh(robeGeo, robeMat);
    robe.position.y = 0.52;
    this.melchorGroup.add(robe);

    const chestGeo = new THREE.BoxGeometry(0.56, 0.48, 0.34);
    const chest = new THREE.Mesh(chestGeo, ivoryMat);
    chest.position.y = 1.04;
    this.melchorGroup.add(chest);

    const headGeo = new THREE.SphereGeometry(0.23, 14, 12);
    const head = new THREE.Mesh(headGeo, ivoryMat);
    head.position.set(0, 1.44, 0.02);
    this.melchorGroup.add(head);

    const goggleGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.08, 12);
    for (const gx of [-0.09, 0.09]) {
      const goggle = new THREE.Mesh(goggleGeo, brassMat);
      goggle.rotation.x = Math.PI / 2;
      goggle.position.set(gx, 1.45, 0.21);
      this.melchorGroup.add(goggle);

      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.06, 12), lensMat);
      lens.position.set(gx, 1.45, 0.255);
      this.melchorGroup.add(lens);
      this.disposables.push(lens.geometry);
    }

    const armGeo = new THREE.CapsuleGeometry(0.065, 0.46, 4, 8);
    const arm = new THREE.Mesh(armGeo, robeMat);
    arm.position.set(0, -0.22, 0);
    this.melchorArm.add(arm);
    this.melchorArm.position.set(0.32, 1.18, 0.05);
    this.melchorGroup.add(this.melchorArm);

    this.disposables.push(robeGeo, chestGeo, headGeo, goggleGeo, armGeo);
  }

  private spawnShockwave(isChord: boolean): void {
    const geo = new THREE.TorusGeometry(0.9, isChord ? 0.055 : 0.036, 8, 36);
    const mat = new THREE.MeshBasicMaterial({
      color: isChord ? '#74e8ff' : '#e6f2ff',
      transparent: true,
      opacity: 0.82,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(this.cradleGroup.position);
    mesh.rotation.x = Math.PI / 2;
    this.scene.add(mesh);
    this.shockwaveRings.push({ mesh, mat, life: 0 });
    this.disposables.push(geo, mat);
  }

  private buildTimeline(): gsap.core.Timeline {
    const tl = gsap.timeline({
      onComplete: () => this.finish(),
    });

    tl.set(this.anim, { fadeAlpha: 1 })
      .to(this.anim, { fadeAlpha: 0, duration: 0.65, ease: 'power2.out' }, 0)
      // Pilgrim walks in toward the mirror pedestal while camera rises toward the Moon Child's cradle
      .to(this.anim, { heroX: -1.7, heroZ: 2.35, duration: 2.3, ease: 'power1.out' }, 0.1)
      .to(this.anim, { heroWalk: 0, duration: 0.35, ease: 'power2.out' }, 2.15)
      .to(this.anim, { camX: -1.5, camY: 2.25, camZ: 7.4, lookX: 0, lookY: 2.45, duration: 2.5, ease: 'power2.inOut' }, 0)
      .call(
        () =>
          this.callbacks.onCaptionChange({
            subtitle: 'EL OCULAR MAYOR · CÚPULA DEL ESTE',
            title: 'El Coro de Plata',
            line: 'El gran espejo atrapó la nana que sueña el niño dormido y paralizó los muelles del Mar de Sal.',
          }),
        [],
        0.45
      )
      // Sequential ignition of the 5 Song Rings!
      .call(() => {
        this.callbacks.onRingIgnite?.(0);
        this.spawnShockwave(false);
      }, [], 1.55)
      .to(this.anim, { ring0: 1, beamIntensity: 0.34, duration: 0.45, ease: 'power2.out' }, 1.55)
      .call(() => {
        this.callbacks.onRingIgnite?.(1);
        this.spawnShockwave(false);
      }, [], 2.05)
      .to(this.anim, { ring1: 1, beamIntensity: 0.42, duration: 0.45, ease: 'power2.out' }, 2.05)
      .call(() => {
        this.callbacks.onRingIgnite?.(2);
        this.spawnShockwave(false);
      }, [], 2.55)
      .to(this.anim, { ring2: 1, beamIntensity: 0.5, duration: 0.45, ease: 'power2.out' }, 2.55)
      // Beat 2: Melchor gestures toward the rings (never touching the child), rings 4 & 5 swell
      .call(
        () => {
          this.callbacks.onChoirPulse?.();
          this.callbacks.onCaptionChange({
            subtitle: 'CINCO AROS EN LA MENOR',
            title: 'Rompe el metal, no la cuna',
            line: 'Melchor corta los cables desde el andamio: quiebra los cinco aros al compás para liberar la Nota en paz.',
          });
        },
        [],
        3.05
      )
      .to(this.anim, { melchorGesture: 1, duration: 0.6, ease: 'power2.out' }, 3.0)
      .call(() => {
        this.callbacks.onRingIgnite?.(3);
        this.spawnShockwave(true);
      }, [], 3.25)
      .to(this.anim, { ring3: 1, choirGlow: 2.2, beamIntensity: 0.6, duration: 0.5, ease: 'power2.out' }, 3.25)
      .call(() => {
        this.callbacks.onRingIgnite?.(4);
        this.spawnShockwave(true);
      }, [], 3.85)
      .to(this.anim, { ring4: 1, choirGlow: 3.1, beamIntensity: 0.72, duration: 0.55, ease: 'power2.out' }, 3.85)
      // Protagonist readies weapon & camera frames hero vs orbiting choir
      .to(this.anim, { heroHeadTilt: 1, heroPoint: 1, duration: 0.55, ease: 'back.out(1.6)' }, 3.95)
      .to(this.anim, { camX: 1.65, camY: 2.5, camZ: 6.4, lookX: -0.25, lookY: 2.35, duration: 1.65, ease: 'power2.out' }, 3.7)
      .call(() => this.callbacks.onCaptionChange(null), [], 5.35)
      .to(this.anim, { fadeAlpha: 1, duration: 0.62, ease: 'power2.in' }, 5.45);

    if (this.isSoftwareGl) {
      tl.timeScale(1.1);
    }
    return tl;
  }

  private loop = (ts: number): void => {
    if (this.disposed) return;
    const rawDt = Math.max(0, Math.min(0.05, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.elapsed += rawDt;

    // Hero walk & combat ready pose
    const walkAmt = this.anim.heroWalk;
    if (walkAmt > 0.08) {
      this.heroWalkPhase += rawDt * 7.6;
      const s = Math.sin(this.heroWalkPhase);
      if (s * this.lastStepSign < 0) {
        this.callbacks.onFootstep?.();
      }
      this.lastStepSign = s >= 0 ? 1 : -1;
    }
    this.protagonist.root.position.set(this.anim.heroX, 0, this.anim.heroZ);
    animateProtagonistWalk(this.protagonist, this.heroWalkPhase, walkAmt, this.elapsed);
    this.protagonist.headPivot.rotation.z = this.anim.heroHeadTilt * 0.16;
    this.protagonist.headPivot.rotation.x = -0.18;
    if (this.anim.heroPoint > 0.01) {
      this.protagonist.swordArmPivot.rotation.x = THREE.MathUtils.lerp(
        this.protagonist.swordArmPivot.rotation.x,
        -1.15,
        this.anim.heroPoint
      );
      this.protagonist.swordArmPivot.rotation.z = THREE.MathUtils.lerp(
        this.protagonist.swordArmPivot.rotation.z,
        -0.25,
        this.anim.heroPoint
      );
    }

    // Melchor gesture toward cradle
    this.melchorArm.rotation.set(-0.95 * this.anim.melchorGesture, 0, -0.32 * this.anim.melchorGesture);

    // Suspended cradle gentle lullaby sway
    this.cradleGroup.position.y = 2.65 + Math.sin(this.elapsed * 1.45) * 0.08;
    this.cradleGroup.rotation.z = Math.sin(this.elapsed * 0.95) * 0.04;

    // 5 orbiting Song Rings
    const ringVals = [this.anim.ring0, this.anim.ring1, this.anim.ring2, this.anim.ring3, this.anim.ring4];
    for (let i = 0; i < this.ringRigs.length; i++) {
      const r = this.ringRigs[i];
      const ig = ringVals[i] ?? 0;
      r.pivot.position.y = this.cradleGroup.position.y;
      r.pivot.rotation.y += rawDt * r.orbitSpeed * (0.35 + ig * 1.15);
      r.pivot.rotation.x = r.baseTiltX + Math.sin(this.elapsed * 0.9 + i) * 0.08 * (1 + ig);
      r.mat.emissiveIntensity = 0.12 + ig * (r.isChord ? 1.85 : 1.25) + Math.sin(this.elapsed * 4.5 + i) * 0.14 * ig;
    }

    // Shockwave rings
    for (let i = this.shockwaveRings.length - 1; i >= 0; i--) {
      const sw = this.shockwaveRings[i];
      sw.life += rawDt * 1.35;
      if (sw.life >= 1) {
        this.scene.remove(sw.mesh);
        this.shockwaveRings.splice(i, 1);
      } else {
        sw.mesh.scale.setScalar(1 + sw.life * 4.2);
        sw.mat.opacity = (1 - sw.life) * 0.75;
      }
    }

    // Beam & point light pulse
    this.beamMat.opacity = 0.12 + this.anim.beamIntensity * 0.25 + Math.sin(this.elapsed * 3.1) * 0.03;
    this.choirLight.intensity = this.anim.choirGlow + Math.sin(this.elapsed * 3.8) * 0.3;

    // Gentle upward lunar dust
    for (let i = 0; i < this.dustPositions.length; i += 3) {
      this.dustPositions[i + 1] += rawDt * 0.35;
      if (this.dustPositions[i + 1] > 7.0) {
        this.dustPositions[i + 1] = 0.35;
      }
    }
    this.dust.geometry.attributes.position.needsUpdate = true;

    _camPos.set(this.anim.camX, this.anim.camY, this.anim.camZ);
    _lookTarget.set(this.anim.lookX, this.anim.lookY, this.anim.lookZ);
    this.camera.position.copy(_camPos);
    this.camera.lookAt(_lookTarget);

    this.callbacks.onFadeChange(this.anim.fadeAlpha);
    this.renderer.render(this.scene, this.camera);
    this.frameId = requestAnimationFrame(this.loop);
  };

  private handleResize(): void {
    if (this.disposed) return;
    const w = Math.max(320, this.container.clientWidth || window.innerWidth);
    const h = Math.max(240, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  public skip(): void {
    this.finish();
  }

  private finish(): void {
    if (this.finishing || this.disposed) return;
    this.finishing = true;
    this.timeline.kill();
    this.callbacks.onCaptionChange(null);
    this.callbacks.onFadeChange(1);
    this.callbacks.onComplete();
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    this.timeline.kill();
    this.resizeObserver.disconnect();
    for (const d of this.disposables) {
      d.dispose();
    }
    this.envRT.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
