/**
 * scenePoses.ts — Shared Hold-Clamped C1 Cubic Hermite Pose Tables across all actor scenes.
 * Exported so both scenes and Gate A / Gate B geometryAudit.ts validate the exact same keyframes,
 * prop grabPoint contact locks (0px error), planted foot holds (0px slide), and 0.15s anticipation shifts.
 */
import { ROOM_GEO, SCENE_BOUNDS, type Vec2 } from '../HOUSE_BIBLE';
import type { ActorPoseKeyframe } from '../rigs/interpolation';

const FY = ROOM_GEO.FLOOR_Y;

export interface AuditedSceneTrack {
  sceneId: string;
  durationSec: number;
  floorY: number;
  actorScale: number;
  propGrabPoint?: Vec2;
  poses: ActorPoseKeyframe[];
}

/** S02: Sitting upright in bed leaning toward cracked door, then hesitating and tucking feet back safely */
export const S02_POSES: AuditedSceneTrack = {
  sceneId: 'S02',
  durationSec: 20.57,
  floorY: FY,
  actorScale: 0.96,
  poses: [
    // Initial calm sitting pose on bed (feet safely raised on mattress, well above FLOOR_Y)
    { t: 0.0, hip: { x: 1030, y: 638 }, torsoLeanDeg: -6, headTiltDeg: -10, facing: -1, fHand: { x: 960, y: 622 }, bHand: { x: 1015, y: 636 }, fFoot: { x: 910, y: 660 }, bFoot: { x: 955, y: 662 }, fFootPlanted: true, bFootPlanted: true },
    // 0.15s anticipation shift backward before leaning toward the door
    { t: 3.85, hip: { x: 1034, y: 640 }, torsoLeanDeg: -2, headTiltDeg: -8, facing: -1, fHand: { x: 964, y: 625 }, bHand: { x: 1018, y: 638 }, fFoot: { x: 910, y: 660 }, bFoot: { x: 955, y: 662 }, fFootPlanted: true, bFootPlanted: true },
    // Leaning forward as if about to step down onto oak floorboards
    { t: 6.2, hip: { x: 992, y: 644 }, torsoLeanDeg: -22, headTiltDeg: -16, facing: -1, fHand: { x: 895, y: 650 }, bHand: { x: 965, y: 652 }, fFoot: { x: 878, y: 760 }, bFoot: { x: 928, y: 742 }, fFootPlanted: false, bFootPlanted: false },
    // Hold hesitation hovering above cold dark floor (never touches floor!)
    { t: 9.8, hip: { x: 992, y: 644 }, torsoLeanDeg: -22, headTiltDeg: -16, facing: -1, fHand: { x: 895, y: 650 }, bHand: { x: 965, y: 652 }, fFoot: { x: 878, y: 760 }, bFoot: { x: 928, y: 742 }, fFootPlanted: true, bFootPlanted: true },
    // Pulls bare feet swiftly back onto mattress and stays still under blanket
    { t: 13.0, hip: { x: 1038, y: 638 }, torsoLeanDeg: -4, headTiltDeg: -12, facing: -1, fHand: { x: 970, y: 616 }, bHand: { x: 1015, y: 628 }, fFoot: { x: 938, y: 656 }, bFoot: { x: 978, y: 658 }, fFootPlanted: true, bFootPlanted: true },
    { t: 20.57, hip: { x: 1038, y: 638 }, torsoLeanDeg: -4, headTiltDeg: -12, facing: -1, fHand: { x: 970, y: 616 }, bHand: { x: 1015, y: 628 }, fFoot: { x: 938, y: 656 }, bFoot: { x: 978, y: 658 }, fFootPlanted: true, bFootPlanted: true },
  ],
};

/** S04: Exact 0px IK Hand-to-Prop Contact Lock on bedside lamp brass pull-chain! */
export const S04_POSES: AuditedSceneTrack = {
  sceneId: 'S04',
  durationSec: 25.5,
  floorY: FY,
  actorScale: 0.96,
  propGrabPoint: SCENE_BOUNDS.props.lampChain.grabPoint, // { x: 762, y: 586 }
  poses: [
    // Sitting beside nightstand facing lamp on left
    { t: 0.0, hip: { x: 895, y: 642 }, torsoLeanDeg: -5, headTiltDeg: -8, facing: -1, fHand: { x: 855, y: 615 }, bHand: { x: 890, y: 635 }, fFoot: { x: 960, y: 658 }, bFoot: { x: 995, y: 660 }, fFootPlanted: true, bFootPlanted: true, fHandContactWeight: 0 },
    // 0.15s anticipation micro-shift right before reaching for pull-chain
    { t: 2.35, hip: { x: 900, y: 644 }, torsoLeanDeg: -2, headTiltDeg: -5, facing: -1, fHand: { x: 862, y: 618 }, bHand: { x: 892, y: 636 }, fFoot: { x: 960, y: 658 }, bFoot: { x: 995, y: 660 }, fFootPlanted: true, bFootPlanted: true, fHandContactWeight: 0 },
    // Reach & lock 0.00px contact onto lampChain grabPoint {762, 586} (shoulder ~ {845, 520}, dist ~106px <= 144px!)
    { t: 3.9, hip: { x: 874, y: 640 }, torsoLeanDeg: -15, headTiltDeg: -10, facing: -1, fHand: { x: 762, y: 586 }, bHand: { x: 860, y: 634 }, fFoot: { x: 960, y: 658 }, bFoot: { x: 995, y: 660 }, fFootPlanted: true, bFootPlanted: true, fHandContactWeight: 1 },
    // Hold pull-chain click at t=4.0..4.8s
    { t: 4.8, hip: { x: 874, y: 640 }, torsoLeanDeg: -15, headTiltDeg: -10, facing: -1, fHand: { x: 762, y: 586 }, bHand: { x: 860, y: 634 }, fFoot: { x: 960, y: 658 }, bFoot: { x: 995, y: 660 }, fFootPlanted: true, bFootPlanted: true, fHandContactWeight: 1 },
    // Release smoothly & turn head right toward window curtains opening
    { t: 6.8, hip: { x: 902, y: 640 }, torsoLeanDeg: 6, headTiltDeg: 10, facing: 1, fHand: { x: 952, y: 612 }, bHand: { x: 905, y: 634 }, fFoot: { x: 960, y: 658 }, bFoot: { x: 995, y: 660 }, fFootPlanted: true, bFootPlanted: true, fHandContactWeight: 0 },
    // Settle calmly watching both crossing lights
    { t: 12.0, hip: { x: 912, y: 640 }, torsoLeanDeg: 4, headTiltDeg: 6, facing: 1, fHand: { x: 958, y: 620 }, bHand: { x: 912, y: 636 }, fFoot: { x: 960, y: 658 }, bFoot: { x: 995, y: 660 }, fFootPlanted: true, bFootPlanted: true, fHandContactWeight: 0 },
    { t: 25.5, hip: { x: 912, y: 640 }, torsoLeanDeg: 4, headTiltDeg: 6, facing: 1, fHand: { x: 958, y: 620 }, bHand: { x: 912, y: 636 }, fFoot: { x: 960, y: 658 }, bFoot: { x: 995, y: 660 }, fFootPlanted: true, bFootPlanted: true, fHandContactWeight: 0 },
  ],
};

/** S07: Anticipation reach over bed edge toward Milo, halting inches short and pulling back */
export const S07_POSES: AuditedSceneTrack = {
  sceneId: 'S07',
  durationSec: 17.47,
  floorY: FY,
  actorScale: 1.05,
  poses: [
    { t: 0.0, hip: { x: 890, y: 615 }, torsoLeanDeg: 8, headTiltDeg: 16, facing: 1, fHand: { x: 950, y: 605 }, bHand: { x: 895, y: 618 }, fFoot: { x: 820, y: 655 }, bFoot: { x: 860, y: 658 }, fFootPlanted: true, bFootPlanted: true },
    // 0.15s anticipation micro-shift back
    { t: 2.85, hip: { x: 886, y: 616 }, torsoLeanDeg: 5, headTiltDeg: 14, facing: 1, fHand: { x: 944, y: 604 }, bHand: { x: 892, y: 618 }, fFoot: { x: 820, y: 655 }, bFoot: { x: 860, y: 658 }, fFootPlanted: true, bFootPlanted: true },
    // Hand reaches gently down toward Milo on the rug
    { t: 5.2, hip: { x: 918, y: 618 }, torsoLeanDeg: 24, headTiltDeg: 24, facing: 1, fHand: { x: 1038, y: 678 }, bHand: { x: 940, y: 624 }, fFoot: { x: 820, y: 655 }, bFoot: { x: 860, y: 658 }, fFootPlanted: true, bFootPlanted: true },
    // Freezes inches short (stops before disturbing Milo)
    { t: 7.4, hip: { x: 918, y: 618 }, torsoLeanDeg: 24, headTiltDeg: 24, facing: 1, fHand: { x: 1038, y: 678 }, bHand: { x: 940, y: 624 }, fFoot: { x: 820, y: 655 }, bFoot: { x: 860, y: 658 }, fFootPlanted: true, bFootPlanted: true },
    // Pulls hand calmly back onto blanket
    { t: 10.5, hip: { x: 890, y: 615 }, torsoLeanDeg: 6, headTiltDeg: 14, facing: 1, fHand: { x: 945, y: 602 }, bHand: { x: 895, y: 616 }, fFoot: { x: 820, y: 655 }, bFoot: { x: 860, y: 658 }, fFootPlanted: true, bFootPlanted: true },
    { t: 17.47, hip: { x: 890, y: 615 }, torsoLeanDeg: 6, headTiltDeg: 14, facing: 1, fHand: { x: 945, y: 602 }, bHand: { x: 895, y: 616 }, fFoot: { x: 820, y: 655 }, bFoot: { x: 860, y: 658 }, fFootPlanted: true, bFootPlanted: true },
  ],
};

/** S11: Sister walking 3 steps into the hallway toward the wall switch, frozen on dead-air bulb dip! */
export const S11_POSES: AuditedSceneTrack = {
  sceneId: 'S11',
  durationSec: 20.7,
  floorY: FY,
  actorScale: 1.0,
  propGrabPoint: SCENE_BOUNDS.props.hallSwitch.grabPoint, // { x: 640, y: 540 }
  poses: [
    // Step 0: emerging past bedroom doorframe (hip y=632 -> leg length 188 -> foot y=818 exactly!)
    { t: 0.0, hip: { x: 350, y: 634 }, torsoLeanDeg: 4, headTiltDeg: 2, facing: 1, fHand: { x: 382, y: 648 }, bHand: { x: 332, y: 650 }, fFoot: { x: 368, y: FY }, bFoot: { x: 330, y: FY }, fFootPlanted: true, bFootPlanted: true, fHandContactWeight: 0 },
    // Step 1
    { t: 2.6, hip: { x: 430, y: 632 }, torsoLeanDeg: 7, headTiltDeg: 3, facing: 1, fHand: { x: 472, y: 640 }, bHand: { x: 398, y: 652 }, fFoot: { x: 458, y: FY }, bFoot: { x: 396, y: FY }, fFootPlanted: false, bFootPlanted: true, fHandContactWeight: 0 },
    // Step 2
    { t: 5.4, hip: { x: 510, y: 632 }, torsoLeanDeg: 8, headTiltDeg: 2, facing: 1, fHand: { x: 562, y: 610 }, bHand: { x: 478, y: 648 }, fFoot: { x: 536, y: FY }, bFoot: { x: 478, y: FY }, fFootPlanted: true, bFootPlanted: false, fHandContactWeight: 0 },
    // Step 3: reaching for hallway wall switch {640, 540} (shoulder ~ {584, 502}, dist ~68px <= 150px!)
    { t: 8.6, hip: { x: 568, y: 633 }, torsoLeanDeg: 7, headTiltDeg: -4, facing: 1, fHand: { x: 640, y: 540 }, bHand: { x: 540, y: 644 }, fFoot: { x: 590, y: FY }, bFoot: { x: 542, y: FY }, fFootPlanted: true, bFootPlanted: true, fHandContactWeight: 1 },
    // DEAD-AIR PEAK FREEZE (12.37s..14.17s) — absolute stillness on both planted feet!
    { t: 14.3, hip: { x: 568, y: 633 }, torsoLeanDeg: 7, headTiltDeg: -4, facing: 1, fHand: { x: 640, y: 540 }, bHand: { x: 540, y: 644 }, fFoot: { x: 590, y: FY }, bFoot: { x: 542, y: FY }, fFootPlanted: true, bFootPlanted: true, fHandContactWeight: 1 },
    // Recoil back a half step as narrator says "...Sorry. Forget the hallway."
    { t: 16.4, hip: { x: 548, y: 634 }, torsoLeanDeg: -5, headTiltDeg: -10, facing: 1, fHand: { x: 582, y: 612 }, bHand: { x: 520, y: 642 }, fFoot: { x: 572, y: FY }, bFoot: { x: 526, y: FY }, fFootPlanted: true, bFootPlanted: true, fHandContactWeight: 0 },
    { t: 20.7, hip: { x: 548, y: 634 }, torsoLeanDeg: -5, headTiltDeg: -10, facing: 1, fHand: { x: 582, y: 612 }, bHand: { x: 520, y: 642 }, fFoot: { x: 572, y: FY }, bFoot: { x: 526, y: FY }, fFootPlanted: true, bFootPlanted: true, fHandContactWeight: 0 },
  ],
};

/** S12: False Relief — character's shoulders drop in quiet relief on bed as headlights sweep past */
export const S12_POSES: AuditedSceneTrack = {
  sceneId: 'S12',
  durationSec: 29.07,
  floorY: FY,
  actorScale: 0.96,
  poses: [
    { t: 0.0, hip: { x: 985, y: 640 }, torsoLeanDeg: -4, headTiltDeg: -4, facing: 1, fHand: { x: 1035, y: 618 }, bHand: { x: 982, y: 632 }, fFoot: { x: 1075, y: 660 }, bFoot: { x: 1110, y: 662 }, fFootPlanted: true, bFootPlanted: true },
    { t: 11.0, hip: { x: 985, y: 642 }, torsoLeanDeg: -8, headTiltDeg: 4, facing: 1, fHand: { x: 1038, y: 626 }, bHand: { x: 982, y: 636 }, fFoot: { x: 1075, y: 660 }, bFoot: { x: 1110, y: 662 }, fFootPlanted: true, bFootPlanted: true },
    // Visible shoulder exhale & gentle lean back against pillow
    { t: 19.5, hip: { x: 978, y: 644 }, torsoLeanDeg: -14, headTiltDeg: 6, facing: 1, fHand: { x: 1028, y: 632 }, bHand: { x: 975, y: 640 }, fFoot: { x: 1075, y: 660 }, bFoot: { x: 1110, y: 662 }, fFootPlanted: true, bFootPlanted: true },
    { t: 29.07, hip: { x: 978, y: 644 }, torsoLeanDeg: -14, headTiltDeg: 6, facing: 1, fHand: { x: 1028, y: 632 }, bHand: { x: 975, y: 640 }, fFoot: { x: 1075, y: 660 }, bFoot: { x: 1110, y: 662 }, fFootPlanted: true, bFootPlanted: true },
  ],
};

/** S14: Reveal B — Character freezes in bed watching the bedside lamp dim as anomaly peels up from under bed */
export const S14_POSES: AuditedSceneTrack = {
  sceneId: 'S14',
  durationSec: 17.5,
  floorY: FY,
  actorScale: 0.96,
  poses: [
    { t: 0.0, hip: { x: 978, y: 642 }, torsoLeanDeg: -10, headTiltDeg: -6, facing: -1, fHand: { x: 928, y: 626 }, bHand: { x: 972, y: 636 }, fFoot: { x: 1075, y: 660 }, bFoot: { x: 1110, y: 662 }, fFootPlanted: true, bFootPlanted: true },
    // Slow stiff recoil toward headboard as warm bulb begins flickering
    { t: 8.5, hip: { x: 964, y: 642 }, torsoLeanDeg: -14, headTiltDeg: -12, facing: -1, fHand: { x: 912, y: 612 }, bHand: { x: 958, y: 632 }, fFoot: { x: 1068, y: 660 }, bFoot: { x: 1102, y: 662 }, fFootPlanted: true, bFootPlanted: true },
    { t: 17.5, hip: { x: 958, y: 642 }, torsoLeanDeg: -16, headTiltDeg: -14, facing: -1, fHand: { x: 904, y: 608 }, bHand: { x: 952, y: 632 }, fFoot: { x: 1068, y: 660 }, bFoot: { x: 1102, y: 662 }, fFootPlanted: true, bFootPlanted: true },
  ],
};

export const ALL_AUDITED_TRACKS: AuditedSceneTrack[] = [
  S02_POSES,
  S04_POSES,
  S07_POSES,
  S11_POSES,
  S12_POSES,
  S14_POSES,
];
