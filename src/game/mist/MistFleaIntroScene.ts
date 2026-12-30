import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export interface MistFleaCaption {
  subtitle?: string;
  title: string;
}

export interface MistFleaIntroCallbacks {
  onCaptionChange: (caption: MistFleaCaption | null) => void;
  onFadeChange: (alpha: number) => void;
  onMistHiss: () => void;
  onSaberDraw: () => void;
  onComplete: () => void;
}

const _dummy = new THREE.Object3D();
const _v3 = new THREE.Vector3();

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

function buildPerforatedSaber(scale = 1, bladeColor = 0xcfdad6): THREE.Group {
  const g = new THREE.Group();

  // Curved Chinese Dao blade profile with punched circular holes along the sharp edge
  const shape = new THREE.Shape();
  shape.moveTo(0, -0.05);
  shape.lineTo(0.85, -0.06);
  shape.quadraticCurveTo(1.55, -0.02, 2.08, 0.28);
  shape.quadraticCurveTo(2.26, 0.42, 2.05, 0.5);
  shape.quadraticCurveTo(1.45, 0.25, 0.72, 0.14);
  shape.lineTo(0, 0.12);
  shape.closePath();

  const holeCenters: [number, number, number][] = [
    [0.52, 0.04, 0.036],
    [0.86, 0.06, 0.04],
    [1.18, 0.1, 0.042],
    [1.48, 0.18, 0.038],
    [1.76, 0.28, 0.032],
  ];
  for (const [hx, hy, hr] of holeCenters) {
    const p = new THREE.Path();
    p.absarc(hx, hy, hr, 0, Math.PI * 2, true);
    shape.holes.push(p);
  }

  const bladeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  bladeGeo.center();
  bladeGeo.translate(0.95, 0.06, 0);

  const bladeMat = new THREE.MeshStandardMaterial({
    color: bladeColor,
    metalness: 0.92,
    roughness: 0.18,
    emissive: 0x1e8f52,
    emissiveIntensity: 0.28,
  });
  const blade = new THREE.Mesh(bladeGeo, bladeMat);
  blade.castShadow = true;
  g.add(blade);

  // Poison mist core ribbon shimmering behind the punched holes
  const mistMat = new THREE.MeshBasicMaterial({
    color: 0x4be38f,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const mistCore = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.26), mistMat);
  mistCore.position.set(1.12, 0.15, 0.04);
  mistCore.rotation.z = 0.14;
  mistCore.name = 'venomEdge';
  g.add(mistCore);

  // Brass Chinese disk guard (discus / hùshǒu)
  const guardMat = new THREE.MeshStandardMaterial({
    color: 0xb99148,
    metalness: 0.88,
    roughness: 0.26,
  });
  const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.06, 18), guardMat);
  guard.rotation.z = Math.PI / 2;
  guard.position.set(-0.08, 0.03, 0);
  g.add(guard);

  // Cord-wrapped hilt & pommel ring
  const hiltMat = new THREE.MeshStandardMaterial({
    color: 0x1b1a1f,
    roughness: 0.82,
    metalness: 0.1,
  });
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.52, 12), hiltMat);
  hilt.rotation.z = Math.PI / 2;
  hilt.position.set(-0.36, 0.02, 0);
  g.add(hilt);

  const pommel = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.018, 8, 16), guardMat);
  pommel.position.set(-0.66, 0.02, 0);
  g.add(pommel);

  // Crimson silk tassel
  const tasselMat = new THREE.MeshStandardMaterial({
    color: 0xb82436,
    roughness: 0.78,
    metalness: 0.04,
  });
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.34, 8), tasselMat);
  tassel.position.set(-0.74, -0.18, 0);
  tassel.rotation.z = 0.22;
  g.add(tassel);

  g.scale.setScalar(scale);
  return g;
}

function buildFleaAvatar(): {
  group: THREE.Group;
  upperBody: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftHandAnchor: THREE.Object3D;
  rightHandAnchor: THREE.Object3D;
  capeMesh: THREE.Mesh;
  capeBasePositions: Float32Array;
  helmGlow: THREE.Mesh;
  materials: THREE.Material[];
} {
  const group = new THREE.Group();
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 1.1, 0);
  group.add(upperBody);

  const materials: THREE.Material[] = [];

  const chitinMat = new THREE.MeshStandardMaterial({
    color: 0x202b2e,
    roughness: 0.42,
    metalness: 0.3,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x6a7882,
    roughness: 0.24,
    metalness: 0.88,
  });
  const armorPlateMat = new THREE.MeshStandardMaterial({
    color: 0x4b5a63,
    roughness: 0.3,
    metalness: 0.8,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a954,
    roughness: 0.26,
    metalness: 0.88,
  });
  const jadeLacquerMat = new THREE.MeshStandardMaterial({
    color: 0x226447,
    roughness: 0.4,
    metalness: 0.36,
  });
  const crimsonSilkMat = new THREE.MeshStandardMaterial({
    color: 0xa82536,
    roughness: 0.8,
    metalness: 0.05,
  });
  const capeMat = new THREE.MeshStandardMaterial({
    color: 0x182522,
    roughness: 0.88,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  const jadeCoreMat = new THREE.MeshBasicMaterial({ color: 0x52ffa1, transparent: true, opacity: 0 });
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x050908, transparent: true, opacity: 0 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x8dffbe, transparent: true, opacity: 0 });

  materials.push(
    chitinMat,
    darkMetalMat,
    armorPlateMat,
    brassMat,
    jadeLacquerMat,
    crimsonSilkMat,
    capeMat,
    jadeCoreMat,
    holeMat,
    eyeMat
  );

  // 1) Lower Segmented Abdomen & Armored Hip Tassets
  const abdomen = new THREE.Mesh(new THREE.SphereGeometry(0.46, 18, 16), chitinMat);
  abdomen.scale.set(0.84, 1.05, 1.28);
  abdomen.position.set(0, 1.06, -0.32);
  abdomen.rotation.x = 0.52;
  abdomen.castShadow = true;
  group.add(abdomen);

  for (let i = 0; i < 3; i++) {
    const tasset = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42 - i * 0.03, 0.46 - i * 0.03, 0.14, 18, 1, false, -Math.PI * 0.7, Math.PI * 1.4),
      i % 2 === 0 ? armorPlateMat : jadeLacquerMat
    );
    tasset.position.set(0, 1.02 - i * 0.14, -0.16 - i * 0.08);
    tasset.rotation.x = 0.38;
    tasset.castShadow = true;
    group.add(tasset);
  }

  for (const side of [-1, 1]) {
    const fauld = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.42, 0.38), armorPlateMat);
    fauld.position.set(side * 0.42, 0.96, 0.02);
    fauld.rotation.set(0.12, 0, -side * 0.24);
    fauld.castShadow = true;
    group.add(fauld);

    const fauldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.05, 0.4), brassMat);
    fauldTrim.position.set(side * 0.45, 0.78, 0.02);
    fauldTrim.rotation.set(0.12, 0, -side * 0.24);
    group.add(fauldTrim);
  }

  // 2) Spring-loaded articulated Flea Hind Legs with Chitin-Steel Greaves & Knee Guards (flush on dais!)
  for (const side of [-1, 1]) {
    const legRoot = new THREE.Group();
    legRoot.position.set(side * 0.36, 0.98, -0.1);

    const femur = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 0.54, 6, 12), chitinMat);
    femur.position.set(side * 0.08, 0.16, -0.22);
    femur.rotation.set(-0.78, 0, -side * 0.15);
    legRoot.add(femur);

    const thighPlate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 0.16), armorPlateMat);
    thighPlate.position.set(side * 0.1, 0.18, -0.18);
    thighPlate.rotation.set(-0.78, 0, -side * 0.15);
    legRoot.add(thighPlate);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), brassMat);
    knee.scale.set(0.95, 1.2, 1.15);
    knee.position.set(side * 0.13, 0.34, -0.44);
    legRoot.add(knee);

    const tibia = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.94, 6, 10), chitinMat);
    tibia.position.set(side * 0.14, -0.28, -0.22);
    tibia.rotation.set(0.4, 0, side * 0.06);
    legRoot.add(tibia);

    const shinGreave = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.065, 0.84, 10), armorPlateMat);
    shinGreave.position.set(side * 0.14, -0.28, -0.18);
    shinGreave.rotation.set(0.4, 0, side * 0.06);
    legRoot.add(shinGreave);

    const foot = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.32, 6), darkMetalMat);
    foot.position.set(side * 0.15, -0.88, 0.02);
    foot.rotation.x = Math.PI * 0.46;
    legRoot.add(foot);

    group.add(legRoot);
  }

  // 3) Upper Body Group (Lamellar Chest Cuirass, Belt Sash, Helmet, Cape & Arms)
  const thorax = new THREE.Mesh(new THREE.SphereGeometry(0.4, 20, 16), chitinMat);
  thorax.scale.set(0.92, 1.12, 1.02);
  thorax.position.set(0, 0.42, 0);
  thorax.castShadow = true;
  upperBody.add(thorax);

  for (let i = 0; i < 3; i++) {
    const chestBand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.39 + i * 0.02, 0.41 + i * 0.02, 0.14, 20),
      i === 1 ? jadeLacquerMat : armorPlateMat
    );
    chestBand.scale.set(0.96, 1, 1.04);
    chestBand.position.set(0, 0.26 + i * 0.15, 0.03);
    chestBand.castShadow = true;
    upperBody.add(chestBand);
  }
  const sternumRidge = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.46, 0.14), brassMat);
  sternumRidge.position.set(0, 0.41, 0.38);
  upperBody.add(sternumRidge);

  const jadeCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), jadeCoreMat);
  jadeCore.position.set(0, 0.46, 0.46);
  upperBody.add(jadeCore);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.055, 8, 24), brassMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.set(0, 0.12, 0.02);
  upperBody.add(belt);

  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.04), crimsonSilkMat);
  sash.position.set(-0.18, -0.14, 0.32);
  sash.rotation.set(-0.12, 0.18, 0.24);
  upperBody.add(sash);

  // 4) Iconic Circular Tubular Metal Helmet with Riveted Brass Bands & Perforated Holes
  const helmGroup = new THREE.Group();
  helmGroup.position.set(0, 0.96, 0.14);
  helmGroup.rotation.x = 0.12;

  const tubeOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.44, 0.78, 28, 1, true),
    darkMetalMat
  );
  tubeOuter.castShadow = true;
  helmGroup.add(tubeOuter);

  const topRim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.042, 10, 28), brassMat);
  topRim.rotation.x = Math.PI / 2;
  topRim.position.y = 0.39;
  helmGroup.add(topRim);

  const bottomRim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.042, 10, 28), brassMat);
  bottomRim.rotation.x = Math.PI / 2;
  bottomRim.position.y = -0.39;
  helmGroup.add(bottomRim);

  for (const side of [-1, 1]) {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.76, 0.12), armorPlateMat);
    strap.position.set(side * 0.41, 0, 0);
    helmGroup.add(strap);
  }

  const helmGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.34, 0.68, 20),
    new THREE.MeshBasicMaterial({
      color: 0x3ef08e,
      transparent: true,
      opacity: 0,
    })
  );
  helmGroup.add(helmGlow);

  const holeCount = 36;
  const holeGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.06, 10);
  const holes = new THREE.InstancedMesh(holeGeo, holeMat, holeCount);
  let idx = 0;
  for (let row = 0; row < 4; row++) {
    const ry = -0.24 + row * 0.16;
    const perRow = 9;
    const offset = row % 2 === 0 ? 0 : Math.PI / perRow;
    for (let j = 0; j < perRow; j++) {
      const ang = (j / perRow) * Math.PI * 2 + offset;
      const r = 0.422;
      _dummy.position.set(Math.cos(ang) * r, ry, Math.sin(ang) * r);
      _dummy.rotation.set(0, -ang, Math.PI / 2);
      _dummy.scale.setScalar(1);
      _dummy.updateMatrix();
      holes.setMatrixAt(idx++, _dummy.matrix);
    }
  }
  holes.instanceMatrix.needsUpdate = true;
  holes.computeBoundingSphere();
  helmGroup.add(holes);

  for (const sx of [-0.14, 0.14]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 10), eyeMat);
    eye.position.set(sx, 0.02, 0.36);
    helmGroup.add(eye);
  }

  upperBody.add(helmGroup);

  // 5) Flowing Tapered Tattered Cloak / Cape & Armored Collar Mantle
  const capeGeo = new THREE.PlaneGeometry(1.75, 2.15, 12, 16);
  const cPos = capeGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cPos.count; i++) {
    const cx = cPos.getX(i);
    const cy = cPos.getY(i);
    const tDown = THREE.MathUtils.clamp((1.075 - cy) / 2.15, 0, 1);
    // Taper shoulder width in and flare tattered points at bottom hem
    const widthFactor = THREE.MathUtils.lerp(0.56, 1.18, tDown);
    const tatter = tDown > 0.8 ? -Math.abs(Math.sin(cx * 5.2)) * 0.18 * (tDown - 0.8) * 5 : 0;
    cPos.setX(i, cx * widthFactor);
    cPos.setY(i, cy + tatter);
  }
  capeGeo.computeVertexNormals();
  const capeBasePositions = new Float32Array(capeGeo.attributes.position.array);
  const capeMesh = new THREE.Mesh(capeGeo, capeMat);
  capeMesh.position.set(0, -0.02, -0.46);
  capeMesh.rotation.x = 0.26;
  capeMesh.castShadow = true;
  upperBody.add(capeMesh);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.09, 8, 22), jadeLacquerMat);
  collar.rotation.x = Math.PI / 2 + 0.18;
  collar.position.set(0, 0.64, 0.02);
  upperBody.add(collar);

  // 6) Articulated Arms with Layered Shoulder Pauldrons & Forearm Vambraces
  const buildArm = (side: -1 | 1): { arm: THREE.Group; handAnchor: THREE.Object3D } => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.48, 0.54, 0.12);

    for (let t = 0; t < 3; t++) {
      const plate = new THREE.Mesh(
        new THREE.BoxGeometry(0.28 - t * 0.03, 0.085, 0.32 - t * 0.03),
        t === 0 ? armorPlateMat : jadeLacquerMat
      );
      plate.position.set(side * (0.06 + t * 0.03), 0.06 - t * 0.09, -0.01);
      plate.rotation.z = -side * (0.34 + t * 0.08);
      plate.castShadow = true;
      arm.add(plate);

      const trim = new THREE.Mesh(
        new THREE.BoxGeometry(0.29 - t * 0.03, 0.02, 0.33 - t * 0.03),
        brassMat
      );
      trim.position.set(side * (0.06 + t * 0.03), 0.025 - t * 0.09, -0.01);
      trim.rotation.z = -side * (0.34 + t * 0.08);
      arm.add(trim);
    }

    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.54, 6, 10), chitinMat);
    fore.rotation.x = Math.PI / 2;
    fore.position.set(0, -0.05, 0.32);
    arm.add(fore);

    const vambrace = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.076, 0.38, 12), armorPlateMat);
    vambrace.rotation.x = Math.PI / 2;
    vambrace.position.set(0, -0.05, 0.42);
    arm.add(vambrace);

    const wristRing = new THREE.Mesh(new THREE.TorusGeometry(0.084, 0.018, 8, 16), brassMat);
    wristRing.position.set(0, -0.05, 0.58);
    arm.add(wristRing);

    const handAnchor = new THREE.Object3D();
    handAnchor.position.set(0, -0.05, 0.64);
    arm.add(handAnchor);

    return { arm, handAnchor };
  };

  const left = buildArm(-1);
  const right = buildArm(1);
  upperBody.add(left.arm);
  upperBody.add(right.arm);

  return {
    group,
    upperBody,
    leftArm: left.arm,
    rightArm: right.arm,
    leftHandAnchor: left.handAnchor,
    rightHandAnchor: right.handAnchor,
    capeMesh,
    capeBasePositions,
    helmGlow,
    materials,
  };
}

function createSoftMistTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
  grad.addColorStop(0, 'rgba(135, 255, 186, 0.88)');
  grad.addColorStop(0.45, 'rgba(54, 218, 128, 0.45)');
  grad.addColorStop(1, 'rgba(14, 72, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class MistFleaIntroScene {
  private container: HTMLElement;
  private callbacks: MistFleaIntroCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private frameId = 0;
  private startTs = 0;
  private elapsed = 0;
  private lastTs = 0;
  private disposed = false;
  private finished = false;
  private mistCueFired = false;
  private drawCueFired = false;
  private solidified = false;
  private lastCaptionKey = '';

  private flea: ReturnType<typeof buildFleaAvatar>;
  private motherSaber: THREE.Group;
  private sonSaber: THREE.Group;
  private mistParticles: THREE.InstancedMesh;
  private mistTexture: THREE.CanvasTexture;
  private mistSeeds: { angle: number; r: number; y: number; speed: number; scale: number }[] = [];
  private mistLight: THREE.PointLight;
  private shockRing: THREE.Mesh;
  private slashTrailLeft: THREE.Mesh;
  private slashTrailRight: THREE.Mesh;

  private readonly duration = 7.4;

  constructor(container: HTMLElement, callbacks: MistFleaIntroCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.24;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(width, height);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x040b08);
    this.scene.fog = new THREE.FogExp2(0x05110c, 0.082);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 80);
    this.camera.position.set(0, 2.35, 8.2);
    this.camera.lookAt(0, 1.45, 0);

    // 3-point warm/cool + emerald subterranean lighting rig
    const hemi = new THREE.HemisphereLight(0x9ac6bf, 0x0a140f, 0.9);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xf6faef, 1.95);
    key.position.set(4.5, 7.2, 5.4);
    if (!this.isSoftwareGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(1024, 1024);
      key.shadow.bias = -0.0005;
      key.shadow.normalBias = 0.02;
    }
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0x52ffa1, 1.55);
    rim.position.set(-4.2, 3.8, -4.8);
    this.scene.add(rim);

    this.mistLight = new THREE.PointLight(0x3ce88a, 5.4, 18, 1.4);
    this.mistLight.position.set(0, 1.6, 2.2);
    this.scene.add(this.mistLight);

    // Subterranean carved stone floor & sanctuary background pillars (strictly behind/flanking camera view!)
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x0d1613,
      roughness: 0.74,
      metalness: 0.14,
    });
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 0.4, 40), floorMat);
    floor.position.y = -0.2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x1b3328,
      roughness: 0.58,
      metalness: 0.25,
    });
    const dais = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.05, 0.22, 32), ringMat);
    dais.position.y = 0.02;
    dais.receiveShadow = true;
    this.scene.add(dais);

    const pillarMat = new THREE.MeshStandardMaterial({
      color: 0x111a17,
      roughness: 0.86,
      metalness: 0.08,
    });
    // Back semi-circle sanctuary columns (never occlude camera!)
    for (let i = 0; i < 6; i++) {
      const ang = Math.PI + (i / 5) * Math.PI; // -x..+x exclusively in negative Z behind dais
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 8.6, 10), pillarMat);
      col.position.set(Math.cos(ang) * 6.8, 4.1, Math.sin(ang) * 5.2 - 1.4);
      this.scene.add(col);
    }

    // Build Armored Flea Avatar (initially transparent/emerging out of mist!)
    this.flea = buildFleaAvatar();
    this.flea.group.position.set(0, 0.12, -0.3);
    for (const m of this.flea.materials) {
      m.transparent = true;
      m.opacity = 0;
    }
    this.scene.add(this.flea.group);

    // Paired Chinese perforated sabers: mother (mǔ dāo) & son (zǐ dāo) hovering ahead
    this.motherSaber = buildPerforatedSaber(1.06, 0xd8e4df);
    this.motherSaber.position.set(-0.98, 1.38, 1.55);
    this.motherSaber.rotation.set(0.1, -0.25, 0.58);
    this.scene.add(this.motherSaber);

    this.sonSaber = buildPerforatedSaber(0.84, 0xbcd4c8);
    this.sonSaber.position.set(0.98, 1.24, 1.55);
    this.sonSaber.rotation.set(0.1, Math.PI + 0.25, -0.45);
    this.scene.add(this.sonSaber);

    // Glowing dancer slash arc rings spawned during her post-grab flourish!
    const arcGeo = new THREE.RingGeometry(1.15, 1.48, 32, 1, 0, Math.PI * 1.15);
    this.slashTrailLeft = new THREE.Mesh(
      arcGeo,
      new THREE.MeshBasicMaterial({
        color: 0x86ffbe,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.slashTrailLeft.position.set(0, 1.52, 0.45);
    this.scene.add(this.slashTrailLeft);

    this.slashTrailRight = new THREE.Mesh(
      arcGeo,
      new THREE.MeshBasicMaterial({
        color: 0xf4dc7a,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.slashTrailRight.position.set(0, 1.46, 0.45);
    this.scene.add(this.slashTrailRight);

    // Soft-edged swirling venomous emerald mist vortex (compact wisps framing the armored boss)
    this.mistTexture = createSoftMistTexture();
    const mistCount = 24;
    const mistGeo = new THREE.PlaneGeometry(0.68, 0.56);
    const mistMat = new THREE.MeshBasicMaterial({
      map: this.mistTexture,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.mistParticles = new THREE.InstancedMesh(mistGeo, mistMat, mistCount);
    for (let i = 0; i < mistCount; i++) {
      this.mistSeeds.push({
        angle: (i / mistCount) * Math.PI * 2 + Math.random() * 0.4,
        r: 0.85 + Math.random() * 2.1,
        y: Math.random() * 2.9,
        speed: 0.7 + Math.random() * 1.3,
        scale: 0.7 + Math.random() * 0.85,
      });
    }
    this.mistParticles.frustumCulled = false;
    this.scene.add(this.mistParticles);

    this.shockRing = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.88, 36),
      new THREE.MeshBasicMaterial({
        color: 0x6dffae,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.shockRing.position.set(0, 1.42, 0.9);
    this.scene.add(this.shockRing);

    window.addEventListener('resize', this.handleResize);
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.startTs = performance.now();
    this.lastTs = this.startTs;
    this.tick();
  }

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private updateCaption(key: string, caption: MistFleaCaption | null): void {
    if (this.lastCaptionKey === key) return;
    this.lastCaptionKey = key;
    this.callbacks.onCaptionChange(caption);
  }

  private tick = (): void => {
    if (this.disposed || this.finished) return;
    const now = performance.now();
    const dt = Math.min(0.18, Math.max(0.001, (now - this.lastTs) / 1000));
    this.lastTs = now;
    // Drive choreography from wall clock so even low-FPS software WebGL completes in exact 7.4s!
    this.elapsed = Math.min(this.duration, (now - this.startTs) / 1000);

    const t = this.elapsed;
    const p = Math.min(1, t / this.duration);

    if (!this.mistCueFired && t > 0.25) {
      this.mistCueFired = true;
      this.callbacks.onMistHiss();
    }
    if (!this.drawCueFired && t > 4.08) {
      this.drawCueFired = true;
      this.callbacks.onSaberDraw();
    }

    // Fade in / out curtains
    const fadeIn = t < 0.7 ? 1 - t / 0.7 : 0;
    const fadeOut = t > this.duration - 0.85 ? (t - (this.duration - 0.85)) / 0.85 : 0;
    this.callbacks.onFadeChange(Math.max(fadeIn, fadeOut));

    if (t < 2.2) {
      this.updateCaption('mist', {
        subtitle: 'Santuario de la Niebla Venenosa',
        title: 'La niebla cobra voluntad…',
      });
    } else if (t < 4.7) {
      this.updateCaption('avatar', {
        subtitle: 'Espíritu de la Pulga',
        title: 'Danzante de acero perforado',
      });
    } else if (t < this.duration - 0.6) {
      this.updateCaption('blades', {
        subtitle: 'Dú wù zǐ mǔ dāo',
        title: '毒雾子母刀',
      });
    } else {
      this.updateCaption('none', null);
    }

    // 1) Coalesce & uncoil Flea Avatar smoothly from emerald mist vortex (0.8s .. 2.6s)
    const formAlpha = THREE.MathUtils.clamp((t - 0.8) / 1.8, 0, 1);
    const easedForm = formAlpha * formAlpha * (3 - 2 * formAlpha);
    if (!this.solidified && easedForm >= 0.995) {
      this.solidified = true;
      for (const m of this.flea.materials) {
        m.opacity = 1;
        m.transparent = false;
        m.needsUpdate = true;
      }
    } else if (!this.solidified) {
      for (const m of this.flea.materials) {
        m.opacity = easedForm;
      }
    }
    this.flea.group.position.y = 0.12 - (1 - easedForm) * 0.42 + Math.sin(t * 2.4) * 0.03 * easedForm;
    const helmGlowMat = this.flea.helmGlow.material as THREE.MeshBasicMaterial;
    helmGlowMat.opacity = easedForm * (0.36 + Math.sin(t * 5) * 0.08);

    const uncoil = 1 - easedForm;
    this.flea.upperBody.rotation.x = uncoil * 0.46;

    // 2) Flowing billowing cape vertex displacement (dramatic snap on saber flourish!)
    const flourishT = THREE.MathUtils.clamp((t - 4.05) / 1.4, 0, 1);
    const flourishEase = flourishT * flourishT * (3 - 2 * flourishT);
    const capeEnergy = 0.24 + Math.sin(flourishT * Math.PI) * 0.26;
    const pos = this.flea.capeMesh.geometry.attributes.position as THREE.BufferAttribute;
    const base = this.flea.capeBasePositions;
    for (let i = 0; i < pos.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const bz = base[i * 3 + 2];
      const drape = THREE.MathUtils.clamp((1.0 - by) / 2.15, 0, 1);
      pos.setZ(i, bz - Math.sin(t * 4.4 + by * 2.2 + bx * 1.5) * capeEnergy * drape - drape * 0.26);
    }
    pos.needsUpdate = true;

    // 3) Reaching out, seizing the twin perforated sabers & executing a Blade-Blossom Flourish!
    const grabPhase = THREE.MathUtils.clamp((t - 3.25) / 0.8, 0, 1);
    const grabEased = grabPhase * grabPhase * (3 - 2 * grabPhase);

    if (t < 4.05) {
      this.flea.group.rotation.y = uncoil * 0.55;
      this.flea.leftArm.rotation.set(-0.45 + grabEased * 0.55, 0.48 * (1 - grabEased), -0.35 + grabEased * 0.28);
      this.flea.rightArm.rotation.set(-0.45 + grabEased * 0.55, -0.48 * (1 - grabEased), 0.35 - grabEased * 0.28);
    } else {
      const spinTurn = Math.sin(flourishEase * Math.PI) * 0.85 - flourishEase * 0.28;
      this.flea.group.rotation.y = spinTurn;
      this.flea.upperBody.rotation.x = 0.08 + Math.sin(flourishEase * Math.PI) * 0.14;
      this.flea.leftArm.rotation.set(
        THREE.MathUtils.lerp(0.1, -0.32, flourishEase),
        THREE.MathUtils.lerp(0.0, 0.72, flourishEase),
        THREE.MathUtils.lerp(-0.07, -0.92, flourishEase)
      );
      this.flea.rightArm.rotation.set(
        THREE.MathUtils.lerp(0.1, 0.34, flourishEase),
        THREE.MathUtils.lerp(0.0, -0.45, flourishEase),
        THREE.MathUtils.lerp(0.07, 0.52, flourishEase)
      );
    }

    if (t < 4.05) {
      _v3.set(
        THREE.MathUtils.lerp(-0.98, -0.62, grabEased),
        THREE.MathUtils.lerp(1.38, 1.56, grabEased) + Math.sin(t * 3.1) * 0.05 * (1 - grabEased),
        THREE.MathUtils.lerp(1.55, 0.62, grabEased)
      );
      this.motherSaber.position.copy(_v3);
      this.motherSaber.rotation.set(
        THREE.MathUtils.lerp(0.1, 0.22, grabEased),
        THREE.MathUtils.lerp(-0.25, -0.78, grabEased),
        THREE.MathUtils.lerp(0.58, 0.28, grabEased)
      );

      _v3.set(
        THREE.MathUtils.lerp(0.98, 0.62, grabEased),
        THREE.MathUtils.lerp(1.24, 1.52, grabEased) + Math.cos(t * 3.1) * 0.05 * (1 - grabEased),
        THREE.MathUtils.lerp(1.55, 0.62, grabEased)
      );
      this.sonSaber.position.copy(_v3);
      this.sonSaber.rotation.set(
        THREE.MathUtils.lerp(0.1, 0.18, grabEased),
        THREE.MathUtils.lerp(Math.PI + 0.25, Math.PI + 0.72, grabEased),
        THREE.MathUtils.lerp(-0.45, -0.22, grabEased)
      );
    } else {
      this.flea.leftHandAnchor.getWorldPosition(_v3);
      this.motherSaber.position.copy(_v3);
      this.motherSaber.rotation.set(
        THREE.MathUtils.lerp(0.22, -0.22, flourishEase),
        THREE.MathUtils.lerp(-0.78, -0.55, flourishEase) + this.flea.group.rotation.y,
        THREE.MathUtils.lerp(0.28, 0.42, flourishEase)
      );

      this.flea.rightHandAnchor.getWorldPosition(_v3);
      this.sonSaber.position.copy(_v3);
      this.sonSaber.rotation.set(
        THREE.MathUtils.lerp(0.18, 0.36, flourishEase),
        THREE.MathUtils.lerp(Math.PI + 0.72, Math.PI + 1.15, flourishEase) + this.flea.group.rotation.y,
        THREE.MathUtils.lerp(-0.22, -0.58, flourishEase)
      );
    }

    // 4) Mist burst shockwave & 3D dancer slash ribbons when the sabers are seized!
    const ringMat = this.shockRing.material as THREE.MeshBasicMaterial;
    const trailLMat = this.slashTrailLeft.material as THREE.MeshBasicMaterial;
    const trailRMat = this.slashTrailRight.material as THREE.MeshBasicMaterial;
    if (t > 4.05 && t < 5.45) {
      const rt = (t - 4.05) / 1.4;
      this.shockRing.scale.setScalar(0.6 + rt * 5.2);
      ringMat.opacity = (1 - rt) * 0.72;
      this.mistLight.intensity = 5.4 + (1 - rt) * 8.0;

      const arcFade = Math.sin(Math.min(1, rt * 1.4) * Math.PI);
      trailLMat.opacity = arcFade * 0.65;
      trailRMat.opacity = arcFade * 0.55;
      this.slashTrailLeft.rotation.set(0.45, -0.4 + rt * 1.6, 0.65 + rt * 2.4);
      this.slashTrailRight.rotation.set(-0.5, 0.4 - rt * 1.6, -0.85 - rt * 2.2);
    } else {
      ringMat.opacity = 0;
      trailLMat.opacity = 0;
      trailRMat.opacity = 0;
      this.mistLight.intensity = 4.6 + Math.sin(t * 3.2) * 0.8;
    }

    // 5) Animate soft emerald mist wisps facing camera cleanly
    const tighten = THREE.MathUtils.lerp(1.0, 0.42, formAlpha);
    for (let i = 0; i < this.mistSeeds.length; i++) {
      const s = this.mistSeeds[i];
      const ang = s.angle + t * s.speed * (1.2 + (1 - tighten) * 0.9);
      const r = s.r * (t > 4.1 ? tighten + (t - 4.1) * 0.55 : tighten);
      const y = ((s.y + t * 0.45) % 3.1) + 0.1;
      _dummy.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r - 0.15);
      _dummy.quaternion.copy(this.camera.quaternion);
      _dummy.scale.setScalar(s.scale * (0.75 + Math.sin(t * 2 + i) * 0.25));
      _dummy.updateMatrix();
      this.mistParticles.setMatrixAt(i, _dummy.matrix);
    }
    this.mistParticles.instanceMatrix.needsUpdate = true;

    // 6) Smooth cinematic camera sweep & push-in
    const targetCamX = Math.sin(p * Math.PI * 1.2) * 2.25 * (1 - flourishEase * 0.55);
    const targetCamY = THREE.MathUtils.lerp(2.75, 1.82, p);
    const targetCamZ = THREE.MathUtils.lerp(8.6, 4.75, p);
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 3.2, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 3.2, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 3.2, dt);
    this.camera.lookAt(0, THREE.MathUtils.lerp(1.4, 1.62, p), 0);

    this.renderer.render(this.scene, this.camera);

    if (t >= this.duration) {
      this.finished = true;
      this.callbacks.onComplete();
      return;
    }

    if (this.isSoftwareGl) this.afterDraw(this.tick);
    else this.frameId = requestAnimationFrame(this.tick);
  };

  public skip(): void {
    if (this.finished) return;
    this.finished = true;
    this.callbacks.onComplete();
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    this.mistTexture.dispose();
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) m?.dispose();
      }
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
