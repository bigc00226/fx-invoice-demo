import { useId, type ReactNode } from "react";

function safeId(raw: string) {
  return "i" + raw.replace(/[^a-zA-Z0-9_-]/g, "");
}

/** にじみのある丸い社判 */
export function RoundStamp({
  top,
  center,
  bottom,
  color = "#c0262d",
  size = 112,
  rotate = -14,
  className,
}: {
  top: string;
  center: string[];
  bottom?: string;
  color?: string;
  size?: number;
  rotate?: number;
  className?: string;
}) {
  const id = safeId(useId());
  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      className={className}
      style={{ transform: `rotate(${rotate}deg)`, opacity: 0.8, mixBlendMode: "multiply" }}
      aria-hidden
    >
      <defs>
        <filter id={`${id}-rough`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="4" />
          <feDisplacementMap in="SourceGraphic" scale="2.4" />
        </filter>
        <path id={`${id}-top`} d="M 18 60 A 42 42 0 0 1 102 60" />
        <path id={`${id}-bot`} d="M 22 66 A 38 38 0 0 0 98 66" />
      </defs>
      <g filter={`url(#${id}-rough)`} fill="none" stroke={color}>
        <circle cx="60" cy="60" r="56" strokeWidth="3.2" />
        <circle cx="60" cy="60" r="38" strokeWidth="1.3" />
        <text fill={color} stroke="none" fontSize="10.5" fontWeight="700" letterSpacing="1.2" fontFamily="Arial, sans-serif">
          <textPath href={`#${id}-top`} startOffset="50%" textAnchor="middle">
            {top}
          </textPath>
        </text>
        {bottom && (
          <text fill={color} stroke="none" fontSize="8.5" fontWeight="700" letterSpacing="1" fontFamily="Arial, sans-serif">
            <textPath href={`#${id}-bot`} startOffset="50%" textAnchor="middle">
              {bottom}
            </textPath>
          </text>
        )}
        {center.map((c, i) => (
          <text
            key={c}
            x="60"
            y={60 + (i - (center.length - 1) / 2) * 13 + 4}
            fill={color}
            stroke="none"
            fontSize={i === 0 && center.length > 1 ? "11" : "13"}
            fontWeight="800"
            textAnchor="middle"
            fontFamily="Arial, sans-serif"
          >
            {c}
          </text>
        ))}
      </g>
    </svg>
  );
}

/** 香港の店でよく使われる角印（チョップ） */
export function SquareChop({ chars, color = "#c0262d", size = 74, rotate = 6 }: { chars: string[]; color?: string; size?: number; rotate?: number }) {
  const id = safeId(useId());
  return (
    <svg viewBox="0 0 80 80" width={size} height={size} style={{ transform: `rotate(${rotate}deg)`, opacity: 0.82, mixBlendMode: "multiply" }} aria-hidden>
      <defs>
        <filter id={`${id}-rough`}>
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="9" />
          <feDisplacementMap in="SourceGraphic" scale="2" />
        </filter>
      </defs>
      <g filter={`url(#${id}-rough)`}>
        <rect x="3" y="3" width="74" height="74" rx="3" fill="none" stroke={color} strokeWidth="3.5" />
        {chars.map((c, i) => (
          <text
            key={i}
            x={i < 2 ? 56 : 24}
            y={i % 2 === 0 ? 36 : 66}
            fill={color}
            fontSize="27"
            fontWeight="700"
            textAnchor="middle"
            fontFamily='"PingFang TC","Microsoft JhengHei","Noto Sans TC",serif'
          >
            {c}
          </text>
        ))}
      </g>
    </svg>
  );
}

/** 手書きのサイン */
export function Signature({ color = "#1e3a8a", width = 120, variant = 0 }: { color?: string; width?: number; variant?: number }) {
  const paths = [
    "M4 30 C 14 6, 22 6, 20 26 S 30 40, 38 18 S 52 4, 50 24 S 62 34, 72 14 C 78 4, 84 30, 96 22 S 112 12, 118 18",
    "M6 26 C 18 10, 26 34, 34 16 C 40 2, 46 30, 56 20 C 64 12, 66 30, 78 22 C 88 16, 92 8, 100 18 L 116 24",
  ];
  return (
    <svg viewBox="0 0 122 40" width={width} height={(width * 40) / 122} aria-hidden>
      <path d={paths[variant % paths.length]} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />
    </svg>
  );
}

/** 手書き文字（青インク） */
export function Hand({ children, rotate = -3, className, size = 19 }: { children: ReactNode; rotate?: number; className?: string; size?: number }) {
  return (
    <span
      className={`font-hand font-bold text-[#1d4ed8] ${className ?? ""}`}
      style={{ fontSize: size, display: "inline-block", transform: `rotate(${rotate}deg)`, lineHeight: 1 }}
    >
      {children}
    </span>
  );
}

/** 印字の上に引かれた手書きの取消線 */
export function Struck({ children }: { children: ReactNode }) {
  return (
    <span className="relative inline-block">
      {children}
      <svg className="pointer-events-none absolute -inset-x-1 top-1/2 h-3 w-[calc(100%+8px)] -translate-y-1/2" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden>
        <path d="M1 7 C 30 4, 60 6, 99 2" stroke="#1d4ed8" strokeWidth="1.6" fill="none" vectorEffect="non-scaling-stroke" />
        <path d="M2 9 C 35 6, 70 7, 98 4" stroke="#1d4ed8" strokeWidth="1.2" fill="none" vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}
