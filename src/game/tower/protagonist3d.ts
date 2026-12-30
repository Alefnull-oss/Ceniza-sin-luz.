import * as THREE from 'three';

export interface ProtagonistRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  swordArmPivot: THREE.Group;
  offArmPivot: THREE.Group;
  capeMesh: THREE.Mesh;
}

function createCloakFabricTextures(
  disposables: Array<{ dispose: () => void }>
): { albedo: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 128;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  aCtx.fillStyle = '#cf3b49';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += 2) {
    for (let x = 0; x < size; x += 2) {
      const weave = ((x + y) % 4 === 0 ? 1 : -1) * 10;
      const speck = Math.sin(x * 0.41 + y * 0.73) * 12;
      const lum = Math.max(0, Math.min(255, Math.round(128 + weave * 2.2 + speck)));
      bCtx.fillStyle = `rgb(${lum},${lum},${lum})`;
      bCtx.fillRect(x, y, 2, 2);

      const r = Math.max(120, Math.min(230, Math.round(202 + weave + speck * 0.6)));
      const g = Math.max(24, Math.min(92, Math.round(52 + weave * 0.35 + speck * 0.25)));
      const b = Math.max(30, Math.min(108, Math.round(66 + weave * 0.35 + speck * 0.25)));
      aCtx.fillStyle = `rgb(${r},${g},${b})`;
      aCtx.fillRect(x, y, 2, 2);
    }
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(2, 2);

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(2, 2);

  disposables.push(albedo, bump);
  return { albedo, bump };
}

function buildParametricGrid(
  segU: number,
  segV: number,
  evalFn: (u: number, v: number) => { x: number; y: number; z: number },
  uvFn: (u: number, v: number) => [number, number]
): THREE.BufferGeometry {
  const cols = segU + 1;
  const rows = segV + 1;
  const positions = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices: number[] = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV;
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const idx = iv * cols + iu;
      const p = evalFn(u, v);
      positions[idx * 3] = p.x;
      positions[idx * 3 + 1] = p.y;
      positions[idx * 3 + 2] = p.z;
      const [uvX, uvY] = uvFn(u, v);
      uvs[idx * 2] = uvX;
      uvs[idx * 2 + 1] = uvY;
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * cols + iu;
      const b = (iv + 1) * cols + iu;
      const c = (iv + 1) * cols + (iu + 1);
      const d = iv * cols + (iu + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();

  const normAttr = g.attributes.normal as THREE.BufferAttribute;
  for (let iv = 0; iv <= segV; iv++) {
    const i0 = iv * cols;
    const i1 = iv * cols + segU;
    const nx = normAttr.getX(i0) + normAttr.getX(i1);
    const ny = normAttr.getY(i0) + normAttr.getY(i1);
    const nz = normAttr.getZ(i0) + normAttr.getZ(i1);
    const len = Math.hypot(nx, ny, nz) || 1;
    normAttr.setXYZ(i0, nx / len, ny / len, nz / len);
    normAttr.setXYZ(i1, nx / len, ny / len, nz / len);
  }
  normAttr.needsUpdate = true;
  return g;
}

/**
 * Builds the 3D hooded pilgrim matching `buildHoodedTraveler` in `/src/game/intro/models.ts`:
 * sculpted gothic hood with rolled rim and trailing point, chitinous insectoid carapace
 * with twin curved mandibles and slanted ivory eyes, scalloped crimson shoulder mantle
 * with gold hem trim and clasp chain, diagonal leather baldric with back scabbard cradle,
 * waist belt, traveler pouch, cuffed boots, billowing cape, and 6-toothed serrated greatsword.
 * Oriented with +Z as local front so tower & boss scenes face cleanly.
 */
export function createProtagonistRig(disposables: Array<{ dispose: () => void }>): ProtagonistRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const { albedo: cloakAlbedo, bump: cloakBump } = createCloakFabricTextures(disposables);

  const crimsonFabricMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: cloakAlbedo,
      bumpMap: cloakBump,
      bumpScale: 0.045,
      color: 0xd03846,
      roughness: 0.85,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  const innerHoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      bumpMap: cloakBump,
      bumpScale: 0.025,
      color: 0x350b12,
      roughness: 0.94,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const darkTunicMat = trackMat(
    new THREE.MeshStandardMaterial({
      bumpMap: cloakBump,
      bumpScale: 0.028,
      color: 0x1d1319,
      roughness: 0.9,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })
  );
  const leatherMat = trackMat(
    new THREE.MeshStandardMaterial({
      bumpMap: cloakBump,
      bumpScale: 0.02,
      color: 0x28181a,
      roughness: 0.66,
      metalness: 0.12,
    })
  );
  const goldTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd89a56,
      roughness: 0.28,
      metalness: 0.86,
    })
  );
  const steelBladeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9aa4ba,
      roughness: 0.24,
      metalness: 0.92,
    })
  );
  const steelGuardMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x454d63,
      roughness: 0.38,
      metalness: 0.82,
    })
  );
  const fullerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7b1d26,
      roughness: 0.46,
      metalness: 0.42,
    })
  );
  const shadowFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b0912,
      roughness: 0.44,
      metalness: 0.22,
    })
  );
  const mandibleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1522,
      roughness: 0.36,
      metalness: 0.28,
    })
  );
  const eyeGlowMat = trackMat(new THREE.MeshBasicMaterial({ color: 0xf8f0dc }));

  // ---------------------------------------------------------------------------
  // 1. Articulated legs, knee pads & cuffed traveler boots (local +Z front)
  // ---------------------------------------------------------------------------
  const thighGeo = trackGeo(new THREE.CylinderGeometry(0.088, 0.072, 0.42, 10));
  const kneePadGeo = trackGeo(new THREE.SphereGeometry(0.068, 10, 8));
  kneePadGeo.scale(0.92, 0.95, 0.65);
  const bootCuffGeo = trackGeo(new THREE.CylinderGeometry(0.082, 0.074, 0.075, 10));
  const bootGeo = trackGeo(new THREE.CylinderGeometry(0.072, 0.08, 0.3, 10));
  const wrapGeo = trackGeo(new THREE.TorusGeometry(0.074, 0.012, 6, 14));
  wrapGeo.rotateX(Math.PI / 2);
  const footGeo = trackGeo(new THREE.BoxGeometry(0.135, 0.082, 0.22));
  const toeGeo = trackGeo(new THREE.SphereGeometry(0.068, 10, 8));
  toeGeo.scale(1.0, 0.66, 1.15);

  const makeLeg = (xOff: number): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOff, 0.76, 0);

    const thigh = new THREE.Mesh(thighGeo, darkTunicMat);
    thigh.position.y = -0.21;
    legPivot.add(thigh);

    const kneePad = new THREE.Mesh(kneePadGeo, leatherMat);
    kneePad.position.set(0, -0.38, 0.048);
    const bootCuff = new THREE.Mesh(bootCuffGeo, leatherMat);
    bootCuff.position.y = -0.41;
    const boot = new THREE.Mesh(bootGeo, leatherMat);
    boot.position.y = -0.58;
    const wrapTop = new THREE.Mesh(wrapGeo, goldTrimMat);
    wrapTop.position.y = -0.465;
    const wrapMid = new THREE.Mesh(wrapGeo, leatherMat);
    wrapMid.position.y = -0.58;
    wrapMid.rotation.z = 0.14;
    const foot = new THREE.Mesh(footGeo, leatherMat);
    foot.position.set(0, -0.72, 0.045);
    const toe = new THREE.Mesh(toeGeo, leatherMat);
    toe.position.set(0, -0.725, 0.135);
    legPivot.add(kneePad, bootCuff, boot, wrapTop, wrapMid, foot, toe);

    return legPivot;
  };

  const leftLeg = makeLeg(-0.138);
  const rightLeg = makeLeg(0.138);
  bodyPivot.add(leftLeg, rightLeg);

  // ---------------------------------------------------------------------------
  // 2. Unified tunic torso, belt, brass buckle, tabard, pouch, mantle & baldric
  //    (constructed inside an inner sub-group rotated PI so -Z intro coords become +Z front)
  // ---------------------------------------------------------------------------
  const torsoRig = new THREE.Group();
  torsoRig.position.y = 0.76;
  torsoRig.rotation.y = Math.PI;
  bodyPivot.add(torsoRig);

  const tunicPoints = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.37, 0.02),
    new THREE.Vector2(0.3, 0.28),
    new THREE.Vector2(0.225, 0.52),
    new THREE.Vector2(0.255, 0.78),
    new THREE.Vector2(0.275, 1.02),
    new THREE.Vector2(0.22, 1.18),
    new THREE.Vector2(0.138, 1.28),
    new THREE.Vector2(0.01, 1.3),
  ];
  const skirtGeo = trackGeo(new THREE.LatheGeometry(tunicPoints, 18));
  skirtGeo.scale(1.04, 1.0, 0.84);
  const skirt = new THREE.Mesh(skirtGeo, darkTunicMat);
  skirt.position.y = -0.34;
  torsoRig.add(skirt);

  const neckGaiterGeo = trackGeo(new THREE.CylinderGeometry(0.155, 0.175, 0.16, 16, 2, true));
  neckGaiterGeo.scale(1.0, 1.0, 0.92);
  const neckGaiter = new THREE.Mesh(neckGaiterGeo, innerHoodMat);
  neckGaiter.position.set(0, 0.88, -0.01);
  torsoRig.add(neckGaiter);

  const beltGeo = trackGeo(new THREE.TorusGeometry(0.242, 0.026, 8, 24));
  beltGeo.rotateX(Math.PI / 2);
  beltGeo.scale(1.04, 1.0, 0.84);
  const belt = new THREE.Mesh(beltGeo, leatherMat);
  belt.position.set(0, 0.18, 0);
  torsoRig.add(belt);

  const buckleFrameGeo = trackGeo(new THREE.BoxGeometry(0.088, 0.074, 0.024));
  const buckleFrame = new THREE.Mesh(buckleFrameGeo, goldTrimMat);
  buckleFrame.position.set(0, 0.18, -0.214);
  const buckleCenterGeo = trackGeo(new THREE.BoxGeometry(0.044, 0.036, 0.028));
  const buckleCenter = new THREE.Mesh(buckleCenterGeo, leatherMat);
  buckleCenter.position.set(0, 0.18, -0.215);
  torsoRig.add(buckleFrame, buckleCenter);

  const tabardGeo = trackGeo(new THREE.PlaneGeometry(0.16, 0.54, 4, 8));
  tabardGeo.translate(0, -0.27, 0);
  const tbPos = tabardGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tbPos.count; i++) {
    const x = tbPos.getX(i);
    const y = tbPos.getY(i);
    const t = THREE.MathUtils.clamp(-y / 0.54, 0, 1);
    const taper = 1 - t * 0.18;
    const archZ = -0.205 - t * 0.11 - Math.cos((x / 0.08) * (Math.PI * 0.35)) * 0.012;
    const notch = t > 0.88 ? Math.sin(x * 38) * 0.024 : 0;
    tbPos.setXYZ(i, x * taper, y + notch, archZ);
  }
  tabardGeo.computeVertexNormals();
  const tabard = new THREE.Mesh(tabardGeo, crimsonFabricMat);
  tabard.position.set(0, 0.18, 0);
  torsoRig.add(tabard);

  const pouchGroup = new THREE.Group();
  pouchGroup.position.set(-0.265, 0.09, -0.02);
  pouchGroup.rotation.set(0.04, 0.18, -0.14);
  const pouchBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.095, 0.135, 0.13)), leatherMat);
  const pouchFlap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.102, 0.068, 0.136)), leatherMat);
  pouchFlap.position.set(-0.004, 0.038, 0);
  const pouchStud = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.014, 8, 6)), goldTrimMat);
  pouchStud.position.set(-0.056, 0.015, 0);
  pouchGroup.add(pouchBody, pouchFlap, pouchStud);
  torsoRig.add(pouchGroup);

  // Scalloped crimson shoulder mantle + flush gold border
  const MANTLE_SEGS_U = 32;
  const MANTLE_SEGS_V = 10;
  const evalMantlePoint = (u: number, v: number, radialBias = 0): { x: number; y: number; z: number } => {
    const phi = u * Math.PI * 2;
    const frontFactor = Math.max(0, -Math.sin(phi));
    const frontVGap = Math.pow(frontFactor, 4) * (0.045 + v * 0.065);
    const shoulderArch = Math.sin(Math.min(1, v * 1.35) * (Math.PI * 0.5));
    const rx = THREE.MathUtils.lerp(0.18, 0.435, Math.pow(shoulderArch, 0.72)) + v * 0.035;
    const rz = THREE.MathUtils.lerp(0.17, 0.325, Math.pow(shoulderArch, 0.8)) + v * 0.025;
    const foldWave = Math.cos(phi * 8) * 0.013 * Math.pow(v, 1.15);
    const hemScallop =
      (Math.sin(phi * 6 - Math.PI * 0.5) * 0.022 - Math.sin(phi) * 0.045) * Math.pow(v, 2.0);
    return {
      x: Math.cos(phi) * (rx + foldWave + radialBias),
      z: Math.sin(phi) * (rz + foldWave + radialBias) + frontVGap * 0.28,
      y: THREE.MathUtils.lerp(0.9, 0.42, Math.pow(v, 0.88)) - hemScallop + frontVGap * 0.35,
    };
  };

  const mantleGeo = trackGeo(
    buildParametricGrid(
      MANTLE_SEGS_U,
      MANTLE_SEGS_V,
      (u, v) => evalMantlePoint(u, v, 0),
      (u, v) => [u, 1 - v * 0.45]
    )
  );
  torsoRig.add(new THREE.Mesh(mantleGeo, crimsonFabricMat));

  const trimGeo = trackGeo(
    buildParametricGrid(
      MANTLE_SEGS_U,
      2,
      (u, v) => evalMantlePoint(u, 0.94 + v * 0.06, 0.006),
      (u, v) => [u, v]
    )
  );
  torsoRig.add(new THREE.Mesh(trimGeo, goldTrimMat));

  // Gold throat brooch + chain clasp
  const claspGroup = new THREE.Group();
  claspGroup.position.set(0, 0.81, -0.228);
  const claspGeo = trackGeo(new THREE.OctahedronGeometry(0.048, 0));
  claspGeo.scale(1.25, 1.35, 0.5);
  const clasp = new THREE.Mesh(claspGeo, goldTrimMat);
  const claspPinGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.025, 8));
  claspPinGeo.rotateX(Math.PI / 2);
  const leftPin = new THREE.Mesh(claspPinGeo, goldTrimMat);
  leftPin.position.set(-0.075, 0.015, 0.018);
  const rightPin = new THREE.Mesh(claspPinGeo, goldTrimMat);
  rightPin.position.set(0.075, 0.015, 0.018);
  const chainCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.075, 0.015, 0.014),
    new THREE.Vector3(0, -0.025, -0.004),
    new THREE.Vector3(0.075, 0.015, 0.014),
  ]);
  const chain = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(chainCurve, 10, 0.006, 6, false)), goldTrimMat);
  claspGroup.add(clasp, leftPin, rightPin, chain);
  torsoRig.add(claspGroup);

  // Diagonal leather baldric & brass chest buckle + rear cradle
  const baldricCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0.24, 0.86, -0.04),
      new THREE.Vector3(0.11, 0.67, -0.34),
      new THREE.Vector3(-0.16, 0.44, -0.345),
      new THREE.Vector3(-0.43, 0.34, -0.06),
      new THREE.Vector3(-0.27, 0.38, 0.28),
      new THREE.Vector3(0.03, 0.59, 0.365),
      new THREE.Vector3(0.23, 0.79, 0.265),
    ],
    true
  );
  torsoRig.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(baldricCurve, 32, 0.021, 8, true)), leatherMat));

  const chestBuckle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.064, 0.068, 0.032)), goldTrimMat);
  chestBuckle.position.set(0.04, 0.6, -0.352);
  chestBuckle.rotation.set(0.18, -0.15, -0.68);
  torsoRig.add(chestBuckle);

  const cradleGroup = new THREE.Group();
  cradleGroup.position.set(0.02, 0.64, 0.34);
  cradleGroup.rotation.set(0.2, 0.06, -0.62);
  const cradleWrap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.25, 0.16, 0.088)), leatherMat);
  const cradleBandGeo = trackGeo(new THREE.BoxGeometry(0.265, 0.034, 0.098));
  const cradleBandTop = new THREE.Mesh(cradleBandGeo, goldTrimMat);
  cradleBandTop.position.y = 0.23;
  const cradleBandBot = new THREE.Mesh(cradleBandGeo, goldTrimMat);
  cradleBandBot.position.y = 0.13;
  cradleWrap.position.y = 0.18;
  cradleGroup.add(cradleWrap, cradleBandTop, cradleBandBot);
  torsoRig.add(cradleGroup);

  // ---------------------------------------------------------------------------
  // 3. Flowing tattered crimson cloak at local -Z (swings outward on +X rot)
  // ---------------------------------------------------------------------------
  const cloakGeo = trackGeo(new THREE.PlaneGeometry(0.68, 1.32, 8, 11));
  cloakGeo.translate(0, -0.66, 0);
  const cInit = cloakGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cInit.count; i++) {
    const x = cInit.getX(i);
    const y = cInit.getY(i);
    const drop = THREE.MathUtils.clamp(-y / 1.32, 0, 1);
    const xNorm = x / 0.34;
    const flare = 1 + drop * 0.42;
    const curveBack = -0.05 - Math.pow(drop, 1.4) * 0.14 - (1 - xNorm * xNorm) * 0.065;
    const shoulderDropY = xNorm * xNorm * 0.055 * (1 - drop);
    const hemTatter = drop > 0.88 ? Math.sin(x * 26) * 0.032 * ((drop - 0.88) / 0.12) : 0;
    cInit.setXYZ(i, x * flare, y - shoulderDropY + hemTatter, curveBack);
  }
  cloakGeo.computeVertexNormals();
  const cloakBasePos = new Float32Array(cInit.array);
  const capeMesh = new THREE.Mesh(cloakGeo, crimsonFabricMat);
  capeMesh.position.set(0, 1.54, -0.19);
  capeMesh.rotation.x = 0.18;
  capeMesh.userData.basePos = cloakBasePos;
  bodyPivot.add(capeMesh);

  // ---------------------------------------------------------------------------
  // 4. Sculpted parametric gothic hood, chitin carapace, mandibles & glowing eyes
  // ---------------------------------------------------------------------------
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.7, 0);
  bodyPivot.add(headPivot);

  const headInner = new THREE.Group();
  headInner.rotation.y = Math.PI;
  headPivot.add(headInner);

  const evalHoodPoint = (u: number, s: number): { x: number; y: number; z: number } => {
    const theta = u * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);
    const topPeak = Math.pow(Math.max(0, sinT), 5);
    const bottomWeight = Math.pow(Math.max(0, -sinT), 2.5);

    if (s <= 0.14) {
      const t = s / 0.14;
      const rollAngle = t * Math.PI * 0.58;
      const rx = THREE.MathUtils.lerp(0.158, 0.188, Math.sin(rollAngle));
      const ry = THREE.MathUtils.lerp(0.165, 0.195, Math.sin(rollAngle));
      const peakLift = topPeak * THREE.MathUtils.lerp(0.03, 0.068, t);
      const peakForward = topPeak * THREE.MathUtils.lerp(0.015, 0.048, t);
      const zRim = THREE.MathUtils.lerp(-0.135, -0.228, Math.sin(rollAngle)) - peakForward;
      const throatDrop = bottomWeight * THREE.MathUtils.lerp(0.024, 0.068, t);
      const jawPinch = Math.pow(Math.max(0, -sinT), 1.35) * 0.032 * Math.sin(rollAngle);
      const fold = Math.sin(theta * 6) * 0.004 * t;
      return {
        x: cosT * (rx - jawPinch + fold),
        y: 0.135 + sinT * (ry + fold) + peakLift - throatDrop,
        z: zRim + bottomWeight * 0.024,
      };
    }

    if (s <= 0.56) {
      const t = (s - 0.14) / 0.42;
      const dome = Math.sin(t * Math.PI * 0.85);
      const rxBase = THREE.MathUtils.lerp(0.188, 0.238, dome) * (1 - Math.pow(t, 2.2) * 0.24);
      const ryBase = THREE.MathUtils.lerp(0.195, 0.232, dome) * (1 - Math.pow(t, 2.2) * 0.26);
      const cowlSkirt =
        bottomWeight * Math.sin(t * Math.PI) * 0.075 +
        Math.pow(Math.max(0, -sinT), 1.4) * Math.sin(t * Math.PI) * 0.04;
      const peakRidge = topPeak * THREE.MathUtils.lerp(0.068, 0.042, t);
      const zSweep = THREE.MathUtils.lerp(-0.228, 0.165, Math.pow(t, 0.92));
      const yCenter = 0.135 + Math.sin(t * Math.PI * 0.72) * 0.06;
      const crease = Math.sin(theta * 7 + t * 4.5) * 0.007 * Math.sin(t * Math.PI);
      return {
        x: cosT * (rxBase + cowlSkirt * 0.35 + crease),
        y: yCenter + sinT * (ryBase + crease) + peakRidge - cowlSkirt,
        z: zSweep - topPeak * 0.048 * (1 - t),
      };
    }

    const t = THREE.MathUtils.clamp((s - 0.56) / 0.44, 0, 1);
    const taper = Math.pow(Math.max(0, 1 - t), 0.82);
    const rx = Math.max(0.008, 0.165 * taper);
    const ry = Math.max(0.008, 0.155 * taper);
    const spineY = 0.185 - Math.pow(t, 1.35) * 0.14;
    const spineZ = 0.165 + t * 0.44;
    const peakCrease = topPeak * 0.042 * taper;
    const twistFold = Math.sin(theta * 5 - t * 3.5) * 0.006 * taper;
    return {
      x: cosT * (rx + twistFold),
      y: spineY + sinT * (ry + twistFold) + peakCrease,
      z: spineZ,
    };
  };

  const hoodGeo = trackGeo(
    buildParametricGrid(32, 20, evalHoodPoint, (u, v) => [u, 1 - v * 0.42])
  );
  headInner.add(new THREE.Mesh(hoodGeo, crimsonFabricMat));

  const innerHoodGeo = trackGeo(
    buildParametricGrid(
      24,
      7,
      (u, v) => {
        const p = evalHoodPoint(u, 0.04 + v * 0.3);
        return { x: p.x * 0.91, y: 0.135 + (p.y - 0.135) * 0.91, z: p.z + 0.015 };
      },
      (u, v) => [u, v]
    )
  );
  headInner.add(new THREE.Mesh(innerHoodGeo, innerHoodMat));

  const carapaceGeo = trackGeo(new THREE.SphereGeometry(0.148, 16, 14));
  const capPos = carapaceGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < capPos.count; i++) {
    let x = capPos.getX(i);
    let y = capPos.getY(i);
    let z = capPos.getZ(i);
    const yn = THREE.MathUtils.clamp(y / 0.148, -1, 1);
    const widthScale =
      yn >= 0 ? 1.0 + yn * 0.12 : THREE.MathUtils.lerp(1.0, 0.34, Math.pow(Math.max(0, -yn), 0.85));
    x *= widthScale;
    const frontFactor = Math.max(0, -z / 0.148);
    const centralKeel = Math.exp(-Math.pow(x / 0.045, 2)) * frontFactor * 0.022;
    const eyeSocketIndent =
      Math.exp(-Math.pow((Math.abs(x) - 0.064) / 0.042, 2) - Math.pow((yn - 0.08) / 0.36, 2)) *
      frontFactor *
      0.018;
    const chinTaperZ = yn < -0.15 ? frontFactor * Math.pow(Math.max(0, -yn), 1.1) * 0.028 : 0;
    y *= 1.12;
    z = z * 0.94 - centralKeel + eyeSocketIndent - chinTaperZ;
    capPos.setXYZ(i, x, y, z);
  }
  carapaceGeo.computeVertexNormals();
  const face = new THREE.Mesh(carapaceGeo, shadowFaceMat);
  face.position.set(0, 0.125, -0.062);
  headInner.add(face);

  for (const side of [-1, 1] as const) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.072, 0.062, -0.148),
      new THREE.Vector3(side * 0.058, 0.024, -0.192),
      new THREE.Vector3(side * 0.024, -0.004, -0.204),
    ]);
    const mGeo = trackGeo(new THREE.TubeGeometry(curve, 10, 0.014, 7, false));
    const mPos = mGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < mPos.count; i++) {
      const yv = mPos.getY(i);
      const t = THREE.MathUtils.clamp((0.062 - yv) / 0.066, 0, 1);
      mPos.setX(i, THREE.MathUtils.lerp(side * 0.024, mPos.getX(i), 1 - t * 0.65));
    }
    mGeo.computeVertexNormals();
    headInner.add(new THREE.Mesh(mGeo, mandibleMat));
  }

  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.032, 12, 10));
  const eyePos = eyeGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < eyePos.count; i++) {
    const ex = eyePos.getX(i);
    const ey = eyePos.getY(i);
    const ez = eyePos.getZ(i);
    const yn = ey / 0.032;
    const taper = yn < 0 ? 1 + yn * 0.28 : 1 - yn * 0.14;
    eyePos.setXYZ(i, ex * 0.92 * taper, ey * 1.48, ez * 0.44);
  }
  eyeGeo.computeVertexNormals();
  const leftEye = new THREE.Mesh(eyeGeo, eyeGlowMat);
  leftEye.position.set(-0.064, 0.132, -0.184);
  leftEye.rotation.set(-0.08, 0.26, 0.24);
  const rightEye = new THREE.Mesh(eyeGeo, eyeGlowMat);
  rightEye.position.set(0.064, 0.132, -0.184);
  rightEye.rotation.set(-0.08, -0.26, -0.24);
  headInner.add(leftEye, rightEye);

  // ---------------------------------------------------------------------------
  // 5. Articulated arms with crimson sleeves, leather bracers & 6-toothed greatsword
  // ---------------------------------------------------------------------------
  const upperSleeveGeo = trackGeo(new THREE.CylinderGeometry(0.086, 0.076, 0.3, 10));
  const elbowFoldGeo = trackGeo(new THREE.TorusGeometry(0.066, 0.017, 6, 12));
  elbowFoldGeo.rotateX(Math.PI / 2);
  const bracerGeo = trackGeo(new THREE.CylinderGeometry(0.062, 0.048, 0.24, 10));
  const bracerTrimGeo = trackGeo(new THREE.TorusGeometry(0.055, 0.009, 6, 12));
  bracerTrimGeo.rotateX(Math.PI / 2);
  const handGeo = trackGeo(new THREE.SphereGeometry(0.048, 8, 8));
  handGeo.scale(0.85, 1.25, 0.95);

  const buildArmVisual = (pivot: THREE.Group, side: -1 | 1) => {
    const upperSleeve = new THREE.Mesh(upperSleeveGeo, crimsonFabricMat);
    upperSleeve.position.y = -0.14;
    pivot.add(upperSleeve);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.27, 0);
    forearm.rotation.x = 0.2;
    pivot.add(forearm);

    const elbowFold = new THREE.Mesh(elbowFoldGeo, darkTunicMat);
    elbowFold.position.y = 0.01;
    const bracer = new THREE.Mesh(bracerGeo, leatherMat);
    bracer.position.y = -0.12;
    const bracerTrim = new THREE.Mesh(bracerTrimGeo, goldTrimMat);
    bracerTrim.position.y = -0.02;
    const bracerWristTrim = new THREE.Mesh(bracerTrimGeo, goldTrimMat);
    bracerWristTrim.scale.setScalar(0.88);
    bracerWristTrim.position.y = -0.22;
    const hand = new THREE.Mesh(handGeo, leatherMat);
    hand.position.set(0, -0.275, 0.01);
    hand.rotation.z = side * 0.06;
    forearm.add(elbowFold, bracer, bracerTrim, bracerWristTrim, hand);
    return forearm;
  };

  const offArmPivot = new THREE.Group();
  offArmPivot.position.set(-0.29, 1.5, 0.01);
  buildArmVisual(offArmPivot, -1);
  bodyPivot.add(offArmPivot);

  const swordArmPivot = new THREE.Group();
  swordArmPivot.position.set(0.29, 1.5, 0.02);
  const swordForearm = buildArmVisual(swordArmPivot, 1);

  const swordGroup = new THREE.Group();
  swordGroup.position.set(0.01, -0.28, 0.04);
  swordGroup.rotation.x = Math.PI * 0.5;

  const grip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.03, 0.38, 8)), leatherMat);
  grip.position.y = -0.18;
  const pommel = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.065, 1)), goldTrimMat);
  pommel.position.y = -0.39;
  const guard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.068, 0.088)), steelGuardMat);
  guard.position.y = 0.02;

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, -0.04);
  const bladeLen = 1.56;
  const teeth = 6;
  const startY = 0.12;
  const span = (bladeLen - 0.28) / teeth;
  for (let i = 0; i < teeth; i++) {
    const y0 = startY + i * span;
    const peakY = y0 + span * 0.58;
    const dipY = y0 + span;
    const taper = 1 - i * 0.045;
    bladeShape.lineTo(-0.08 * taper, y0);
    bladeShape.lineTo(-0.168 * taper, peakY);
    bladeShape.lineTo(-0.06 * taper, dipY);
  }
  bladeShape.lineTo(-0.1, bladeLen - 0.16);
  bladeShape.lineTo(0, bladeLen);
  bladeShape.lineTo(0.088, bladeLen - 0.18);
  bladeShape.lineTo(0.104, bladeLen * 0.68);
  bladeShape.lineTo(0.07, bladeLen * 0.63);
  bladeShape.lineTo(0.108, bladeLen * 0.34);
  bladeShape.lineTo(0.074, bladeLen * 0.3);
  bladeShape.lineTo(0.092, 0);
  bladeShape.closePath();

  const bladeGeo = trackGeo(
    new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.034,
      bevelEnabled: true,
      bevelThickness: 0.011,
      bevelSize: 0.01,
      bevelSegments: 2,
    })
  );
  bladeGeo.translate(0, 0, -0.017);
  const bladeMesh = new THREE.Mesh(bladeGeo, steelBladeMat);
  bladeMesh.rotation.y = Math.PI / 2;

  const fuller = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.058, bladeLen * 0.64, 0.028)), fullerMat);
  fuller.position.set(0, bladeLen * 0.44, 0.01);

  swordGroup.add(grip, pommel, guard, bladeMesh, fuller);
  swordForearm.add(swordGroup);
  bodyPivot.add(swordArmPivot);

  // Relaxed default guard stance
  swordArmPivot.rotation.set(0.45, 0.12, -0.18);
  offArmPivot.rotation.set(0.25, 0, 0.18);

  return {
    root,
    bodyPivot,
    headPivot,
    leftLeg,
    rightLeg,
    swordArmPivot,
    offArmPivot,
    capeMesh,
  };
}

export function animateProtagonistWalk(
  rig: ProtagonistRig,
  walkPhase: number,
  amount: number,
  elapsed: number
): void {
  const amp = Math.max(0, Math.min(1, amount));
  const s = Math.sin(walkPhase);
  rig.leftLeg.rotation.x = s * 0.52 * amp;
  rig.rightLeg.rotation.x = -s * 0.52 * amp;
  rig.bodyPivot.position.y = Math.abs(Math.cos(walkPhase)) * 0.055 * amp + Math.sin(elapsed * 2.1) * 0.012;
  rig.bodyPivot.rotation.z = Math.sin(walkPhase) * 0.03 * amp;
  rig.offArmPivot.rotation.x = 0.18 + s * 0.36 * amp;
  rig.capeMesh.rotation.x = 0.18 + amp * 0.26 + Math.sin(elapsed * 5.2) * (0.04 + amp * 0.055);
  rig.capeMesh.rotation.z = Math.sin(elapsed * 3.1) * (0.028 + amp * 0.04);

  const basePos = rig.capeMesh.userData.basePos as Float32Array | undefined;
  if (basePos) {
    const pos = rig.capeMesh.geometry.attributes.position as THREE.BufferAttribute;
    const flutterAmp = 0.035 + amp * 0.075;
    for (let i = 0; i < pos.count; i++) {
      const bx = basePos[i * 3];
      const by = basePos[i * 3 + 1];
      const bz = basePos[i * 3 + 2];
      const drop = Math.max(0, Math.min(1, -by / 1.32));
      const wave = Math.sin(elapsed * 5.4 - drop * 4.4 + bx * 2.5) * flutterAmp * drop;
      const sway = Math.sin(elapsed * 2.8 - drop * 3.0) * (0.05 + amp * 0.12) * drop * drop;
      pos.setXYZ(i, bx + sway, by, bz - wave);
    }
    pos.needsUpdate = true;
  }
}
