import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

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

function createOculusSeedTexture(): THREE.CanvasTexture {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#090c16';
  ctx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  const r = 104;
  ctx.strokeStyle = '#e8f2ff';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 2.08, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const _camPos = new THREE.Vector3();
const _target = new THREE.Vector3();

/**
 * Grand 3D vaulted Cathedral Dome at the apex of La Atalaya de la Estrella Lejana.
 * Outside the arched windows, colossal white fungal roots rise toward the Distant Star,
 * while El Vigía de la Cúpula kneels and his face blazes brighter as he speaks of the melody.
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
  private npcGroup = new THREE.Group();
  private halo: THREE.Mesh;
  private spores: THREE.Points;
  private sporePositions: Float32Array;
  private roots: THREE.Mesh[] = [];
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
    this.renderer.toneMappingExposure = 1.22;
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
    this.scene.fog = new THREE.FogExp2('#0e1320', 0.022);

    this.camera = new THREE.PerspectiveCamera(48, w / h, 0.1, 140);

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;
    this.scene.environmentIntensity = 0.72;

    this.scene.add(new THREE.HemisphereLight('#bfd3f5', '#151924', 0.56));
    const starLight = new THREE.DirectionalLight('#dceaff', 2.0);
    starLight.position.set(0, 14, -18);
    this.scene.add(starLight);

    const oculusTex = createOculusSeedTexture();
    this.disposables.push(oculusTex);

    const silverMat = new THREE.MeshStandardMaterial({
      color: '#cfd8eb',
      metalness: 0.85,
      roughness: 0.3,
    });
    const darkStoneMat = new THREE.MeshStandardMaterial({
      color: '#191d2b',
      roughness: 0.82,
      metalness: 0.15,
    });
    const rootMat = new THREE.MeshStandardMaterial({
      color: '#efeae0',
      emissive: '#dbe7ff',
      emissiveIntensity: 0.28,
      roughness: 0.78,
    });
    const robeMat = new THREE.MeshStandardMaterial({
      color: '#d4dce9',
      roughness: 0.88,
      metalness: 0.08,
    });
    this.faceMat = new THREE.MeshStandardMaterial({
      color: '#fffdf7',
      emissive: '#dceeff',
      emissiveIntensity: 0.85,
      roughness: 0.22,
    });
    this.disposables.push(silverMat, darkStoneMat, rootMat, robeMat, this.faceMat);

    // Grand circular stone altar floor inside the dome
    const floorGeo = new THREE.CylinderGeometry(7.8, 8.2, 0.7, 36);
    const floor = new THREE.Mesh(floorGeo, darkStoneMat);
    floor.position.y = -0.35;
    this.scene.add(floor);
    this.disposables.push(floorGeo);

    // Silver outer balustrade rim
    const railGeo = new THREE.TorusGeometry(7.55, 0.12, 10, 48);
    const rail = new THREE.Mesh(railGeo, silverMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.y = 0.92;
    this.scene.add(rail);
    this.disposables.push(railGeo);

    // Vaulted silver rib arches forming the open 3D cathedral dome
    const ribGeo = new THREE.TorusGeometry(7.8, 0.19, 10, 48, Math.PI);
    this.disposables.push(ribGeo);
    for (let i = 0; i < 6; i++) {
      const rib = new THREE.Mesh(ribGeo, silverMat);
      rib.rotation.y = (i * Math.PI) / 6;
      rib.position.y = 0.2;
      this.scene.add(rib);
    }

    // Glowing Seed of Life Oculus crowned at the top of the dome
    const oculusGeo = new THREE.CircleGeometry(2.6, 40);
    const oculusMat = new THREE.MeshStandardMaterial({
      map: oculusTex,
      emissive: '#cfe3ff',
      emissiveMap: oculusTex,
      emissiveIntensity: 1.45,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
    });
    const oculus = new THREE.Mesh(oculusGeo, oculusMat);
    oculus.rotation.x = Math.PI / 2;
    oculus.position.y = 7.75;
    this.scene.add(oculus);
    this.disposables.push(oculusGeo, oculusMat);

    // Distant Star blazing beyond the fungal roots
    const starGeo = new THREE.SphereGeometry(1.15, 24, 24);
    const starMat = new THREE.MeshBasicMaterial({ color: '#f4f8ff' });
    const distantStar = new THREE.Mesh(starGeo, starMat);
    distantStar.position.set(0, 12.5, -42);
    this.scene.add(distantStar);
    this.disposables.push(starGeo, starMat);

    // Monumental distant white fungal roots curling up from the misty abyss!
    const rootCurves = [
      [[-24, -10, -28], [-19, 2, -26], [-13, 9, -24], [-8, 16, -29]],
      [[24, -10, -28], [18, 1, -25], [12, 10, -23], [7, 17, -28]],
      [[-15, -14, -36], [-10, -2, -33], [-6, 8, -32], [-2, 15, -36]],
      [[16, -14, -35], [11, -1, -32], [5, 7, -33], [3, 14, -37]],
      [[-31, -8, -22], [-25, 3, -20], [-20, 12, -19]],
      [[31, -8, -22], [25, 4, -20], [19, 13, -19]],
    ];
    for (let i = 0; i < rootCurves.length; i++) {
      const pts = rootCurves[i].map(([x, y, z]) => new THREE.Vector3(x, y, z));
      const curve = new THREE.CatmullRomCurve3(pts);
      const tGeo = new THREE.TubeGeometry(curve, 24, 0.72 + (i % 2) * 0.34, 8, false);
      const mesh = new THREE.Mesh(tGeo, rootMat);
      this.roots.push(mesh);
      this.scene.add(mesh);
      this.disposables.push(tGeo);
    }

    // Build El Vigía de la Cúpula (kneeling madman NPC whose face illuminates)
    const bodyGeo = new THREE.ConeGeometry(0.68, 1.85, 16);
    const body = new THREE.Mesh(bodyGeo, robeMat);
    body.position.set(0, 0.92, 0);
    this.npcGroup.add(body);

    const hoodGeo = new THREE.SphereGeometry(0.39, 16, 16);
    const hood = new THREE.Mesh(hoodGeo, robeMat);
    hood.position.set(0, 1.98, 0.04);
    hood.scale.set(1, 1.15, 1.05);
    this.npcGroup.add(hood);

    const faceGeo = new THREE.SphereGeometry(0.24, 16, 16);
    const face = new THREE.Mesh(faceGeo, this.faceMat);
    face.position.set(0, 1.98, 0.34);
    face.scale.set(0.85, 1.05, 0.55);
    this.npcGroup.add(face);

    const haloGeo = new THREE.TorusGeometry(0.56, 0.024, 8, 32);
    const haloMat = new THREE.MeshStandardMaterial({
      color: '#eaf4ff',
      emissive: '#cfe3ff',
      emissiveIntensity: 1.4,
    });
    this.halo = new THREE.Mesh(haloGeo, haloMat);
    this.halo.position.set(0, 2.02, -0.18);
    this.npcGroup.add(this.halo);

    this.faceLight = new THREE.PointLight('#dceeff', 1.4, 9.5, 2);
    this.faceLight.position.set(0, 2.05, 0.72);
    this.npcGroup.add(this.faceLight);

    this.npcGroup.position.set(0, 0, -1.6);
    this.scene.add(this.npcGroup);
    this.disposables.push(bodyGeo, hoodGeo, faceGeo, haloGeo, haloMat);

    // Floating fungal pale spores drifting outside and through the dome
    const count = 220;
    this.sporePositions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      this.sporePositions[i * 3] = (Math.random() - 0.5) * 40;
      this.sporePositions[i * 3 + 1] = Math.random() * 14 - 2;
      this.sporePositions[i * 3 + 2] = -Math.random() * 34 + 4;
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
    const targetGlow = 0.8 + this.dialogueStage * 1.45;
    this.glowLevel += (targetGlow - this.glowLevel) * Math.min(1, dt * 3.8);
    const pulse = 1 + Math.sin(this.elapsed * (2.6 + this.dialogueStage * 1.8)) * 0.14;
    this.faceMat.emissiveIntensity = this.glowLevel * pulse;
    this.faceLight.intensity = 1.6 + this.glowLevel * 2.2 * pulse;

    // Subtle manic tremor when speaking the star-voice line
    const tremor = this.dialogueStage >= 2 ? 0.025 : 0.006;
    this.npcGroup.position.x = Math.sin(this.elapsed * 32) * tremor;
    this.halo.rotation.z = this.elapsed * (0.45 + this.dialogueStage * 0.42);

    // Gentle living sway in the distant fungal roots
    for (let i = 0; i < this.roots.length; i++) {
      this.roots[i].rotation.z = Math.sin(this.elapsed * 0.35 + i * 1.2) * 0.025;
    }

    // Drift spores upward toward the Distant Star
    const sp = this.sporePositions;
    for (let i = 0; i < sp.length; i += 3) {
      sp[i + 1] += dt * 0.34;
      if (sp[i + 1] > 14) sp[i + 1] = -2;
    }
    this.spores.geometry.attributes.position.needsUpdate = true;

    // Smooth camera drift pushing slightly closer as his face lights up
    const zoom = Math.min(1.8, this.dialogueStage * 0.42);
    const targetCamX = this.pointerX * 1.15 + Math.sin(this.elapsed * 0.25) * 0.45;
    const targetCamY = 2.55 - this.pointerY * 0.45 + Math.sin(this.elapsed * 0.19) * 0.18;
    const targetCamZ = 4.95 - zoom;
    _camPos.set(targetCamX, targetCamY, targetCamZ);
    _target.set(0, 2.08 + this.dialogueStage * 0.08, -2.6);
    this.camera.position.lerp(_camPos, Math.min(1, dt * 4));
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
