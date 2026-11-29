// Ember Clash — shared constants, move table and fighter definitions.
// One job: every number the combat, physics and rendering agree on lives here.

export const CANVAS_WIDTH = 960;
export const CANVAS_HEIGHT = 540;
export const GROUND_Y = 468;
export const ROUND_TIME_SECONDS = 60;
export const ROUNDS_TO_WIN = 2;
export const FIGHTER_BODY_HALF_WIDTH = 26;

// Frames are 1/60 s; the loop runs at a fixed 60 Hz step.
export const FRAME_MS = 1000 / 60;
export const GRAVITY = 0.85;
export const JUMP_VELOCITY = -14.5;
export const WALK_SPEED_KIRA = 3.4;
export const WALK_SPEED_BATU = 2.7;
export const DASH_SPEED = 9.5;
export const DASH_FRAMES = 10;
export const DOUBLE_TAP_WINDOW_FRAMES = 14;
export const INPUT_BUFFER_FRAMES = 7;
export const HITSTUN_PER_DAMAGE = 2.2;
export const BLOCKSTUN_FRAMES = 8;
export const CHIP_DAMAGE = 1;
export const MIN_BODY_DISTANCE = 52;

// A move: startup frames before the hit lands, active frames the hitbox lives,
// recovery frames after it, plus reach, damage, hitstop and knockback.
export const MOVES = {
  jab:   { startup: 5,  active: 3, recovery: 9,  range: 64,  damage: 5,  hitstop: 3, knockback: 2.5, arc: 'punch' },
  kick:  { startup: 9,  active: 4, recovery: 15, range: 94,  damage: 8,  hitstop: 4, knockback: 4.5, arc: 'kick' },
  heavy: { startup: 15, active: 4, recovery: 26, range: 80,  damage: 14, hitstop: 6, knockback: 8.0, arc: 'slam' },
};

// The two fighters: distinct silhouettes, colours, speeds and personalities.
// Original names, invented for this game — no commercial characters.
export const FIGHTER_DEFS = {
  kira: {
    id: 'kira',
    name: 'KIRA',
    title: 'Ember Fox',
    walkSpeed: WALK_SPEED_KIRA,
    jumpVelocity: JUMP_VELOCITY,
    body: '#e8542f',      // ember orange tunic
    dark: '#8f2d12',
    trim: '#ffc53d',      // golden sash
    skin: '#f2c79b',
    hair: '#3d1c10',
    accent: '#ff7a3d',
    height: 148,
    width: 46,
    slim: true,
  },
  batu: {
    id: 'batu',
    name: 'BATU',
    title: 'Stone Ox',
    walkSpeed: WALK_SPEED_BATU,
    jumpVelocity: JUMP_VELOCITY * 0.94,
    body: '#2f7d7a',      // deep teal armour
    dark: '#173f3e',
    trim: '#9fd8c9',
    skin: '#c9a184',
    hair: '#1c2b2b',
    accent: '#57c4b8',
    height: 158,
    width: 62,
    slim: false,
  },
};

export const STAGE = {
  skyTop: '#2b1e4f',
  skyMid: '#c65b39',
  skyLow: '#f2a65a',
  sun: '#ffd97a',
  mountainFar: '#5b3a63',
  mountainNear: '#3a2440',
  terrace: '#4a3b52',
  terraceTop: '#6b5570',
  lantern: '#ff5a4e',
};
