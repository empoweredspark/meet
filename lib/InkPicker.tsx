'use client';

// The pen's colours and thickness. Shows on Josh's buttons and his phone while the pen is on.

import { INKS, inkHex, type Ink } from './stage-core';

export function InkPicker({ ink, onChange }: { ink: Ink; onChange: (c: Partial<Ink>) => void }) {
  return (
    <div className="wd-ink" role="group" aria-label="Pen">
      {INKS.map((k) => (
        <button
          key={k.id}
          type="button"
          className={`wd-ink-dot${ink.color === k.id ? ' picked' : ''}`}
          style={{ '--ink': k.hex } as React.CSSProperties}
          aria-label={`${k.id} pen`}
          aria-pressed={ink.color === k.id}
          title={k.id}
          onClick={() => onChange({ color: k.id })}
        />
      ))}
      <label>
        <span>Thickness</span>
        <input
          type="range"
          min={1}
          max={10}
          step={1}
          value={ink.size}
          aria-label="Pen thickness"
          onChange={(e) => onChange({ size: Number(e.target.value) })}
        />
        <i
          style={{
            width: 2 + ink.size * 2,
            height: 2 + ink.size * 2,
            background: inkHex(ink.color),
          }}
        />
      </label>
    </div>
  );
}
