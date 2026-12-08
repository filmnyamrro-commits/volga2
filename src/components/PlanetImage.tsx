import { useState } from 'react';
import { PlanetData } from '../types/game';

interface PlanetImageProps {
  planet: PlanetData;
  sizeClass?: string;
  locked?: boolean;
  className?: string;
}

export function PlanetImage({
  planet,
  sizeClass = 'w-28 h-28',
  locked = false,
  className = '',
}: PlanetImageProps) {
  const [failed, setFailed] = useState(false);

  // Preserve full ring spans for Saturn/Uranus and solar corona loops for the Sun
  const wideHalo = planet.id === 'saturn' || planet.id === 'uranus' || planet.id === 'sun';
  const isSun = planet.id === 'sun';

  return (
    <div
      className={`relative flex items-center justify-center select-none ${sizeClass} ${className}`}
    >
      {/* Multi-layered deep-space atmospheric corona / specular halo */}
      {!locked && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-1 rounded-full blur-2xl opacity-35"
            style={{
              background: `radial-gradient(circle, ${planet.accentHex}88 0%, ${planet.accentHex}22 55%, transparent 78%)`,
            }}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute rounded-full ${
              isSun ? 'inset-2 opacity-60 blur-lg' : 'inset-4 opacity-25 blur-md'
            }`}
            style={{
              background: `radial-gradient(circle at 32% 30%, #FFFFFF55 0%, ${planet.accentHex}44 45%, transparent 72%)`,
            }}
          />
        </>
      )}

      {!failed ? (
        <img
          src={planet.imageUrl}
          alt={`High-resolution telescope photograph of ${planet.name}`}
          referrerPolicy="no-referrer"
          decoding="async"
          onError={() => setFailed(true)}
          style={{
            maskImage: wideHalo
              ? 'radial-gradient(circle, rgba(0,0,0,1) 68%, rgba(0,0,0,0) 99%)'
              : 'radial-gradient(circle, rgba(0,0,0,1) 64%, rgba(0,0,0,0) 95%)',
            WebkitMaskImage: wideHalo
              ? 'radial-gradient(circle, rgba(0,0,0,1) 68%, rgba(0,0,0,0) 99%)'
              : 'radial-gradient(circle, rgba(0,0,0,1) 64%, rgba(0,0,0,0) 95%)',
          }}
          className={`relative z-10 h-full w-full object-contain transition-all duration-500 ${
            locked
              ? 'rounded-full brightness-[0.12] contrast-125 grayscale opacity-75'
              : 'mix-blend-screen contrast-[1.08] saturate-[1.12] brightness-[1.04] drop-shadow-[0_0_28px_rgba(255,255,255,0.16)]'
          }`}
        />
      ) : (
        <div
          className={`relative z-10 flex h-full w-full items-center justify-center rounded-full border border-slate-700/70 ${
            locked ? 'bg-slate-900' : ''
          }`}
          style={
            locked
              ? undefined
              : {
                  background: `radial-gradient(circle at 32% 32%, ${planet.accentHex}, #0f172a 78%)`,
                }
          }
        >
          <span className="font-display text-sm font-bold text-white/90">
            {locked ? '?' : planet.name[0]}
          </span>
        </div>
      )}
    </div>
  );
}
