// Ember Clash — deterministic screenshot staging for ?shot=.
// One job: put the real game into a fixed, readable pose per scene and tell
// the screenshot driver the frame is ready. Every scene is a real render of
// the game's own code, with a seeded random so sparks land identically.

import { makeSeededRandom } from './random.js';
import { GROUND_Y } from './config.js';

export function parseShotQuery() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number(params.get('seed') ?? '7') || 7;
  return { shot, seed };
}

// Stage one scene on a live game object, then return whether the frame is
// ready to capture. Scenes: title | cover | fight | ko.
export function stageShotScene(game, scene, seed) {
  const random = makeSeededRandom(seed);
  const { playerOne: p1, playerTwo: p2, effects } = game;
  game.frame = 0;

  if (scene === 'title') {
    game.phase = 'title';
    game.phaseFrame = 40;
    p1.resetForRound(330, 1);
    p2.resetForRound(630, -1);
    return true;
  }

  if (scene === 'cover') {
    // Face-off at full health: both fighters idle, ROUND 1 banner up.
    game.phase = 'fight';
    game.phaseFrame = 30;
    game.roundNumber = 1;
    game.timerFrames = 60 * 60;
    p1.resetForRound(350, 1);
    p2.resetForRound(610, -1);
    p1.state = 'idle';
    p2.state = 'idle';
    game.banner = { text: 'ROUND 1', subtext: 'FIGHT!', frames: 30, color: '#ffd97a' };
    return true;
  }

  if (scene === 'fight') {
    // Mid-exchange: Kira's kick connects, sparks fly, Batu reels.
    game.phase = 'fight';
    game.phaseFrame = 30;
    game.roundNumber = 1;
    game.timerFrames = 41 * 60;
    p1.resetForRound(420, 1);
    p2.resetForRound(560, -1);
    p1.health = 85;
    p2.health = 62;
    p1.startAttack('kick');
    p1.attack.frame = 9; // first active frame: leg fully extended
    p2.state = 'hit';
    p2.stateFrame = 3;
    // No white flash in a frozen shot: the hit pose already reads, and a
    // full-white fighter looks like a rendering bug at a glance.
    p2.hitFlash = 0;
    p2.lastHitDamage = 8;
    effects.spawnSparks(545, GROUND_Y - 95, 'hit', random);
    effects.spawnSparks(545, GROUND_Y - 95, 'hit', random);
    effects.spawnSparks(552, GROUND_Y - 105, 'hit', random);
    return true;
  }

  if (scene === 'ko') {
    // Round over: Batu down, K.O. banner, Kira standing in victory.
    game.phase = 'roundEnd';
    game.phaseFrame = 45;
    game.roundNumber = 1;
    game.timerFrames = 23 * 60;
    p1.resetForRound(430, 1);
    p2.resetForRound(600, -1);
    p1.health = 71;
    p2.health = 0;
    p1.roundsWon = 1;
    p1.state = 'win';
    p1.stateFrame = 20;
    p2.state = 'ko';
    p2.stateFrame = 45;
    p2.vx = 0;
    effects.spawnSparks(600, GROUND_Y - 40, 'ko', random);
    game.banner = { text: 'K.O.!', subtext: 'KIRA takes Round 1', frames: 60, color: '#ff5a4e' };
    return true;
  }

  return false;
}
