// Full-screen "patch cable" wires behind everything. Pure SVG, no JS cost.
// Pink + a second colour; slow drift so it feels alive without distracting from faces.

export function Wires({ accent = '#2ec4ff' }: { accent?: string }) {
  return (
    <div className="wd-wires" aria-hidden="true">
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <g fill="none" strokeLinecap="round">
          <path className="w1" d="M-80 140 C 300 40, 520 420, 900 260 S 1400 120, 1540 360" stroke="#ff2e93" strokeWidth="2.2" />
          <path className="w2" d="M-60 620 C 260 520, 480 860, 860 700 S 1320 480, 1520 640" stroke={accent} strokeWidth="1.6" />
          <path className="w3" d="M-100 420 C 200 300, 620 640, 980 470 S 1380 300, 1560 520" stroke="#ff2e93" strokeWidth="1" opacity="0.6" />
          <path className="w4" d="M120 -60 C 220 240, 40 520, 300 980" stroke={accent} strokeWidth="1.2" opacity="0.55" />
          <path className="w5" d="M1220 -80 C 1080 260, 1320 560, 1160 980" stroke="#ff2e93" strokeWidth="1.4" opacity="0.5" />
          <path className="w6" d="M-40 820 C 400 760, 900 900, 1500 780" stroke="#39ff88" strokeWidth="1" opacity="0.35" />
        </g>
      </svg>
    </div>
  );
}
