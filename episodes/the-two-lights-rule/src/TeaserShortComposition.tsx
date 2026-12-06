/**
 * TeaserShortComposition.tsx — Auto-Reframed 9:16 (1080x1920) 35-Second Vertical Teaser Short
 * Funnels YouTube Shorts / Reels viewers into the full briefing with key high-tension highlights.
 */
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { loadFont } from '@remotion/google-fonts/Inter';
import { CANVAS, PALETTE } from './HOUSE_BIBLE';
import { easeOutCubic } from './rigs/interpolation';
import { Scene01_ColdOpen } from './scenes/Scene01_ColdOpen';
import { Scene04_Rule2_WaitWhat } from './scenes/Scene04_Rule2_WaitWhat';
import { Scene11_MidTurn_Slip } from './scenes/Scene11_MidTurn_Slip';
import { Scene14_RevealB_VisualProof } from './scenes/Scene14_RevealB_VisualProof';
import { Scene15_RevealC_LastClick } from './scenes/Scene15_RevealC_LastClick';

const { fontFamily } = loadFont('normal', { weights: ['300'], subsets: ['latin'] });

interface TeaserBeat {
  startSec: number;
  endSec: number;
  cropOffsetX: number;
  caption: string[];
  isPeak?: boolean;
}

const BEATS: TeaserBeat[] = [
  { startSec: 0, endSec: 7, cropOffsetX: -260, caption: ['2:47 A.M.', 'Your bedroom door is cracked open.'] },
  { startSec: 7, endSec: 15, cropOffsetX: -480, caption: ['Rule Two sounds backwards.', 'Turn the lamp on. Open the curtains.'] },
  { startSec: 15, endSec: 22, cropOffsetX: -390, caption: ['My sister made it three steps', 'before the hallway bulb dipped.'], isPeak: true },
  { startSec: 22, endSec: 29, cropOffsetX: -520, caption: ['Two lights pinned it flat', 'right underneath your bed.'] },
  { startSec: 29, endSec: 35, cropOffsetX: -460, caption: ['If you hear a tiny click inside the bulb,', 'do not close your eyes.'], isPeak: true },
];

export const TeaserShortComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;

  const beatIdx = Math.max(0, BEATS.findIndex((b) => t >= b.startSec && t < b.endSec));
  const beat = BEATS[beatIdx] ?? BEATS[BEATS.length - 1];
  const localT = t - beat.startSec;
  const beatDur = beat.endSec - beat.startSec;
  const capOp = Math.min(easeOutCubic(localT / 0.35), easeOutCubic((beatDur - localT) / 0.35));

  const renderBeat = () => {
    if (beatIdx === 0) return <Scene01_ColdOpen tSec={1.5 + localT} durationSec={14} sfxEvents={[]} />;
    if (beatIdx === 1) return <Scene04_Rule2_WaitWhat tSec={2.4 + localT} durationSec={15} sfxEvents={[]} />;
    if (beatIdx === 2) return <Scene11_MidTurn_Slip tSec={9.0 + localT} durationSec={18} sfxEvents={[]} deadAirLocal={[12.37, 14.17]} />;
    if (beatIdx === 3) return <Scene14_RevealB_VisualProof tSec={7.0 + localT} durationSec={17.5} sfxEvents={[]} />;
    return <Scene15_RevealC_LastClick tSec={13.5 + localT} durationSec={20.17} sfxEvents={[]} deadAirLocal={[16.67, 20.17]} />;
  };

  return (
    <AbsoluteFill style={{ backgroundColor: PALETTE.nightVoid, overflow: 'hidden' }}>
      {/* Reframed vertical viewport centered on scene focal action */}
      <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg
          width={1080}
          height={1920}
          viewBox={`${Math.abs(beat.cropOffsetX)} 0 860 ${CANVAS.HEIGHT}`}
          preserveAspectRatio="xMidYMid slice"
        >
          {renderBeat()}
        </svg>
      </div>

      {/* Top & bottom moody dark gradients for legible vertical captions */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(2,3,5,0.78) 0%, rgba(2,3,5,0) 22%, rgba(2,3,5,0) 68%, rgba(2,3,5,0.92) 100%)',
        }}
      />

      {/* Centered Inter Light (300) vertical teaser captions */}
      <div
        style={{
          position: 'absolute',
          left: 72,
          right: 72,
          bottom: 230,
          textAlign: 'center',
          fontFamily,
          fontWeight: 300,
          fontSize: 44,
          lineHeight: 1.32,
          letterSpacing: '3px',
          color: beat.isPeak ? PALETTE.crimsonCaption : PALETTE.captionText,
          textShadow: `0 4px 20px ${PALETTE.captionShadow}`,
          opacity: capOp,
        }}
      >
        {beat.caption.map((line, i) => (
          <div key={i}>{line}</div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
