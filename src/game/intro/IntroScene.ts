import gsap from 'gsap';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  buildAshParticles,
  buildBlackDesertDunes,
  buildFalseStars,
  buildHoodedTraveler,
  buildRuinedCity,
  duneHeightAt,
  travelerPathX,
} from './models';
import { createIntroTextures } from './textures';

export interface IntroCaptionState {
  id: string;
  text: string;
  subtitle?: string;
  isTitle?: boolean;
}

export interface IntroSceneCallbacks {
  onCaptionChange: (caption: IntroCaptionState | null) => void;
  onFadeChange: (fadeAlpha: number) => void;
  onFootstep: () => void;
  onWindGust: (peak?: number) => void;
  onComplete: () => void;
}

interface ActiveFootprint {
  mesh: THREE.Mesh;
  age: number;
  maxAge: number;
}

interface AshPuff {
  sprite: THREE.Sprite;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
}

// Reusable math objects allocated once outside the loop (zero per-frame GC)
const _camPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _forward = new THREE.Vector3();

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

export class IntroScene {
  private container: HTMLElement;
  private callbacks: IntroSceneCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private resizeObserver: ResizeObserver;

  private textures: ReturnType<typeof createIntroTextures>;
  private dunes: ReturnType<typeof buildBlackDesertDunes>;
  private traveler: ReturnType<typeof buildHoodedTraveler>;
  private city: ReturnType<typeof buildRuinedCity>;
  private falseStars: ReturnType<typeof buildFalseStars>;
  private ashField: ReturnType<typeof buildAshParticles>;

  private footprints: ActiveFootprint[] = [];
  private footprintGeo: THREE.PlaneGeometry;
  private footprintGroup = new THREE.Group();

  private puffs: AshPuff[] = [];
  private puffGroup = new THREE.Group();

  private timeline: gsap.core.Timeline;
  private animState = {
    travelerZ: 18.0,
    walkSpeed: 0.9,
    windStrength: 0.45,
    // Relative camera offsets from traveler's position
    camOffX: -9.5,
    camOffY: 3.1,
    camOffZ: 11.2,
    lookOffX: 0.0,
    lookOffY: 2.2,
    lookOffZ: -10.0,
    fov: 46,
    fadeAlpha: 1.0,
    // Optional override blend to point directly at distant city skyline / sky
    cityLookBlend: 0.0,
    skyLookLift: 0.0,
  };

  private frameId = 0;
  private disposed = false;
  private lastTs = 0;
  private elapsed = 0;
  private walkPhase = 0;
  private prevStepSign = 1;
  private footSide: -1 | 1 = -1;
  private finishing = false;

  constructor(container: HTMLElement, callbacks: IntroSceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    const width = Math.max(320, container.clientWidth || window.innerWidth);
    const height = Math.max(240, container.clientHeight || window.innerHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0c0e19);
    this.scene.fog = new THREE.FogExp2(0x181a2b, 0.0072);

    this.camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 320);

    // Zero-dependency procedural studio environment reflections for brushed steel sword & gold trim
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRT.texture;

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createIntroTextures(maxAniso);

    // Atmospheric sky dome enclosing the scene with warm dusk horizon band behind the city
    const skyGeo = new THREE.SphereGeometry(210, 24, 18);
    const skyMat = new THREE.MeshBasicMaterial({
      map: this.textures.skyBackdrop,
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
    });
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    skyDome.userData.disposable = true;
    this.scene.add(skyDome);

    // Balanced warm/cool cinematic lighting rig (<= 1 shadow caster)
    const hemi = new THREE.HemisphereLight(0x9cb4d8, 0x524548, 1.38);
    this.scene.add(hemi);

    // Crisp moonlight key carving wind ripples across pale ash dunes & gleaming off serrated blade
    const moonKey = new THREE.DirectionalLight(0xd4e2f2, 2.25);
    moonKey.position.set(-24, 34, 20);
    moonKey.castShadow = !this.isSoftwareGl;
    moonKey.shadow.mapSize.set(1024, 1024);
    moonKey.shadow.camera.near = 2;
    moonKey.shadow.camera.far = 95;
    moonKey.shadow.camera.left = -28;
    moonKey.shadow.camera.right = 28;
    moonKey.shadow.camera.top = 28;
    moonKey.shadow.camera.bottom = -28;
    moonKey.shadow.bias = -0.0005;
    moonKey.shadow.normalBias = 0.02;
    this.scene.add(moonKey);

    // Warm distant amber rim-light emanating from Aldea de la Ceniza across dunes & city battlements
    const cityRim = new THREE.DirectionalLight(0xf2ad60, 1.75);
    cityRim.position.set(2, 12, -75);
    this.scene.add(cityRim);

    // Subtle crimson accent fill behind traveler so hood silhouette pops against ash dunes
    const crimsonFill = new THREE.PointLight(0xc83a48, 4.4, 12, 1.6);
    crimsonFill.position.set(0, 3.2, 19);
    crimsonFill.name = 'travelerRim';
    this.scene.add(crimsonFill);

    // Soft warm amber bounce right in front of the hooded face simulating distant city hearth light
    const faceFill = new THREE.PointLight(0xf4b266, 3.6, 8, 1.5);
    faceFill.position.set(0, 2.5, 16);
    faceFill.name = 'travelerFaceFill';
    this.scene.add(faceFill);

    // World components
    this.dunes = buildBlackDesertDunes(this.textures);
    this.scene.add(this.dunes.group);

    this.city = buildRuinedCity(this.textures);
    this.scene.add(this.city.group);

    this.falseStars = buildFalseStars(this.textures);
    this.scene.add(this.falseStars.group);

    this.traveler = buildHoodedTraveler(this.textures);
    this.scene.add(this.traveler.group);

    this.ashField = buildAshParticles(this.textures);
    this.scene.add(this.ashField.points);

    this.footprintGeo = new THREE.PlaneGeometry(0.46, 0.92);
    this.footprintGeo.rotateX(-Math.PI / 2);
    this.scene.add(this.footprintGroup);
    this.scene.add(this.puffGroup);

    // Seed a handful of trailing footprints behind the starting position so the journey already feels ancient
    for (let z = 25.5; z >= 18.6; z -= 1.08) {
      this.spawnFootprint(z, (Math.round(z) % 2 === 0 ? 1 : -1) as 1 | -1, (z - 18) * 0.45);
    }

    // Update initial placement before pre-compiling shaders
    this.updateTravelerPlacement(0);
    this.updateCamera();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.timeline = this.buildTimeline();

    this.lastTs = performance.now();
    this.scheduleNextFrame();
  }

  private buildTimeline(): gsap.core.Timeline {
    const s = this.animState;
    const tl = gsap.timeline({
      onComplete: () => {
        if (!this.finishing) {
          this.finishing = true;
          this.callbacks.onComplete();
        }
      },
    });

    // ACT 1 (0.0s -> 3.6s): Wide sweeping shot across pale ash dunes & hanging blinking eye-stars!
    tl.to(s, { fadeAlpha: 0.0, duration: 1.35, ease: 'power2.out' }, 0);
    tl.call(() => {
      this.callbacks.onCaptionChange({
        id: 'act1',
        text: 'Bajo estrellas falsas que parpadean cosidas al vacío…',
      });
    }, [], 0.75);

    tl.to(
      s,
      {
        travelerZ: 12.2,
        camOffX: -5.4,
        camOffY: 2.75,
        camOffZ: 7.4,
        lookOffY: 2.2,
        skyLookLift: 3.1,
        duration: 3.6,
        ease: 'sine.inOut',
      },
      0
    );

    // ACT 2 (3.6s -> 7.6s): Close tracking shot behind the hooded traveler & serrated greatsword!
    tl.call(() => {
      this.callbacks.onCaptionChange({
        id: 'act2',
        text: '…un caminante carga un hierro dentado.',
      });
    }, [], 3.7);

    tl.to(
      s,
      {
        travelerZ: 3.0,
        camOffX: 2.25,
        camOffY: 2.35,
        camOffZ: 4.55,
        lookOffX: 0.12,
        lookOffY: 1.85,
        lookOffZ: -1.8,
        skyLookLift: 0.4,
        fov: 44,
        windStrength: 0.72,
        duration: 4.0,
        ease: 'power1.inOut',
      },
      3.6
    );

    // Slow gently onto the high overlook crest
    tl.to(
      s,
      {
        travelerZ: -4.2,
        walkSpeed: 0.0,
        duration: 1.6,
        ease: 'power2.out',
      },
      7.6
    );
    tl.call(() => this.callbacks.onCaptionChange(null), [], 7.3);

    // ACT 3 (7.6s -> 12.2s): Wide flank orbit around to an INTIMATE FRONT CLOSE-UP of the
    // shadowed hooded face watching the city against giant hanging false-star eyes!
    tl.to(
      s,
      {
        camOffX: 3.1,
        camOffY: 2.45,
        camOffZ: 0.85,
        lookOffX: 0.0,
        lookOffY: 2.15,
        lookOffZ: 0.1,
        skyLookLift: 0.0,
        cityLookBlend: 0.0,
        fov: 41,
        windStrength: 0.86,
        duration: 1.05,
        ease: 'power1.in',
      },
      7.6
    );
    tl.to(
      s,
      {
        camOffX: 0.85,
        camOffY: 2.32,
        camOffZ: -2.45, // positioned cleanly IN FRONT looking back at his hooded face!
        lookOffX: 0.0,
        lookOffY: 2.22,
        lookOffZ: 0.35,
        fov: 38,
        windStrength: 0.92,
        duration: 1.15,
        ease: 'power2.out',
      },
      8.65
    );

    // Subtle slow push-in toward the glowing eyes reflecting amber city light inside the crimson hood
    tl.to(
      s,
      {
        camOffX: 0.42,
        camOffY: 2.38,
        camOffZ: -1.85,
        lookOffY: 2.28,
        duration: 2.4,
        ease: 'sine.inOut',
      },
      9.8
    );

    tl.call(() => {
      this.callbacks.onCaptionChange({
        id: 'act3_face',
        text: 'Al fin… las luces aún respiran.',
      });
    }, [], 9.2);

    tl.call(() => this.callbacks.onCaptionChange(null), [], 11.95);

    // ACT 4 (12.2s -> 16.0s): Majestic wide flank arc back over his shoulder unveiling
    // the multi-tiered gothic Aldea de la Ceniza beneath the blinking false stars!
    tl.call(() => {
      this.callbacks.onWindGust(0.32);
    }, [], 12.2);

    tl.to(
      s,
      {
        camOffX: 3.45,
        camOffY: 3.45,
        camOffZ: 2.1,
        lookOffX: 0.0,
        lookOffY: 2.55,
        cityLookBlend: 0.35,
        fov: 46,
        windStrength: 1.15,
        duration: 1.1,
        ease: 'sine.in',
      },
      12.2
    );

    tl.to(
      s,
      {
        camOffX: -1.35,
        camOffY: 4.35,
        camOffZ: 6.4,
        lookOffX: 0.0,
        lookOffY: 2.8,
        cityLookBlend: 0.88,
        fov: 52,
        windStrength: 1.28,
        duration: 1.5,
        ease: 'power2.out',
      },
      13.3
    );

    tl.call(() => {
      this.callbacks.onCaptionChange({
        id: 'act4_city',
        text: 'Aldea de la Ceniza',
        subtitle: 'El último refugio bajo el cielo cosido',
        isTitle: true,
      });
    }, [], 13.15);

    tl.to(
      s,
      {
        camOffX: 0.45,
        camOffY: 4.05,
        camOffZ: 5.5,
        duration: 1.2,
        ease: 'sine.inOut',
      },
      14.8
    );

    // ACT 5 (16.0s -> 19.0s): Walks forward down the pale ash slope toward the city -> fades into game!
    tl.call(() => {
      this.callbacks.onCaptionChange(null);
    }, [], 15.85);

    tl.to(
      s,
      {
        walkSpeed: 0.94,
        travelerZ: -12.6,
        camOffX: 0.25,
        camOffY: 2.95,
        camOffZ: 5.1,
        windStrength: 0.88,
        fov: 48,
        duration: 3.1,
        ease: 'power1.in',
      },
      16.0
    );

    tl.to(
      s,
      {
        fadeAlpha: 1.0,
        duration: 1.2,
        ease: 'power2.in',
      },
      17.85
    );

    return tl;
  }

  public skip(): void {
    if (this.finishing || this.disposed) return;
    this.finishing = true;
    this.timeline.pause();
    this.callbacks.onCaptionChange(null);
    gsap.to(this.animState, {
      fadeAlpha: 1.0,
      duration: 0.36,
      ease: 'power2.out',
      onComplete: () => {
        if (!this.disposed) this.callbacks.onComplete();
      },
    });
  }

  private spawnFootprint(z: number, side: -1 | 1, initialAge = 0): void {
    const cx = travelerPathX(z);
    const fx = cx + side * 0.26;
    const fy = duneHeightAt(fx, z) + 0.035;

    const mat = new THREE.MeshBasicMaterial({
      map: this.textures.footprintSprite,
      transparent: true,
      opacity: Math.max(0, 0.72 * (1 - initialAge / 14)),
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const mesh = new THREE.Mesh(this.footprintGeo, mat);
    mesh.position.set(fx, fy, z);

    // Orient footprint flush with the dune slope tangent
    const hFront = duneHeightAt(fx, z - 0.3);
    const hRight = duneHeightAt(fx + 0.3, z);
    const pitch = Math.atan2(hFront - fy, 0.3);
    const roll = Math.atan2(hRight - fy, 0.3);
    mesh.rotation.set(pitch, 0, -roll);

    this.footprintGroup.add(mesh);
    this.footprints.push({ mesh, age: initialAge, maxAge: 15 });

    // Cap active footprint decals for clean performance
    if (this.footprints.length > 26) {
      const oldest = this.footprints.shift();
      if (oldest) {
        this.footprintGroup.remove(oldest.mesh);
        (oldest.mesh.material as THREE.Material).dispose();
      }
    }
  }

  private spawnAshPuff(x: number, y: number, z: number): void {
    const mat = new THREE.SpriteMaterial({
      map: this.textures.ashSprite,
      color: 0x3b3d48,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(x, y + 0.14, z);
    sprite.scale.setScalar(0.38);
    this.puffGroup.add(sprite);

    this.puffs.push({
      sprite,
      vx: 0.85 + Math.random() * 1.1,
      vy: 0.32 + Math.random() * 0.42,
      vz: 0.4 + Math.random() * 0.6,
      age: 0,
      maxAge: 1.15,
    });
  }

  private updateTravelerPlacement(dt: number): void {
    const z = this.animState.travelerZ;
    const x = travelerPathX(z);
    const y = duneHeightAt(x, z);

    // Face smoothly forward along the dune spine toward the city
    const nextZ = z - 0.5;
    const nextX = travelerPathX(nextZ);
    const yaw = Math.atan2(-(nextX - x), -(nextZ - z));

    this.traveler.group.position.set(x, y - 0.04, z);
    this.traveler.group.rotation.y = yaw;

    // Gentle pitch matching slope crest climb / descent
    const nextY = duneHeightAt(nextX, nextZ);
    const slope = Math.atan2(nextY - y, 0.5);
    this.traveler.group.rotation.x = THREE.MathUtils.clamp(slope * 0.32, -0.18, 0.18);

    // Advance stride phase & trigger footprints + ash puffs + crunching SFX!
    const prevWalk = this.walkPhase;
    this.walkPhase += dt * 4.4 * this.animState.walkSpeed;
    const sinNow = Math.sin(this.walkPhase);
    const signNow = sinNow >= 0 ? 1 : -1;

    if (this.animState.walkSpeed > 0.25 && dt > 0 && prevWalk !== this.walkPhase && signNow !== this.prevStepSign) {
      this.footSide = this.footSide === 1 ? -1 : 1;
      const fx = x + this.footSide * 0.26;
      const fy = duneHeightAt(fx, z + 0.12);
      this.spawnFootprint(z + 0.12, this.footSide, 0);
      this.spawnAshPuff(fx, fy, z + 0.15);
      this.callbacks.onFootstep();
    }
    this.prevStepSign = signNow;

    this.traveler.update(this.elapsed, this.walkPhase, this.animState.walkSpeed, this.animState.windStrength);

    // Move crimson rim light & amber face bounce light smoothly with the traveler
    const rim = this.scene.getObjectByName('travelerRim') as THREE.PointLight | undefined;
    if (rim) {
      rim.position.set(x + 0.8, y + 3.1, z + 1.6);
    }
    const faceFill = this.scene.getObjectByName('travelerFaceFill') as THREE.PointLight | undefined;
    if (faceFill) {
      faceFill.position.set(x + 0.25, y + 2.55, z - 2.1);
    }
  }

  private updateCamera(): void {
    const s = this.animState;
    const tx = this.traveler.group.position.x;
    const ty = this.traveler.group.position.y;
    const tz = this.traveler.group.position.z;

    // Gentle organic handheld breathing sway
    const swayX = Math.sin(this.elapsed * 0.65) * 0.12;
    const swayY = Math.cos(this.elapsed * 0.48) * 0.08;

    _camPos.set(tx + s.camOffX + swayX, ty + s.camOffY + swayY, tz + s.camOffZ);
    // Guarantee camera never clips below the black desert dunes!
    const minGroundY = duneHeightAt(_camPos.x, _camPos.z) + 1.25;
    if (_camPos.y < minGroundY) _camPos.y = minGroundY;

    this.camera.position.copy(_camPos);

    // Blend focus between traveler/blade and distant glowing city skyline
    _lookTarget.set(tx + s.lookOffX, ty + s.lookOffY + s.skyLookLift, tz + s.lookOffZ);
    _forward.set(0, 7.5, -94);
    _lookTarget.lerp(_forward, s.cityLookBlend);

    this.camera.lookAt(_lookTarget);
    if (Math.abs(this.camera.fov - s.fov) > 0.05) {
      this.camera.fov = s.fov;
      this.camera.updateProjectionMatrix();
    }
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(320, this.container.clientWidth || window.innerWidth);
    const height = Math.max(240, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
    this.lastTs = now;
    this.elapsed += dt;

    this.updateTravelerPlacement(dt);
    this.city.update(this.elapsed);
    this.falseStars.update(this.elapsed);
    this.ashField.update(dt, this.animState.windStrength, this.animState.travelerZ);

    // Gently weather & fade footprints under blowing black ash
    for (let i = this.footprints.length - 1; i >= 0; i--) {
      const fp = this.footprints[i];
      fp.age += dt;
      const life = fp.age / fp.maxAge;
      if (life >= 1) {
        this.footprintGroup.remove(fp.mesh);
        (fp.mesh.material as THREE.Material).dispose();
        this.footprints.splice(i, 1);
      } else {
        (fp.mesh.material as THREE.MeshBasicMaterial).opacity = 0.72 * (1 - life);
      }
    }

    // Expand & disperse kicked-up ash puffs
    for (let i = this.puffs.length - 1; i >= 0; i--) {
      const pf = this.puffs[i];
      pf.age += dt;
      if (pf.age >= pf.maxAge) {
        this.puffGroup.remove(pf.sprite);
        pf.sprite.material.dispose();
        this.puffs.splice(i, 1);
      } else {
        const t = pf.age / pf.maxAge;
        pf.sprite.position.x += pf.vx * dt;
        pf.sprite.position.y += pf.vy * dt;
        pf.sprite.position.z += pf.vz * dt;
        pf.sprite.scale.setScalar(0.38 + t * 1.15);
        pf.sprite.material.opacity = 0.45 * (1 - t);
      }
    }

    this.updateCamera();
    this.callbacks.onFadeChange(this.animState.fadeAlpha);
    this.renderer.render(this.scene, this.camera);

    this.scheduleNextFrame();
  };

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.timeline.kill();
    gsap.killTweensOf(this.animState);
    this.resizeObserver.disconnect();

    this.footprints.forEach((fp) => {
      (fp.mesh.material as THREE.Material).dispose();
    });
    this.footprintGeo.dispose();

    this.puffs.forEach((pf) => {
      pf.sprite.material.dispose();
    });

    this.scene.traverse((obj) => {
      if (obj.userData.disposable && obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });

    this.dunes.dispose();
    this.traveler.dispose();
    this.city.dispose();
    this.falseStars.dispose();
    this.ashField.dispose();
    this.textures.dispose();
    this.envRT.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
