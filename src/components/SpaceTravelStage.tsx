import { useCallback, useState } from 'react';
import { getPlanetById, PLANET_ORDER } from '../data/planets';
import { PlanetData, PlayerProfile } from '../types/game';
import { PlanetImage } from './PlanetImage';
import { PlayerShipSvg } from './PlayerShipSvg';
import { ThreeRocketStage } from './ThreeRocketStage';
import { isWebGLAvailable } from './threeRocketBuilder';

interface SpaceTravelStageProps {
  planet: PlanetData;
  players: PlayerProfile[];
  activePlayerIndex: number;
  stepMotion: 'idle' | 'up' | 'down';
  feedbackMode: 'idle' | 'correct' | 'wrong';
  onSelectPlayer?: (index: number) => void;
  disableSwitch?: boolean;
}

export function SpaceTravelStage({
  planet,
  players,
  activePlayerIndex,
  stepMotion,
  feedbackMode,
  onSelectPlayer,
  disableSwitch = false,
}: SpaceTravelStageProps) {
  const activePlayer = players[activePlayerIndex] ?? players[0];
  const [use3D, setUse3D] = useState<boolean>(() => isWebGLAvailable());
  const handleFallback = useCallback(() => setUse3D(false), []);
  const totalSteps = 10;
  const clampedStep = Math.max(0, Math.min(totalSteps, activePlayer.currentStep));
  const progressPercent = clampedStep * 10;
  const remainingSteps = totalSteps - clampedStep;

  return (
    <section
      aria-label="Single Destination Planet and 6 Player Rocket Routes"
      className="cosmic-panel relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-700/70 p-4 sm:p-5"
    >
      {/* Top 4K Specular Hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-400/45 to-transparent"
      />

      {/* Subtle deep-space planetary light gradient near top */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-80"
        style={{
          background: `radial-gradient(circle at 50% 13%, ${planet.accentHex}33 0%, rgba(7,11,22,0) 60%)`,
        }}
      />

      {/* Top Mission Telemetry */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full shrink-0"
              style={{ backgroundColor: activePlayer.color }}
              aria-hidden="true"
            />
            <span className="font-semibold text-white">{activePlayer.name}’s Rocket & Route</span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-400">
              Destination {planet.order} of {PLANET_ORDER.length}
            </span>
          </p>
          <h2 className="font-display text-xl font-bold text-white">
            Ascent to {planet.name}
          </h2>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-[11px] text-slate-400">Step</p>
            <p className="font-mono-tabular text-base font-bold text-sky-300">
              {clampedStep} / {totalSteps}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[11px] text-slate-400">Progress</p>
            <p className="font-mono-tabular text-base font-bold text-amber-300">
              {progressPercent}%
            </p>
          </div>
        </div>
      </div>

      {/* Deep-Space 4K Stage: ONE Destination Planet at Top + Stars, Small Galaxy & Small Black Hole + 6 Rocket Lanes */}
      <div className="cosmic-stage-well relative z-10 my-4 flex h-[390px] sm:h-[430px] w-full select-none flex-col overflow-hidden rounded-xl border border-slate-800/90 p-2.5 sm:p-3.5">
        {/* Multi-layer HiDPI Deep-Space Starfield */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-95"
          style={{
            backgroundImage:
              'radial-gradient(1.6px 1.6px at 8% 15%, #ffffff, transparent), radial-gradient(1.2px 1.2px at 18% 42%, #bae6fd, transparent), radial-gradient(1.8px 1.8px at 26% 74%, #fde68a, transparent), radial-gradient(1px 1px at 34% 28%, #e2e8f0, transparent), radial-gradient(1.5px 1.5px at 44% 12%, #93c5fd, transparent), radial-gradient(1.3px 1.3px at 58% 18%, #fef08a, transparent), radial-gradient(1.6px 1.6px at 69% 38%, #f8fafc, transparent), radial-gradient(1.2px 1.2px at 78% 72%, #bae6fd, transparent), radial-gradient(1.7px 1.7px at 88% 22%, #fde68a, transparent), radial-gradient(1.2px 1.2px at 92% 58%, #e2e8f0, transparent), radial-gradient(1px 1px at 12% 86%, #cbd5e1, transparent), radial-gradient(1.4px 1.4px at 62% 84%, #fed7aa, transparent), radial-gradient(1.1px 1.1px at 48% 54%, #e0f2fe, transparent)',
          }}
        />

        {/* Animated Shooting Star Streak across Upper Deep Space */}
        <div
          aria-hidden="true"
          className="animate-shooting-streak pointer-events-none absolute left-10 top-6 h-[1.5px] w-20 rounded-full bg-gradient-to-r from-transparent via-sky-200 to-white opacity-0"
          style={{ transform: 'rotate(24deg)' }}
        />

        {/* Extra 4-Point Diffraction Sparkling Stars */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 120"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 w-full opacity-90"
        >
          <g fill="#FEF3C7">
            <path d="M44 18 L45.5 23.5 L51 25 L45.5 26.5 L44 32 L42.5 26.5 L37 25 L42.5 23.5 Z" />
            <path d="M132 10 L133 13.5 L136.5 14.5 L133 15.5 L132 19 L131 15.5 L127.5 14.5 L131 13.5 Z" fill="#BAE6FD" />
            <path d="M274 14 L275 18 L279 19 L275 20 L274 24 L273 20 L269 19 L273 18 Z" fill="#E2E8F0" />
            <path d="M356 26 L357.5 31 L362.5 32.5 L357.5 34 L356 39 L354.5 34 L349.5 32.5 L354.5 31 Z" fill="#FDE68A" />
          </g>
        </svg>

        {/* Top Sky Row: Small Spiral Galaxy (left) · Single Destination Planet (center) · Small Black Hole (right) */}
        <div className="relative z-10 flex items-center justify-between px-1 pb-2.5 sm:px-3">
          {/* Small Spiral Galaxy */}
          <div className="flex flex-col items-center opacity-95" title="Distant Spiral Galaxy">
            <svg viewBox="0 0 92 66" className="h-14 w-20 sm:h-16 sm:w-24 drop-shadow-[0_0_14px_rgba(167,139,250,0.35)]" aria-hidden="true">
              <defs>
                <radialGradient id="galaxy-core-4k" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#FEFCE8" stopOpacity="1" />
                  <stop offset="28%" stopColor="#FDE047" stopOpacity="0.82" />
                  <stop offset="56%" stopColor="#A78BFA" stopOpacity="0.48" />
                  <stop offset="82%" stopColor="#38BDF8" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#03060E" stopOpacity="0" />
                </radialGradient>
              </defs>
              <g transform="rotate(-22 46 33)">
                <ellipse cx="46" cy="33" rx="39" ry="15" fill="url(#galaxy-core-4k)" />
                <path
                  d="M14 34 C24 20, 48 18, 63 27 C73 33, 70 43, 52 45"
                  fill="none"
                  stroke="#DDD6FE"
                  strokeOpacity="0.65"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <path
                  d="M78 32 C68 46, 44 48, 29 39 C19 33, 22 23, 40 21"
                  fill="none"
                  stroke="#7DD3FC"
                  strokeOpacity="0.6"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
                <ellipse cx="46" cy="33" rx="8.5" ry="4.5" fill="#FEF9C3" />
                <circle cx="24" cy="27" r="1" fill="#E0F2FE" />
                <circle cx="66" cy="38" r="1.1" fill="#FEF08A" />
              </g>
            </svg>
            <span className="text-[10px] font-medium text-slate-400">Spiral Galaxy</span>
          </div>

          {/* Single Prominent Destination Celestial Body */}
          <div className="flex flex-col items-center justify-center">
            <div className="relative flex items-center justify-center">
              <div
                aria-hidden="true"
                className="animate-orbit-slow absolute -inset-2.5 rounded-full border border-dashed border-sky-300/30"
              />
              <div
                aria-hidden="true"
                className="absolute -inset-1 rounded-full border border-white/10"
              />
              <PlanetImage planet={planet} sizeClass="h-24 w-24 sm:h-28 sm:w-28" />
            </div>
            <p className="mt-1.5 font-display text-sm font-bold text-white text-center">
              {planet.name}{' '}
              <span className="hidden sm:inline text-xs font-medium text-slate-300">
                · {planet.subtitle}
              </span>
            </p>
          </div>

          {/* Small Black Hole with Relativistic Accretion Disk & Lensing */}
          <div className="flex flex-col items-center opacity-95" title="Distant Black Hole">
            <svg viewBox="0 0 92 66" className="h-14 w-20 sm:h-16 sm:w-24 drop-shadow-[0_0_16px_rgba(249,115,22,0.4)]" aria-hidden="true">
              <defs>
                <radialGradient id="bh-glow-4k" cx="50%" cy="50%" r="50%">
                  <stop offset="26%" stopColor="#FB923C" stopOpacity="0.92" />
                  <stop offset="56%" stopColor="#F59E0B" stopOpacity="0.38" />
                  <stop offset="82%" stopColor="#38BDF8" stopOpacity="0.08" />
                  <stop offset="100%" stopColor="#03060E" stopOpacity="0" />
                </radialGradient>
              </defs>
              <ellipse cx="46" cy="33" rx="34" ry="21" fill="url(#bh-glow-4k)" />
              {/* Gravitational lensing halo arc */}
              <circle
                cx="46"
                cy="33"
                r="14.5"
                fill="none"
                stroke="#FDE68A"
                strokeWidth="1.2"
                strokeOpacity="0.55"
              />
              {/* Tilted glowing accretion disk */}
              <ellipse
                cx="46"
                cy="33"
                rx="32"
                ry="8.5"
                transform="rotate(-16 46 33)"
                fill="none"
                stroke="#FBBF24"
                strokeWidth="2.5"
                strokeOpacity="0.9"
              />
              <ellipse
                cx="46"
                cy="33"
                rx="25"
                ry="6"
                transform="rotate(-16 46 33)"
                fill="none"
                stroke="#FB923C"
                strokeWidth="1.5"
                strokeOpacity="0.95"
              />
              {/* Pitch-black Event Horizon + Photon Sphere Rim */}
              <circle
                cx="46"
                cy="33"
                r="11.5"
                fill="#010205"
                stroke="#FED7AA"
                strokeWidth="1.5"
                strokeOpacity="0.95"
              />
            </svg>
            <span className="text-[10px] font-medium text-slate-400">Black Hole</span>
          </div>
        </div>

        {/* 6 Parallel Vertical Rocket Routes Climbing Upward Toward the Single Planet */}
        <div className="relative z-10 grid flex-1 grid-cols-6 gap-1 sm:gap-2">
          {/* Live Three.js 3D PBR Rocket Layer across all 6 lanes */}
          {use3D && (
            <ThreeRocketStage
              players={players}
              activePlayerIndex={activePlayerIndex}
              stepMotion={stepMotion}
              feedbackMode={feedbackMode}
              onFallback={handleFallback}
            />
          )}

          {/* Subtle Orbital Altitude Grid Lines */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-1 inset-y-6 flex flex-col justify-between opacity-25"
          >
            <div className="border-t border-dashed border-sky-400/35" />
            <div className="border-t border-dashed border-slate-500/35" />
            <div className="border-t border-dashed border-slate-500/35" />
            <div className="border-t border-dashed border-slate-500/35" />
          </div>

          {players.map((player, idx) => {
            const isActive = idx === activePlayerIndex;
            const pPlanet = getPlanetById(player.currentPlanetId);
            const pStep = Math.max(0, Math.min(totalSteps, player.currentStep));
            const pPercent = pStep * 10;
            const shipBottomPct = 10 + (pStep / totalSteps) * 72;

            return (
              <button
                key={player.id}
                type="button"
                disabled={disableSwitch}
                onClick={() => onSelectPlayer?.(idx)}
                title={`${player.name}'s Route to ${pPlanet.name} (${pPercent}%)`}
                className={`group relative flex h-full flex-col items-center justify-between rounded-xl border px-1 py-1.5 transition-all focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-amber-400 ${
                  isActive
                    ? 'border-amber-400/80 bg-[#0D1838]/92 shadow-[inset_0_0_24px_rgba(251,191,36,0.12),0_0_18px_rgba(251,191,36,0.12)]'
                    : 'border-slate-800/75 bg-[#060A16]/75 opacity-85 hover:opacity-100 hover:border-slate-600'
                } disabled:cursor-default`}
              >
                {/* Top of Lane: Player's Personal Destination Label */}
                <div className="flex flex-col items-center shrink-0">
                  <span
                    className={`text-[10px] font-bold leading-tight truncate max-w-[54px] sm:max-w-[74px] ${
                      isActive ? 'text-amber-200' : 'text-slate-300'
                    }`}
                  >
                    {pPlanet.name}
                  </span>
                </div>

                {/* Middle of Lane: Vertical Route Track + Player's Own Rocket */}
                <div className="relative my-1 w-full flex-1">
                  {/* Route Rail */}
                  <div className="absolute inset-y-2 left-1/2 -translate-x-1/2 w-1 rounded-full bg-slate-800/95" />

                  {/* Luminous Filled Progress Trail Rising Upward */}
                  <div
                    className="absolute bottom-2 left-1/2 -translate-x-1/2 w-1.5 rounded-full transition-all duration-700 ease-out"
                    style={{
                      height: `calc(${pPercent}% * 0.86)`,
                      background: `linear-gradient(to top, ${player.color}88, ${player.color})`,
                      boxShadow: isActive ? `0 0 12px ${player.color}88` : undefined,
                    }}
                  />

                  {/* Route Step Nodes */}
                  <div className="absolute inset-y-2 left-1/2 -translate-x-1/2 flex flex-col-reverse justify-between items-center">
                    {[0, 2, 4, 6, 8, 10].map((nodeStep) => {
                      const reached = nodeStep <= pStep;
                      return (
                        <span
                          key={nodeStep}
                          className={`h-2 w-2 rounded-full border transition-colors ${
                            reached ? 'border-white/85' : 'border-slate-700 bg-slate-950'
                          }`}
                          style={
                            reached
                              ? {
                                  backgroundColor: player.color,
                                  boxShadow: isActive ? `0 0 6px ${player.color}` : undefined,
                                }
                              : undefined
                          }
                        />
                      );
                    })}
                  </div>

                  {/* Fallback 2D Rocket when WebGL is unavailable */}
                  {!use3D && (
                    <div
                      className={`absolute left-1/2 -translate-x-1/2 translate-y-1/2 z-20 transition-all duration-700 ease-out ${
                        isActive && stepMotion === 'up'
                          ? 'animate-rocket-boost'
                          : isActive && stepMotion === 'down'
                            ? 'animate-rocket-slip'
                            : isActive
                              ? 'animate-gentle-hover'
                              : ''
                      }`}
                      style={{ bottom: `${shipBottomPct}%` }}
                    >
                      <PlayerShipSvg
                        variant={player.shipVariant}
                        color={player.color}
                        sizeClass={isActive ? 'h-12 w-8 sm:h-14 sm:w-9' : 'h-10 w-6 sm:h-11 sm:w-7'}
                        showFlame={isActive}
                        feedbackMode={isActive ? feedbackMode : 'idle'}
                      />
                    </div>
                  )}
                </div>

                {/* Bottom of Lane: Player Name & Route Percentage */}
                <div className="w-full text-center shrink-0">
                  <div className="flex items-center justify-center gap-1">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: player.color }}
                      aria-hidden="true"
                    />
                    <span
                      className={`truncate text-[10px] sm:text-[11px] font-bold max-w-[44px] sm:max-w-[66px] ${
                        isActive ? 'text-white' : 'text-slate-300'
                      }`}
                    >
                      {player.name}
                    </span>
                  </div>
                  <p
                    className={`font-mono-tabular text-[10px] font-bold ${
                      isActive ? 'text-amber-300' : 'text-slate-400'
                    }`}
                  >
                    {pPercent}%
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Active Player Progress Readout */}
      <div className="relative z-10">
        <div className="mb-1.5 flex items-center justify-between text-xs text-slate-300">
          <span>
            {activePlayer.name}’s Route to {planet.name}
          </span>
          <span className="font-mono-tabular font-semibold text-slate-100">
            {remainingSteps === 0
              ? 'Orbit Reached (100%)'
              : `${progressPercent}% · ${remainingSteps} step${remainingSteps === 1 ? '' : 's'} left`}
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full border border-slate-700/80 bg-slate-950/90">
          <div
            className="h-full rounded-full transition-all duration-700 ease-out"
            style={{
              width: `${progressPercent}%`,
              background: `linear-gradient(to right, ${activePlayer.color}, #38BDF8, #FBBF24)`,
              boxShadow: '0 0 12px rgba(56, 189, 248, 0.45)',
            }}
          />
        </div>
      </div>
    </section>
  );
}
