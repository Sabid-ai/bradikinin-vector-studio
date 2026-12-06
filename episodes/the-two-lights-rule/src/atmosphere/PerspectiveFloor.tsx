/**
 * PerspectiveFloor.tsx — 2.5D Converging Oak Wood Planks + Vertical Specular Door/Lamp/Window Reflections.
 * Never renders a flat 1D horizontal floor line.
 */
import React from 'react';
import { CANVAS, PALETTE, ROOM_GEO } from '../HOUSE_BIBLE';

export interface FloorSpecularPool {
  x: number;
  width: number;
  color: string;
  opacity: number;
}

export const PerspectiveFloor: React.FC<{
  floorY?: number;
  vanishX?: number;
  vanishY?: number;
  specularPools?: FloorSpecularPool[];
  underBedDarkStrip?: { x: number; w: number; opacity?: number };
}> = ({
  floorY = ROOM_GEO.FLOOR_Y,
  vanishX = CANVAS.WIDTH * 0.48,
  vanishY = floorY - 340,
  specularPools = [],
  underBedDarkStrip,
}) => {
  const bottomY = CANVAS.HEIGHT;
  const floorH = bottomY - floorY;

  // Generate 22 converging oak floorboard perspective lines
  const plankCount = 22;
  const plankLines: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  for (let i = -3; i <= plankCount + 3; i++) {
    const topX = (i / plankCount) * CANVAS.WIDTH;
    const dx = topX - vanishX;
    const dy = floorY - vanishY;
    const scale = (bottomY - vanishY) / Math.max(1, dy);
    const botX = vanishX + dx * scale;
    plankLines.push({ x1: topX, y1: floorY, x2: botX, y2: bottomY });
  }

  // Horizontal plank butt-joint rows with perspective depth spacing
  const rowFracs = [0.12, 0.27, 0.46, 0.70, 0.94];

  return (
    <g id="perspective-oak-floor">
      <defs>
        <linearGradient id="oak-floor-base-grad" x1="0" y1={floorY} x2="0" y2={bottomY} gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={PALETTE.floorBase} />
          <stop offset="45%" stopColor={PALETTE.floorDeep} />
          <stop offset="100%" stopColor={PALETTE.nightVoid} />
        </linearGradient>
      </defs>

      {/* Solid watertight base (+2px overlap into wall baseboard) */}
      <rect x={-120} y={floorY - 2} width={CANVAS.WIDTH + 240} height={floorH + 20} fill="url(#oak-floor-base-grad)" />

      {/* Converging wood-plank seam lines */}
      <g stroke={PALETTE.floorPlankLine} strokeWidth={1.3} opacity={0.72}>
        {plankLines.map((l, idx) => (
          <line key={idx} x1={l.x1.toFixed(1)} y1={l.y1} x2={l.x2.toFixed(1)} y2={l.y2} />
        ))}
      </g>

      {/* Subtle perspective horizontal plank rows */}
      <g stroke={PALETTE.floorPlankLine} strokeWidth={1.1} opacity={0.45}>
        {rowFracs.map((f, idx) => {
          const y = floorY + floorH * f;
          return <line key={idx} x1={-120} y1={y.toFixed(1)} x2={CANVAS.WIDTH + 120} y2={y.toFixed(1)} />;
        })}
      </g>

      {/* Vertical specular reflections of doorway slits, tungsten lamps & windows across oak planks */}
      {specularPools.map((pool, idx) => (
        <g key={idx} style={{ mixBlendMode: 'screen' }}>
          <defs>
            <linearGradient
              id={`floor-spec-${idx}`}
              x1={pool.x}
              y1={floorY}
              x2={pool.x}
              y2={floorY + floorH * 0.85}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" stopColor={pool.color} stopOpacity={pool.opacity} />
              <stop offset="55%" stopColor={pool.color} stopOpacity={pool.opacity * 0.42} />
              <stop offset="100%" stopColor={pool.color} stopOpacity="0" />
            </linearGradient>
          </defs>
          <polygon
            points={`${(pool.x - pool.width * 0.42).toFixed(1)},${floorY} ${(pool.x + pool.width * 0.42).toFixed(1)},${floorY} ${(pool.x + pool.width * 0.72).toFixed(1)},${bottomY} ${(pool.x - pool.width * 0.72).toFixed(1)},${bottomY}`}
            fill={`url(#floor-spec-${idx})`}
          />
          {/* Crisp horizontal specular wood grain shimmer lines inside pool */}
          {[0.08, 0.19, 0.34, 0.52].map((rf, j) => (
            <line
              key={j}
              x1={pool.x - pool.width * (0.35 + rf * 0.2)}
              y1={floorY + floorH * rf}
              x2={pool.x + pool.width * (0.35 + rf * 0.2)}
              y2={floorY + floorH * rf}
              stroke={pool.color}
              strokeWidth={1.1}
              opacity={pool.opacity * (0.35 - rf * 0.3)}
            />
          ))}
        </g>
      ))}

      {/* Razor-thin top baseboard specular highlight line */}
      <line x1={-120} y1={floorY} x2={CANVAS.WIDTH + 120} y2={floorY} stroke={PALETTE.moonSlate} strokeWidth={1.5} opacity={0.35} />

      {/* Unlit pitch-black strip directly under the bedframe */}
      {underBedDarkStrip && (
        <ellipse
          cx={underBedDarkStrip.x + underBedDarkStrip.w * 0.5}
          cy={floorY + 6}
          rx={underBedDarkStrip.w * 0.54}
          ry={18}
          fill={PALETTE.anomalyPitch}
          opacity={underBedDarkStrip.opacity ?? 0.92}
        />
      )}
    </g>
  );
};
