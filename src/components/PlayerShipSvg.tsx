import { useId } from 'react';

export const SHIP_NAMES = [
  'Starship Mk-I',
  'Twin-Booster Falcon',
  'Delta Wing Shuttle',
  'Nova Interceptor',
  'Orbital Heavy',
  'Deep-Space Voyager',
] as const;

interface PlayerShipSvgProps {
  variant: number;
  color: string;
  sizeClass?: string;
  showFlame?: boolean;
  feedbackMode?: 'idle' | 'correct' | 'wrong';
}

export function PlayerShipSvg({
  variant,
  color,
  sizeClass = 'h-14 w-9',
  showFlame = true,
  feedbackMode = 'idle',
}: PlayerShipSvgProps) {
  const safeVariant = ((variant % 6) + 6) % 6;
  const uid = useId().replace(/:/g, '');
  const gradId = `hull-grad-${safeVariant}-${uid}`;
  const glassId = `cockpit-grad-${safeVariant}-${uid}`;
  const flameId = `flame-grad-${safeVariant}-${uid}`;

  const flamePrimary =
    feedbackMode === 'wrong'
      ? '#FB7185'
      : feedbackMode === 'correct'
        ? '#38BDF8'
        : color;

  return (
    <div className="relative flex flex-col items-center">
      <svg
        viewBox="0 0 64 104"
        className={`${sizeClass} drop-shadow-[0_6px_14px_rgba(2,6,23,0.9)]`}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="22%" stopColor="#94A3B8" />
            <stop offset="48%" stopColor="#FFFFFF" />
            <stop offset="72%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#475569" />
          </linearGradient>
          <linearGradient id={glassId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E0F2FE" />
            <stop offset="45%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#0369A1" />
          </linearGradient>
        </defs>

        {/* Variant 0: Stainless Starship with Forward & Aft Aero Flaps */}
        {safeVariant === 0 && (
          <>
            <path d="M23 22 L12 31 L14 38 L22 36 Z" fill="#1E293B" stroke="#94A3B8" strokeWidth="1" />
            <path d="M41 22 L52 31 L50 38 L42 36 Z" fill="#1E293B" stroke="#94A3B8" strokeWidth="1" />
            <path d="M20 68 L6 88 L10 92 L22 89 Z" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.1" />
            <path d="M44 68 L58 88 L54 92 L42 89 Z" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.1" />
            <path
              d="M21 90 L21 36 C21 20, 26 8, 32 3 C38 8, 43 20, 43 36 L43 90 Z"
              fill={`url(#${gradId})`}
              stroke="#CBD5E1"
              strokeWidth="1.1"
            />
            <line x1="21.5" y1="42" x2="42.5" y2="42" stroke="#475569" strokeWidth="0.8" />
            <rect x="29" y="47" width="6" height="27" rx="2" fill={color} />
            <path d="M27 25 Q32 23 37 25 L36 29 Q32 27.5 28 29 Z" fill={`url(#${glassId})`} stroke="#BAE6FD" strokeWidth="0.9" />
          </>
        )}

        {/* Variant 1: Twin-Booster Falcon Rocket */}
        {safeVariant === 1 && (
          <>
            <rect x="11" y="44" width="8" height="44" rx="4" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
            <rect x="45" y="44" width="8" height="44" rx="4" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
            <path d="M11 46 L15 36 L19 46 Z" fill={color} />
            <path d="M45 46 L49 36 L53 46 Z" fill={color} />
            <path
              d="M22 90 L22 32 C22 18, 26 8, 32 3 C38 8, 42 18, 42 32 L42 90 Z"
              fill={`url(#${gradId})`}
              stroke="#CBD5E1"
              strokeWidth="1.1"
            />
            <path d="M24 21 C26 12, 29 6, 32 3 C35 6, 38 12, 40 21 Z" fill={color} />
            <circle cx="32" cy="36" r="5" fill={`url(#${glassId})`} stroke="#E0F2FE" strokeWidth="1.3" />
            <circle cx="30.5" cy="34.5" r="1.2" fill="#FFFFFF" opacity="0.9" />
          </>
        )}

        {/* Variant 2: Delta-Wing Orbital Shuttle */}
        {safeVariant === 2 && (
          <>
            <path d="M22 36 L5 84 L22 84 Z" fill={color} stroke="#F1F5F9" strokeWidth="1" />
            <path d="M42 36 L59 84 L42 84 Z" fill={color} stroke="#F1F5F9" strokeWidth="1" />
            <path
              d="M22 88 L22 34 C22 18, 27 8, 32 4 C37 8, 42 18, 42 34 L42 88 Z"
              fill={`url(#${gradId})`}
              stroke="#CBD5E1"
              strokeWidth="1.1"
            />
            <path d="M26 24 Q32 20 38 24 L37 31 Q32 29 27 31 Z" fill={`url(#${glassId})`} stroke="#BAE6FD" strokeWidth="1.1" />
            <rect x="30.5" y="54" width="3" height="28" rx="1.5" fill={color} />
          </>
        )}

        {/* Variant 3: Nova Sleek Interceptor */}
        {safeVariant === 3 && (
          <>
            <path d="M23 50 L8 76 L21 82 Z" fill="#1E293B" stroke={color} strokeWidth="1.4" />
            <path d="M41 50 L56 76 L43 82 Z" fill="#1E293B" stroke={color} strokeWidth="1.4" />
            <path
              d="M23 90 L21 44 C21 24, 27 10, 32 3 C37 10, 43 24, 43 44 L41 90 Z"
              fill={`url(#${gradId})`}
              stroke="#CBD5E1"
              strokeWidth="1.1"
            />
            <polygon points="32,14 27,28 37,28" fill={color} />
            <ellipse cx="32" cy="40" rx="4.5" ry="7" fill={`url(#${glassId})`} stroke="#E0F2FE" strokeWidth="1.1" />
            <ellipse cx="30.8" cy="38" rx="1.2" ry="2.2" fill="#FFFFFF" opacity="0.85" />
          </>
        )}

        {/* Variant 4: Orbital Heavy Explorer */}
        {safeVariant === 4 && (
          <>
            <path d="M18 62 L7 88 L20 88 Z" fill={color} stroke="#E2E8F0" strokeWidth="1" />
            <path d="M46 62 L57 88 L44 88 Z" fill={color} stroke="#E2E8F0" strokeWidth="1" />
            <path
              d="M19 88 L19 32 C19 18, 25 7, 32 4 C39 7, 45 18, 45 32 L45 88 Z"
              fill={`url(#${gradId})`}
              stroke="#CBD5E1"
              strokeWidth="1.1"
            />
            <rect x="19" y="52" width="26" height="8" fill={color} />
            <circle cx="32" cy="30" r="5.5" fill={`url(#${glassId})`} stroke="#E0F2FE" strokeWidth="1.4" />
            <circle cx="30.3" cy="28.3" r="1.4" fill="#FFFFFF" opacity="0.9" />
            <rect x="24" y="88" width="16" height="5" rx="1.5" fill="#334155" />
          </>
        )}

        {/* Variant 5: Deep-Space Voyager */}
        {safeVariant === 5 && (
          <>
            <path d="M22 28 L13 42 L22 44 Z" fill={color} />
            <path d="M42 28 L51 42 L42 44 Z" fill={color} />
            <path d="M21 64 L9 88 L22 86 Z" fill="#1E293B" stroke={color} strokeWidth="1.2" />
            <path d="M43 64 L55 88 L42 86 Z" fill="#1E293B" stroke={color} strokeWidth="1.2" />
            <path
              d="M22 89 L22 30 C22 16, 26 7, 32 3 C38 7, 42 16, 42 30 L42 89 Z"
              fill={`url(#${gradId})`}
              stroke="#CBD5E1"
              strokeWidth="1.1"
            />
            <circle cx="32" cy="24" r="4.5" fill={color} stroke="#F8FAFC" strokeWidth="1.2" />
            <circle cx="32" cy="40" r="4.5" fill={`url(#${glassId})`} stroke="#E0F2FE" strokeWidth="1.1" />
            <rect x="29.5" y="52" width="5" height="24" rx="2" fill={color} />
          </>
        )}

        {/* Engine Bell Base */}
        <path d="M25 90 L23 95 L41 95 L39 90 Z" fill="#1E293B" stroke="#94A3B8" strokeWidth="0.9" />
      </svg>

      {showFlame && (
        <svg
          viewBox="0 0 32 42"
          className={`-mt-2 h-6 w-4.5 ${
            feedbackMode === 'correct'
              ? 'scale-125'
              : feedbackMode === 'wrong'
                ? 'scale-75 opacity-60'
                : ''
          } animate-thruster`}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={flameId} x1="50%" y1="0%" x2="50%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.98" />
              <stop offset="35%" stopColor={flamePrimary} stopOpacity="0.92" />
              <stop offset="100%" stopColor={flamePrimary} stopOpacity="0" />
            </linearGradient>
          </defs>
          <polygon points="16,42 3,3 16,10 29,3" fill={`url(#${flameId})`} />
          <polygon points="16,25 10,5 16,10 22,5" fill="#FEF9C3" />
        </svg>
      )}
    </div>
  );
}
