import React from 'react';
import { Composition, Still } from 'remotion';
import scriptData from '../script.json';
import { CANVAS } from './HOUSE_BIBLE';
import { EpisodeComposition } from './EpisodeComposition';
import { TeaserShortComposition } from './TeaserShortComposition';
import { ThumbnailA, ThumbnailB } from './ThumbnailsComposition';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="EpisodeMain"
        component={EpisodeComposition}
        durationInFrames={scriptData.timeline.total_frames}
        fps={CANVAS.FPS}
        width={CANVAS.WIDTH}
        height={CANVAS.HEIGHT}
      />
      <Composition
        id="TeaserShort9x16"
        component={TeaserShortComposition}
        durationInFrames={35 * CANVAS.FPS}
        fps={CANVAS.FPS}
        width={1080}
        height={1920}
      />
      <Still id="ThumbnailA" component={ThumbnailA} width={1280} height={720} />
      <Still id="ThumbnailB" component={ThumbnailB} width={1280} height={720} />
    </>
  );
};
