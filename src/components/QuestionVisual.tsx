import { QuestionVisual as VisualType } from '../types/game';

interface QuestionVisualProps {
  visual: VisualType;
}

export function QuestionVisual({ visual }: QuestionVisualProps) {
  if (visual.type === 'shape') {
    const color = visual.color;
    return (
      <div className="flex items-center justify-center rounded-xl border border-slate-800 bg-[#080D1B] p-4">
        <svg viewBox="0 0 120 100" className="h-24 w-28" aria-label={`${visual.shape} diagram`}>
          {visual.shape === 'triangle' && (
            <polygon
              points="60,12 106,86 14,86"
              fill={`${color}28`}
              stroke={color}
              strokeWidth="4"
              strokeLinejoin="round"
            />
          )}
          {visual.shape === 'square' && (
            <rect
              x="24"
              y="14"
              width="72"
              height="72"
              rx="4"
              fill={`${color}28`}
              stroke={color}
              strokeWidth="4"
            />
          )}
          {visual.shape === 'rectangle' && (
            <rect
              x="12"
              y="24"
              width="96"
              height="52"
              rx="4"
              fill={`${color}28`}
              stroke={color}
              strokeWidth="4"
            />
          )}
          {visual.shape === 'circle' && (
            <circle
              cx="60"
              cy="50"
              r="36"
              fill={`${color}28`}
              stroke={color}
              strokeWidth="4"
            />
          )}
          {visual.shape === 'pentagon' && (
            <polygon
              points="60,10 102,40 86,88 34,88 18,40"
              fill={`${color}28`}
              stroke={color}
              strokeWidth="4"
              strokeLinejoin="round"
            />
          )}
          {visual.shape === 'hexagon' && (
            <polygon
              points="35,14 85,14 106,50 85,86 35,86 14,50"
              fill={`${color}28`}
              stroke={color}
              strokeWidth="4"
              strokeLinejoin="round"
            />
          )}
        </svg>
      </div>
    );
  }

  if (visual.type === 'fraction_bar') {
    const segments = Array.from({ length: visual.denominator }, (_, idx) => idx < visual.numerator);
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-slate-800 bg-[#080D1B] p-4">
        <div
          className="flex h-10 w-60 overflow-hidden rounded-lg border border-slate-600"
          role="img"
          aria-label={`Fraction bar with ${visual.numerator} of ${visual.denominator} parts shaded`}
        >
          {segments.map((filled, idx) => (
            <div
              key={idx}
              className="flex-1 border-r border-slate-700 last:border-r-0 transition-colors"
              style={{
                backgroundColor: filled ? visual.accentColor : 'rgba(30, 41, 59, 0.5)',
              }}
            />
          ))}
        </div>
        <span className="text-xs text-slate-400">Shaded Fuel Cells</span>
      </div>
    );
  }

  if (visual.type === 'rectangle_dimensions') {
    const isArea = visual.highlight === 'area';
    return (
      <div className="flex items-center justify-center rounded-xl border border-slate-800 bg-[#080D1B] p-4">
        <svg
          viewBox="0 0 180 110"
          className="h-24 w-44"
          aria-label={`Rectangle ${visual.width} ${visual.unit} by ${visual.height} ${visual.unit}`}
        >
          <rect
            x="28"
            y="24"
            width="112"
            height="62"
            rx="3"
            fill={isArea ? 'rgba(56, 189, 248, 0.22)' : 'rgba(245, 158, 11, 0.08)'}
            stroke={isArea ? '#38BDF8' : '#F59E0B'}
            strokeWidth="3.5"
          />
          <text
            x="84"
            y="16"
            textAnchor="middle"
            fill="#E2E8F0"
            fontSize="13"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
          >
            {visual.width} {visual.unit}
          </text>
          <text
            x="156"
            y="59"
            textAnchor="middle"
            fill="#E2E8F0"
            fontSize="13"
            fontFamily="JetBrains Mono, monospace"
            fontWeight="700"
          >
            {visual.height} {visual.unit}
          </text>
        </svg>
      </div>
    );
  }

  if (visual.type === 'clock') {
    const minuteAngle = (visual.minutes / 60) * 360;
    const hourAngle = ((visual.hours % 12) + visual.minutes / 60) * 30;
    return (
      <div className="flex items-center justify-center rounded-xl border border-slate-800 bg-[#080D1B] p-3">
        <svg viewBox="0 0 120 120" className="h-28 w-28" aria-label="Analog clock">
          <circle cx="60" cy="60" r="50" fill="#0F172A" stroke="#475569" strokeWidth="3" />
          {[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((n, i) => {
            const rad = ((i * 30 - 90) * Math.PI) / 180;
            const x = 60 + Math.cos(rad) * 38;
            const y = 60 + Math.sin(rad) * 38 + 3.5;
            return (
              <text
                key={n}
                x={x}
                y={y}
                textAnchor="middle"
                fill="#CBD5E1"
                fontSize="9"
                fontWeight="700"
              >
                {n}
              </text>
            );
          })}
          {/* Hour hand */}
          <line
            x1="60"
            y1="60"
            x2={60 + Math.cos(((hourAngle - 90) * Math.PI) / 180) * 24}
            y2={60 + Math.sin(((hourAngle - 90) * Math.PI) / 180) * 24}
            stroke="#F59E0B"
            strokeWidth="4"
            strokeLinecap="round"
          />
          {/* Minute hand */}
          <line
            x1="60"
            y1="60"
            x2={60 + Math.cos(((minuteAngle - 90) * Math.PI) / 180) * 34}
            y2={60 + Math.sin(((minuteAngle - 90) * Math.PI) / 180) * 34}
            stroke="#38BDF8"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <circle cx="60" cy="60" r="3.5" fill="#F8FAFC" />
        </svg>
      </div>
    );
  }

  if (visual.type === 'angle') {
    const rad = (visual.degrees * Math.PI) / 180;
    const x2 = 30 + Math.cos(-rad) * 65;
    const y2 = 76 + Math.sin(-rad) * 65;
    return (
      <div className="flex items-center justify-center rounded-xl border border-slate-800 bg-[#080D1B] p-3">
        <svg viewBox="0 0 130 96" className="h-24 w-32" aria-label={`${visual.label} angle`}>
          <line x1="30" y1="76" x2="105" y2="76" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="30" y1="76" x2={x2} y2={y2} stroke="#F59E0B" strokeWidth="3.5" strokeLinecap="round" />
          <circle cx="30" cy="76" r="4" fill="#F8FAFC" />
          <text x="64" y="54" fill="#FDE68A" fontSize="13" fontWeight="700" fontFamily="JetBrains Mono, monospace">
            {visual.label}
          </text>
        </svg>
      </div>
    );
  }

  if (visual.type === 'star_groups') {
    const groups = Array.from({ length: visual.groups }, (_, g) => g);
    return (
      <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-slate-800 bg-[#080D1B] p-3">
        {groups.map((g) => (
          <div
            key={g}
            className="flex flex-wrap items-center justify-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900/80 px-2.5 py-1.5 max-w-[110px]"
          >
            {Array.from({ length: visual.perGroup }, (_, s) => (
              <span key={s} className="inline-block h-2.5 w-2.5 rounded-full bg-amber-400" />
            ))}
          </div>
        ))}
      </div>
    );
  }

  return null;
}
