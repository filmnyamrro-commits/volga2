import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { detectSoftwareWebGL, isWebGLAvailable } from './threeRocketBuilder';

export type MathSymbolKind = 'plus' | 'minus' | 'multiply' | 'divide' | 'star';

export interface MathSymbolPalette {
  kind: MathSymbolKind;
  colorHex: number;
  accentHex: number;
  emissiveHex: number;
  label: string;
}

export const MATH_SYMBOL_PALETTES: Record<MathSymbolKind, MathSymbolPalette> = {
  plus: {
    kind: 'plus',
    colorHex: 0x10b981, // Emerald
    accentHex: 0x6ee7b7,
    emissiveHex: 0x047857,
    label: '+',
  },
  minus: {
    kind: 'minus',
    colorHex: 0x0ea5e9, // Sky Cyan
    accentHex: 0x7dd3fc,
    emissiveHex: 0x0369a1,
    label: '-',
  },
  multiply: {
    kind: 'multiply',
    colorHex: 0xf59e0b, // Golden Amber
    accentHex: 0xfde68a,
    emissiveHex: 0xb45309,
    label: '×',
  },
  divide: {
    kind: 'divide',
    colorHex: 0xf43f5e, // Vibrant Rose
    accentHex: 0xfda4af,
    emissiveHex: 0xbe123c,
    label: '÷',
  },
  star: {
    kind: 'star',
    colorHex: 0xfbbf24, // Bright Star Gold
    accentHex: 0xfef3c7,
    emissiveHex: 0xd97706,
    label: '★',
  },
};

function createPlusShape(): THREE.Shape {
  const s = new THREE.Shape();
  const arm = 0.42;
  const half = 0.145;
  s.moveTo(-half, arm);
  s.lineTo(half, arm);
  s.lineTo(half, half);
  s.lineTo(arm, half);
  s.lineTo(arm, -half);
  s.lineTo(half, -half);
  s.lineTo(half, -arm);
  s.lineTo(-half, -arm);
  s.lineTo(-half, -half);
  s.lineTo(-arm, -half);
  s.lineTo(-arm, half);
  s.lineTo(-half, half);
  s.closePath();
  return s;
}

function createRoundedBarShape(halfWidth: number, halfHeight: number): THREE.Shape {
  const s = new THREE.Shape();
  const r = Math.min(halfHeight, 0.06);
  s.moveTo(-halfWidth + r, -halfHeight);
  s.lineTo(halfWidth - r, -halfHeight);
  s.quadraticCurveTo(halfWidth, -halfHeight, halfWidth, -halfHeight + r);
  s.lineTo(halfWidth, halfHeight - r);
  s.quadraticCurveTo(halfWidth, halfHeight, halfWidth - r, halfHeight);
  s.lineTo(-halfWidth + r, halfHeight);
  s.quadraticCurveTo(-halfWidth, halfHeight, -halfWidth, halfHeight - r);
  s.lineTo(-halfWidth, -halfHeight + r);
  s.quadraticCurveTo(-halfWidth, -halfHeight, -halfWidth + r, -halfHeight);
  s.closePath();
  return s;
}

function createStarShape(outerR = 0.44, innerR = 0.19, points = 5): THREE.Shape {
  const s = new THREE.Shape();
  const total = points * 2;
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i / total) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  return s;
}

export interface MathSymbolMeshHandle {
  group: THREE.Group;
  dispose: () => void;
}

export function build3DMathSymbol(
  kind: MathSymbolKind,
  customColorHex?: number
): MathSymbolMeshHandle {
  const palette = MATH_SYMBOL_PALETTES[kind];
  const baseColor = customColorHex ?? palette.colorHex;
  const disposables: Array<{ dispose: () => void }> = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };

  const mainMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: baseColor,
      emissive: palette.emissiveHex,
      emissiveIntensity: 0.32,
      metalness: 0.25,
      roughness: 0.22,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12,
    })
  );

  const trimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: palette.accentHex,
      emissive: baseColor,
      emissiveIntensity: 0.22,
      metalness: 0.72,
      roughness: 0.2,
    })
  );

  const group = new THREE.Group();
  const extrudeOpts: THREE.ExtrudeGeometryOptions = {
    steps: 1,
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.045,
    bevelSegments: 3,
  };

  if (kind === 'plus' || kind === 'multiply') {
    const geo = trackGeo(new THREE.ExtrudeGeometry(createPlusShape(), extrudeOpts));
    geo.translate(0, 0, -0.08);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mainMat);
    if (kind === 'multiply') {
      mesh.rotation.z = Math.PI / 4;
    }
    group.add(mesh);

    // Metallic center jewel hub for multi-material 3D depth
    const hubGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.29, 20));
    hubGeo.rotateX(Math.PI / 2);
    const hub = new THREE.Mesh(hubGeo, trimMat);
    group.add(hub);
  } else if (kind === 'minus') {
    const barGeo = trackGeo(
      new THREE.ExtrudeGeometry(createRoundedBarShape(0.42, 0.13), extrudeOpts)
    );
    barGeo.translate(0, 0, -0.08);
    barGeo.computeVertexNormals();
    const barMesh = new THREE.Mesh(barGeo, mainMat);
    group.add(barMesh);

    // Side metallic accent bands
    const bandGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.29, 0.28));
    [-0.24, 0.24].forEach((bx) => {
      const band = new THREE.Mesh(bandGeo, trimMat);
      band.position.x = bx;
      group.add(band);
    });
  } else if (kind === 'divide') {
    const barGeo = trackGeo(
      new THREE.ExtrudeGeometry(createRoundedBarShape(0.42, 0.11), extrudeOpts)
    );
    barGeo.translate(0, 0, -0.08);
    barGeo.computeVertexNormals();
    const bar = new THREE.Mesh(barGeo, mainMat);
    group.add(bar);

    const dotGeo = trackGeo(new THREE.SphereGeometry(0.135, 22, 16));
    const ringGeo = trackGeo(new THREE.TorusGeometry(0.145, 0.025, 10, 22));
    [-0.28, 0.28].forEach((dy) => {
      const dot = new THREE.Mesh(dotGeo, mainMat);
      dot.position.y = dy;
      group.add(dot);

      const ring = new THREE.Mesh(ringGeo, trimMat);
      ring.position.y = dy;
      group.add(ring);
    });
  } else {
    // 3D faceted beveled 5-pointed star
    const starGeo = trackGeo(new THREE.ExtrudeGeometry(createStarShape(0.45, 0.2, 5), extrudeOpts));
    starGeo.translate(0, 0, -0.08);
    starGeo.computeVertexNormals();
    const starMesh = new THREE.Mesh(starGeo, mainMat);
    group.add(starMesh);

    const coreGeo = trackGeo(new THREE.OctahedronGeometry(0.14, 0));
    const core = new THREE.Mesh(coreGeo, trimMat);
    core.scale.set(1, 1, 1.35);
    group.add(core);
  }

  return {
    group,
    dispose: () => {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}

// Cached 3D PBR sprite snapshots for the full-screen StarfieldCanvas backdrop
export interface Backdrop3DSpriteSet {
  plus: HTMLImageElement;
  minus: HTMLImageElement;
  multiply: HTMLImageElement;
  divide: HTMLImageElement;
  starGold: HTMLImageElement;
  starCyan: HTMLImageElement;
  starViolet: HTMLImageElement;
  starRose: HTMLImageElement;
}

let cachedSprites: Backdrop3DSpriteSet | null = null;
let pendingSpritePromise: Promise<Backdrop3DSpriteSet | null> | null = null;

function imageFromDataUrl(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = dataUrl;
  });
}

export function request3DBackdropSprites(): Promise<Backdrop3DSpriteSet | null> {
  if (cachedSprites) return Promise.resolve(cachedSprites);
  if (pendingSpritePromise) return pendingSpritePromise;
  if (!isWebGLAvailable()) return Promise.resolve(null);

  pendingSpritePromise = (async () => {
    let renderer: THREE.WebGLRenderer | null = null;
    let pmrem: THREE.PMREMGenerator | null = null;
    let envTex: THREE.Texture | null = null;

    try {
      const size = 144;
      renderer = new THREE.WebGLRenderer({
        antialias: !detectSoftwareWebGL(),
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'default',
      });
      renderer.setSize(size, size, false);
      renderer.setPixelRatio(1);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.3;
      renderer.setClearColor(0x000000, 0);

      const scene = new THREE.Scene();
      pmrem = new THREE.PMREMGenerator(renderer);
      envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      scene.environment = envTex;

      const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 20);
      camera.position.set(0.65, 0.45, 3.05);
      camera.lookAt(0, 0, 0);

      const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.4);
      keyLight.position.set(3, 4, 4);
      scene.add(keyLight);

      const hemi = new THREE.HemisphereLight(0xbae6fd, 0x0f172a, 0.95);
      scene.add(hemi);

      const rim = new THREE.DirectionalLight(0x38bdf8, 1.5);
      rim.position.set(-3, 2, -2);
      scene.add(rim);

      const renderSnapshot = async (
        kind: MathSymbolKind,
        rx: number,
        ry: number,
        colorOverride?: number
      ): Promise<HTMLImageElement> => {
        const handle = build3DMathSymbol(kind, colorOverride);
        handle.group.rotation.set(rx, ry, 0.1);
        scene.add(handle.group);
        renderer!.render(scene, camera);
        const url = renderer!.domElement.toDataURL('image/png');
        scene.remove(handle.group);
        handle.dispose();
        return imageFromDataUrl(url);
      };

      const [plus, minus, multiply, divide, starGold, starCyan, starViolet, starRose] =
        await Promise.all([
          renderSnapshot('plus', 0.22, -0.38),
          renderSnapshot('minus', 0.28, 0.35),
          renderSnapshot('multiply', -0.2, -0.42),
          renderSnapshot('divide', 0.24, 0.32),
          renderSnapshot('star', 0.2, -0.35, 0xfbbf24),
          renderSnapshot('star', -0.18, 0.38, 0x38bdf8),
          renderSnapshot('star', 0.22, 0.3, 0xa78bfa),
          renderSnapshot('star', -0.2, -0.32, 0xfb7185),
        ]);

      cachedSprites = {
        plus,
        minus,
        multiply,
        divide,
        starGold,
        starCyan,
        starViolet,
        starRose,
      };
      return cachedSprites;
    } catch {
      return null;
    } finally {
      envTex?.dispose();
      pmrem?.dispose();
      if (renderer) {
        renderer.dispose();
        renderer.forceContextLoss();
      }
    }
  })();

  return pendingSpritePromise;
}
