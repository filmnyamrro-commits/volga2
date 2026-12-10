import { useEffect, useRef } from 'react';
import { Backdrop3DSpriteSet, request3DBackdropSprites } from './threeMathSymbols';

interface Star {
  x: number;
  y: number;
  r: number;
  alpha: number;
  speed: number;
  twinklePhase: number;
  colorRgb: string;
  sparkle: boolean;
  depth: number;
}

type BackdropSymbolKey = keyof Backdrop3DSpriteSet;

interface Floating3DSymbol {
  key: BackdropSymbolKey;
  x: number;
  y: number;
  size: number;
  vx: number;
  vy: number;
  angle: number;
  vAngle: number;
  alpha: number;
  bobPhase: number;
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  alpha: number;
}

interface ConfettiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
}

interface StarfieldCanvasProps {
  celebrate?: boolean;
}

const FALLBACK_GLYPHS: Record<BackdropSymbolKey, { text: string; color: string; rim: string }> = {
  plus: { text: '+', color: '#10B981', rim: '#6EE7B7' },
  minus: { text: '−', color: '#0EA5E9', rim: '#7DD3FC' },
  multiply: { text: '×', color: '#F59E0B', rim: '#FDE68A' },
  divide: { text: '÷', color: '#F43F5E', rim: '#FDA4AF' },
  starGold: { text: '★', color: '#FBBF24', rim: '#FEF3C7' },
  starCyan: { text: '★', color: '#38BDF8', rim: '#BAE6FD' },
  starViolet: { text: '★', color: '#A78BFA', rim: '#DDD6FE' },
  starRose: { text: '★', color: '#FB7185', rim: '#FECDD3' },
};

export function StarfieldCanvas({ celebrate = false }: StarfieldCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let disposed = false;
    let animId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 3);
    let sprites3D: Backdrop3DSpriteSet | null = null;

    request3DBackdropSprites().then((loaded) => {
      if (!disposed && loaded) {
        sprites3D = loaded;
      }
    });

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 3);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();

    const starColors = [
      '248, 250, 252', // Pure starlight
      '186, 230, 253', // Sky blue
      '253, 230, 138', // Warm gold
      '224, 242, 254', // Ice blue
      '254, 243, 199', // Cream gold
      '221, 214, 254', // Violet
      '167, 243, 208', // Mint
      '254, 205, 211', // Rose
    ];

    // Dense 760-star multi-depth field
    const stars: Star[] = Array.from({ length: 760 }, (_, i) => {
      const depth = (i % 4) + 1;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r:
          i % 11 === 0
            ? Math.random() * 1.35 + 1.55
            : Math.random() * (0.42 * depth) + 0.35,
        alpha: Math.random() * 0.58 + 0.32,
        speed: (Math.random() * 0.085 + 0.02) * depth * 0.65,
        twinklePhase: Math.random() * Math.PI * 2,
        colorRgb: starColors[i % starColors.length],
        sparkle: i % 10 === 0,
        depth,
      };
    });

    const symbolKeys: BackdropSymbolKey[] = [
      'plus',
      'minus',
      'multiply',
      'divide',
      'starGold',
      'plus',
      'starCyan',
      'minus',
      'multiply',
      'starViolet',
      'divide',
      'starRose',
      'plus',
      'multiply',
      'minus',
      'divide',
      'starGold',
      'starCyan',
      'plus',
      'divide',
      'multiply',
      'minus',
      'starViolet',
      'starRose',
    ];

    const floatingSymbols: Floating3DSymbol[] = symbolKeys.map((key, idx) => ({
      key,
      x: ((idx + 0.5) / symbolKeys.length) * width + (Math.random() - 0.5) * 60,
      y: Math.random() * height,
      size: key.startsWith('star') ? 32 + (idx % 3) * 8 : 38 + (idx % 4) * 9,
      vx: -(0.12 + (idx % 4) * 0.05),
      vy: (idx % 2 === 0 ? 1 : -1) * (0.04 + (idx % 3) * 0.025),
      angle: Math.random() * Math.PI * 2,
      vAngle: (idx % 2 === 0 ? 1 : -1) * (0.004 + (idx % 3) * 0.002),
      alpha: 0.72 + (idx % 3) * 0.08,
      bobPhase: Math.random() * Math.PI * 2,
    }));

    const shootingStars: ShootingStar[] = [];
    let nextShootTick = 90;

    const confettiColors = ['#F59E0B', '#38BDF8', '#10B981', '#FBBF24', '#E2E8F0'];
    let particles: ConfettiParticle[] = [];

    const spawnBurst = () => {
      const cx = width * 0.5;
      const cy = height * 0.35;
      for (let i = 0; i < 80; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 6.5 + 2.2;
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.6,
          size: Math.random() * 4 + 2.2,
          color: confettiColors[i % confettiColors.length],
          alpha: 1,
        });
      }
    };

    if (celebrate && !prefersReducedMotion) {
      spawnBurst();
    }

    window.addEventListener('resize', resizeCanvas);

    let tick = 0;
    let frameCount = 0;

    const render = () => {
      if (disposed) return;
      tick += 0.024;
      frameCount += 1;
      ctx.clearRect(0, 0, width, height);

      // Subtle 4K deep-space atmospheric nebula glows
      const topNebula = ctx.createRadialGradient(
        width * 0.22,
        height * 0.14,
        10,
        width * 0.22,
        height * 0.14,
        Math.max(width, height) * 0.42
      );
      topNebula.addColorStop(0, 'rgba(56, 189, 248, 0.09)');
      topNebula.addColorStop(0.5, 'rgba(30, 58, 138, 0.05)');
      topNebula.addColorStop(1, 'rgba(5, 8, 17, 0)');
      ctx.fillStyle = topNebula;
      ctx.fillRect(0, 0, width, height);

      const lowerNebula = ctx.createRadialGradient(
        width * 0.82,
        height * 0.78,
        10,
        width * 0.82,
        height * 0.78,
        Math.max(width, height) * 0.38
      );
      lowerNebula.addColorStop(0, 'rgba(245, 158, 11, 0.08)');
      lowerNebula.addColorStop(0.55, 'rgba(91, 33, 182, 0.05)');
      lowerNebula.addColorStop(1, 'rgba(5, 8, 17, 0)');
      ctx.fillStyle = lowerNebula;
      ctx.fillRect(0, 0, width, height);

      // Ultra-crisp distant small spiral galaxy in upper-left background
      ctx.save();
      ctx.translate(width * 0.09, height * 0.2);
      ctx.rotate(-0.38);
      ctx.scale(1.65, 0.72);
      const galGrad = ctx.createRadialGradient(0, 0, 1.5, 0, 0, 48);
      galGrad.addColorStop(0, 'rgba(254, 249, 195, 0.65)');
      galGrad.addColorStop(0.28, 'rgba(196, 181, 253, 0.32)');
      galGrad.addColorStop(0.65, 'rgba(56, 189, 248, 0.14)');
      galGrad.addColorStop(1, 'rgba(5, 8, 17, 0)');
      ctx.fillStyle = galGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(186, 230, 253, 0.24)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, 20, 0.2, Math.PI * 1.15);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 28, Math.PI + 0.2, Math.PI * 2.15);
      ctx.stroke();
      ctx.restore();

      // Ultra-crisp distant small black hole with gravitational lensing rim in lower-right
      ctx.save();
      ctx.translate(width * 0.91, height * 0.77);
      const bhHalo = ctx.createRadialGradient(0, 0, 8, 0, 0, 36);
      bhHalo.addColorStop(0, 'rgba(251, 146, 60, 0.55)');
      bhHalo.addColorStop(0.42, 'rgba(245, 158, 11, 0.22)');
      bhHalo.addColorStop(0.75, 'rgba(56, 189, 248, 0.06)');
      bhHalo.addColorStop(1, 'rgba(5, 8, 17, 0)');
      ctx.fillStyle = bhHalo;
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(-0.24);
      ctx.strokeStyle = 'rgba(253, 186, 116, 0.68)';
      ctx.lineWidth = 1.9;
      ctx.beginPath();
      ctx.ellipse(0, 0, 27, 7.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(254, 240, 138, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, 0, 11.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#020307';
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Multi-depth HiDPI twinkling starfield (760 stars) with diffraction spikes
      for (const s of stars) {
        if (!prefersReducedMotion) {
          s.x -= s.speed;
          if (s.x < 0) s.x = width;
        }
        const twinkle = prefersReducedMotion
          ? s.alpha
          : s.alpha * (0.6 + 0.4 * Math.sin(tick + s.twinklePhase));

        if (s.sparkle) {
          const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 3.8);
          glow.addColorStop(0, `rgba(${s.colorRgb}, ${(twinkle * 0.6).toFixed(3)})`);
          glow.addColorStop(1, 'rgba(5, 8, 17, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 3.8, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = `rgba(${s.colorRgb}, ${twinkle.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();

        if (s.sparkle) {
          ctx.strokeStyle = `rgba(${s.colorRgb}, ${(twinkle * 0.78).toFixed(3)})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(s.x - s.r * 3.0, s.y);
          ctx.lineTo(s.x + s.r * 3.0, s.y);
          ctx.moveTo(s.x, s.y - s.r * 3.0);
          ctx.lineTo(s.x, s.y + s.r * 3.0);
          ctx.stroke();
        }
      }

      // Floating 3D colored +, -, ×, ÷ operator logos & 3D stars
      for (const sym of floatingSymbols) {
        if (!prefersReducedMotion) {
          sym.x += sym.vx;
          sym.y += sym.vy;
          sym.angle += sym.vAngle;
          if (sym.x < -60) sym.x = width + 60;
          if (sym.x > width + 60) sym.x = -60;
          if (sym.y < -60) sym.y = height + 60;
          if (sym.y > height + 60) sym.y = -60;
        }

        const bobY = prefersReducedMotion ? 0 : Math.sin(tick * 0.8 + sym.bobPhase) * 6;
        ctx.save();
        ctx.translate(sym.x, sym.y + bobY);
        ctx.rotate(Math.sin(sym.angle) * 0.25);
        ctx.globalAlpha = sym.alpha;

        const img = sprites3D ? sprites3D[sym.key] : null;
        if (img && img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, -sym.size / 2, -sym.size / 2, sym.size, sym.size);
        } else {
          // Crisp 3D-extruded fallback glyph if WebGL sprite snapshot is unavailable
          const fallback = FALLBACK_GLYPHS[sym.key];
          ctx.font = `800 ${Math.round(sym.size * 0.72)}px Outfit, sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#0F172A';
          ctx.fillText(fallback.text, 3, 3);
          ctx.fillStyle = fallback.color;
          ctx.fillText(fallback.text, 0, 0);
          ctx.strokeStyle = fallback.rim;
          ctx.lineWidth = 1;
          ctx.strokeText(fallback.text, 0, 0);
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      // Occasional smooth shooting stars
      if (!prefersReducedMotion) {
        if (frameCount >= nextShootTick && shootingStars.length < 3) {
          nextShootTick = frameCount + 130 + Math.floor(Math.random() * 150);
          shootingStars.push({
            x: width * (0.2 + Math.random() * 0.7),
            y: height * (0.04 + Math.random() * 0.28),
            vx: -7.5 - Math.random() * 3.5,
            vy: 3.4 + Math.random() * 1.8,
            length: 75 + Math.random() * 45,
            alpha: 0.92,
          });
        }

        for (let i = shootingStars.length - 1; i >= 0; i--) {
          const st = shootingStars[i];
          st.x += st.vx;
          st.y += st.vy;
          st.alpha *= 0.965;
          const tailX = st.x - st.vx * (st.length / 8);
          const tailY = st.y - st.vy * (st.length / 8);
          const streakGrad = ctx.createLinearGradient(st.x, st.y, tailX, tailY);
          streakGrad.addColorStop(0, `rgba(255, 255, 255, ${st.alpha.toFixed(3)})`);
          streakGrad.addColorStop(0.35, `rgba(125, 211, 252, ${(st.alpha * 0.55).toFixed(3)})`);
          streakGrad.addColorStop(1, 'rgba(5, 8, 17, 0)');
          ctx.strokeStyle = streakGrad;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(st.x, st.y);
          ctx.lineTo(tailX, tailY);
          ctx.stroke();

          if (st.alpha < 0.04 || st.x < -120 || st.y > height + 80) {
            shootingStars.splice(i, 1);
          }
        }
      }

      // Celebratory arrival confetti burst
      if (particles.length > 0) {
        particles = particles.filter((p) => p.alpha > 0.03 && p.y < height + 20);
        for (const p of particles) {
          p.x += p.vx;
          p.y += p.vy;
          p.vy += 0.11;
          p.vx *= 0.99;
          p.alpha *= 0.985;
          ctx.fillStyle = p.color;
          ctx.globalAlpha = p.alpha;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      if (!prefersReducedMotion) {
        animId = window.requestAnimationFrame(render);
      }
    };

    render();

    return () => {
      disposed = true;
      window.removeEventListener('resize', resizeCanvas);
      if (animId) window.cancelAnimationFrame(animId);
    };
  }, [celebrate]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
