import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PlayerProfile, TOTAL_ROUTE_STEPS } from '../types/game';
import {
  build3DMathSymbol,
  MathSymbolKind,
  MathSymbolMeshHandle,
} from './threeMathSymbols';
import {
  buildRealisticRocket,
  detectSoftwareWebGL,
  isWebGLAvailable,
  RocketInstanceHandles,
} from './threeRocketBuilder';

const _starDummy = new THREE.Object3D();
const _starColor = new THREE.Color();

interface ThreeRocketStageProps {
  players: PlayerProfile[];
  activePlayerIndex: number;
  stepMotion: 'idle' | 'up' | 'down';
  feedbackMode: 'idle' | 'correct' | 'wrong';
  onFallback?: () => void;
}

export function ThreeRocketStage({
  players,
  activePlayerIndex,
  stepMotion,
  feedbackMode,
  onFallback,
}: ThreeRocketStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  // Latest React props mirrored into refs so the WebGL lifecycle never tears down on turns
  const stateRef = useRef({
    players,
    activePlayerIndex,
    stepMotion,
    feedbackMode,
  });
  stateRef.current = { players, activePlayerIndex, stepMotion, feedbackMode };

  const signature = players.map((p) => `${p.id}:${p.shipVariant}:${p.color}`).join('|');

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    if (!isWebGLAvailable()) {
      onFallback?.();
      return;
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: isSoftwareGl ? 'default' : 'high-performance',
      });
    } catch {
      onFallback?.();
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.pointerEvents = 'none';
    container.innerHTML = '';
    container.appendChild(canvas);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
      onFallback?.();
    };
    const handleContextRestored = () => {
      setContextLost(false);
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const fovDeg = 26;
    const cameraDist = 18;
    const camera = new THREE.PerspectiveCamera(fovDeg, 1, 0.1, 100);
    camera.position.set(0, 0, cameraDist);
    camera.lookAt(0, 0, 0);

    // Three-Point Aerospace Lighting Rig (Warm Sun Key + Cool Space Fill + Rim Backlight)
    const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.35);
    keyLight.position.set(6, 9, 8);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x0f172a, 0.85);
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.55);
    rimLight.position.set(-7, 4, -6);
    scene.add(rimLight);

    // Dense 3D InstancedMesh Starfield floating behind the rockets
    const STAR_COUNT = 220;
    const starGeo = new THREE.OctahedronGeometry(0.055, 0);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const starInstances = new THREE.InstancedMesh(starGeo, starMat, STAR_COUNT);
    starInstances.frustumCulled = false;

    const starColorPalette = [0xffffff, 0xbae6fd, 0xfde68a, 0xddd6fe, 0xa7f3d0, 0xfecdd3];
    const starSpecs = Array.from({ length: STAR_COUNT }, (_, i) => {
      _starColor.setHex(starColorPalette[i % starColorPalette.length]);
      starInstances.setColorAt(i, _starColor);
      return {
        u: (Math.random() - 0.5) * 1.04,
        v: (Math.random() - 0.5) * 1.04,
        z: -1.4 - Math.random() * 4.5,
        baseScale: i % 10 === 0 ? 1.55 : 0.45 + Math.random() * 0.85,
        phase: Math.random() * Math.PI * 2,
        speed: 0.012 + Math.random() * 0.025,
      };
    });
    if (starInstances.instanceColor) {
      starInstances.instanceColor.needsUpdate = true;
    }
    scene.add(starInstances);

    // Floating 3D Colored Math Operator Signs (+, -, ×, ÷) & 3D Stars
    const symbolLayout: Array<{
      kind: MathSymbolKind;
      u: number;
      v: number;
      z: number;
      scale: number;
      colorHex?: number;
      phase: number;
    }> = [
      { kind: 'plus', u: -0.42, v: 0.34, z: -2.2, scale: 0.48, phase: 0.2 },
      { kind: 'minus', u: -0.24, v: -0.26, z: -2.7, scale: 0.46, phase: 1.4 },
      { kind: 'multiply', u: -0.08, v: 0.36, z: -2.4, scale: 0.48, phase: 2.3 },
      { kind: 'divide', u: 0.09, v: -0.32, z: -2.5, scale: 0.48, phase: 3.1 },
      { kind: 'plus', u: 0.26, v: 0.3, z: -2.3, scale: 0.46, phase: 4.0 },
      { kind: 'minus', u: 0.42, v: -0.24, z: -2.6, scale: 0.46, phase: 5.1 },
      { kind: 'multiply', u: 0.41, v: 0.28, z: -3.1, scale: 0.44, phase: 0.8 },
      { kind: 'divide', u: -0.41, v: -0.3, z: -3.0, scale: 0.44, phase: 1.9 },
      { kind: 'star', u: -0.33, v: 0.04, z: -2.8, scale: 0.42, colorHex: 0xfbbf24, phase: 2.7 },
      { kind: 'star', u: -0.16, v: 0.14, z: -3.2, scale: 0.38, colorHex: 0x38bdf8, phase: 3.6 },
      { kind: 'star', u: 0.02, v: -0.02, z: -3.4, scale: 0.4, colorHex: 0xa78bfa, phase: 4.5 },
      { kind: 'star', u: 0.18, v: 0.12, z: -3.0, scale: 0.4, colorHex: 0xfb7185, phase: 5.4 },
      { kind: 'star', u: 0.34, v: -0.05, z: -2.9, scale: 0.42, colorHex: 0x34d399, phase: 1.1 },
    ];

    const floatingSymbols: Array<{
      handle: MathSymbolMeshHandle;
      u: number;
      v: number;
      z: number;
      scale: number;
      phase: number;
    }> = symbolLayout.map((cfg) => {
      const handle = build3DMathSymbol(cfg.kind, cfg.colorHex);
      handle.group.scale.setScalar(cfg.scale);
      scene.add(handle.group);
      return {
        handle,
        u: cfg.u,
        v: cfg.v,
        z: cfg.z,
        scale: cfg.scale,
        phase: cfg.phase,
      };
    });

    // Build all 6 player 3D rockets once for this roster signature
    const rockets: RocketInstanceHandles[] = stateRef.current.players.map((player, idx) => {
      const handle = buildRealisticRocket(player.shipVariant, player.color, {
        maxAnisotropy: renderer.capabilities.getMaxAnisotropy(),
        includeLight: idx === stateRef.current.activePlayerIndex,
      });
      scene.add(handle.group);
      return handle;
    });

    const currentYByPlayer = stateRef.current.players.map(
      (p) =>
        0.12 +
        (Math.max(0, Math.min(TOTAL_ROUTE_STEPS, p.currentStep)) / TOTAL_ROUTE_STEPS) * 0.72
    );
    const currentTiltByPlayer = stateRef.current.players.map(() => 0);

    let viewW = Math.max(1, container.clientWidth);
    let viewH = Math.max(1, container.clientHeight);
    let worldH = 2 * cameraDist * Math.tan(THREE.MathUtils.degToRad(fovDeg / 2));
    let worldW = worldH * (viewW / viewH);

    const updateSize = () => {
      if (!container) return;
      viewW = Math.max(1, container.clientWidth);
      viewH = Math.max(1, container.clientHeight);
      camera.aspect = viewW / viewH;
      camera.updateProjectionMatrix();
      renderer.setSize(viewW, viewH, false);
      worldH = 2 * cameraDist * Math.tan(THREE.MathUtils.degToRad(fovDeg / 2));
      worldW = worldH * (viewW / viewH);
    };
    updateSize();

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);

    // Pre-compile shaders cleanly on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      gl.flush();
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const renderFrame = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      if (!prefersReducedMotion) {
        elapsed += dt;
      }

      const {
        players: curPlayers,
        activePlayerIndex: curActiveIdx,
        stepMotion: curMotion,
        feedbackMode: curFeedback,
      } = stateRef.current;

      const laneWidthWorld = worldW / Math.max(1, curPlayers.length);
      const baseScale = THREE.MathUtils.clamp(laneWidthWorld * 0.48, 0.56, 1.05);

      for (let i = 0; i < rockets.length; i++) {
        const rocket = rockets[i];
        const player = curPlayers[i];
        if (!player) continue;

        const isActive = i === curActiveIdx;
        const clampedStep = Math.max(0, Math.min(TOTAL_ROUTE_STEPS, player.currentStep));
        const targetBottomFrac = 0.13 + (clampedStep / TOTAL_ROUTE_STEPS) * 0.71;

        currentYByPlayer[i] = prefersReducedMotion
          ? targetBottomFrac
          : THREE.MathUtils.damp(currentYByPlayer[i], targetBottomFrac, 6.5, dt);

        const laneCenterX = -worldW / 2 + (i + 0.5) * laneWidthWorld;
        const hoverOffset =
          !prefersReducedMotion && isActive ? Math.sin(elapsed * 2.8) * 0.08 : 0;
        const worldY = -worldH / 2 + currentYByPlayer[i] * worldH + hoverOffset;

        rocket.group.position.set(laneCenterX, worldY, isActive ? 0.65 : -0.2);

        const targetScale = isActive ? baseScale * 1.24 : baseScale * 0.88;
        rocket.group.scale.setScalar(targetScale);

        // Smooth 3D rotation & realistic banking/pitching on boost or slip
        const targetSpinSpeed = isActive ? 0.95 : 0.35;
        if (!prefersReducedMotion) {
          rocket.bodyGroup.rotation.y += dt * targetSpinSpeed;
        } else {
          rocket.bodyGroup.rotation.y = -0.45;
        }

        const desiredTiltZ =
          isActive && curMotion === 'down' && !prefersReducedMotion
            ? Math.sin(elapsed * 26) * 0.22
            : isActive && curMotion === 'up'
              ? 0.03
              : 0;
        currentTiltByPlayer[i] = THREE.MathUtils.damp(
          currentTiltByPlayer[i],
          desiredTiltZ,
          10,
          dt
        );
        rocket.group.rotation.x = isActive ? 0.12 : 0.08;
        rocket.group.rotation.z = currentTiltByPlayer[i];

        // Dynamic volumetric 3D plasma exhaust plume
        const showFlame = isActive;
        rocket.flameOuter.visible = showFlame;
        rocket.flameInner.visible = showFlame;
        if (rocket.flameLight) {
          rocket.flameLight.visible = showFlame;
        }

        if (showFlame) {
          const flicker = prefersReducedMotion
            ? 1
            : 0.9 + Math.sin(elapsed * 42 + i) * 0.14;
          const boostMul =
            curFeedback === 'correct' ? 1.42 : curFeedback === 'wrong' ? 0.65 : 1.0;

          rocket.flameOuter.scale.set(1, flicker * boostMul, 1);
          rocket.flameInner.scale.set(1, (0.95 + (flicker - 0.9) * 0.8) * boostMul, 1);

          const outerMat = rocket.flameOuter.material as THREE.MeshBasicMaterial;
          if (curFeedback === 'correct') {
            outerMat.color.setHex(0x38bdf8);
          } else if (curFeedback === 'wrong') {
            outerMat.color.setHex(0xfb7185);
          } else {
            outerMat.color.set(player.color);
          }
        }
      }

      // Animate 3D InstancedMesh starfield
      for (let i = 0; i < STAR_COUNT; i++) {
        const spec = starSpecs[i];
        const depthScale = (cameraDist - spec.z) / cameraDist;
        const driftU = prefersReducedMotion
          ? spec.u
          : ((spec.u + 0.52 - elapsed * spec.speed) % 1.04) - 0.52;
        const wrappedU = driftU < -0.52 ? driftU + 1.04 : driftU;
        const twinkle = prefersReducedMotion
          ? 1
          : 0.65 + 0.45 * Math.sin(elapsed * 2.6 + spec.phase);

        _starDummy.position.set(
          wrappedU * worldW * depthScale,
          spec.v * worldH * depthScale,
          spec.z
        );
        _starDummy.rotation.set(elapsed * 0.4 + spec.phase, elapsed * 0.6, 0);
        _starDummy.scale.setScalar(spec.baseScale * twinkle);
        _starDummy.updateMatrix();
        starInstances.setMatrixAt(i, _starDummy.matrix);
      }
      starInstances.instanceMatrix.needsUpdate = true;

      // Animate floating 3D colored math symbols & stars
      for (let i = 0; i < floatingSymbols.length; i++) {
        const sym = floatingSymbols[i];
        const depthScale = (cameraDist - sym.z) / cameraDist;
        const bobY = prefersReducedMotion ? 0 : Math.sin(elapsed * 1.1 + sym.phase) * 0.14;
        sym.handle.group.position.set(
          sym.u * worldW * depthScale,
          sym.v * worldH * depthScale + bobY,
          sym.z
        );
        if (!prefersReducedMotion) {
          sym.handle.group.rotation.x = Math.sin(elapsed * 0.8 + sym.phase) * 0.35;
          sym.handle.group.rotation.y = elapsed * 0.65 + sym.phase;
          sym.handle.group.rotation.z = Math.cos(elapsed * 0.6 + sym.phase) * 0.18;
        } else {
          sym.handle.group.rotation.set(0.2, 0.35, 0.1);
        }
      }

      renderer.render(scene, camera);

      if (prefersReducedMotion) return;

      if (isSoftwareGl) {
        afterDraw(() => renderFrame(performance.now()));
      } else {
        frameId = window.requestAnimationFrame(renderFrame);
      }
    };

    if (prefersReducedMotion) {
      renderFrame(performance.now());
    } else if (isSoftwareGl) {
      afterDraw(() => renderFrame(performance.now()));
    } else {
      frameId = window.requestAnimationFrame(renderFrame);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      for (const r of rockets) {
        r.dispose();
      }
      for (const sym of floatingSymbols) {
        sym.handle.dispose();
      }
      starGeo.dispose();
      starMat.dispose();
      envTex.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [signature, onFallback]);

  if (contextLost) return null;

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20"
    />
  );
}
