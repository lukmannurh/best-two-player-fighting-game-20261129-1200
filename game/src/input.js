// Ember Clash — keyboard input for both players, with edge detection,
// a short input buffer and double-tap-back dash detection.
// One job: turn raw key events into per-frame intents the fighters consume.

export const PLAYER_ONE_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  jab: 'KeyF',
  kick: 'KeyG',
  heavy: 'KeyH',
};

export const PLAYER_TWO_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  jab: 'KeyK',
  kick: 'KeyL',
  heavy: 'KeyJ',
};

export class KeyboardInput {
  constructor() {
    this.held = new Set();
    // Keys pressed since the last frame was consumed, with the frame they arrived on.
    this.pressedQueue = [];
    this.frame = 0;
    this.onKeyDown = (event) => {
      if (event.repeat) return;
      if (!this.held.has(event.code)) {
        this.held.add(event.code);
        this.pressedQueue.push({ code: event.code, frame: this.frame });
      }
    };
    this.onKeyUp = (event) => {
      this.held.delete(event.code);
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  // Called once per fixed step so every frame sees each press exactly once.
  beginFrame(frame) {
    this.frame = frame;
  }

  isHeld(code) {
    return this.held.has(code);
  }

  // True once, on the frame the key went down (and the few buffered frames after).
  wasPressed(code, withinFrames = 0) {
    const index = this.pressedQueue.findIndex(
      (entry) => entry.code === code && this.frame - entry.frame <= withinFrames,
    );
    if (index === -1) return false;
    this.pressedQueue.splice(index, 1);
    return true;
  }

  endFrame() {
    // Drop presses older than the buffer window so stale inputs never fire late.
    this.pressedQueue = this.pressedQueue.filter(
      (entry) => this.frame - entry.frame <= 12,
    );
  }
}

// Per-player intent derived from the keyboard, resolved against who the
// fighter faces: "back" always means away from the opponent.
export function readPlayerIntent(input, keys, facing) {
  const toward = facing === 1 ? keys.right : keys.left;
  const back = facing === 1 ? keys.left : keys.right;
  return {
    toward: input.isHeld(toward),
    back: input.isHeld(back),
    jump: input.wasPressed(keys.jump, 7),
    block: input.isHeld(keys.block) || input.isHeld(back),
    jab: input.wasPressed(keys.jab, 7),
    kick: input.wasPressed(keys.kick, 7),
    heavy: input.wasPressed(keys.heavy, 7),
    backTap: input.wasPressed(back, 0),
  };
}
