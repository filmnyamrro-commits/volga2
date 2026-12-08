import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export interface RocketInstanceHandles {
  group: THREE.Group;
  bodyGroup: THREE.Group;
  flameOuter: THREE.Mesh;
  flameInner: THREE.Mesh;
  flameLight: THREE.PointLight | null;
  dispose: () => void;
}

let cachedSoftwareGl: boolean | null = null;

export function detectSoftwareWebGL(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') {
    cachedSoftwareGl = true;
    return true;
  }
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

export function isWebGLAvailable(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) return false;
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

interface HullTextureBundle {
  albedoMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

let sharedTextureBundle: HullTextureBundle | null = null;

function getHullTextures(maxAnisotropy = 4): HullTextureBundle {
  if (sharedTextureBundle) return sharedTextureBundle;

  const size = 256;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const actx = albedoCanvas.getContext('2d')!;

  actx.fillStyle = '#e2e8f0';
  actx.fillRect(0, 0, size, size);

  // Aerospace fuselage panel seams & brushed grain
  for (let y = 0; y < size; y += 32) {
    actx.fillStyle = y % 64 === 0 ? 'rgba(15, 23, 42, 0.14)' : 'rgba(15, 23, 42, 0.07)';
    actx.fillRect(0, y, size, 2);
  }
  for (let x = 0; x < size; x += 64) {
    actx.fillStyle = 'rgba(15, 23, 42, 0.1)';
    actx.fillRect(x, 0, 2, size);
  }
  // Subtle micro-rivets along panel borders
  actx.fillStyle = 'rgba(51, 65, 85, 0.25)';
  for (let y = 6; y < size; y += 32) {
    for (let x = 8; x < size; x += 16) {
      actx.fillRect(x, y, 2, 2);
    }
  }

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rctx = roughCanvas.getContext('2d')!;
  rctx.fillStyle = '#555555';
  rctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 32) {
    rctx.fillStyle = y % 64 === 0 ? '#787878' : '#404040';
    rctx.fillRect(0, y, size, 30);
  }

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bctx = bumpCanvas.getContext('2d')!;
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#202020';
  for (let y = 0; y < size; y += 32) {
    bctx.fillRect(0, y, size, 2);
  }
  for (let x = 0; x < size; x += 64) {
    bctx.fillRect(x, 0, 2, size);
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.colorSpace = THREE.NoColorSpace;
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;

  sharedTextureBundle = { albedoMap, roughnessMap, bumpMap };
  return sharedTextureBundle;
}

function createAerodynamicHullLathe(
  radius: number,
  bodyHeight: number,
  noseHeight: number,
  segments = 32
): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  pts.push(new THREE.Vector2(0, 0));
  pts.push(new THREE.Vector2(radius * 0.88, 0));
  pts.push(new THREE.Vector2(radius, 0.08));
  pts.push(new THREE.Vector2(radius, bodyHeight));

  const noseSteps = 12;
  for (let i = 1; i <= noseSteps; i++) {
    const t = i / noseSteps;
    // Smooth tangent-ogive aerospace nose profile
    const r = radius * Math.pow(1 - t, 0.62);
    const y = bodyHeight + noseHeight * Math.sin((t * Math.PI) / 2);
    pts.push(new THREE.Vector2(Math.max(0.002, r), y));
  }
  pts.push(new THREE.Vector2(0, bodyHeight + noseHeight + 0.01));
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.computeVertexNormals();
  return geo;
}

function createEngineBellLathe(
  throatRadius: number,
  exitRadius: number,
  height: number,
  segments = 24
): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(throatRadius * 0.6, height),
    new THREE.Vector2(throatRadius, height * 0.72),
    new THREE.Vector2(exitRadius * 0.85, height * 0.3),
    new THREE.Vector2(exitRadius, 0),
    new THREE.Vector2(exitRadius * 0.88, 0),
    new THREE.Vector2(throatRadius * 0.5, height * 0.72),
  ];
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.computeVertexNormals();
  return geo;
}

function createSweptFinGeometry(
  rootChord: number,
  tipChord: number,
  span: number,
  sweep: number,
  thickness: number
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(span, -sweep);
  shape.lineTo(span, -sweep + tipChord);
  shape.lineTo(0, rootChord);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    steps: 1,
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: thickness * 0.35,
    bevelSize: thickness * 0.35,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -thickness / 2);
  geo.computeVertexNormals();
  return geo;
}

export function buildRealisticRocket(
  variant: number,
  accentHex: string,
  options: { maxAnisotropy?: number; includeLight?: boolean } = {}
): RocketInstanceHandles {
  const safeVariant = ((variant % 6) + 6) % 6;
  const { maxAnisotropy = 4, includeLight = false } = options;
  const textures = getHullTextures(maxAnisotropy);

  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const disposables: Array<{ dispose: () => void }> = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  // Physically-Based Materials with calibrated roughness/metalness contrast
  const steelHullMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: safeVariant === 0 ? 0xdbe4ee : 0xf1f5f9,
      map: textures.albedoMap,
      roughnessMap: textures.roughnessMap,
      bumpMap: textures.bumpMap,
      bumpScale: 0.008,
      metalness: safeVariant === 0 ? 0.88 : 0.45,
      roughness: safeVariant === 0 ? 0.24 : 0.32,
      clearcoat: safeVariant === 0 ? 0.35 : 0.72,
      clearcoatRoughness: 0.16,
    })
  );

  const darkCarbonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      metalness: 0.3,
      roughness: 0.72,
      bumpMap: textures.bumpMap,
      bumpScale: 0.006,
    })
  );

  const accentPaintMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(accentHex),
      metalness: 0.35,
      roughness: 0.26,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    })
  );

  const titaniumNozzleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.92,
      roughness: 0.3,
    })
  );

  const cockpitGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.35,
      metalness: 0.15,
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      ior: 1.55,
    })
  );

  const throatGlowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfef08a,
    })
  );

  // Dimensions around center (y from -1.05 to +1.25)
  const baseRadius = safeVariant === 4 ? 0.34 : safeVariant === 3 ? 0.24 : 0.28;
  const bodyH = safeVariant === 1 ? 1.32 : 1.15;
  const noseH = safeVariant === 3 ? 0.78 : 0.62;

  // 1. Primary Fuselage + Ogive Nosecone
  const hullGeo = trackGeo(createAerodynamicHullLathe(baseRadius, bodyH, noseH, 32));
  const hullMesh = new THREE.Mesh(hullGeo, steelHullMat);
  hullMesh.position.y = -0.82;
  bodyGroup.add(hullMesh);

  // 2. Carbon Interstage / Heat-Shield Collar Rings
  const ringGeo = trackGeo(
    new THREE.CylinderGeometry(baseRadius * 1.015, baseRadius * 1.015, 0.09, 32)
  );
  const ringTop = new THREE.Mesh(ringGeo, darkCarbonMat);
  ringTop.position.y = -0.82 + bodyH - 0.04;
  bodyGroup.add(ringTop);

  // 3. Player Crew Accent Band
  const bandGeo = trackGeo(
    new THREE.CylinderGeometry(baseRadius * 1.02, baseRadius * 1.02, 0.22, 32)
  );
  const bandMesh = new THREE.Mesh(bandGeo, accentPaintMat);
  bandMesh.position.y = -0.18;
  bodyGroup.add(bandMesh);

  // 4. Recessed Sapphire Cockpit / Crew Viewport
  const visorGeo = trackGeo(new THREE.SphereGeometry(baseRadius * 0.42, 20, 16));
  const visorMesh = new THREE.Mesh(visorGeo, cockpitGlassMat);
  visorMesh.scale.set(1.15, 0.78, 0.45);
  visorMesh.position.set(0, 0.28, baseRadius * 0.85);
  bodyGroup.add(visorMesh);

  const visorFrameGeo = trackGeo(
    new THREE.TorusGeometry(baseRadius * 0.36, 0.025, 10, 24)
  );
  const visorFrame = new THREE.Mesh(visorFrameGeo, darkCarbonMat);
  visorFrame.scale.set(1.15, 0.82, 1);
  visorFrame.position.set(0, 0.28, baseRadius * 0.94);
  bodyGroup.add(visorFrame);

  // 5. Variant-Specific Secondary & Tertiary Aerospace Silhouette Parts
  if (safeVariant === 0) {
    // Starship Mk-I: Thermal black TPS belly plate + forward & aft aero flaps
    const tpsGeo = trackGeo(
      new THREE.CylinderGeometry(
        baseRadius * 1.01,
        baseRadius * 1.01,
        bodyH * 0.92,
        24,
        1,
        true,
        Math.PI * 0.68,
        Math.PI * 0.64
      )
    );
    const tpsMesh = new THREE.Mesh(tpsGeo, darkCarbonMat);
    tpsMesh.position.y = -0.82 + bodyH * 0.48;
    bodyGroup.add(tpsMesh);

    const aftFlapGeo = trackGeo(createSweptFinGeometry(0.42, 0.16, 0.26, 0.06, 0.03));
    const fwdFlapGeo = trackGeo(createSweptFinGeometry(0.24, 0.09, 0.16, 0.05, 0.025));

    [-1, 1].forEach((side) => {
      const aft = new THREE.Mesh(aftFlapGeo, darkCarbonMat);
      aft.position.set(side * (baseRadius * 0.92), -0.8, 0);
      if (side < 0) aft.scale.x = -1;
      bodyGroup.add(aft);

      const fwd = new THREE.Mesh(fwdFlapGeo, darkCarbonMat);
      fwd.position.set(side * (baseRadius * 0.74), 0.38, 0);
      if (side < 0) fwd.scale.x = -1;
      bodyGroup.add(fwd);
    });
  } else if (safeVariant === 1) {
    // Twin-Booster Falcon: 2 side strap-on boosters with nosecones + nozzles + interstage struts
    const boosterRadius = 0.125;
    const boosterGeo = trackGeo(createAerodynamicHullLathe(boosterRadius, 0.92, 0.28, 20));
    const strutGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.04, 0.05));
    const tipBandGeo = trackGeo(
      new THREE.CylinderGeometry(boosterRadius * 1.03, boosterRadius * 1.03, 0.08, 20)
    );
    const boosterBellGeo = trackGeo(createEngineBellLathe(0.05, 0.09, 0.14, 18));

    [-1, 1].forEach((side) => {
      const bx = side * (baseRadius + boosterRadius + 0.05);
      const booster = new THREE.Mesh(boosterGeo, steelHullMat);
      booster.position.set(bx, -0.82, 0);
      bodyGroup.add(booster);

      const bBand = new THREE.Mesh(tipBandGeo, accentPaintMat);
      bBand.position.set(bx, -0.82 + 0.84, 0);
      bodyGroup.add(bBand);

      const strutTop = new THREE.Mesh(strutGeo, darkCarbonMat);
      strutTop.position.set(side * (baseRadius + 0.04), -0.02, 0);
      bodyGroup.add(strutTop);

      const strutBot = new THREE.Mesh(strutGeo, darkCarbonMat);
      strutBot.position.set(side * (baseRadius + 0.04), -0.72, 0);
      bodyGroup.add(strutBot);

      const bBell = new THREE.Mesh(boosterBellGeo, titaniumNozzleMat);
      bBell.position.set(bx, -0.95, 0);
      bodyGroup.add(bBell);
    });
  } else if (safeVariant === 2) {
    // Delta Wing Shuttle: Broad swept wings + vertical tail dorsal fin + wingtip pods
    const deltaWingGeo = trackGeo(createSweptFinGeometry(0.78, 0.2, 0.44, 0.12, 0.036));
    [-1, 1].forEach((side) => {
      const wing = new THREE.Mesh(deltaWingGeo, accentPaintMat);
      wing.position.set(side * (baseRadius * 0.86), -0.82, -0.02);
      if (side < 0) wing.scale.x = -1;
      bodyGroup.add(wing);
    });
    const dorsalGeo = trackGeo(createSweptFinGeometry(0.55, 0.16, 0.28, 0.12, 0.03));
    const dorsal = new THREE.Mesh(dorsalGeo, darkCarbonMat);
    dorsal.rotation.y = Math.PI / 2;
    dorsal.position.set(0, -0.82, -baseRadius * 0.85);
    bodyGroup.add(dorsal);
  } else if (safeVariant === 3) {
    // Nova Sleek Interceptor: 4-fin X-wing arrangement + needle nose probe
    const xFinGeo = trackGeo(createSweptFinGeometry(0.56, 0.14, 0.34, 0.14, 0.026));
    [0.35, Math.PI - 0.35, Math.PI + 0.35, -0.35].forEach((ang) => {
      const finHolder = new THREE.Group();
      finHolder.rotation.y = ang;
      const fin = new THREE.Mesh(xFinGeo, darkCarbonMat);
      fin.position.set(baseRadius * 0.85, -0.8, 0);
      finHolder.add(fin);
      bodyGroup.add(finHolder);
    });
    const spikeGeo = trackGeo(new THREE.ConeGeometry(0.028, 0.24, 16));
    const spike = new THREE.Mesh(spikeGeo, titaniumNozzleMat);
    spike.position.y = -0.82 + bodyH + noseH + 0.1;
    bodyGroup.add(spike);
  } else if (safeVariant === 4) {
    // Orbital Heavy Explorer: Structural payload collar + 4 heavy stabilizing fins + side fuel tanks
    const collarGeo = trackGeo(
      new THREE.CylinderGeometry(baseRadius * 1.12, baseRadius * 1.05, 0.14, 24)
    );
    const collar = new THREE.Mesh(collarGeo, titaniumNozzleMat);
    collar.position.y = 0.28;
    bodyGroup.add(collar);

    const heavyFinGeo = trackGeo(createSweptFinGeometry(0.5, 0.24, 0.3, 0.04, 0.04));
    [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].forEach((ang) => {
      const holder = new THREE.Group();
      holder.rotation.y = ang;
      const fin = new THREE.Mesh(heavyFinGeo, accentPaintMat);
      fin.position.set(baseRadius * 0.88, -0.84, 0);
      holder.add(fin);
      bodyGroup.add(holder);
    });
  } else {
    // Deep-Space Voyager: Canard forward fins + aft swept fins + sensor ring
    const canardGeo = trackGeo(createSweptFinGeometry(0.24, 0.08, 0.2, 0.08, 0.025));
    const mainFinGeo = trackGeo(createSweptFinGeometry(0.52, 0.18, 0.36, 0.14, 0.032));
    [-1, 1].forEach((side) => {
      const canard = new THREE.Mesh(canardGeo, accentPaintMat);
      canard.position.set(side * (baseRadius * 0.85), 0.18, 0);
      if (side < 0) canard.scale.x = -1;
      bodyGroup.add(canard);

      const mainFin = new THREE.Mesh(mainFinGeo, darkCarbonMat);
      mainFin.position.set(side * (baseRadius * 0.9), -0.82, 0);
      if (side < 0) mainFin.scale.x = -1;
      bodyGroup.add(mainFin);
    });
    const dishRingGeo = trackGeo(new THREE.TorusGeometry(baseRadius * 1.08, 0.022, 10, 28));
    const dishRing = new THREE.Mesh(dishRingGeo, accentPaintMat);
    dishRing.rotation.x = Math.PI / 2;
    dishRing.position.y = -0.52;
    bodyGroup.add(dishRing);
  }

  // 6. Clustered Gimbaled Bell Engine Nozzles + Glowing Throat
  const nozzleCount = safeVariant === 4 ? 3 : safeVariant === 1 ? 1 : 2;
  const mainBellGeo = trackGeo(
    createEngineBellLathe(baseRadius * 0.28, baseRadius * 0.44, 0.22, 24)
  );
  if (nozzleCount === 1) {
    const bell = new THREE.Mesh(mainBellGeo, titaniumNozzleMat);
    bell.position.y = -1.03;
    bodyGroup.add(bell);
  } else {
    for (let i = 0; i < nozzleCount; i++) {
      const a = (i / nozzleCount) * Math.PI * 2;
      const bell = new THREE.Mesh(mainBellGeo, titaniumNozzleMat);
      bell.scale.setScalar(0.75);
      bell.position.set(Math.cos(a) * baseRadius * 0.38, -0.99, Math.sin(a) * baseRadius * 0.38);
      bodyGroup.add(bell);
    }
  }

  const throatGeo = trackGeo(new THREE.SphereGeometry(baseRadius * 0.34, 16, 12));
  const throatMesh = new THREE.Mesh(throatGeo, throatGlowMat);
  throatMesh.scale.set(1, 0.45, 1);
  throatMesh.position.y = -0.98;
  bodyGroup.add(throatMesh);

  // 7. Volumetric Multi-Core 3D Plasma Exhaust Plume
  const flameOuterGeo = trackGeo(new THREE.ConeGeometry(baseRadius * 0.62, 0.92, 24, 1, true));
  flameOuterGeo.translate(0, -0.46, 0);
  flameOuterGeo.rotateX(Math.PI); // tip points downward (-Y)
  const flameOuterMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: new THREE.Color(accentHex),
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const flameOuter = new THREE.Mesh(flameOuterGeo, flameOuterMat);
  flameOuter.position.y = -1.0;
  bodyGroup.add(flameOuter);

  const flameInnerGeo = trackGeo(new THREE.ConeGeometry(baseRadius * 0.34, 0.54, 20));
  flameInnerGeo.translate(0, -0.27, 0);
  flameInnerGeo.rotateX(Math.PI);
  const flameInnerMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  const flameInner = new THREE.Mesh(flameInnerGeo, flameInnerMat);
  flameInner.position.y = -1.0;
  bodyGroup.add(flameInner);

  let flameLight: THREE.PointLight | null = null;
  if (includeLight) {
    flameLight = new THREE.PointLight(new THREE.Color(accentHex), 1.4, 3.2, 2);
    flameLight.position.set(0, -1.25, 0.25);
    bodyGroup.add(flameLight);
  }

  return {
    group,
    bodyGroup,
    flameOuter,
    flameInner,
    flameLight,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}

// Single-context cached 3D PBR thumbnail generator (prevents exhausting browser WebGL contexts)
const thumbnailCache = new Map<string, string>();
let thumbQueue: Promise<void> = Promise.resolve();

export function requestRocketThumbnail(variant: number, color: string): Promise<string | null> {
  const safeVariant = ((variant % 6) + 6) % 6;
  const key = `${safeVariant}-${color.toLowerCase()}`;
  const existing = thumbnailCache.get(key);
  if (existing) return Promise.resolve(existing);

  if (!isWebGLAvailable()) return Promise.resolve(null);

  const job = thumbQueue.then(async () => {
    const again = thumbnailCache.get(key);
    if (again) return again;

    let renderer: THREE.WebGLRenderer | null = null;
    let pmrem: THREE.PMREMGenerator | null = null;
    let envTex: THREE.Texture | null = null;
    let rocket: RocketInstanceHandles | null = null;

    try {
      const width = 144;
      const height = 216;
      renderer = new THREE.WebGLRenderer({
        antialias: !detectSoftwareWebGL(),
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'default',
      });
      renderer.setSize(width, height, false);
      renderer.setPixelRatio(1);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.25;
      renderer.setClearColor(0x000000, 0);

      const scene = new THREE.Scene();
      pmrem = new THREE.PMREMGenerator(renderer);
      envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;

      const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 20);
      camera.position.set(0.95, 0.15, 4.15);
      camera.lookAt(0, -0.05, 0);

      const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.2);
      keyLight.position.set(3, 4, 4);
      scene.add(keyLight);

      const hemi = new THREE.HemisphereLight(0xbae6fd, 0x0f172a, 0.9);
      scene.add(hemi);

      const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.4);
      rimLight.position.set(-3, 2, -2);
      scene.add(rimLight);

      rocket = buildRealisticRocket(safeVariant, color, {
        maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
        includeLight: false,
      });
      rocket.flameOuter.visible = false;
      rocket.flameInner.visible = false;
      rocket.group.rotation.set(0.08, -0.45, 0.04);
      scene.add(rocket.group);

      renderer.render(scene, camera);
      const dataUrl = renderer.domElement.toDataURL('image/png');
      thumbnailCache.set(key, dataUrl);
      return dataUrl;
    } catch {
      return null;
    } finally {
      rocket?.dispose();
      envTex?.dispose();
      pmrem?.dispose();
      if (renderer) {
        renderer.dispose();
        renderer.forceContextLoss();
      }
    }
  });

  thumbQueue = job.then(
    () => undefined,
    () => undefined
  );
  return job;
}
