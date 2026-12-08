import { useEffect, useRef } from 'react';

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

    let animId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 3);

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
      '241, 245, 249',
      '186, 230, 253',
      '253, 230, 138',
      '224, 242, 254',
      '254, 243, 199',
    ];

    const stars: Star[] = Array.from({ length: 240 }, (_, i) => {
      const depth = (i % 3) + 1;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        r:
          i % 14 === 0
            ? Math.random() * 1.1 + 1.5
            : Math.random() * (0.45 * depth) + 0.35,
        alpha: Math.random() * 0.55 + 0.32,
        speed: (Math.random() * 0.08 + 0.025) * depth * 0.7,
        twinklePhase: Math.random() * Math.PI * 2,
        colorRgb: starColors[i % starColors.length],
        sparkle: i % 15 === 0,
        depth,
      };
    });

    const shootingStars: ShootingStar[] = [];
    let nextShootTick = 120;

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
      tick += 0.02;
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
      topNebula.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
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
      lowerNebula.addColorStop(0, 'rgba(245, 158, 11, 0.07)');
      lowerNebula.addColorStop(0.55, 'rgba(91, 33, 182, 0.04)');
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

      // Multi-depth HiDPI twinkling starfield with diffraction spikes
      for (const s of stars) {
        if (!prefersReducedMotion) {
          s.x -= s.speed;
          if (s.x < 0) s.x = width;
        }
        const twinkle = prefersReducedMotion
          ? s.alpha
          : s.alpha * (0.66 + 0.34 * Math.sin(tick + s.twinklePhase));

        if (s.sparkle) {
          const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 3.5);
          glow.addColorStop(0, `rgba(${s.colorRgb}, ${(twinkle * 0.55).toFixed(3)})`);
          glow.addColorStop(1, 'rgba(5, 8, 17, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.r * 3.5, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.fillStyle = `rgba(${s.colorRgb}, ${twinkle.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();

        if (s.sparkle) {
          ctx.strokeStyle = `rgba(${s.colorRgb}, ${(twinkle * 0.72).toFixed(3)})`;
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.moveTo(s.x - s.r * 2.8, s.y);
          ctx.lineTo(s.x + s.r * 2.8, s.y);
          ctx.moveTo(s.x, s.y - s.r * 2.8);
          ctx.lineTo(s.x, s.y + s.r * 2.8);
          ctx.stroke();
        }
      }

      // Occasional smooth shooting stars
      if (!prefersReducedMotion) {
        if (frameCount >= nextShootTick && shootingStars.length < 2) {
          nextShootTick = frameCount + 190 + Math.floor(Math.random() * 200);
          shootingStars.push({
            x: width * (0.2 + Math.random() * 0.65),
            y: height * (0.04 + Math.random() * 0.25),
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
