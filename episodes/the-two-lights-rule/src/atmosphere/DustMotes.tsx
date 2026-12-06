/**
 * DustMotes.tsx — Mulberry32 deterministic floating motes sparking brightly ONLY inside the narrow inner god-ray core,
 * plus knock/creak-loosened ceiling dust motes triggered by SFX impact timestamps.
 */
import React from 'react';
import { PALETTE } from '../HOUSE_BIBLE';
import { mulberry32 } from '../rigs/interpolation';

export interface BeamZone {
  originX: number;
  originY: number;
  targetX: number;
  targetY: number;
  innerHalfWidth: number;
  color: string;
}

export const DustMotes: React.FC<{
  seed: number;
  tSec: number;
  beams: BeamZone[];
  impactTimes?: number[];
  count?: number;
}> = ({ seed, tSec, beams, impactTimes = [], count = 34 }) => {
  const rng = mulberry32(seed);
  const motes = Array.from({ length: count }, (_, idx) => ({
    id: idx,
    x0: 140 + rng() * 1640,
    y0: 150 + rng() * 680,
    vx: (rng() - 0.5) * 14,
    vy: -4 - rng() * 9,
    r: 1.1 + rng() * 1.9,
    phase: rng() * Math.PI * 2,
  }));

  const isInsideBeam = (mx: number, my: number): { lit: boolean; color: string } => {
    for (const b of beams) {
      if (my < b.originY || my > b.targetY) continue;
      const frac = (my - b.originY) / Math.max(1, b.targetY - b.originY);
      const cx = b.originX + (b.targetX - b.originX) * frac;
      const hw = 10 + b.innerHalfWidth * frac;
      if (Math.abs(mx - cx) <= hw) {
        return { lit: true, color: b.color };
      }
    }
    return { lit: false, color: PALETTE.moonCore };
  };

  // Dislodged ceiling dust motes falling into beam after impact SFX
  const dislodged: Array<{ x: number; y: number; r: number; op: number; key: string }> = [];
  impactTimes.forEach((impT, idx) => {
    const dt = tSec - impT;
    if (dt >= 0 && dt < 4.5 && beams.length > 0) {
      const b = beams[idx % beams.length];
      const drng = mulberry32(seed + 777 + idx * 31);
      for (let k = 0; k < 4; k++) {
        const x = b.originX + (drng() - 0.5) * 160 + Math.sin(dt * 2 + k) * 8;
        const y = 135 + dt * (58 + drng() * 35) + k * 14;
        const op = Math.max(0, 1 - dt / 4.5) * 0.72;
        dislodged.push({ x, y, r: 1.5 + drng() * 1.4, op, key: `imp-${idx}-${k}` });
      }
    }
  });

  return (
    <g id="dust-motes" style={{ mixBlendMode: 'screen' }}>
      {motes.map((m) => {
        const x = ((m.x0 + m.vx * tSec + Math.sin(tSec * 0.7 + m.phase) * 14) % 1840 + 1840) % 1840 + 40;
        const y = ((m.y0 + m.vy * tSec) % 690 + 690) % 690 + 130;
        const hit = isInsideBeam(x, y);
        const sparkle = 0.5 + 0.5 * Math.sin(tSec * 2.6 + m.phase);
        const op = hit.lit ? 0.25 + sparkle * 0.58 : 0.04;
        return (
          <circle
            key={m.id}
            cx={x.toFixed(1)}
            cy={y.toFixed(1)}
            r={(hit.lit ? m.r * (0.9 + sparkle * 0.35) : m.r * 0.7).toFixed(2)}
            fill={hit.color}
            opacity={op}
          />
        );
      })}
      {dislodged.map((d) => (
        <circle key={d.key} cx={d.x.toFixed(1)} cy={d.y.toFixed(1)} r={d.r.toFixed(2)} fill={PALETTE.tungstenCore} opacity={d.op} />
      ))}
    </g>
  );
};
