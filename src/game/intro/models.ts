import { createNoise2D } from 'simplex-noise';
import * as THREE from 'three';
import type { IntroTextureSet } from './textures';

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const duneNoise = createNoise2D(seededRand(4219));

/**
 * Deterministic heightfield for the Black Ash Desert dunes.
 * The hero climbs along x ≈ 0 from z = +18 toward an overlook crest at z ≈ -5,
 * after which the terrain sweeps dramatically down into a wide black valley
 * revealing Aldea de la Ceniza rising around z ≈ -92.
 */
export function duneHeightAt(x: number, z: number): number {
  // Smooth S-shaped ridge following the protagonist's path
  const ridgeCenter = Math.sin(z * 0.048) * 3.8;
  const distFromPath = x - ridgeCenter;

  // Main sweeping overlook hillcrest peaking around z = -5
  const crestBell = Math.exp(-Math.pow((z + 5) / 21, 2)) * 5.8;

  // Gentle descending valley past the crest leading to the distant city
  const valleyDrop = z < -6 ? -Math.min(1, (-6 - z) / 55) * 4.2 : 0;

  // Flanking sculpted sand dunes sweeping organically left & right
  const flankWave =
    Math.sin(x * 0.065 + z * 0.045) * 2.1 +
    Math.cos(x * 0.032 - z * 0.052) * 2.6 +
    duneNoise(x * 0.028, z * 0.028) * 2.8 +
    duneNoise(x * 0.09, z * 0.09) * 0.65;

  // Keep a clean sculpted walkable spine crest along the traveler's path
  const pathBlend = Math.exp(-Math.pow(distFromPath / 11, 2));
  const sharpRidge =
    Math.exp(-Math.pow((x - ridgeCenter + Math.sin(z * 0.09) * 1.4) / 28, 2)) * 0.85;

  // Broad distant basin floor so the city always sits firmly above the ground
  const cityFlatten = z < -64 ? Math.min(1, (-64 - z) / 22) : 0;

  const naturalY =
    crestBell +
    valleyDrop +
    sharpRidge +
    flankWave * (1 - pathBlend * 0.58) +
    duneNoise(x * 0.015 + 4, z * 0.015) * 1.3;

  return THREE.MathUtils.lerp(naturalY, -3.5, cityFlatten * 0.88);
}

/** Walking spine X coordinate along the dune crest for the traveler */
export function travelerPathX(z: number): number {
  return Math.sin(z * 0.048) * 2.6;
}

export interface DunesBuild {
  group: THREE.Group;
  dispose: () => void;
}

export function buildBlackDesertDunes(textures: IntroTextureSet): DunesBuild {
  const group = new THREE.Group();
  const width = 280;
  const depth = 250;
  const geo = new THREE.PlaneGeometry(width, depth, 140, 128);
  geo.rotateX(-Math.PI / 2);
  // Shift plane so the valley extends far ahead of the crest toward -Z
  geo.translate(0, 0, -56);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = duneHeightAt(x, z);
    pos.setY(i, y);

    // Pale moonlit volcanic-ash sand (NOT black): cool slate troughs rising to pale bone-ash crests,
    // warmed gently by amber hearth-light toward the distant city valley.
    const hNorm = THREE.MathUtils.clamp((y + 4) / 11, 0, 1);
    const cityTint = THREE.MathUtils.clamp((-z - 42) / 56, 0, 1);
    c.setRGB(
      0.42 + hNorm * 0.24 + cityTint * 0.16,
      0.40 + hNorm * 0.22 + cityTint * 0.08,
      0.45 + hNorm * 0.20 + cityTint * 0.01
    );
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshStandardMaterial({
    map: textures.sandAlbedo,
    bumpMap: textures.sandBump,
    bumpScale: 0.24,
    roughnessMap: textures.sandRoughness,
    roughness: 0.92,
    metalness: 0.08,
    vertexColors: true,
  });

  const terrain = new THREE.Mesh(geo, mat);
  terrain.receiveShadow = true;
  group.add(terrain);

  // Subtle weathered basalt cairn waymarkers along the right flank leading toward the city
  const cairnMat = new THREE.MeshStandardMaterial({
    color: 0x1a1d2a,
    roughness: 0.88,
    metalness: 0.12,
  });
  const emberMat = new THREE.MeshBasicMaterial({ color: 0xe8a45c });
  const disposableGeos: THREE.BufferGeometry[] = [geo];
  const disposableMats: THREE.Material[] = [mat, cairnMat, emberMat];

  const cairnSpots = [
    { x: 4.9, z: 3.5, scale: 1.0 },
    { x: -5.2, z: -13.5, scale: 1.25 },
    { x: 6.4, z: -28.0, scale: 1.4 },
    { x: -8.5, z: -42.0, scale: 1.55 },
  ];

  cairnSpots.forEach((spot) => {
    const cg = new THREE.Group();
    const gy = duneHeightAt(spot.x, spot.z);
    for (let s = 0; s < 4; s++) {
      const r = (0.34 - s * 0.06) * spot.scale;
      const sg = new THREE.DodecahedronGeometry(r, 0);
      sg.scale(1.15, 0.52, 1.05);
      disposableGeos.push(sg);
      const stone = new THREE.Mesh(sg, cairnMat);
      stone.position.set(
        (s % 2 === 0 ? 0.04 : -0.04) * spot.scale,
        s * 0.24 * spot.scale + 0.1 * spot.scale,
        0
      );
      stone.rotation.y = s * 1.1;
      stone.castShadow = true;
      cg.add(stone);
    }
    // Tiny dying wayfarer ember perched atop the nearest cairn for environmental storytelling
    const eg = new THREE.SphereGeometry(0.065 * spot.scale, 8, 8);
    disposableGeos.push(eg);
    const ember = new THREE.Mesh(eg, emberMat);
    ember.position.set(0, 1.05 * spot.scale, 0);
    cg.add(ember);

    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: 0xe8a45c,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    disposableMats.push(glow.material);
    glow.position.copy(ember.position);
    glow.scale.setScalar(1.35 * spot.scale);
    cg.add(glow);

    cg.position.set(spot.x, gy - 0.08, spot.z);
    group.add(cg);
  });

  // Distant monumental bone-rib arches emerging from the black sand toward the city valley
  const boneMat = new THREE.MeshStandardMaterial({
    color: 0x3b3d4a,
    roughness: 0.85,
    metalness: 0.08,
  });
  disposableMats.push(boneMat);

  const archData = [
    { x: -16, z: -26, r: 9.5, rotY: 0.35 },
    { x: 18, z: -38, r: 12, rotY: -0.28 },
    { x: -24, z: -56, r: 14, rotY: 0.2 },
  ];
  archData.forEach((a) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-a.r * 0.72, -1.5, 0),
      new THREE.Vector3(-a.r * 0.62, a.r * 0.72, 0.6),
      new THREE.Vector3(0, a.r * 1.08, 0),
      new THREE.Vector3(a.r * 0.62, a.r * 0.68, -0.5),
      new THREE.Vector3(a.r * 0.74, -1.5, 0),
    ]);
    const tg = new THREE.TubeGeometry(curve, 22, 0.46, 7, false);
    disposableGeos.push(tg);
    const mesh = new THREE.Mesh(tg, boneMat);
    mesh.position.set(a.x, duneHeightAt(a.x, a.z) - 0.4, a.z);
    mesh.rotation.y = a.rotY;
    mesh.castShadow = true;
    group.add(mesh);
  });

  return {
    group,
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}

export interface HoodedTravelerBuild {
  group: THREE.Group;
  update: (time: number, walkPhase: number, walkSpeed: number, windStrength: number) => void;
  dispose: () => void;
}

/**
 * Composite multi-part 3D version of the game's crimson-hooded hero
 * with a seamless sculpted hood & cowl, layered mantle, articulated arms,
 * fitted baldric harness, and the 6-toothed serrated greatsword cradled on his back.
 */
export function buildHoodedTraveler(textures: IntroTextureSet): HoodedTravelerBuild {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  // Materials with strong roughness/metalness contrast & woven fabric micro-relief
  const crimsonFabricMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.cloakAlbedo,
      bumpMap: textures.cloakBump,
      bumpScale: 0.048,
      color: 0xd03846,
      roughness: 0.85,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  const innerHoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      bumpMap: textures.cloakBump,
      bumpScale: 0.025,
      color: 0x350b12,
      roughness: 0.94,
      metalness: 0.02,
      side: THREE.DoubleSide,
    })
  );
  const darkTunicMat = trackMat(
    new THREE.MeshStandardMaterial({
      bumpMap: textures.cloakBump,
      bumpScale: 0.028,
      color: 0x1d1319,
      roughness: 0.9,
      metalness: 0.05,
      side: THREE.DoubleSide,
    })
  );
  const leatherMat = trackMat(
    new THREE.MeshStandardMaterial({
      bumpMap: textures.cloakBump,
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
  const eyeGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf8f0dc,
    })
  );

  // ---------------------------------------------------------------------------
  // 1. Articulated legs, knee guards, cuffed boots & wrapped gaiters (y = 0.76)
  // ---------------------------------------------------------------------------
  const makeLeg = (xOff: number): { pivot: THREE.Group; kneeGroup: THREE.Group } => {
    const legPivot = new THREE.Group();
    legPivot.position.set(xOff, 0.76, 0);

    const thighGeo = trackGeo(new THREE.CylinderGeometry(0.088, 0.072, 0.42, 10));
    const thigh = new THREE.Mesh(thighGeo, darkTunicMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    legPivot.add(thigh);

    const kneeGroup = new THREE.Group();
    kneeGroup.position.set(0, -0.39, 0);
    legPivot.add(kneeGroup);

    // Sculpted leather knee pad & boot cuff
    const kneePadGeo = trackGeo(new THREE.SphereGeometry(0.068, 10, 8));
    kneePadGeo.scale(0.92, 0.95, 0.65);
    const kneePad = new THREE.Mesh(kneePadGeo, leatherMat);
    kneePad.position.set(0, 0.01, -0.048);
    kneeGroup.add(kneePad);

    const bootCuffGeo = trackGeo(new THREE.CylinderGeometry(0.082, 0.074, 0.075, 10));
    const bootCuff = new THREE.Mesh(bootCuffGeo, leatherMat);
    bootCuff.position.y = -0.02;
    kneeGroup.add(bootCuff);

    const bootGeo = trackGeo(new THREE.CylinderGeometry(0.072, 0.080, 0.30, 10));
    const boot = new THREE.Mesh(bootGeo, leatherMat);
    boot.position.y = -0.19;
    boot.castShadow = true;
    kneeGroup.add(boot);

    // Shin strap bindings
    const wrapGeo = trackGeo(new THREE.TorusGeometry(0.074, 0.012, 6, 14));
    wrapGeo.rotateX(Math.PI / 2);
    const wrapTop = new THREE.Mesh(wrapGeo, goldTrimMat);
    wrapTop.position.y = -0.075;
    const wrapMid = new THREE.Mesh(wrapGeo, leatherMat);
    wrapMid.position.y = -0.19;
    wrapMid.rotation.z = 0.14;
    kneeGroup.add(wrapTop, wrapMid);

    // Sculpted boot foot & rounded toe cap
    const footGeo = trackGeo(new THREE.BoxGeometry(0.135, 0.082, 0.22));
    const foot = new THREE.Mesh(footGeo, leatherMat);
    foot.position.set(0, -0.33, -0.045);
    const toeGeo = trackGeo(new THREE.SphereGeometry(0.068, 10, 8));
    toeGeo.scale(1.0, 0.66, 1.15);
    const toe = new THREE.Mesh(toeGeo, leatherMat);
    toe.position.set(0, -0.335, -0.135);
    kneeGroup.add(foot, toe);

    return { pivot: legPivot, kneeGroup };
  };

  const leftLeg = makeLeg(-0.138);
  const rightLeg = makeLeg(0.138);
  group.add(leftLeg.pivot, rightLeg.pivot);

  // ---------------------------------------------------------------------------
  // 2. Unified upper body, solid inner tunic, belt, tabard & hip pouch
  // ---------------------------------------------------------------------------
  const body = new THREE.Group();
  body.position.y = 0.76;
  group.add(body);

  // One continuous lathe tunic + flared skirt from hem (-0.34) up into high neck core (+0.96)
  // so no hollow gaps can ever peek between garments.
  const tunicPoints = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.37, 0.02),
    new THREE.Vector2(0.30, 0.28),
    new THREE.Vector2(0.225, 0.52), // fitted waist
    new THREE.Vector2(0.255, 0.78), // ribcage
    new THREE.Vector2(0.275, 1.02), // chest / upper torso
    new THREE.Vector2(0.22, 1.18), // shoulder base
    new THREE.Vector2(0.138, 1.28), // neck column
    new THREE.Vector2(0.01, 1.30),
  ];
  const skirtGeo = trackGeo(new THREE.LatheGeometry(tunicPoints, 18));
  skirtGeo.scale(1.04, 1.0, 0.84);
  const skirt = new THREE.Mesh(skirtGeo, darkTunicMat);
  skirt.position.y = -0.34;
  skirt.castShadow = true;
  body.add(skirt);

  // High cloth neck gaiter / under-collar tucked directly inside the mantle opening
  const neckGaiterGeo = trackGeo(new THREE.CylinderGeometry(0.155, 0.175, 0.16, 16, 2, true));
  neckGaiterGeo.scale(1.0, 1.0, 0.92);
  const neckGaiter = new THREE.Mesh(neckGaiterGeo, innerHoodMat);
  neckGaiter.position.set(0, 0.88, -0.01);
  body.add(neckGaiter);

  // Fitted leather waist belt hugging the exact waist contour (y = 0.18)
  const beltGeo = trackGeo(new THREE.TorusGeometry(0.242, 0.026, 8, 24));
  beltGeo.rotateX(Math.PI / 2);
  beltGeo.scale(1.04, 1.0, 0.84);
  const belt = new THREE.Mesh(beltGeo, leatherMat);
  belt.position.set(0, 0.18, 0);
  body.add(belt);

  // Brass waist buckle on front (-Z)
  const buckleFrameGeo = trackGeo(new THREE.BoxGeometry(0.088, 0.074, 0.024));
  const buckleFrame = new THREE.Mesh(buckleFrameGeo, goldTrimMat);
  buckleFrame.position.set(0, 0.18, -0.214);
  const buckleCenterGeo = trackGeo(new THREE.BoxGeometry(0.044, 0.036, 0.028));
  const buckleCenter = new THREE.Mesh(buckleCenterGeo, leatherMat);
  buckleCenter.position.set(0, 0.18, -0.215);
  body.add(buckleFrame, buckleCenter);

  // Front weathered crimson sash / tabard strip draping over the lower tunic skirt
  const tabardGeo = trackGeo(new THREE.PlaneGeometry(0.16, 0.54, 4, 8));
  tabardGeo.translate(0, -0.27, 0);
  const tbPos = tabardGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tbPos.count; i++) {
    const x = tbPos.getX(i);
    const y = tbPos.getY(i); // 0 to -0.54
    const t = THREE.MathUtils.clamp(-y / 0.54, 0, 1);
    const taper = 1 - t * 0.18;
    const archZ = -0.205 - t * 0.11 - Math.cos((x / 0.08) * (Math.PI * 0.35)) * 0.012;
    const notch = t > 0.88 ? Math.sin(x * 38) * 0.024 : 0;
    tbPos.setXYZ(i, x * taper, y + notch, archZ);
  }
  tabardGeo.computeVertexNormals();
  const tabard = new THREE.Mesh(tabardGeo, crimsonFabricMat);
  tabard.position.set(0, 0.18, 0);
  tabard.castShadow = true;
  body.add(tabard);

  // Buckled leather traveler pouch at the left hip
  const pouchGroup = new THREE.Group();
  pouchGroup.position.set(-0.265, 0.09, -0.02);
  pouchGroup.rotation.set(0.04, 0.18, -0.14);
  const pouchBodyGeo = trackGeo(new THREE.BoxGeometry(0.095, 0.135, 0.13));
  const pouchBody = new THREE.Mesh(pouchBodyGeo, leatherMat);
  const pouchFlapGeo = trackGeo(new THREE.BoxGeometry(0.102, 0.068, 0.136));
  const pouchFlap = new THREE.Mesh(pouchFlapGeo, leatherMat);
  pouchFlap.position.set(-0.004, 0.038, 0);
  const pouchStudGeo = trackGeo(new THREE.SphereGeometry(0.014, 8, 6));
  const pouchStud = new THREE.Mesh(pouchStudGeo, goldTrimMat);
  pouchStud.position.set(-0.056, 0.015, 0);
  pouchGroup.add(pouchBody, pouchFlap, pouchStud);
  body.add(pouchGroup);

  // ---------------------------------------------------------------------------
  // 3. Articulated arms, draped sleeves, leather forearm bracers & gloved hands
  // ---------------------------------------------------------------------------
  const makeArm = (side: -1 | 1): THREE.Group => {
    const armPivot = new THREE.Group();
    // Anchored high inside the draped shoulder mantle overhang
    armPivot.position.set(side * 0.27, 0.76, 0.01);
    armPivot.rotation.z = side * 0.10;

    // Draped upper sleeve tucked cleanly beneath shoulder mantle
    const upperSleeveGeo = trackGeo(new THREE.CylinderGeometry(0.088, 0.078, 0.30, 10));
    const upperSleeve = new THREE.Mesh(upperSleeveGeo, crimsonFabricMat);
    upperSleeve.position.y = -0.14;
    upperSleeve.castShadow = true;
    armPivot.add(upperSleeve);

    // Slight forward elbow bend
    const forearm = new THREE.Group();
    forearm.position.set(0, -0.27, 0);
    forearm.rotation.x = -0.22;
    armPivot.add(forearm);

    const elbowFoldGeo = trackGeo(new THREE.TorusGeometry(0.068, 0.018, 6, 12));
    elbowFoldGeo.rotateX(Math.PI / 2);
    const elbowFold = new THREE.Mesh(elbowFoldGeo, darkTunicMat);
    elbowFold.position.y = 0.01;
    forearm.add(elbowFold);

    // Fitted leather forearm bracer
    const bracerGeo = trackGeo(new THREE.CylinderGeometry(0.064, 0.050, 0.24, 10));
    const bracer = new THREE.Mesh(bracerGeo, leatherMat);
    bracer.position.y = -0.12;
    bracer.castShadow = true;
    forearm.add(bracer);

    // Brass cuff ring & wrist rivets on bracer
    const bracerTrimGeo = trackGeo(new THREE.TorusGeometry(0.056, 0.009, 6, 12));
    bracerTrimGeo.rotateX(Math.PI / 2);
    const bracerTrim = new THREE.Mesh(bracerTrimGeo, goldTrimMat);
    bracerTrim.position.y = -0.02;
    const bracerWristTrim = new THREE.Mesh(bracerTrimGeo, goldTrimMat);
    bracerWristTrim.scale.setScalar(0.88);
    bracerWristTrim.position.y = -0.22;
    forearm.add(bracerTrim, bracerWristTrim);

    // Dark leather gloved hand
    const handGeo = trackGeo(new THREE.SphereGeometry(0.048, 8, 8));
    handGeo.scale(0.85, 1.25, 0.95);
    const hand = new THREE.Mesh(handGeo, leatherMat);
    hand.position.set(0, -0.275, -0.01);
    forearm.add(hand);

    return armPivot;
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  body.add(leftArm, rightArm);

  // ---------------------------------------------------------------------------
  // 4. Sculpted layered shoulder mantle with integrated flush gold-stitched hem
  // ---------------------------------------------------------------------------
  const MANTLE_SEGS_U = 36;
  const MANTLE_SEGS_V = 12;

  const evalMantlePoint = (
    u: number,
    v: number,
    radialBias = 0
  ): { x: number; y: number; z: number } => {
    const phi = u * Math.PI * 2;
    // Slight V-slit opening at front center (phi ~ 1.5*PI => sin(phi) ~ -1)
    const frontFactor = Math.max(0, -Math.sin(phi));
    const frontVGap = Math.pow(frontFactor, 4) * (0.045 + v * 0.065);

    // Smooth shoulder shelf curve (tight collar -> broad shoulders -> gently flared capelet)
    const shoulderArch = Math.sin(Math.min(1, v * 1.35) * (Math.PI * 0.5));
    const rx = THREE.MathUtils.lerp(0.18, 0.435, Math.pow(shoulderArch, 0.72)) + v * 0.035;
    const rz = THREE.MathUtils.lerp(0.17, 0.325, Math.pow(shoulderArch, 0.8)) + v * 0.025;

    // Gentle vertical fabric drapery folds radiating from the collar
    const foldWave = Math.cos(phi * 8) * 0.013 * Math.pow(v, 1.15);
    // Scalloped gothic hem points & slightly longer drape over the back
    const hemScallop =
      (Math.sin(phi * 6 - Math.PI * 0.5) * 0.022 - Math.sin(phi) * 0.045) * Math.pow(v, 2.0);

    const rScaleX = rx + foldWave + radialBias;
    const rScaleZ = rz + foldWave + radialBias;

    const x = Math.cos(phi) * rScaleX;
    const z = Math.sin(phi) * rScaleZ + frontVGap * 0.28;
    const y = THREE.MathUtils.lerp(0.90, 0.42, Math.pow(v, 0.88)) - hemScallop + frontVGap * 0.35;

    return { x, y, z };
  };

  const buildParametricGrid = (
    segU: number,
    segV: number,
    evalFn: (u: number, v: number) => { x: number; y: number; z: number },
    uvFn: (u: number, v: number) => [number, number]
  ): THREE.BufferGeometry => {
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

    // Blend seam normals at u=0 and u=1 so cylindrical cloth meshes show zero lighting crease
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
  };

  const mantleGeo = trackGeo(
    buildParametricGrid(
      MANTLE_SEGS_U,
      MANTLE_SEGS_V,
      (u, v) => evalMantlePoint(u, v, 0),
      (u, v) => [u, 1 - v * 0.45]
    )
  );
  const mantle = new THREE.Mesh(mantleGeo, crimsonFabricMat);
  mantle.castShadow = true;
  mantle.receiveShadow = true;
  body.add(mantle);

  // Flush gold-embroidered trim border generated directly from the mantle hem contour (zero gap!)
  const trimGeo = trackGeo(
    buildParametricGrid(
      MANTLE_SEGS_U,
      2,
      (u, v) => evalMantlePoint(u, 0.94 + v * 0.06, 0.006),
      (u, v) => [u, v]
    )
  );
  const trim = new THREE.Mesh(trimGeo, goldTrimMat);
  body.add(trim);

  // Ornate gold throat clasp brooch + twin riveted lapel links holding the mantle closed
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
  const chainGeo = trackGeo(new THREE.TubeGeometry(chainCurve, 10, 0.006, 6, false));
  const chain = new THREE.Mesh(chainGeo, goldTrimMat);
  claspGroup.add(clasp, leftPin, rightPin, chain);
  body.add(claspGroup);

  // ---------------------------------------------------------------------------
  // 5. Fitted diagonal leather baldric harness hugging chest, ribcage & back
  // ---------------------------------------------------------------------------
  const baldricCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0.24, 0.86, -0.04), // right shoulder top
      new THREE.Vector3(0.11, 0.67, -0.34), // upper right chest over mantle
      new THREE.Vector3(-0.16, 0.44, -0.345), // lower left chest
      new THREE.Vector3(-0.43, 0.34, -0.06), // left ribcage wrap cleanly outside mantle hem
      new THREE.Vector3(-0.27, 0.38, 0.28), // lower left back
      new THREE.Vector3(0.03, 0.59, 0.365), // mid-back seated flush behind sword frog
      new THREE.Vector3(0.23, 0.79, 0.265), // right rear shoulder
    ],
    true
  );
  const strapGeo = trackGeo(new THREE.TubeGeometry(baldricCurve, 36, 0.021, 8, true));
  const strap = new THREE.Mesh(strapGeo, leatherMat);
  strap.castShadow = true;
  body.add(strap);

  // Brass chest strap buckle seated directly on the front baldric diagonal
  const chestBuckleGeo = trackGeo(new THREE.BoxGeometry(0.064, 0.068, 0.032));
  const chestBuckle = new THREE.Mesh(chestBuckleGeo, goldTrimMat);
  chestBuckle.position.set(0.04, 0.60, -0.352);
  chestBuckle.rotation.set(0.18, -0.15, -0.68);
  body.add(chestBuckle);

  // ---------------------------------------------------------------------------
  // 6. One-piece parametric gothic hood & lower cowl collar (head at y = 0.94)
  //    Zero detached spheres or floating torus rims!
  // ---------------------------------------------------------------------------
  const head = new THREE.Group();
  head.position.set(0, 0.94, 0);
  body.add(head);

  const HOOD_SEGS_U = 36;
  const HOOD_SEGS_V = 22;

  const evalHoodPoint = (u: number, s: number): { x: number; y: number; z: number } => {
    const theta = u * Math.PI * 2;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    // Subtle pointed gothic ridge along top spine (sinT > 0)
    const topPeak = Math.pow(Math.max(0, sinT), 5);
    const bottomWeight = Math.pow(Math.max(0, -sinT), 2.5);

    if (s <= 0.14) {
      // Rolled front opening lip: starts tucked inside the hood cavity (s=0)
      // and curves smoothly forward out over the rim (s=0.14), creating real cloth thickness
      const t = s / 0.14;
      const rollAngle = t * Math.PI * 0.58;
      const rx = THREE.MathUtils.lerp(0.158, 0.188, Math.sin(rollAngle));
      const ry = THREE.MathUtils.lerp(0.165, 0.195, Math.sin(rollAngle));
      const peakLift = topPeak * THREE.MathUtils.lerp(0.03, 0.068, t);
      const peakForward = topPeak * THREE.MathUtils.lerp(0.015, 0.048, t);
      const zRim = THREE.MathUtils.lerp(-0.135, -0.228, Math.sin(rollAngle)) - peakForward;
      // Throat notch narrows cleanly into an angular inverted-shield insectoid cowl opening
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
      // Main cranial hood swelling gracefully over the skull and flaring at the neck into a cowl apron
      const t = (s - 0.14) / 0.42;
      const dome = Math.sin(t * Math.PI * 0.85);
      const rxBase = THREE.MathUtils.lerp(0.188, 0.238, dome) * (1 - Math.pow(t, 2.2) * 0.24);
      const ryBase = THREE.MathUtils.lerp(0.195, 0.232, dome) * (1 - Math.pow(t, 2.2) * 0.26);

      // Lower rear/side cowl flares cleanly downward over the top edge of the mantle collar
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

    // Swept drooping hood peak curving gracefully backwards (+Z)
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
    buildParametricGrid(
      HOOD_SEGS_U,
      HOOD_SEGS_V,
      evalHoodPoint,
      (u, v) => [u, 1 - v * 0.42]
    )
  );
  const hoodMesh = new THREE.Mesh(hoodGeo, crimsonFabricMat);
  hoodMesh.castShadow = true;
  hoodMesh.receiveShadow = true;
  head.add(hoodMesh);

  // Dark inner crimson cowl shadow shell lining the interior front hood cavity
  const innerHoodGeo = trackGeo(
    buildParametricGrid(
      28,
      8,
      (u, v) => {
        const p = evalHoodPoint(u, 0.04 + v * 0.30);
        return {
          x: p.x * 0.91,
          y: 0.135 + (p.y - 0.135) * 0.91,
          z: p.z + 0.015,
        };
      },
      (u, v) => [u, v]
    )
  );
  const innerHood = new THREE.Mesh(innerHoodGeo, innerHoodMat);
  head.add(innerHood);

  // Sculpted angular mantis/beetle CHITIN CARAPACE HEAD inside the hood (NO human nose/chin!)
  const carapaceGeo = trackGeo(new THREE.SphereGeometry(0.148, 18, 16));
  const capPos = carapaceGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < capPos.count; i++) {
    let x = capPos.getX(i);
    let y = capPos.getY(i);
    let z = capPos.getZ(i);
    const yn = THREE.MathUtils.clamp(y / 0.148, -1, 1);

    // Broad triangular upper insectoid cranium tapering sharply down to a narrow pointed chin
    const widthScale =
      yn >= 0 ? 1.0 + yn * 0.12 : THREE.MathUtils.lerp(1.0, 0.34, Math.pow(Math.max(0, -yn), 0.85));
    x *= widthScale;
    // Slight angular mantis cheek taper & forward chitin snout keel along centerline (no human nose)
    const frontFactor = Math.max(0, -z / 0.148);
    const centralKeel = Math.exp(-Math.pow(x / 0.045, 2)) * frontFactor * 0.022;
    const eyeSocketIndent =
      Math.exp(-Math.pow((Math.abs(x) - 0.064) / 0.042, 2) - Math.pow((yn - 0.08) / 0.36, 2)) *
      frontFactor *
      0.018;
    // Taper chin forward slightly into a beetle/mantis beak tip
    const chinTaperZ = yn < -0.15 ? frontFactor * Math.pow(Math.max(0, -yn), 1.1) * 0.028 : 0;

    y *= 1.12;
    z = z * 0.94 - centralKeel + eyeSocketIndent - chinTaperZ;
    capPos.setXYZ(i, x, y, z);
  }
  carapaceGeo.computeVertexNormals();
  const face = new THREE.Mesh(carapaceGeo, shadowFaceMat);
  face.position.set(0, 0.125, -0.062);
  head.add(face);

  // Subtle curved chitinous insectoid mandibles framing the pointed lower carapace jaw
  const makeMandible = (side: -1 | 1): THREE.Mesh => {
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
      const pinch = 1 - t * 0.65;
      mPos.setX(i, THREE.MathUtils.lerp(side * 0.024, mPos.getX(i), pinch));
    }
    mGeo.computeVertexNormals();
    return new THREE.Mesh(mGeo, mandibleMat);
  };
  head.add(makeMandible(-1), makeMandible(1));

  // Large slanted almond/teardrop luminous ivory insectoid eyes (matching playerRenderer.ts)
  // Pure glowing eyes with zero human pupils so the silhouette reads unmistakably insectoid!
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.032, 14, 12));
  const eyePos = eyeGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < eyePos.count; i++) {
    const ex = eyePos.getX(i);
    const ey = eyePos.getY(i);
    const ez = eyePos.getZ(i);
    const yn = ey / 0.032;
    // Slight almond/teardrop elongation tapering gently toward bottom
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
  head.add(leftEye, rightEye);

  // Soft warm glow sprite halo hovering faintly inside eye sockets for cinematic close-up read
  const eyeHaloMat = trackMat(
    new THREE.SpriteMaterial({
      map: textures.glowSprite,
      color: 0xf4e8d2,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const leftEyeHalo = new THREE.Sprite(eyeHaloMat);
  leftEyeHalo.position.set(-0.064, 0.132, -0.198);
  leftEyeHalo.scale.set(0.115, 0.095, 1);
  const rightEyeHalo = new THREE.Sprite(eyeHaloMat);
  rightEyeHalo.position.set(0.064, 0.132, -0.198);
  rightEyeHalo.scale.set(0.115, 0.095, 1);
  head.add(leftEyeHalo, rightEyeHalo);

  // ---------------------------------------------------------------------------
  // 7. Curved multi-segment flowing crimson cloak emerging cleanly from beneath rear mantle
  // ---------------------------------------------------------------------------
  const cloakSegX = 10;
  const cloakSegY = 14;
  const cloakGeo = trackGeo(new THREE.PlaneGeometry(0.68, 1.32, cloakSegX, cloakSegY));
  cloakGeo.translate(0, -0.66, 0);
  // Pre-shape the top edge into a body-hugging rear arc so shoulders tuck flush under the mantle
  const cInit = cloakGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cInit.count; i++) {
    const x = cInit.getX(i);
    const y = cInit.getY(i);
    const drop = THREE.MathUtils.clamp(-y / 1.32, 0, 1);
    const xNorm = x / 0.34;
    const shoulderCurveZ = (1 - xNorm * xNorm) * 0.075 * (1 - drop * 0.6);
    const shoulderDropY = xNorm * xNorm * 0.055 * (1 - drop);
    // Subtle weathered hem notches at bottom
    const hemTatter = drop > 0.88 ? Math.sin(x * 26) * 0.032 * ((drop - 0.88) / 0.12) : 0;
    cInit.setXYZ(i, x, y - shoulderDropY + hemTatter, shoulderCurveZ);
  }
  const cloakBasePos = new Float32Array(cInit.array);

  const cloakMesh = new THREE.Mesh(cloakGeo, crimsonFabricMat);
  cloakMesh.position.set(0, 0.78, 0.19);
  cloakMesh.castShadow = true;
  body.add(cloakMesh);

  // ---------------------------------------------------------------------------
  // 8. 6-toothed SERRATED GREATSWORD + fitted leather back scabbard cradle
  // ---------------------------------------------------------------------------
  const swordPivot = new THREE.Group();
  swordPivot.position.set(0.02, 0.64, 0.34);
  swordPivot.rotation.set(0.20, 0.06, -0.62);
  body.add(swordPivot);

  // Leather & brass scabbard frog / back cradle clamping the greatsword to the diagonal baldric
  const cradleGroup = new THREE.Group();
  cradleGroup.position.set(0, 0.18, -0.005);
  const cradleWrapGeo = trackGeo(new THREE.BoxGeometry(0.25, 0.16, 0.088));
  const cradleWrap = new THREE.Mesh(cradleWrapGeo, leatherMat);
  const cradleBandGeo = trackGeo(new THREE.BoxGeometry(0.265, 0.034, 0.098));
  const cradleBandTop = new THREE.Mesh(cradleBandGeo, goldTrimMat);
  cradleBandTop.position.y = 0.05;
  const cradleBandBot = new THREE.Mesh(cradleBandGeo, goldTrimMat);
  cradleBandBot.position.y = -0.05;
  const cradleMountGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 0.065, 8));
  cradleMountGeo.rotateX(Math.PI / 2);
  const cradleMount = new THREE.Mesh(cradleMountGeo, leatherMat);
  cradleMount.position.set(0, 0, -0.045);
  cradleGroup.add(cradleWrap, cradleBandTop, cradleBandBot, cradleMount);
  swordPivot.add(cradleGroup);

  // Serrated blade profile drawn in 2D shape matching playerRenderer.ts
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, -0.07);
  const bladeLen = 1.62;
  const teeth = 6;
  const startY = 0.12;
  const span = (bladeLen - 0.28) / teeth;
  for (let i = 0; i < teeth; i++) {
    const y0 = startY + i * span;
    const peakY = y0 + span * 0.58;
    const dipY = y0 + span;
    const taper = 1 - i * 0.045;
    bladeShape.lineTo(-0.082 * taper, y0);
    bladeShape.lineTo(-0.175 * taper, peakY);
    bladeShape.lineTo(-0.062 * taper, dipY);
  }
  bladeShape.lineTo(-0.105, bladeLen - 0.16);
  bladeShape.lineTo(0.0, bladeLen);
  bladeShape.lineTo(0.092, bladeLen - 0.18);
  bladeShape.lineTo(0.108, bladeLen * 0.68);
  bladeShape.lineTo(0.074, bladeLen * 0.63);
  bladeShape.lineTo(0.114, bladeLen * 0.34);
  bladeShape.lineTo(0.078, bladeLen * 0.30);
  bladeShape.lineTo(0.098, 0.0);
  bladeShape.closePath();

  const bladeGeo = trackGeo(
    new THREE.ExtrudeGeometry(bladeShape, {
      depth: 0.036,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.011,
      bevelSegments: 2,
    })
  );
  bladeGeo.translate(0, 0, -0.018);
  bladeGeo.rotateZ(Math.PI);
  bladeGeo.translate(0, 0.36, 0);
  const bladeMesh = new THREE.Mesh(bladeGeo, steelBladeMat);
  bladeMesh.castShadow = true;
  swordPivot.add(bladeMesh);

  const fullerGeo = trackGeo(new THREE.BoxGeometry(0.03, bladeLen * 0.66, 0.064));
  const fullerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7b1d26,
      roughness: 0.46,
      metalness: 0.42,
    })
  );
  const fuller = new THREE.Mesh(fullerGeo, fullerMat);
  fuller.position.set(0.01, -0.34, 0);
  swordPivot.add(fuller);

  const guardGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.07, 0.09));
  const guard = new THREE.Mesh(guardGeo, steelGuardMat);
  guard.position.set(0, 0.38, 0);
  swordPivot.add(guard);

  const gripGeo = trackGeo(new THREE.CylinderGeometry(0.038, 0.032, 0.40, 8));
  const grip = new THREE.Mesh(gripGeo, leatherMat);
  grip.position.set(0, 0.60, 0);
  swordPivot.add(grip);

  const pommelGeo = trackGeo(new THREE.OctahedronGeometry(0.068, 1));
  const pommel = new THREE.Mesh(pommelGeo, goldTrimMat);
  pommel.position.set(0, 0.82, 0);
  swordPivot.add(pommel);

  // Soft contact shadow decal directly beneath the traveler's boots
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(1.3, 1.3));
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.footprintSprite,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
    })
  );
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.04;
  group.add(contactShadow);

  // Scale nicely for dramatic cinematic presence on the vast dune ridge
  group.scale.setScalar(1.32);

  const update = (time: number, walkPhase: number, walkSpeed: number, windStrength: number) => {
    const moveFactor = THREE.MathUtils.clamp(walkSpeed, 0, 1);

    // Natural leg & knee gait
    const stride = Math.sin(walkPhase) * 0.46 * moveFactor;
    leftLeg.pivot.rotation.x = stride;
    rightLeg.pivot.rotation.x = -stride;
    leftLeg.kneeGroup.rotation.x = Math.max(0, -Math.sin(walkPhase - 0.5)) * 0.34 * moveFactor;
    rightLeg.kneeGroup.rotation.x = Math.max(0, Math.sin(walkPhase - 0.5)) * 0.34 * moveFactor;

    // Subtle arm counter-swing beneath the mantle
    leftArm.rotation.x = -stride * 0.48 + Math.sin(time * 1.9) * 0.025;
    rightArm.rotation.x = stride * 0.48 - Math.sin(time * 1.9) * 0.025;

    const bob = Math.abs(Math.sin(walkPhase)) * 0.08 * moveFactor + Math.sin(time * 1.9) * 0.016;
    body.position.y = 0.76 + bob;
    body.rotation.x = -0.085 * moveFactor - 0.016 * Math.sin(time * 1.9);
    body.rotation.z = Math.sin(walkPhase) * 0.036 * moveFactor;

    // Gentle greatsword sway countering body twist
    swordPivot.rotation.z = -0.62 - Math.sin(walkPhase) * 0.038 * moveFactor;
    swordPivot.rotation.x = 0.14 + Math.sin(time * 2.2) * 0.014;

    // Subtle hood turn / breathing gaze
    head.rotation.x = -0.03 + Math.sin(time * 1.2) * 0.022 + (1 - moveFactor) * -0.05;
    head.rotation.y = Math.sin(time * 0.7) * 0.075;

    // Animate flowing crimson cloak vertices organically behind/below the greatsword
    const cPos = cloakGeo.attributes.position as THREE.BufferAttribute;
    const sweepBack = 0.08 + moveFactor * 0.14 + windStrength * 0.24;
    for (let i = 0; i < cPos.count; i++) {
      const bx = cloakBasePos[i * 3];
      const by = cloakBasePos[i * 3 + 1];
      const bz = cloakBasePos[i * 3 + 2];
      const drop = THREE.MathUtils.clamp(-by / 1.32, 0, 1);
      const flare = 1 + drop * 0.64;
      const flutter =
        Math.sin(time * (4.2 + windStrength * 2.5) - drop * 4.8 + bx * 2.1) *
        (0.05 + windStrength * 0.09) *
        drop;
      const lateralGust =
        Math.sin(time * 2.8 - drop * 3.1) * (0.14 + windStrength * 0.28) * drop * drop;
      cPos.setXYZ(
        i,
        bx * flare + lateralGust,
        by + Math.abs(flutter) * 0.12 * drop,
        bz + Math.pow(drop, 1.55) * sweepBack + flutter
      );
    }
    cPos.needsUpdate = true;
    cloakGeo.computeVertexNormals();
  };

  return {
    group,
    update,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

export interface CityBuild {
  group: THREE.Group;
  update: (time: number) => void;
  dispose: () => void;
}

/**
 * Builds distant Aldea de la Ceniza rising out of the black valley fog:
 * soaring domed carapace cathedrals, jagged hive-spires, arched aqueducts,
 * warm flickering amber hearth-windows, and glowing dusk silhouette haze.
 */
export function buildRuinedCity(textures: IntroTextureSet): CityBuild {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const rand = seededRand(7721);

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const cityStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.stoneAlbedo,
      bumpMap: textures.stoneBump,
      bumpScale: 0.42,
      color: 0x353c56,
      roughness: 0.80,
      metalness: 0.18,
    })
  );
  const darkBaseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x161926,
      roughness: 0.90,
      metalness: 0.10,
    })
  );
  const trimBrassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8f7450,
      roughness: 0.42,
      metalness: 0.68,
    })
  );

  const flickeringWindows: { mesh: THREE.Mesh; phase: number; baseOp: number }[] = [];
  const swayingLanterns: { sprite: THREE.Sprite; baseX: number; baseY: number; phase: number }[] = [];
  const smokePuffs: { sprite: THREE.Sprite; baseY: number; phase: number; speed: number }[] = [];

  const cityZ = -94;
  const baseY = -4.2;

  // Massive terraced citadel cliff base rising organically out of the ash valley
  const lowerTierGeo = trackGeo(new THREE.CylinderGeometry(48, 66, 10, 18));
  lowerTierGeo.scale(1.58, 1, 0.56);
  const lowerTier = new THREE.Mesh(lowerTierGeo, darkBaseMat);
  lowerTier.position.set(0, baseY - 2.6, cityZ + 2);
  group.add(lowerTier);

  const upperTierGeo = trackGeo(new THREE.CylinderGeometry(36, 46, 9, 16));
  upperTierGeo.scale(1.48, 1, 0.52);
  const upperTier = new THREE.Mesh(upperTierGeo, cityStoneMat);
  upperTier.position.set(0, baseY + 3.4, cityZ - 1);
  group.add(upperTier);

  // Outer carved fortification battlements along front cliff rim
  for (let wx = -44; wx <= 44; wx += 4.5) {
    const merlonGeo = trackGeo(new THREE.BoxGeometry(2.4, 2.2, 1.4));
    const merlon = new THREE.Mesh(merlonGeo, cityStoneMat);
    const archCurve = Math.cos((wx / 46) * 0.9) * 8;
    merlon.position.set(wx, baseY + 7.2, cityZ + 11.5 + archCurve * 0.4);
    group.add(merlon);
  }

  // Real arched stone viaduct aqueduct built with ExtrudeGeometry arch cutouts!
  const buildViaduct = (yPos: number, zPos: number, spanCount: number, spanW: number, height: number) => {
    const totalW = spanCount * spanW;
    const shape = new THREE.Shape();
    shape.moveTo(-totalW / 2, 0);
    shape.lineTo(totalW / 2, 0);
    shape.lineTo(totalW / 2, height);
    shape.lineTo(-totalW / 2, height);
    shape.closePath();

    for (let i = 0; i < spanCount; i++) {
      const cx = -totalW / 2 + (i + 0.5) * spanW;
      const hw = spanW * 0.34;
      const archH = height * 0.72;
      const hole = new THREE.Path();
      hole.moveTo(cx - hw, 0);
      hole.lineTo(cx - hw, archH * 0.56);
      hole.quadraticCurveTo(cx - hw, archH * 1.05, cx, archH * 1.08);
      hole.quadraticCurveTo(cx + hw, archH * 1.05, cx + hw, archH * 0.56);
      hole.lineTo(cx + hw, 0);
      hole.closePath();
      shape.holes.push(hole);

      // Swaying warm cocoon lantern hung inside alternating gothic arches
      if (i % 2 === 0) {
        const lSprite = new THREE.Sprite(
          trackMat(
            new THREE.SpriteMaterial({
              map: textures.glowSprite,
              color: 0xf4bc70,
              transparent: true,
              opacity: 0.78,
              depthWrite: false,
              fog: false,
              blending: THREE.AdditiveBlending,
            })
          )
        );
        const ly = yPos + archH * 0.62;
        lSprite.position.set(cx, ly, zPos + 2.4);
        lSprite.scale.setScalar(5.2);
        group.add(lSprite);
        swayingLanterns.push({ sprite: lSprite, baseX: cx, baseY: ly, phase: i * 1.4 });
      }
    }

    const vGeo = trackGeo(
      new THREE.ExtrudeGeometry(shape, { depth: 3.4, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.2, bevelSegments: 1 })
    );
    vGeo.translate(0, 0, -1.7);
    const vMesh = new THREE.Mesh(vGeo, cityStoneMat);
    vMesh.position.set(0, yPos, zPos);
    group.add(vMesh);
  };

  buildViaduct(baseY + 2.5, cityZ + 17.5, 9, 10.5, 11.2);
  buildViaduct(baseY + 12.2, cityZ + 6.5, 7, 10.0, 9.5);

  // Towering multi-tiered gothic carapace cathedrals, flying buttresses & terraced village dwellings
  const structures = [
    // Far left watch-spire
    { x: -38, z: cityZ + 3, w: 6.8, h: 25, kind: 'spire' as const },
    { x: -27, z: cityZ - 1, w: 8.4, h: 29, kind: 'dome' as const },
    { x: -16, z: cityZ - 6, w: 11.2, h: 38, kind: 'cathedral' as const },
    // GRAND CENTRAL CATHEDRAL — iconic towering silhouette
    { x: -0.5, z: cityZ - 10, w: 14.5, h: 52, kind: 'grand' as const },
    { x: 14.5, z: cityZ - 5, w: 10.8, h: 35, kind: 'cathedral' as const },
    { x: 26, z: cityZ + 1, w: 8.8, h: 30, kind: 'dome' as const },
    { x: 38, z: cityZ + 4, w: 6.6, h: 24, kind: 'spire' as const },
    // Clustered terraced ruined village houses clinging below the viaducts
    { x: -28, z: cityZ + 11, w: 6.5, h: 9.5, kind: 'house' as const },
    { x: -20, z: cityZ + 12, w: 7.4, h: 12.0, kind: 'house' as const },
    { x: -11, z: cityZ + 11.5, w: 6.8, h: 10.8, kind: 'house' as const },
    { x: -2, z: cityZ + 12.5, w: 7.8, h: 13.5, kind: 'house' as const },
    { x: 8, z: cityZ + 12, w: 6.6, h: 10.5, kind: 'house' as const },
    { x: 16.5, z: cityZ + 11.5, w: 7.2, h: 11.8, kind: 'house' as const },
    { x: 25, z: cityZ + 12, w: 6.2, h: 9.2, kind: 'house' as const },
  ];

  const winGeo = trackGeo(new THREE.PlaneGeometry(0.95, 2.0));
  const doorGeo = trackGeo(new THREE.CircleGeometry(1.15, 10, 0, Math.PI));

  structures.forEach((sp, sIdx) => {
    const sg = new THREE.Group();
    sg.position.set(sp.x, baseY + (sp.kind === 'house' ? 5.6 : 6.2), sp.z);

    if (sp.kind === 'grand' || sp.kind === 'cathedral') {
      const isGrand = sp.kind === 'grand';
      // Wide lower nave base
      const naveGeo = trackGeo(new THREE.BoxGeometry(sp.w * 1.15, sp.h * 0.44, sp.w * 0.72));
      const nave = new THREE.Mesh(naveGeo, cityStoneMat);
      nave.position.y = sp.h * 0.22;
      sg.add(nave);

      // Ornate flying buttresses flanking both sides
      [-1, 1].forEach((side) => {
        const bCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * sp.w * 0.92, 0, 0),
          new THREE.Vector3(side * sp.w * 0.85, sp.h * 0.28, 0),
          new THREE.Vector3(side * sp.w * 0.56, sp.h * 0.46, 0),
        ]);
        const buttressGeo = trackGeo(new THREE.TubeGeometry(bCurve, 10, isGrand ? 0.65 : 0.48, 6, false));
        sg.add(new THREE.Mesh(buttressGeo, darkBaseMat));

        // Flanking pinnacle turret
        const tBodyGeo = trackGeo(new THREE.CylinderGeometry(sp.w * 0.14, sp.w * 0.19, sp.h * 0.66, 8));
        const tBody = new THREE.Mesh(tBodyGeo, cityStoneMat);
        tBody.position.set(side * sp.w * 0.56, sp.h * 0.33, sp.w * 0.12);
        sg.add(tBody);

        const tCapGeo = trackGeo(new THREE.ConeGeometry(sp.w * 0.17, sp.h * 0.28, 8));
        const tCap = new THREE.Mesh(tCapGeo, darkBaseMat);
        tCap.position.set(side * sp.w * 0.56, sp.h * 0.78, sp.w * 0.12);
        sg.add(tCap);
      });

      // Central soaring domed shell bell-tower
      const towerGeo = trackGeo(new THREE.CylinderGeometry(sp.w * 0.34, sp.w * 0.46, sp.h * 0.56, 10));
      const tower = new THREE.Mesh(towerGeo, cityStoneMat);
      tower.position.y = sp.h * 0.56;
      sg.add(tower);

      // Brushed brass decorative cornice band
      const bandGeo = trackGeo(new THREE.TorusGeometry(sp.w * 0.42, 0.22, 6, 16));
      bandGeo.rotateX(Math.PI / 2);
      const band = new THREE.Mesh(bandGeo, trimBrassMat);
      band.position.y = sp.h * 0.45;
      sg.add(band);

      const domeGeo = trackGeo(
        new THREE.SphereGeometry(sp.w * 0.38, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6)
      );
      domeGeo.scale(1, 1.55, 1);
      const dome = new THREE.Mesh(domeGeo, cityStoneMat);
      dome.position.y = sp.h * 0.80;
      sg.add(dome);

      const needleGeo = trackGeo(new THREE.ConeGeometry(sp.w * 0.06, sp.h * (isGrand ? 0.34 : 0.24), 6));
      const needle = new THREE.Mesh(needleGeo, darkBaseMat);
      needle.position.y = sp.h * (isGrand ? 1.32 : 1.24);
      sg.add(needle);

      // Iconic glowing rose window on front facade of grand cathedral!
      const roseR = isGrand ? 3.2 : 2.1;
      const roseMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0xffc670,
          fog: false,
        })
      );
      const roseMesh = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(roseR, 16)), roseMat);
      roseMesh.position.set(0, sp.h * 0.56, sp.w * 0.45 + 0.25);
      sg.add(roseMesh);

      const roseRing = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(roseR, 0.24, 6, 18)),
        trimBrassMat
      );
      roseRing.position.copy(roseMesh.position);
      sg.add(roseRing);

      const roseHalo = new THREE.Sprite(
        trackMat(
          new THREE.SpriteMaterial({
            map: textures.glowSprite,
            color: 0xf4a852,
            transparent: true,
            opacity: 0.55,
            depthWrite: false,
            fog: false,
            blending: THREE.AdditiveBlending,
          })
        )
      );
      roseHalo.position.set(0, sp.h * 0.56, sp.w * 0.48 + 0.8);
      roseHalo.scale.setScalar(isGrand ? 22 : 13);
      sg.add(roseHalo);
    } else if (sp.kind === 'dome') {
      const bodyGeo = trackGeo(new THREE.CylinderGeometry(sp.w * 0.36, sp.w * 0.52, sp.h * 0.72, 10));
      const body = new THREE.Mesh(bodyGeo, cityStoneMat);
      body.position.y = sp.h * 0.36;
      sg.add(body);

      const domeGeo = trackGeo(new THREE.SphereGeometry(sp.w * 0.44, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58));
      domeGeo.scale(1, 1.48, 1);
      const dome = new THREE.Mesh(domeGeo, cityStoneMat);
      dome.position.y = sp.h * 0.7;
      sg.add(dome);

      const needleGeo = trackGeo(new THREE.ConeGeometry(sp.w * 0.08, sp.h * 0.26, 6));
      const needle = new THREE.Mesh(needleGeo, darkBaseMat);
      needle.position.y = sp.h * 1.15;
      sg.add(needle);
    } else if (sp.kind === 'spire') {
      const coneGeo = trackGeo(new THREE.CylinderGeometry(sp.w * 0.14, sp.w * 0.5, sp.h, 8));
      const body = new THREE.Mesh(coneGeo, cityStoneMat);
      body.position.y = sp.h * 0.5;
      sg.add(body);

      const belfryGeo = trackGeo(new THREE.BoxGeometry(sp.w * 0.48, sp.h * 0.2, sp.w * 0.48));
      const belfry = new THREE.Mesh(belfryGeo, darkBaseMat);
      belfry.position.y = sp.h * 0.72;
      sg.add(belfry);

      const crownGeo = trackGeo(new THREE.ConeGeometry(sp.w * 0.28, sp.h * 0.32, 6));
      const crown = new THREE.Mesh(crownGeo, darkBaseMat);
      crown.position.y = sp.h * 1.08;
      sg.add(crown);
    } else {
      // Terraced ruined village dwelling with peaked curved carapace roof + smoking hearth chimney
      const hBoxGeo = trackGeo(new THREE.BoxGeometry(sp.w, sp.h * 0.65, sp.w * 0.75));
      const hBox = new THREE.Mesh(hBoxGeo, cityStoneMat);
      hBox.position.y = sp.h * 0.325;
      sg.add(hBox);

      const roofGeo = trackGeo(new THREE.ConeGeometry(sp.w * 0.68, sp.h * 0.52, 4));
      roofGeo.rotateY(Math.PI / 4);
      roofGeo.scale(1.12, 1, 0.85);
      const roof = new THREE.Mesh(roofGeo, darkBaseMat);
      roof.position.y = sp.h * 0.86;
      sg.add(roof);

      // Warm lit arched doorway inviting the traveler inside
      const doorMat = trackMat(
        new THREE.MeshBasicMaterial({ color: 0xf4a858, fog: false })
      );
      const door = new THREE.Mesh(doorGeo, doorMat);
      door.position.set(0, 0.05, sp.w * 0.38 + 0.15);
      sg.add(door);

      // Crooked chimney with faint drifting warm-lit smoke plume
      if (sIdx % 2 === 0) {
        const chGeo = trackGeo(new THREE.BoxGeometry(0.9, 3.2, 0.9));
        const ch = new THREE.Mesh(chGeo, darkBaseMat);
        ch.position.set(sp.w * 0.26, sp.h * 0.92, 0);
        sg.add(ch);

        for (let p = 0; p < 3; p++) {
          const sm = new THREE.Sprite(
            trackMat(
              new THREE.SpriteMaterial({
                map: textures.ashSprite,
                color: 0xbdaea8,
                transparent: true,
                opacity: 0.22,
                depthWrite: false,
                fog: false,
              })
            )
          );
          sm.position.set(sp.w * 0.26 + p * 0.6, sp.h + 2.5 + p * 2.5, 0);
          sm.scale.setScalar(2.4 + p * 1.4);
          sg.add(sm);
          smokePuffs.push({
            sprite: sm,
            baseY: sp.h + 1.8,
            phase: p * 2.1 + sIdx,
            speed: 0.85 + rand() * 0.4,
          });
        }
      }
    }

    // Warm flickering hearth-windows across all spires & dwellings
    const winCount = sp.kind === 'grand' ? 10 : sp.kind === 'house' ? 2 : Math.floor(3 + rand() * 4);
    for (let i = 0; i < winCount; i++) {
      const wMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: i % 3 === 0 ? 0xffd690 : 0xf0a254,
          transparent: true,
          opacity: 0.92,
          fog: false,
        })
      );
      const wMesh = new THREE.Mesh(winGeo, wMat);
      const wy = sp.h * (0.18 + rand() * 0.6);
      const wx = (rand() - 0.5) * sp.w * 0.62;
      wMesh.position.set(wx, wy, sp.w * 0.44 + 0.42);
      wMesh.scale.setScalar(sp.kind === 'house' ? 0.65 : 0.9 + rand() * 0.72);
      sg.add(wMesh);
      flickeringWindows.push({
        mesh: wMesh,
        phase: rand() * Math.PI * 2,
        baseOp: 0.68 + rand() * 0.32,
      });

      if (i % 2 === 0) {
        const wg = new THREE.Sprite(
          trackMat(
            new THREE.SpriteMaterial({
              map: textures.glowSprite,
              color: 0xf4ae5c,
              transparent: true,
              opacity: 0.44,
              depthWrite: false,
              fog: false,
              blending: THREE.AdditiveBlending,
            })
          )
        );
        wg.position.set(wx, wy, sp.w * 0.45 + 0.85);
        wg.scale.setScalar(sp.kind === 'house' ? 4.4 : 7.0 + rand() * 3.8);
        sg.add(wg);
      }
    }

    group.add(sg);
  });

  // Hanging gossamer silk bridge-cables connecting upper spires across the skyline
  const cableMat = trackMat(
    new THREE.LineBasicMaterial({ color: 0xaab6ce, transparent: true, opacity: 0.24, fog: false })
  );
  const cablePairs: [number, number, number, number][] = [
    [-27, 25, -16, 33],
    [-16, 34, -0.5, 44],
    [-0.5, 44, 14.5, 31],
    [14.5, 31, 26, 25],
  ];
  cablePairs.forEach(([x1, y1, x2, y2]) => {
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x1, y1, cityZ - 3),
      new THREE.Vector3((x1 + x2) / 2, Math.min(y1, y2) - 5.5, cityZ - 2),
      new THREE.Vector3(x2, y2, cityZ - 3)
    );
    const cg = trackGeo(new THREE.BufferGeometry().setFromPoints(curve.getPoints(16)));
    group.add(new THREE.Line(cg, cableMat));
  });

  // Warm dusk-amber & deep-rose atmospheric glow halos crowning Aldea de la Ceniza
  const cityHalo1 = new THREE.Sprite(
    trackMat(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: 0xe69856,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
        fog: false,
        blending: THREE.AdditiveBlending,
      })
    )
  );
  cityHalo1.position.set(0, baseY + 20, cityZ - 14);
  cityHalo1.scale.set(128, 72, 1);
  group.add(cityHalo1);

  const cityHalo2 = new THREE.Sprite(
    trackMat(
      new THREE.SpriteMaterial({
        map: textures.glowSprite,
        color: 0x9c4252,
        transparent: true,
        opacity: 0.2,
        depthWrite: false,
        fog: false,
        blending: THREE.AdditiveBlending,
      })
    )
  );
  cityHalo2.position.set(0, baseY + 29, cityZ - 18);
  cityHalo2.scale.set(162, 84, 1);
  group.add(cityHalo2);

  // Subtle amber lantern bounce washing the pale ash dunes approaching the city
  const cityLight = new THREE.PointLight(0xf0a65a, 95, 165, 1.3);
  cityLight.position.set(0, baseY + 18, cityZ + 20);
  group.add(cityLight);

  const update = (time: number) => {
    for (const w of flickeringWindows) {
      const m = w.mesh.material as THREE.MeshBasicMaterial;
      m.opacity = w.baseOp * (0.72 + Math.sin(time * 2.2 + w.phase) * 0.28);
    }
    for (const l of swayingLanterns) {
      l.sprite.position.x = l.baseX + Math.sin(time * 1.15 + l.phase) * 0.42;
      l.sprite.material.opacity = 0.65 + Math.sin(time * 2.8 + l.phase) * 0.16;
    }
    for (const s of smokePuffs) {
      const cycle = ((time * s.speed * 0.22 + s.phase * 0.17) % 1);
      s.sprite.position.y = s.baseY + cycle * 9.5;
      s.sprite.position.x += Math.sin(time * 0.9 + s.phase) * 0.008;
      s.sprite.scale.setScalar(2.0 + cycle * 3.8);
      s.sprite.material.opacity = Math.sin(cycle * Math.PI) * 0.22;
    }
    cityHalo1.material.opacity = 0.28 + Math.sin(time * 0.65) * 0.04;
  };

  return {
    group,
    update,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

export interface FalseStarsBuild {
  group: THREE.Group;
  update: (time: number) => void;
  dispose: () => void;
}

/**
 * Overhead false stars matching the game lore: luminous specks & several larger
 * eye-shaped stars suspended on delicate gossamer silk threads descending from the void.
 */
export function buildFalseStars(textures: IntroTextureSet): FalseStarsBuild {
  const group = new THREE.Group();
  const rand = seededRand(1312);
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  // Distant field of shimmering points
  const starCount = 260;
  const positions = new Float32Array(starCount * 3);
  const colors = new Float32Array(starCount * 3);
  const palette = [
    new THREE.Color(0xefe7d6),
    new THREE.Color(0xd2e1ea),
    new THREE.Color(0xe8cba2),
    new THREE.Color(0xd99a94),
  ];

  for (let i = 0; i < starCount; i++) {
    const theta = (rand() - 0.5) * Math.PI * 1.15;
    const phi = 0.06 + rand() * 0.58;
    const dist = 120 + rand() * 50;
    positions[i * 3] = Math.sin(theta) * dist;
    positions[i * 3 + 1] = Math.sin(phi) * dist + 14;
    positions[i * 3 + 2] = -Math.cos(theta) * dist - 10;

    const col = palette[i % palette.length];
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  const ptsGeo = new THREE.BufferGeometry();
  ptsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  ptsGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geos.push(ptsGeo);

  const ptsMat = new THREE.PointsMaterial({
    size: 1.85,
    map: textures.ashSprite,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  mats.push(ptsMat);
  group.add(new THREE.Points(ptsGeo, ptsMat));

  // Hanging eye-shaped false stars spanning the FULL 360 sky dome (visible behind the hero
  // during the front close-up AND above Aldea de la Ceniza during the reveal!)
  interface HangingEye {
    sprite: THREE.Sprite;
    pupil: THREE.Sprite;
    thread: THREE.Line;
    baseX: number;
    baseY: number;
    baseZ: number;
    baseScale: number;
    phase: number;
  }
  const eyes: HangingEye[] = [];
  const threadMat = new THREE.LineBasicMaterial({
    color: 0xece5d8,
    transparent: true,
    opacity: 0.30,
    fog: false,
  });
  mats.push(threadMat);

  // Curated hero positions guaranteeing unforgettable lore presence from BOTH camera directions!
  const heroStarSpots: { x: number; y: number; z: number; scale: number }[] = [
    // Forward sky above Aldea de la Ceniza (-Z)
    { x: -38, y: 27, z: -72, scale: 6.2 },
    { x: -24, y: 34, z: -64, scale: 7.4 },
    { x: -12, y: 24, z: -56, scale: 5.8 },
    { x: -2, y: 38, z: -78, scale: 8.8 },
    { x: 10, y: 28, z: -60, scale: 6.4 },
    { x: 22, y: 35, z: -70, scale: 7.6 },
    { x: 36, y: 26, z: -66, scale: 6.0 },
    { x: -46, y: 42, z: -86, scale: 7.2 },
    { x: 44, y: 40, z: -84, scale: 7.0 },
    { x: 3, y: 22, z: -48, scale: 5.4 },
    // Rear sky framed right BEHIND the hooded traveler during the front close-up (+Z)!
    { x: -16, y: 18, z: 36, scale: 6.0 },
    { x: -6, y: 23, z: 42, scale: 7.2 },
    { x: 4, y: 16, z: 34, scale: 5.6 },
    { x: 12, y: 24, z: 44, scale: 6.8 },
    { x: 22, y: 19, z: 38, scale: 6.2 },
    { x: -24, y: 22, z: 40, scale: 6.6 },
    { x: 0, y: 29, z: 48, scale: 8.2 },
    { x: -11, y: 14, z: 30, scale: 4.9 },
  ];

  // Dark pupil sprite overlaid inside eye-star to gently track the traveler
  const pupilCanvas = document.createElement('canvas');
  pupilCanvas.width = 64;
  pupilCanvas.height = 64;
  const pCtx = pupilCanvas.getContext('2d')!;
  pCtx.fillStyle = '#07080e';
  pCtx.beginPath();
  pCtx.arc(32, 32, 22, 0, Math.PI * 2);
  pCtx.fill();
  pCtx.fillStyle = 'rgba(232,140,118,0.45)';
  pCtx.beginPath();
  pCtx.arc(26, 26, 5, 0, Math.PI * 2);
  pCtx.fill();
  const pupilTex = new THREE.CanvasTexture(pupilCanvas);
  pupilTex.colorSpace = THREE.SRGBColorSpace;
  const pupilMatShared = new THREE.SpriteMaterial({
    map: pupilTex,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    fog: false,
  });
  mats.push(pupilMatShared);

  heroStarSpots.forEach((spot, i) => {
    const eMat = new THREE.SpriteMaterial({
      map: textures.eyeStarSprite,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
    });
    mats.push(eMat);
    const sprite = new THREE.Sprite(eMat);
    sprite.position.set(spot.x, spot.y, spot.z);
    sprite.scale.set(spot.scale * 1.15, spot.scale * 0.95, 1);
    group.add(sprite);

    const pupil = new THREE.Sprite(pupilMatShared);
    pupil.position.set(spot.x, spot.y, spot.z + (spot.z < 0 ? 0.35 : -0.35));
    pupil.scale.setScalar(spot.scale * 0.24);
    group.add(pupil);

    // Clearly visible gossamer silk thread stretching up into the dark sewn ceiling void
    const tGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(spot.x, 96, spot.z),
      new THREE.Vector3(spot.x, spot.y + spot.scale * 0.16, spot.z),
    ]);
    geos.push(tGeo);
    const thread = new THREE.Line(tGeo, threadMat);
    group.add(thread);

    eyes.push({
      sprite,
      pupil,
      thread,
      baseX: spot.x,
      baseY: spot.y,
      baseZ: spot.z,
      baseScale: spot.scale,
      phase: i * 1.13 + rand() * 1.2,
    });
  });

  const update = (time: number) => {
    for (const e of eyes) {
      const sway = Math.sin(time * 0.52 + e.phase) * 1.15;
      const sx = e.baseX + sway;
      e.sprite.position.x = sx;

      // Occasional uncanny eye blink (eyelid pinches flat then reopens)
      const blinkWave = Math.sin(time * 0.72 + e.phase * 2.15);
      const isBlink = blinkWave > 0.92;
      e.sprite.scale.y = isBlink ? e.baseScale * 0.09 : e.baseScale * 0.95;

      // Subtle living pupil drift looking gently toward the center crest
      const gazeX = Math.sin(time * 0.42 + e.phase) * e.baseScale * 0.075;
      e.pupil.position.x = sx + gazeX;
      e.pupil.position.y = e.baseY - e.baseScale * 0.025;
      e.pupil.visible = !isBlink;

      const tPos = e.thread.geometry.attributes.position as THREE.BufferAttribute;
      tPos.setXYZ(1, sx, e.baseY + e.baseScale * 0.16, e.baseZ);
      tPos.needsUpdate = true;
    }
  };

  return {
    group,
    update,
    dispose: () => {
      pupilTex.dispose();
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

export interface AshFieldBuild {
  points: THREE.Points;
  update: (dt: number, windStrength: number, centerZ: number) => void;
  dispose: () => void;
}

export function buildAshParticles(textures: IntroTextureSet): AshFieldBuild {
  const count = 320;
  const rand = seededRand(5505);
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rand() - 0.5) * 65;
    positions[i * 3 + 1] = rand() * 20;
    positions[i * 3 + 2] = (rand() - 0.5) * 65;
    speeds[i] = 0.65 + rand() * 1.35;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.34,
    map: textures.ashSprite,
    color: 0xd9d2c5,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;

  const update = (dt: number, windStrength: number, centerZ: number) => {
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const windSpeed = 3.2 + windStrength * 7.5;
    for (let i = 0; i < count; i++) {
      let x = pos.getX(i) + windSpeed * speeds[i] * dt;
      let y = pos.getY(i) - (0.6 + speeds[i] * 0.45) * dt;
      let z = pos.getZ(i) + 1.1 * speeds[i] * dt;

      if (x > 34) x = -34;
      if (y < -2) y = 18;
      if (z > centerZ + 28) z = centerZ - 36;
      if (z < centerZ - 36) z = centerZ + 28;

      pos.setXYZ(i, x, y, z);
    }
    pos.needsUpdate = true;
  };

  return {
    points,
    update,
    dispose: () => {
      geo.dispose();
      mat.dispose();
    },
  };
}
