// Ember Clash — hit resolution, hitstop, hit sparks and screen shake.
// One job: decide when an attack connects and what the impact feels like.
// Fighter movement and state live in fighter.js; drawing lives in render.js.

import { MIN_BODY_DISTANCE } from './config.js';
import { makeSeededRandom } from './random.js';

export class CombatEffects {
  constructor() {
    this.sparks = []; // { x, y, vx, vy, life, maxLife, size, color }
    this.hitstopFrames = 0;
    this.shakeFrames = 0;
    this.shakeMagnitude = 0;
    this.random = makeSeededRandom(1234);
  }

  get frozen() {
    return this.hitstopFrames > 0;
  }

  spawnSparks(x, y, kind, random = this.random) {
    const count = kind === 'ko' ? 26 : kind === 'hit' ? 14 : 9;
    const colors =
      kind === 'block'
        ? ['#9fd8c9', '#e8fff8', '#57c4b8']
        : ['#ffd97a', '#ff7a3d', '#fff3c9', '#ff5a4e'];
    for (let i = 0; i < count; i++) {
      const angle = random() * Math.PI * 2;
      const speed = 2 + random() * (kind === 'ko' ? 7 : 5);
      this.sparks.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.5,
        life: 14 + Math.floor(random() * 10),
        maxLife: 24,
        size: 2 + random() * 4,
        color: colors[Math.floor(random() * colors.length)],
      });
    }
  }

  triggerHitstop(frames) {
    this.hitstopFrames = Math.max(this.hitstopFrames, frames);
  }

  triggerShake(frames, magnitude) {
    this.shakeFrames = Math.max(this.shakeFrames, frames);
    this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
  }

  update() {
    if (this.hitstopFrames > 0) this.hitstopFrames -= 1;
    if (this.shakeFrames > 0) this.shakeFrames -= 1;
    else this.shakeMagnitude = 0;
    for (const spark of this.sparks) {
      spark.x += spark.vx;
      spark.y += spark.vy;
      spark.vy += 0.25;
      spark.life -= 1;
    }
    this.sparks = this.sparks.filter((spark) => spark.life > 0);
  }

  shakeOffset() {
    if (this.shakeFrames <= 0) return { x: 0, y: 0 };
    const m = this.shakeMagnitude;
    return {
      x: (this.random() * 2 - 1) * m,
      y: (this.random() * 2 - 1) * m * 0.6,
    };
  }
}

// Resolve one attacker's active frames against the defender.
// Returns 'hit' | 'block' | 'ko' | 'none'.
export function resolveAttack(attacker, defender, effects) {
  if (!attacker.attack || attacker.attack.hasHit) return 'none';
  const { move, frame } = attacker.attack;
  if (frame < move.startup || frame >= move.startup + move.active) return 'none';
  if (defender.state === 'ko') return 'none';

  const direction = attacker.facing;
  const attackerFront = attacker.x + direction * 30;
  const defenderFront = defender.x - direction * 24;
  const gap = (defenderFront - attackerFront) * direction;
  const verticalOverlap = Math.abs(attacker.y - defender.y) < 120;
  if (gap > move.range || gap < -50 || !verticalOverlap) return 'none';

  attacker.attack.hasHit = true;
  const hitX = defender.x - direction * 20;
  const hitY = defender.y - 95;
  const blocked = defender.blocking && defender.facing === -direction;
  const result = defender.takeHit(move, direction, blocked);
  if (result === 'block') {
    effects.spawnSparks(hitX, hitY, 'block');
    effects.triggerHitstop(2);
  } else if (result === 'hit') {
    effects.spawnSparks(hitX, hitY, 'hit');
    effects.triggerHitstop(move.hitstop);
    if (move.damage >= 14) effects.triggerShake(7, 5);
    else if (move.damage >= 8) effects.triggerShake(4, 3);
  } else if (result === 'ko') {
    effects.spawnSparks(hitX, hitY, 'ko');
    effects.triggerHitstop(10);
    effects.triggerShake(12, 7);
  }
  return result;
}

// Bodies cannot pass through each other: push both apart to the minimum gap.
export function separateBodies(a, b) {
  const distance = b.x - a.x;
  const overlap = MIN_BODY_DISTANCE - Math.abs(distance);
  if (overlap <= 0) return;
  const push = overlap / 2;
  if (distance >= 0) {
    a.x -= push;
    b.x += push;
  } else {
    a.x += push;
    b.x -= push;
  }
}
