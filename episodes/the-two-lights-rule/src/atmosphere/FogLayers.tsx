/**
 * FogLayers.tsx — Multi-layer parallax drifting mist for Plane 1 background & Plane 4 foreground depth.
 */
import React from 'react';
import { PALETTE } from '../HOUSE_BIBLE';

export const FogLayer: React.FC<{
  layer: 'back' | 'front';
  tSec: number;
  tint?: string;
  opacity?: number;
}> = ({ layer, tSec, tint = PALETTE.moonCore, opacity = layer === 'back' ? 0.09 : 0.07 }) => {
  const speed = layer === 'back' ? 14 : 26;
  const shift1 = ((tSec * speed) % 900) - 450;
  const shift2 = -((tSec * speed * 0.72) % 900) + 280;
  const yBase = layer === 'back' ? 690 : 865;

  return (
    <g id={`fog-${layer}`} opacity={opacity} style={{ mixBlendMode: 'screen' }}>
      <defs>
        <radialGradient id={`fog-grad-${layer}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={tint} stopOpacity="0.9" />
          <stop offset="65%" stopColor={tint} stopOpacity="0.28" />
          <stop offset="100%" stopColor={tint} stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx={540 + shift1} cy={yBase} rx={580} ry={130} fill={`url(#fog-grad-${layer})`} />
      <ellipse cx={1420 + shift2} cy={yBase + 18} rx={640} ry={145} fill={`url(#fog-grad-${layer})`} />
    </g>
  );
};
