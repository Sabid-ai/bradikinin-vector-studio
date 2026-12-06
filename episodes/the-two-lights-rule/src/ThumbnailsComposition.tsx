/**
 * ThumbnailsComposition.tsx — A/B 1280x720 YouTube Thumbnails
 * ThumbnailA: Atmospheric silhouette mystery (wide dual-temp bedroom + cracked moonlit door)
 * ThumbnailB: Tight high-contrast tension (dying tungsten filament + rising under-bed shadow)
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Inter';
import { CANVAS, PALETTE } from './HOUSE_BIBLE';
import { Scene04_Rule2_WaitWhat } from './scenes/Scene04_Rule2_WaitWhat';
import { Scene15_RevealC_LastClick } from './scenes/Scene15_RevealC_LastClick';

const { fontFamily } = loadFont('normal', { weights: ['300'], subsets: ['latin'] });

export const ThumbnailA: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: PALETTE.nightVoid }}>
    <svg width={1280} height={720} viewBox={`0 0 ${CANVAS.WIDTH} ${CANVAS.HEIGHT}`}>
      <Scene04_Rule2_WaitWhat tSec={12.2} durationSec={25.5} sfxEvents={[]} />
    </svg>
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: 'linear-gradient(180deg, rgba(2,3,5,0.18) 0%, rgba(2,3,5,0.05) 55%, rgba(2,3,5,0.82) 100%)',
      }}
    />
    <div
      style={{
        position: 'absolute',
        left: 68,
        bottom: 54,
        fontFamily,
        fontWeight: 300,
        fontSize: 54,
        letterSpacing: '6px',
        color: PALETTE.captionText,
        textShadow: '0 4px 24px rgba(0,0,0,0.9)',
      }}
    >
      LEAVE BOTH LIGHTS ON
    </div>
  </AbsoluteFill>
);

export const ThumbnailB: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: PALETTE.nightVoid }}>
    <svg width={1280} height={720} viewBox={`0 0 ${CANVAS.WIDTH} ${CANVAS.HEIGHT}`}>
      <Scene15_RevealC_LastClick tSec={16.5} durationSec={20.17} sfxEvents={[]} deadAirLocal={[16.67, 20.17]} />
    </svg>
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: 'linear-gradient(180deg, rgba(2,3,5,0.12) 0%, rgba(2,3,5,0.08) 55%, rgba(2,3,5,0.85) 100%)',
      }}
    />
    <div
      style={{
        position: 'absolute',
        left: 68,
        bottom: 54,
        fontFamily,
        fontWeight: 300,
        fontSize: 54,
        letterSpacing: '6px',
        color: PALETTE.crimsonCaption,
        textShadow: '0 4px 24px rgba(0,0,0,0.95)',
      }}
    >
      IF THE BULB CLICKS AT 3 A.M.
    </div>
  </AbsoluteFill>
);
