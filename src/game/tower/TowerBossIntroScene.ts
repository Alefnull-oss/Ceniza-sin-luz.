import gsap from 'gsap';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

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
  private bells: THREE.Group[] = [];
  private dust: THREE.Points;
  private dustPositions: Float32Array;
  private slamLight: THREE.PointLight;
  private anim = {
    camX: 0,
    camY: 5.8,
    camZ: 12.6,
    lookX: 0,
    lookY: 3.4,
    lookZ: 0,
    knightRise: 0,
    hammerAngle: -0.35,
    slamGlow: 0,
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
    this.renderer.toneMappingExposure = 1.24;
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
    this.scene.fog = new THREE.FogExp2('#0d101b', 0.036);

    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 100);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.85;

    // Dramatic cool liturgical key light + silver rim backlight + slam burst light
    this.scene.add(new THREE.HemisphereLight('#bfd2f2', '#171a26', 0.52));
    const keyLight = new THREE.DirectionalLight('#eef4ff', 2.4);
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
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: '#2d3448',
      metalness: 0.72,
      roughness: 0.45,
    });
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
    const visorMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#e6f2ff',
      emissiveIntensity: 3.1,
    });
    this.disposables.push(silverMat, darkMetalMat, cloakMat, sealMat, visorMat);

    // Flagstone cathedral nave floor
    const floorGeo = new THREE.CylinderGeometry(16, 16, 0.6, 36);
    const floorMat = new THREE.MeshStandardMaterial({
      color: '#181c28',
      roughness: 0.72,
      metalness: 0.18,
    });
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

    // Gothic silver nave pillars & hanging sanctuary bells
    const pillarGeo = new THREE.CylinderGeometry(0.42, 0.55, 13, 12);
    this.disposables.push(pillarGeo);
    for (const px of [-5.8, 5.8]) {
      for (const pz of [-5.5, 0.5]) {
        const p = new THREE.Mesh(pillarGeo, darkMetalMat);
        p.position.set(px, 6.4, pz);
        this.scene.add(p);
      }
    }

    const bellLathePts = [
      new THREE.Vector2(0.18, 0.7),
      new THREE.Vector2(0.32, 0.58),
      new THREE.Vector2(0.46, 0.15),
      new THREE.Vector2(0.76, -0.45),
      new THREE.Vector2(0.92, -0.62),
    ];
    const bellGeo = new THREE.LatheGeometry(bellLathePts, 24);
    this.disposables.push(bellGeo);
    for (const bx of [-3.9, 3.9]) {
      const bg = new THREE.Group();
      bg.position.set(bx, 7.6, -3.5);
      const bellMesh = new THREE.Mesh(bellGeo, silverMat);
      bellMesh.position.y = -2.2;
      bg.add(bellMesh);
      const chainGeo = new THREE.CylinderGeometry(0.04, 0.04, 2.2, 8);
      const chain = new THREE.Mesh(chainGeo, darkMetalMat);
      chain.position.y = -0.8;
      bg.add(chain);
      this.disposables.push(chainGeo);
      this.bells.push(bg);
      this.scene.add(bg);
    }

    // Build Composite Procedural Knight: Campanario de la Estrella Lejana
    this.buildBellKnight(silverMat, darkMetalMat, cloakMat, sealMat, visorMat);
    this.scene.add(this.knightGroup);

    // Floating silver dust motes
    const dustCount = 180;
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

    // Cinematic timeline (~8.5s)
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
      .to(this.anim, { camY: 3.1, camZ: 7.4, lookY: 2.35, duration: 3.0, ease: 'power2.inOut' }, 0.4)
      .to(this.anim, { knightRise: 1, duration: 2.4, ease: 'power2.out' }, 1.6)
      .call(() => this.callbacks.onBellToll(1.0), [], 3.3)
      .call(
        () =>
          this.callbacks.onCaptionChange({
            title: 'Campanario de la Estrella Lejana',
            subtitle: 'El Caballero de la Campana Agrietada',
          }),
        [],
        3.6
      )
      .to(this.anim, { hammerAngle: -1.45, duration: 1.05, ease: 'power2.out' }, 4.2)
      .to(this.anim, { camX: 2.2, camY: 2.75, camZ: 6.2, lookY: 2.55, duration: 1.6, ease: 'power2.inOut' }, 4.2)
      .to(this.anim, { hammerAngle: 1.15, duration: 0.24, ease: 'power4.in' }, 5.55)
      .call(
        () => {
          this.anim.slamGlow = 7.5;
          this.callbacks.onHammerSlam();
        },
        [],
        5.8
      )
      .to(this.anim, { slamGlow: 0, duration: 1.1, ease: 'power2.out' }, 5.82)
      .to(this.anim, { camZ: 5.5, duration: 1.6, ease: 'power1.out' }, 5.85)
      .call(() => this.callbacks.onCaptionChange(null), [], 7.5)
      .to(this.anim, { fadeAlpha: 1, duration: 0.85, ease: 'power2.in' }, 7.6);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.lastTs = performance.now();
    this.scheduleNext();
  }

  private buildBellKnight(
    silverMat: THREE.Material,
    darkMetalMat: THREE.Material,
    cloakMat: THREE.Material,
    sealMat: THREE.Material,
    visorMat: THREE.Material
  ): void {
    // Greaves
    const legGeo = new THREE.CylinderGeometry(0.32, 0.38, 1.55, 10);
    for (const lx of [-0.46, 0.46]) {
      const leg = new THREE.Mesh(legGeo, silverMat);
      leg.position.set(lx, 0.78, 0);
      this.knightGroup.add(leg);
    }
    this.disposables.push(legGeo);

    // Broad sculpted cuirass
    const torsoGeo = new THREE.BoxGeometry(1.55, 1.65, 0.96);
    const torso = new THREE.Mesh(torsoGeo, silverMat);
    torso.position.set(0, 2.35, 0);
    this.knightGroup.add(torso);
    this.disposables.push(torsoGeo);

    // Seed of Life breastplate seal disc
    const sealGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.12, 24);
    const seal = new THREE.Mesh(sealGeo, sealMat);
    seal.rotation.x = Math.PI / 2;
    seal.position.set(0, 2.48, 0.5);
    this.knightGroup.add(seal);
    this.disposables.push(sealGeo);

    // Flared gothic pauldrons
    const pGeo = new THREE.SphereGeometry(0.62, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.65);
    for (const side of [-1, 1]) {
      const pauldron = new THREE.Mesh(pGeo, silverMat);
      pauldron.position.set(side * 1.05, 2.95, 0);
      pauldron.rotation.z = -side * 0.35;
      this.knightGroup.add(pauldron);
    }
    this.disposables.push(pGeo);

    // Cathedral crown helm with glowing vertical visor
    const helmGeo = new THREE.CylinderGeometry(0.34, 0.48, 0.92, 12);
    const helm = new THREE.Mesh(helmGeo, silverMat);
    helm.position.set(0, 3.68, 0.05);
    this.knightGroup.add(helm);
    const spireGeo = new THREE.ConeGeometry(0.28, 0.72, 8);
    const spire = new THREE.Mesh(spireGeo, silverMat);
    spire.position.set(0, 4.46, 0.05);
    this.knightGroup.add(spire);
    const visorGeo = new THREE.BoxGeometry(0.11, 0.44, 0.12);
    const visor = new THREE.Mesh(visorGeo, visorMat);
    visor.position.set(0, 3.7, 0.46);
    this.knightGroup.add(visor);
    this.disposables.push(helmGeo, spireGeo, visorGeo);

    // Tattered cape
    const capeGeo = new THREE.PlaneGeometry(1.75, 2.9, 6, 8);
    const cape = new THREE.Mesh(capeGeo, cloakMat);
    cape.position.set(0, 1.95, -0.58);
    cape.rotation.x = 0.16;
    this.knightGroup.add(cape);
    this.disposables.push(capeGeo);

    // Halo behind helm
    const haloGeo = new THREE.TorusGeometry(0.82, 0.035, 8, 36);
    const halo = new THREE.Mesh(haloGeo, sealMat);
    halo.position.set(0, 3.9, -0.35);
    this.knightGroup.add(halo);
    this.disposables.push(haloGeo);

    // Articulated right arm & colossal Bell-Hammer with Seed of Life emblem
    this.hammerPivot.position.set(1.18, 2.7, 0.35);
    const shaftGeo = new THREE.CylinderGeometry(0.085, 0.085, 3.45, 10);
    const shaft = new THREE.Mesh(shaftGeo, darkMetalMat);
    shaft.position.set(0, 1.15, 0.1);
    this.hammerPivot.add(shaft);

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

    const stampGeo = new THREE.CircleGeometry(0.48, 24);
    const stampF = new THREE.Mesh(stampGeo, sealMat);
    stampF.position.set(0, 2.55, 0.78);
    this.hammerPivot.add(stampF);
    const stampB = new THREE.Mesh(stampGeo, sealMat);
    stampB.position.set(0, 2.55, -0.58);
    stampB.rotation.y = Math.PI;
    this.hammerPivot.add(stampB);

    this.disposables.push(shaftGeo, headGeo, stampGeo);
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

    // Update kneeling → towering posture
    const riseY = -0.78 * (1 - this.anim.knightRise);
    this.knightGroup.position.y = riseY;
    this.knightGroup.rotation.x = 0.22 * (1 - this.anim.knightRise);
    this.hammerPivot.rotation.x = this.anim.hammerAngle;

    for (let i = 0; i < this.bells.length; i++) {
      this.bells[i].rotation.z = Math.sin(this.elapsed * 0.9 + i * 1.9) * 0.08;
    }

    // Drift silver dust gently
    const pos = this.dustPositions;
    for (let i = 0; i < pos.length; i += 3) {
      pos[i + 1] -= dt * 0.22;
      if (pos[i + 1] < 0) pos[i + 1] = 8.8;
    }
    this.dust.geometry.attributes.position.needsUpdate = true;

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
