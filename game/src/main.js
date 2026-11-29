// Ember Clash — bootstrap, fixed-step loop and match state machine.
// One job: own the phases (title → intro → fight → roundEnd → matchEnd),
// step the fighters and combat, and paint every frame. The game itself
// lives in fighter.js (movement), combat.js (hits) and render.js (pixels).

import {
  CANVAS_WIDTH, CANVAS_HEIGHT, FRAME_MS, FIGHTER_DEFS,
  ROUND_TIME_SECONDS, ROUNDS_TO_WIN,
} from './config.js';
import { Fighter } from './fighter.js';
import { CombatEffects, resolveAttack, separateBodies } from './combat.js';
import { KeyboardInput, readPlayerIntent, PLAYER_ONE_KEYS, PLAYER_TWO_KEYS } from './input.js';
import { unlockAudio, playKnockout, playRoundBell } from './audio.js';
import {
  drawStage, drawFighter, drawSparks, drawHud,
  drawCenterBanner, drawTitleScreen, drawMatchEnd,
} from './render.js';
import { parseShotQuery, stageShotScene } from './shots.js';

const canvas = document.getElementById('game');
const context = canvas.getContext('2d');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

const input = new KeyboardInput();
const effects = new CombatEffects();

const game = {
  phase: 'title', // title | intro | fight | roundEnd | matchEnd
  phaseFrame: 0,
  frame: 0,
  roundNumber: 1,
  timerFrames: ROUND_TIME_SECONDS * 60,
  playerOne: new Fighter(FIGHTER_DEFS.kira, 330, 1),
  playerTwo: new Fighter(FIGHTER_DEFS.batu, 630, -1),
  banner: null, // { text, subtext, frames, color }
  effects,
};

// Debug/test handle: playtests read state, never write through it.
window.__game = game;

function startMatch() {
  game.roundNumber = 1;
  game.playerOne.roundsWon = 0;
  game.playerTwo.roundsWon = 0;
  startRound();
}

function startRound() {
  game.playerOne.resetForRound(330, 1);
  game.playerTwo.resetForRound(630, -1);
  game.timerFrames = ROUND_TIME_SECONDS * 60;
  game.phase = 'intro';
  game.phaseFrame = 0;
  game.banner = { text: `ROUND ${game.roundNumber}`, subtext: '', frames: 55, color: '#ffd97a' };
  playRoundBell();
}

function endRound(winner, loser, reason) {
  winner.roundsWon += 1;
  game.phase = 'roundEnd';
  game.phaseFrame = 0;
  if (reason === 'ko') {
    game.banner = { text: 'K.O.!', subtext: `${winner.def.name} takes Round ${game.roundNumber}`, frames: 110, color: '#ff5a4e' };
    playKnockout();
  } else {
    game.banner = { text: 'TIME!', subtext: `${winner.def.name} takes Round ${game.roundNumber} on health`, frames: 110, color: '#ffd97a' };
    playRoundBell();
  }
  if (winner.roundsWon >= ROUNDS_TO_WIN) {
    winner.state = 'win';
    winner.stateFrame = 0;
  }
}

function endMatch() {
  game.phase = 'matchEnd';
  game.phaseFrame = 0;
  game.banner = null;
}

function stepFight() {
  const { playerOne: p1, playerTwo: p2 } = game;
  input.beginFrame(game.frame);

  // Attacks pressed while busy are buffered, not dropped.
  const intentOne = readPlayerIntent(input, PLAYER_ONE_KEYS, p1.facing);
  const intentTwo = readPlayerIntent(input, PLAYER_TWO_KEYS, p2.facing);
  for (const [fighter, intent] of [[p1, intentOne], [p2, intentTwo]]) {
    if (fighter.busy && (intent.jab || intent.kick || intent.heavy)) {
      fighter.bufferAttack(intent.jab ? 'jab' : intent.kick ? 'kick' : 'heavy', game.frame);
    }
    if (fighter.busy && intent.jump) {
      fighter.bufferJump(game.frame);
    }
  }

  if (effects.frozen) {
    // Hitstop: the world holds still for a beat, sparks included.
    effects.update();
    input.endFrame();
    return;
  }

  p1.faceOpponent(p2);
  p2.faceOpponent(p1);
  p1.update(intentOne, game.frame, p2);
  p2.update(intentTwo, game.frame, p1);
  separateBodies(p1, p2);

  const resultOne = resolveAttack(p1, p2, effects);
  const resultTwo = resolveAttack(p2, p1, effects);
  void resultOne;
  void resultTwo;

  // The round ends on a KO or when the timer runs out.
  if (p1.health <= 0 || p2.health <= 0) {
    const winner = p1.health > 0 ? p1 : p2;
    const loser = winner === p1 ? p2 : p1;
    endRound(winner, loser, 'ko');
  } else {
    game.timerFrames -= 1;
    if (game.timerFrames <= 0) {
      const winner = p1.health === p2.health ? null : p1.health > p2.health ? p1 : p2;
      if (winner) {
        const loser = winner === p1 ? p2 : p1;
        endRound(winner, loser, 'time');
      } else {
        // A drawn round replays with health restored.
        startRound();
      }
    }
  }

  effects.update();
  input.endFrame();
}

function step() {
  game.frame += 1;
  game.phaseFrame += 1;
  if (game.banner) {
    game.banner.frames -= 1;
    if (game.banner.frames <= 0) game.banner = null;
  }

  switch (game.phase) {
    case 'title':
      if (input.wasPressed('Enter', 0) || input.wasPressed('Space', 0)) {
        unlockAudio();
        startMatch();
      }
      break;
    case 'intro':
      if (game.phaseFrame >= 70) {
        game.phase = 'fight';
        game.phaseFrame = 0;
        game.banner = { text: 'FIGHT!', subtext: '', frames: 30, color: '#ffffff' };
      }
      break;
    case 'fight':
      stepFight();
      break;
    case 'roundEnd': {
      // Let the KO settle, then the next round or the winner screen.
      effects.update();
      const { playerOne: p1, playerTwo: p2 } = game;
      if (p1.state === 'ko' || p2.state === 'ko') {
        p1.applyPhysics();
        p2.applyPhysics();
      }
      if (game.phaseFrame >= 130) {
        const leader = p1.roundsWon >= ROUNDS_TO_WIN ? p1 : p2.roundsWon >= ROUNDS_TO_WIN ? p2 : null;
        if (leader) endMatch();
        else {
          game.roundNumber += 1;
          startRound();
        }
      }
      break;
    }
    case 'matchEnd':
      if (input.wasPressed('KeyR', 0)) {
        unlockAudio();
        startMatch();
      } else if (input.wasPressed('KeyT', 0)) {
        game.phase = 'title';
        game.phaseFrame = 0;
        game.playerOne.resetForRound(330, 1);
        game.playerTwo.resetForRound(630, -1);
      }
      break;
    default:
      break;
  }
}

function render() {
  context.save();
  context.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  const shake = effects.shakeOffset();
  context.translate(shake.x, shake.y);
  drawStage(context, game.frame);
  drawFighter(context, game.playerOne, game.frame);
  drawFighter(context, game.playerTwo, game.frame);
  drawSparks(context, effects.sparks);
  context.restore();

  if (game.phase !== 'title') drawHud(context, game);
  if (game.banner) {
    drawCenterBanner(context, game.banner.text, game.banner.subtext, game.banner.color);
  }
  if (game.phase === 'title') drawTitleScreen(context, game.frame);
  if (game.phase === 'matchEnd') {
    const winner = game.playerOne.roundsWon >= ROUNDS_TO_WIN ? game.playerOne : game.playerTwo;
    const loser = winner === game.playerOne ? game.playerTwo : game.playerOne;
    drawMatchEnd(context, winner, loser);
  }
}

function fitCanvasToWindow() {
  const scale = Math.min(window.innerWidth / CANVAS_WIDTH, window.innerHeight / CANVAS_HEIGHT);
  canvas.style.width = `${Math.floor(CANVAS_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(CANVAS_HEIGHT * scale)}px`;
}

window.addEventListener('resize', fitCanvasToWindow);
fitCanvasToWindow();

canvas.addEventListener('pointerdown', () => {
  unlockAudio();
  if (game.phase === 'title') startMatch();
  else if (game.phase === 'matchEnd') startMatch();
});
window.addEventListener('keydown', (event) => {
  if (event.code === 'Enter' || event.code === 'Space') unlockAudio();
});

// Deterministic screenshot mode: stage one fixed scene, paint it once,
// and signal the driver. The live loop never runs in this mode.
const shot = parseShotQuery();
if (shot) {
  if (stageShotScene(game, shot.shot, shot.seed)) {
    render();
    window.__shotReady = true;
  } else {
    window.__shotReady = false;
  }
} else {
  let lastTime = performance.now();
  let accumulator = 0;
  function loop(now) {
    accumulator += Math.min(100, now - lastTime);
    lastTime = now;
    while (accumulator >= FRAME_MS) {
      accumulator -= FRAME_MS;
      step();
    }
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
