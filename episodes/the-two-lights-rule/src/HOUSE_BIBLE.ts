/**
 * HOUSE_BIBLE.ts — Shared Architectural, Lighting, Character & Prop Continuity Constants
 * Bradikinin Vector Studio (v7) — Flat Minimalist with Heavy Lighting (LIMBO/INSIDE inspired)
 */

export const CANVAS = {
  WIDTH: 1920,
  HEIGHT: 1080,
  FPS: 30,
  LETTERBOX_TOP: 72,
  LETTERBOX_BOTTOM: 108,
} as const;

export const PALETTE = {
  // Cold moonlit slate-blue (windows, hallways, doorway slits)
  nightVoid: '#020305',
  moonDeep: '#0c131c',
  moonWall: '#131c27',
  moonMid: '#243243',
  moonSlate: '#3a4c60',
  moonCore: '#7b96b4',
  moonSilverRim: '#b8cde2',

  // Muted dim warm tungsten (bedside lamp, hallway bulb)
  tungstenWarm: '#a68d68',
  tungstenMid: '#d1bc99',
  tungstenCore: '#f3e6cf',
  tungstenRim: '#f7ead4',

  // Oak floor & wood props
  floorDeep: '#090d12',
  floorBase: '#111720',
  floorPlankLine: '#1d2735',
  woodDark: '#10151d',
  woodMid: '#1a222d',
  woodEdge: '#2b3747',

  // Light-reactive organic actor palette
  actorLitWarm: '#f6efe3',
  actorLitCool: '#dce6f2',
  actorMid: '#8d9eb2',
  actorShadow: '#65758a',
  backLimbLit: '#8d9eb2',
  backLimbDark: '#435061',
  cutoutStroke: '#161b22',

  // Pitch-black feathered anomaly
  anomalyPitch: '#030406',
  anomalyEdge: '#040507',

  // Tension crimson accent (strictly peak dread / reveals, wash <= 0.26 opacity)
  crimsonWash: '#991b1b',
  crimsonCaption: '#f87171',

  // Captions
  captionText: '#e6edf5',
  captionShadow: 'rgba(2, 3, 5, 0.85)',
} as const;

export interface Vec2 {
  x: number;
  y: number;
}

export const ACTOR_BONES = {
  upperArm: 78,
  forearm: 72,
  thigh: 96,
  shin: 92,
  torso: 132,
  neck: 18,
  headR: 26,
} as const;

export const ROOM_GEO = {
  FLOOR_Y: 818,
  CEILING_Y: 112,
  WAINSCOT_Y: 590,
  CROWN_H: 26,
  BASEBOARD_H: 24,
  WALL_OVERLAP: 4, // >= 2px overlap for watertight seams

  // Bedroom door (left wall)
  door: {
    x: 240,
    y: 260,
    w: 175,
    h: 560, // overlaps floor by 2px
    knob: { x: 392, y: 584 },
    deadbolt: { x: 392, y: 548 },
  },

  // Bedside nightstand & tungsten lamp (center-left)
  nightstand: {
    x: 680,
    y: 642,
    w: 132,
    h: 178,
  },
  lamp: {
    baseX: 746,
    baseY: 642,
    stemTopY: 542,
    shadeTopY: 472,
    shadeBotY: 546,
    shadeTopW: 44,
    shadeBotW: 108,
    bulbPos: { x: 746, y: 526 },
    pullChainTop: { x: 760, y: 544 },
    pullChainGrab: { x: 762, y: 586 },
  },

  // Oak bedframe & mattress (center)
  bed: {
    x: 828,
    y: 650,
    w: 495,
    mattressH: 74,
    frameY: 724,
    frameH: 38,
    underBedTopY: 762, // narrow black under-bed strip: 762..818
    headboardX: 822,
    headboardY: 468,
    headboardW: 34,
    headboardH: 352,
    footboardX: 1304,
    footboardY: 576,
    footboardW: 26,
    footboardH: 244,
  },

  // Flat woven bedside rug (where Milo sleeps in the crossing light)
  rug: {
    x: 870,
    y: 814,
    w: 410,
    h: 14,
  },

  // Tall bedroom wardrobe (center-right; Easter egg fingers peek under y=794..818)
  wardrobe: {
    x: 1380,
    y: 256,
    w: 162,
    h: 542, // sits on 22px feet leaving 20px black gap above FLOOR_Y=818
    gapTopY: 796,
  },

  // Tall rain-streaked bedroom window (right wall)
  window: {
    x: 1595,
    y: 196,
    w: 224,
    h: 410,
    sillY: 606,
    curtainGrab: { x: 1628, y: 430 },
  },

  // Hallway coat hook & rain jacket
  hallHook: {
    x: 495,
    y: 415,
    jacketTopY: 422,
  },

  // Ceiling fan anchor
  ceilingFan: {
    x: 1080,
    y: 136,
    stemH: 64,
    bladeSpan: 240,
  },

  // Watertight continuous-polygon staircase for Scene 08 & 11 (8 steps, lowerFloorY=836 -> upperLandingY=324)
  stairs: {
    startX: 430,
    lowerFloorY: 836,
    upperLandingY: 324,
    stepCount: 8,
    treadW: 112,
    riserH: 64, // 8 * 64 = 512 -> 836 - 512 = 324
    landingRightX: 1780,
  },
} as const;

export interface PropGrabTarget {
  name: string;
  grabPoint: Vec2;
}

export const SCENE_BOUNDS = {
  floorY: ROOM_GEO.FLOOR_Y,
  ceilingY: ROOM_GEO.CEILING_Y,
  leftWallX: 0,
  rightWallX: CANVAS.WIDTH,
  props: {
    lampChain: { name: 'lampChain', grabPoint: ROOM_GEO.lamp.pullChainGrab },
    curtainEdge: { name: 'curtainEdge', grabPoint: ROOM_GEO.window.curtainGrab },
    doorKnob: { name: 'doorKnob', grabPoint: ROOM_GEO.door.knob },
    mattressEdge: { name: 'mattressEdge', grabPoint: { x: 1045, y: 658 } },
    hallSwitch: { name: 'hallSwitch', grabPoint: { x: 640, y: 540 } },
  } satisfies Record<string, PropGrabTarget>,
} as const;

/**
 * Generates ONE continuous closed SVG polygon string for the watertight oak staircase
 * from the lower floor up every tread/riser to the upper landing and solid underneath.
 */
export function buildWatertightStairsPolygon(): {
  fillPoints: string;
  nosingSegments: Array<{ x1: number; y1: number; x2: number; y2: number }>;
  stepTreads: Array<{ index: number; x0: number; x1: number; treadY: number }>;
} {
  const { startX, lowerFloorY, stepCount, treadW, riserH, landingRightX } = ROOM_GEO.stairs;
  const pts: Vec2[] = [];
  const nosings: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
  const treads: Array<{ index: number; x0: number; x1: number; treadY: number }> = [];

  // Start overlapping lower floor by 4px for zero-gap watertight seam
  pts.push({ x: startX - 4, y: lowerFloorY + 4 });
  let curX: number = startX;
  let curY: number = lowerFloorY;

  for (let i = 0; i < stepCount; i++) {
    const nextY = curY - riserH;
    pts.push({ x: curX, y: nextY });
    const nextX = curX + treadW;
    pts.push({ x: nextX, y: nextY });
    nosings.push({ x1: curX, y1: nextY, x2: nextX, y2: nextY });
    treads.push({ index: i + 1, x0: curX, x1: nextX, treadY: nextY });
    curX = nextX;
    curY = nextY;
  }

  // Extend upper landing right into wall (+4px overlap) and return solidly underneath
  pts.push({ x: landingRightX + 4, y: curY });
  pts.push({ x: landingRightX + 4, y: lowerFloorY + 4 });

  return {
    fillPoints: pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
    nosingSegments: nosings,
    stepTreads: treads,
  };
}
