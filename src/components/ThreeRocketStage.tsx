import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PlayerProfile } from '../types/game';
import {
  buildRealisticRocket,
  detectSoftwareWebGL,
  isWebGLAvailable,
  RocketInstanceHandles,
} from './threeRocketBuilder';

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
      (p) => 0.12 + (Math.max(0, Math.min(10, p.currentStep)) / 10) * 0.72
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
        const clampedStep = Math.max(0, Math.min(10, player.currentStep));
        const targetBottomFrac = 0.13 + (clampedStep / 10) * 0.71;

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
