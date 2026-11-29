// Ember Clash — one fighter: movement, jumping, blocking, dashing,
// attacking and taking hits. One job: the fighter's own state machine.
// Combat resolution (who hits whom, hitstop, sparks) lives in combat.js.

import {
  CANVAS_WIDTH, GRAVITY, MOVES, GROUND_Y, DASH_FRAMES, DASH_SPEED,
  DOUBLE_TAP_WINDOW_FRAMES, BLOCKSTUN_FRAMES, HITSTUN_PER_DAMAGE,
  CHIP_DAMAGE, INPUT_BUFFER_FRAMES,
} from './config.js';
import { playBlock, playDash, playJump, playPunch } from './audio.js';

export class Fighter {
  constructor(def, startX, facing) {
    this.def = def;
    this.x = startX;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.health = 100;
    this.roundsWon = 0;
    this.state = 'idle'; // idle | walk | jump | crouch | block | dash | attack | hit | ko | win
    this.stateFrame = 0;
    this.attack = null; // { move, name, frame, hasHit }
    this.bufferedAttack = null; // { name, frame } — input that arrived mid-action
    this.bufferedJump = null; // frame a jump was pressed while busy
    this.lastBackTapFrame = -1000;
    this.dashDirection = 0;
    this.hitFlash = 0;
    this.airborne = false;
    this.walkCycle = 0;
    this.idleSeed = Math.random() * 100;
    this.lastHitDamage = 8;
    this.blockLocked = false;
  }

  get grounded() {
    return this.y >= GROUND_Y && this.vy === 0;
  }

  get busy() {
    return this.state === 'attack' || this.state === 'hit' || this.state === 'ko' || this.state === 'win';
  }

  get blocking() {
    return this.state === 'block' || this.state === 'crouch';
  }

  resetForRound(startX, facing) {
    this.x = startX;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.health = 100;
    this.state = 'idle';
    this.stateFrame = 0;
    this.attack = null;
    this.bufferedAttack = null;
    this.hitFlash = 0;
    this.airborne = false;
  }

  faceOpponent(opponent) {
    if (this.busy || this.state === 'dash') return;
    this.facing = opponent.x >= this.x ? 1 : -1;
  }

  startAttack(name) {
    const move = MOVES[name];
    this.attack = { move, name, frame: 0, hasHit: false };
    this.state = 'attack';
    this.stateFrame = 0;
    this.vx = 0;
  }

  // A hit has landed on this fighter. Returns the spark kind for combat.js.
  takeHit(move, attackerFacing, blocked) {
    if (this.state === 'ko') return 'none';
    if (blocked) {
      this.health = Math.max(0, this.health - CHIP_DAMAGE);
      this.state = 'block';
      this.stateFrame = 0;
      this.blockLocked = true;
      this.hitFlash = 0;
      this.vx = attackerFacing * 1.6;
      this.attack = null;
      playBlock();
      return 'block';
    }
    this.lastHitDamage = move.damage;
    this.health = Math.max(0, this.health - move.damage);
    this.hitFlash = 5;
    this.attack = null;
    this.bufferedAttack = null;
    if (this.health <= 0) {
      this.state = 'ko';
      this.stateFrame = 0;
      this.vx = attackerFacing * move.knockback * 0.9;
      this.vy = -6;
      return 'ko';
    }
    this.state = 'hit';
    this.stateFrame = 0;
    this.vx = attackerFacing * move.knockback;
    playPunch(move.damage >= 14 ? 3 : move.damage >= 8 ? 2 : 1);
    return 'hit';
  }

  update(intent, frame, opponent) {
    this.stateFrame += 1;
    if (this.hitFlash > 0) this.hitFlash -= 1;

    if (this.state === 'ko' || this.state === 'win') {
      this.applyPhysics();
      return;
    }

    // Hitstun: the fighter reels, then control returns.
    if (this.state === 'hit') {
      const stunFrames = Math.round(this.lastHitDamage * HITSTUN_PER_DAMAGE);
      if (this.stateFrame >= Math.max(10, stunFrames)) {
        this.state = 'idle';
        this.stateFrame = 0;
      }
      this.applyPhysics();
      return;
    }

    // Blockstun from a blocked hit locks the guard briefly; a voluntary
    // guard releases the moment the player lets go of the block key.
    if (this.state === 'block') {
      if (this.blockLocked && this.stateFrame >= BLOCKSTUN_FRAMES) {
        this.state = 'idle';
        this.stateFrame = 0;
        this.blockLocked = false;
      } else if (!this.blockLocked && intent && !intent.block) {
        this.state = 'idle';
        this.stateFrame = 0;
      }
    }

    if (this.state === 'dash') {
      this.vx = this.dashDirection * DASH_SPEED;
      if (this.stateFrame >= DASH_FRAMES) {
        this.state = 'idle';
        this.stateFrame = 0;
        this.vx = 0;
      }
      this.applyPhysics();
      return;
    }

    if (this.state === 'attack' && this.attack) {
      this.attack.frame += 1;
      const total = this.attack.move.startup + this.attack.move.active + this.attack.move.recovery;
      if (this.attack.frame >= total) {
        this.attack = null;
        this.state = 'idle';
        this.stateFrame = 0;
        // A buffered attack comes out immediately: inputs land when meant.
        if (this.bufferedAttack && frame - this.bufferedAttack.frame <= INPUT_BUFFER_FRAMES) {
          const name = this.bufferedAttack.name;
          this.bufferedAttack = null;
          this.startAttack(name);
        } else if (this.bufferedJump !== null && frame - this.bufferedJump <= INPUT_BUFFER_FRAMES && this.grounded) {
          this.bufferedJump = null;
          this.doJump();
        }
      }
      this.applyPhysics();
      return;
    }

    // Not busy: read movement and attack intents.
    if (intent) {
      if (intent.jab || intent.kick || intent.heavy) {
        const name = intent.jab ? 'jab' : intent.kick ? 'kick' : 'heavy';
        this.startAttack(name);
        this.applyPhysics();
        return;
      }
      if (intent.jump && this.grounded) {
        this.doJump();
      } else if (intent.block && this.grounded) {
        this.state = 'block';
        this.stateFrame = 0;
        this.vx = 0;
      } else if (intent.backTap && this.grounded) {
        // Double-tap back within the window dashes backwards.
        if (frame - this.lastBackTapFrame <= DOUBLE_TAP_WINDOW_FRAMES) {
          this.state = 'dash';
          this.stateFrame = 0;
          this.dashDirection = -this.facing;
          this.lastBackTapFrame = -1000;
          playDash();
          this.applyPhysics();
          return;
        }
        this.lastBackTapFrame = frame;
      }
      if (this.state !== 'jump' && this.state !== 'block' && this.grounded) {
        if (intent.toward) {
          this.vx = this.facing * this.def.walkSpeed;
          this.state = 'walk';
          this.walkCycle += 1;
        } else if (intent.back) {
          this.vx = -this.facing * this.def.walkSpeed * 0.8;
          this.state = 'walk';
          this.walkCycle += 1;
        } else {
          this.vx = 0;
          if (this.state !== 'block') this.state = 'idle';
        }
      }
    }

    this.applyPhysics();
  }

  applyPhysics() {
    if (!this.grounded || this.vy !== 0) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.airborne = false;
        if (this.state === 'jump') {
          this.state = 'idle';
          this.stateFrame = 0;
        }
      }
    }
    this.x += this.vx;
    // Fighters stay on the terrace and never slide off the screen.
    const margin = 40;
    if (this.x < margin) this.x = margin;
    if (this.x > CANVAS_WIDTH - margin) this.x = CANVAS_WIDTH - margin;
    // Knockback friction on the ground.
    if (this.grounded && (this.state === 'hit' || this.state === 'ko')) {
      this.vx *= 0.86;
      if (Math.abs(this.vx) < 0.15) this.vx = 0;
    }
  }

  doJump() {
    this.vy = this.def.jumpVelocity;
    this.airborne = true;
    this.state = 'jump';
    this.stateFrame = 0;
    playJump();
  }

  // Queue an attack pressed while busy so it fires the moment control returns.
  bufferAttack(name, frame) {
    this.bufferedAttack = { name, frame };
  }

  // Queue a jump pressed while busy the same way: inputs land when meant.
  bufferJump(frame) {
    this.bufferedJump = frame;
  }
}
