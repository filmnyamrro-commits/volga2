import { useState } from 'react';
import { Check, RotateCcw, RotateCw, Star, Users } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { getPlanetById, PLANET_ORDER } from '../data/planets';
import { PlayerProfile, STEP_PERCENT } from '../types/game';
import { Rocket3DThumb } from './Rocket3DThumb';

interface PlayerSpinWheelProps {
  players: PlayerProfile[];
  activePlayerIndex: number;
  turnOrder: number[];
  currentTurnSlot: number;
  needsSpin: boolean;
  disabled: boolean;
  onPlayerSelected: (index: number) => void;
  onStartRound: () => void;
  onResetTurns: () => void;
}

export function formatTurnOrdinal(turnNumber: number): string {
  if (turnNumber === 1) return '1st';
  if (turnNumber === 2) return '2nd';
  if (turnNumber === 3) return '3rd';
  return `${turnNumber}th`;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeWedge(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    'M',
    cx,
    cy,
    'L',
    start.x,
    start.y,
    'A',
    r,
    r,
    0,
    largeArcFlag,
    0,
    end.x,
    end.y,
    'Z',
  ].join(' ');
}

function shortWheelName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length <= 10) return trimmed;
  return `${trimmed.slice(0, 9)}…`;
}

export function PlayerSpinWheel({
  players,
  activePlayerIndex,
  turnOrder,
  currentTurnSlot,
  needsSpin,
  disabled,
  onPlayerSelected,
  onStartRound,
  onResetTurns,
}: PlayerSpinWheelProps) {
  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);

  const count = players.length; // 6 players
  const sliceAngle = 360 / count;
  const activePlayer = players[activePlayerIndex] ?? players[0];
  const activePlanet = getPlanetById(activePlayer.currentPlanetId);

  const eligibleIndices = players
    .map((_, idx) => idx)
    .filter((idx) => !turnOrder.includes(idx));
  const isDraftingTurns = turnOrder.length < count;
  const allTurnsAssigned = turnOrder.length >= count;
  const remainingCount = eligibleIndices.length;

  const lastAssignedIdx = turnOrder.length > 0 ? turnOrder[turnOrder.length - 1] : null;
  const lastAssignedPlayer = lastAssignedIdx !== null ? players[lastAssignedIdx] : null;
  const nextTurnNumber = turnOrder.length + 1;
  const firstTurnPlayer = turnOrder.length > 0 ? players[turnOrder[0]] : players[0];

  const handleActionClick = () => {
    if (isSpinning) return;
    if (needsSpin && allTurnsAssigned) {
      soundEngine.playClick();
      onStartRound();
      return;
    }
    if (disabled || eligibleIndices.length === 0) return;

    setIsSpinning(true);
    soundEngine.playSpin();

    // Only pick from players who do NOT have a turn slot yet in this round
    const chosenIndex = eligibleIndices[Math.floor(Math.random() * eligibleIndices.length)];

    const wedgeCenterAngle = chosenIndex * sliceAngle + sliceAngle / 2;
    const targetMod = (360 - wedgeCenterAngle) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const deltaMod = (targetMod - currentMod + 360) % 360;
    const extraSpins = 4 * 360;
    const nextRotation = rotation + extraSpins + deltaMod;

    setRotation(nextRotation);

    window.setTimeout(() => {
      setIsSpinning(false);
      onPlayerSelected(chosenIndex);
    }, 2100);
  };

  const canClickButton = !isSpinning && (needsSpin && allTurnsAssigned ? true : !disabled);

  return (
    <section
      id="spinwheel-panel"
      aria-label={`${count}-Player Turn Spinwheel`}
      className={`cosmic-panel relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border p-4 sm:p-5 transition-all ${
        needsSpin && !isSpinning
          ? 'border-amber-400/80 ring-1 ring-amber-400/30 shadow-[0_0_32px_rgba(251,191,36,0.1)]'
          : 'border-slate-700/75'
      }`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/45 to-transparent"
      />

      <div className="relative z-10 flex h-full flex-col justify-between gap-4 md:flex-row md:items-center md:gap-5 lg:gap-6">
        {/* Left: Precision 4K 6-Player SVG Spinwheel + Spin CTA */}
        <div className="flex flex-col items-center gap-4 sm:flex-row md:w-[345px] lg:w-[390px] md:shrink-0">
          <div className="relative flex h-32 w-32 shrink-0 items-center justify-center sm:h-34 sm:w-34">
            {/* Top Pointer Fin */}
            <div aria-hidden="true" className="absolute -top-2 left-1/2 z-20 -translate-x-1/2">
              <svg viewBox="0 0 24 20" className="h-5 w-6 drop-shadow-[0_3px_8px_rgba(0,0,0,0.9)]">
                <polygon
                  points="12,19 2,1 22,1"
                  fill="#FBBF24"
                  stroke="#0F172A"
                  strokeWidth="1.6"
                />
                <circle cx="12" cy="5.5" r="2" fill="#FEF9C3" />
              </svg>
            </div>

            <svg
              viewBox="0 0 220 220"
              className="h-full w-full rounded-full drop-shadow-[0_0_26px_rgba(56,189,248,0.2)]"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: isSpinning
                  ? 'transform 2.1s cubic-bezier(0.14, 0.86, 0.22, 1)'
                  : 'none',
              }}
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="wheel-bezel-4k" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#94A3B8" />
                  <stop offset="50%" stopColor="#1E293B" />
                  <stop offset="100%" stopColor="#64748B" />
                </linearGradient>
                <radialGradient id="wheel-sheen-4k" cx="34%" cy="30%" r="68%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.24" />
                  <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.03" />
                  <stop offset="100%" stopColor="#020617" stopOpacity="0.32" />
                </radialGradient>
              </defs>

              {/* Outer Precision Metallic Bezel */}
              <circle cx="110" cy="110" r="108" fill="url(#wheel-bezel-4k)" />
              <circle cx="110" cy="110" r="102" fill="#060B18" />

              {/* 24 Precision Degree Rim Ticks */}
              {Array.from({ length: 24 }).map((_, tickIdx) => {
                const angle = tickIdx * 15;
                const p1 = polarToCartesian(110, 110, 102, angle);
                const p2 = polarToCartesian(110, 110, 106.5, angle);
                return (
                  <line
                    key={tickIdx}
                    x1={p1.x}
                    y1={p1.y}
                    x2={p2.x}
                    y2={p2.y}
                    stroke={tickIdx % 4 === 0 ? '#FBBF24' : '#CBD5E1'}
                    strokeWidth={tickIdx % 4 === 0 ? '2' : '1'}
                    strokeOpacity={tickIdx % 4 === 0 ? '0.95' : '0.5'}
                  />
                );
              })}

              {players.map((player, idx) => {
                const start = idx * sliceAngle;
                const end = start + sliceAngle;
                const mid = start + sliceAngle / 2;
                const labelPos = polarToCartesian(110, 110, 64, mid);
                const assignedSlot = turnOrder.indexOf(idx);
                const alreadyAssigned = assignedSlot !== -1;
                const isDimmed =
                  needsSpin
                    ? alreadyAssigned && idx !== lastAssignedIdx
                    : assignedSlot !== -1 && assignedSlot < currentTurnSlot;

                return (
                  <g key={player.id}>
                    <path
                      d={describeWedge(110, 110, 99, start, end)}
                      fill={player.color}
                      fillOpacity={isDimmed ? 0.34 : 1}
                      stroke="#080D1B"
                      strokeWidth="2.5"
                    />
                    <text
                      x={labelPos.x}
                      y={labelPos.y}
                      fill="#FFFFFF"
                      fillOpacity={isDimmed ? 0.55 : 1}
                      fontSize="11.5"
                      fontWeight="800"
                      fontFamily="Plus Jakarta Sans, sans-serif"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${mid}, ${labelPos.x}, ${labelPos.y})`}
                    >
                      {shortWheelName(player.name)}
                    </text>
                  </g>
                );
              })}

              {/* 4K Optical Lighting Sheen Overlay */}
              <circle cx="110" cy="110" r="99" fill="url(#wheel-sheen-4k)" pointerEvents="none" />

              {/* Center Precision Hub */}
              <circle cx="110" cy="110" r="21" fill="#0B1124" stroke="#FBBF24" strokeWidth="3" />
              <circle cx="110" cy="110" r="14" fill="#1E293B" stroke="#94A3B8" strokeWidth="1" />
              <circle cx="110" cy="110" r="6" fill="#FBBF24" />
            </svg>
          </div>

          <div className="flex flex-1 flex-col items-center text-center sm:items-start sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-1.5 text-xs font-semibold text-sky-300">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Turn Order Wheel</span>
              <span className="text-slate-500" aria-hidden="true">·</span>
              <span className="font-mono-tabular text-slate-300">
                {needsSpin
                  ? `${turnOrder.length}/${count} spun`
                  : `Turn ${currentTurnSlot + 1}/${count}`}
              </span>
            </div>

            {isSpinning ? (
              <p className="mt-1 font-display text-lg font-bold text-white">
                Picking {formatTurnOrdinal(nextTurnNumber)} turn...
              </p>
            ) : needsSpin ? (
              isDraftingTurns ? (
                <div className="mt-1">
                  <p className="text-xs font-semibold text-amber-300">
                    {lastAssignedPlayer
                      ? `${lastAssignedPlayer.name} got ${formatTurnOrdinal(turnOrder.length)} turn!`
                      : `New Round · ${remainingCount} players left`}
                  </p>
                  <p className="font-display text-base sm:text-lg font-extrabold text-white">
                    {turnOrder.length === 0
                      ? 'Spin for 1st turn'
                      : `Spin again for ${formatTurnOrdinal(nextTurnNumber)} turn`}
                  </p>
                </div>
              ) : (
                <div className="mt-1">
                  <p className="text-xs font-semibold text-emerald-300">
                    {lastAssignedPlayer
                      ? `${lastAssignedPlayer.name} got ${formatTurnOrdinal(turnOrder.length)} turn! All ${count} turns set.`
                      : `All ${count} turns are set!`}
                  </p>
                  <p className="font-display text-base sm:text-lg font-extrabold text-white">
                    1st Turn: <span className="text-amber-300">{firstTurnPlayer.name}</span>
                  </p>
                </div>
              )
            ) : (
              <div className="mt-1">
                <p className="text-xs text-slate-400">
                  {formatTurnOrdinal(currentTurnSlot + 1)} Turn · {activePlanet.name} ·{' '}
                  {Math.min(100, activePlayer.currentStep * STEP_PERCENT)}%
                </p>
                <p className="font-display text-lg font-extrabold text-amber-300">
                  {activePlayer.name}{' '}
                  <span className="text-sm font-semibold text-sky-300">
                    · G{activePlayer.grade}
                  </span>
                </p>
              </div>
            )}

            <div className="mt-2.5 flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <button
                id="spin-for-player-btn"
                type="button"
                onClick={handleActionClick}
                disabled={!canClickButton}
                className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 font-display text-sm font-bold transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400 ${
                  !canClickButton
                    ? 'border border-slate-700 bg-slate-900/90 text-slate-500 cursor-not-allowed'
                    : allTurnsAssigned && needsSpin
                      ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300 shadow-[0_6px_22px_rgba(52,211,153,0.28)]'
                      : 'bg-amber-400 text-slate-950 hover:bg-amber-300 shadow-[0_6px_22px_rgba(251,191,36,0.28)]'
                }`}
              >
                <RotateCw
                  className={`h-4 w-4 ${isSpinning ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>
                  {isSpinning
                    ? 'Spinning...'
                    : needsSpin
                      ? isDraftingTurns
                        ? `Spin for ${formatTurnOrdinal(nextTurnNumber)} Turn`
                        : `Start 1st Turn: ${shortWheelName(firstTurnPlayer.name)}`
                      : `${formatTurnOrdinal(currentTurnSlot + 1)} Turn · Locked Until Sun`}
                </span>
              </button>

              {turnOrder.length > 0 && (
                <button
                  type="button"
                  onClick={onResetTurns}
                  disabled={isSpinning}
                  title="Reset all players' turns and spin the wheel again"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-600/90 bg-[#0B1226] px-3 py-2 font-display text-xs font-bold text-slate-200 transition-colors hover:border-rose-400/80 hover:bg-rose-950/40 hover:text-rose-200 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Reset Turns</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right/Bottom: Compact Player Roster with 3D Rocket Icons & Assigned Turn Order */}
        <div
          className={`grid flex-1 grid-cols-2 gap-2 ${
            count === 2
              ? 'sm:grid-cols-2'
              : count === 3
                ? 'sm:grid-cols-3'
                : count === 4
                  ? 'sm:grid-cols-2 xl:grid-cols-4'
                  : count === 5
                    ? 'sm:grid-cols-3 xl:grid-cols-5'
                    : 'sm:grid-cols-3 xl:grid-cols-6'
          }`}
        >
          {players.map((player, idx) => {
            const turnSlot = turnOrder.indexOf(idx);
            const hasAssignedTurn = turnSlot !== -1;
            const turnLabel = hasAssignedTurn ? formatTurnOrdinal(turnSlot + 1) : null;
            const isActive = !needsSpin && idx === activePlayerIndex;
            const isJustSpun = needsSpin && idx === lastAssignedIdx;
            const hasPlayedThisRound = !needsSpin && hasAssignedTurn && turnSlot < currentTurnSlot;
            const playerPlanet = getPlanetById(player.currentPlanetId);
            const routePct = Math.min(100, player.currentStep * STEP_PERCENT);

            return (
              <div
                key={player.id}
                className={`flex flex-col justify-between rounded-xl border px-2.5 py-1.5 text-left transition-all ${
                  isActive
                    ? 'border-amber-400 bg-[#142042] ring-1 ring-amber-400/45 shadow-[0_0_18px_rgba(251,191,36,0.14)]'
                    : isJustSpun
                      ? 'border-emerald-400/80 bg-[#102438] ring-1 ring-emerald-400/35'
                      : hasPlayedThisRound
                        ? 'border-slate-800/75 bg-[#060913]/85 opacity-75'
                        : 'border-slate-700/80 bg-[#080E1E]/95'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="inline-flex items-center gap-1 min-w-0">
                    <Rocket3DThumb
                      variant={player.shipVariant}
                      color={player.color}
                      sizeClass="h-6 w-4 shrink-0"
                      alt={`${player.name} 3D Rocket`}
                    />
                    <span className="truncate text-[11px] font-bold text-white">{player.name}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 shrink-0 font-mono-tabular text-[10px] font-semibold">
                    {turnLabel ? (
                      <span
                        className={`inline-flex items-center gap-0.5 rounded px-1 py-0.2 text-[9px] font-bold ${
                          isActive
                            ? 'bg-amber-400 text-slate-950'
                            : hasPlayedThisRound
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-sky-500/20 text-sky-200'
                        }`}
                      >
                        {hasPlayedThisRound && (
                          <Check className="h-2.5 w-2.5 text-emerald-300" aria-label="Turn completed this round" />
                        )}
                        {turnLabel}
                      </span>
                    ) : (
                      <span className="text-slate-500">G{player.grade}</span>
                    )}
                  </span>
                </div>

                {/* Individual Route Status */}
                <div className="mt-1 flex items-center justify-between text-[10px] text-slate-300">
                  <span className="truncate font-medium text-slate-200">{playerPlanet.name}</span>
                  <span className="font-mono-tabular font-semibold text-amber-300">
                    {routePct}%
                  </span>
                </div>

                <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-950">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${routePct}%`,
                      backgroundColor: player.color,
                    }}
                  />
                </div>

                <div className="mt-1 flex items-center justify-between font-mono-tabular text-[10px]">
                  <span className="inline-flex items-center gap-0.5 text-amber-300">
                    <Star className="h-2.5 w-2.5 fill-amber-300" aria-hidden="true" />
                    {player.stars}
                  </span>
                  <span className="text-slate-400">
                    G{player.grade} · {player.completedMissions.length}/{PLANET_ORDER.length}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
