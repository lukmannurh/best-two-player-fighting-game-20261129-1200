// Ember Clash — all canvas drawing: the sunset terrace stage, both
// fighters in every pose, hit sparks, health bars, timer and banners.
// One job: turn game state into pixels. No game logic lives here.

import { CANVAS_WIDTH, CANVAS_HEIGHT, GROUND_Y, STAGE } from './config.js';

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

export function drawStage(context, frame) {
  // Dusk sky.
  const sky = context.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, STAGE.skyTop);
  sky.addColorStop(0.45, STAGE.skyMid);
  sky.addColorStop(1, STAGE.skyLow);
  context.fillStyle = sky;
  context.fillRect(0, 0, CANVAS_WIDTH, GROUND_Y + 2);

  // Low sun with a soft halo.
  const sunX = CANVAS_WIDTH / 2;
  const sunY = 205;
  const halo = context.createRadialGradient(sunX, sunY, 10, sunX, sunY, 150);
  halo.addColorStop(0, 'rgba(255, 217, 122, 0.55)');
  halo.addColorStop(1, 'rgba(255, 217, 122, 0)');
  context.fillStyle = halo;
  context.fillRect(sunX - 160, sunY - 160, 320, 320);
  context.fillStyle = STAGE.sun;
  context.beginPath();
  context.arc(sunX, sunY, 52, 0, Math.PI * 2);
  context.fill();

  // Mountain ridges, far then near.
  drawRidge(context, STAGE.mountainFar, 330, [0, 120, 210, 330, 430, 560, 700, 820, 960], [120, 60, 140, 70, 130, 55, 120, 75, 120]);
  drawRidge(context, STAGE.mountainNear, 380, [0, 150, 300, 470, 620, 800, 960], [90, 150, 80, 160, 95, 150, 90]);

  // A quiet torii-style gate on the horizon, framing the fight.
  drawGate(context, 78, 300, 0.8);
  drawGate(context, 830, 308, 0.7);

  // Paper lanterns swaying gently on the terrace edge.
  drawLantern(context, 150, 392, frame, 0);
  drawLantern(context, 812, 392, frame, 2.1);

  // Stone terrace floor with perspective slabs.
  context.fillStyle = STAGE.terraceTop;
  context.fillRect(0, GROUND_Y, CANVAS_WIDTH, 10);
  context.fillStyle = STAGE.terrace;
  context.fillRect(0, GROUND_Y + 10, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_Y - 10);
  context.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  context.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const x = 60 + i * 120;
    context.beginPath();
    context.moveTo(x, GROUND_Y + 10);
    context.lineTo(x - 30, CANVAS_HEIGHT);
    context.stroke();
  }
  context.beginPath();
  context.moveTo(0, GROUND_Y + 44);
  context.lineTo(CANVAS_WIDTH, GROUND_Y + 44);
  context.stroke();
}

function drawRidge(context, color, baseY, xs, heights) {
  context.fillStyle = color;
  context.beginPath();
  context.moveTo(0, baseY + 40);
  for (let i = 0; i < xs.length; i++) {
    context.lineTo(xs[i], baseY - heights[i]);
  }
  context.lineTo(CANVAS_WIDTH, baseY + 40);
  context.closePath();
  context.fill();
}

function drawGate(context, x, baseY, scale) {
  context.save();
  context.translate(x, baseY);
  context.scale(scale, scale);
  context.fillStyle = '#241631';
  context.fillRect(-58, -118, 116, 12);
  context.fillRect(-48, -96, 96, 9);
  context.fillRect(-52, -118, 10, 118);
  context.fillRect(42, -118, 10, 118);
  context.fillRect(-30, -66, 60, 7);
  context.restore();
}

function drawLantern(context, x, y, frame, phase) {
  const sway = Math.sin(frame / 45 + phase) * 3;
  context.save();
  context.translate(x + sway, y);
  context.strokeStyle = '#241631';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(0, -34);
  context.lineTo(0, -12);
  context.stroke();
  context.fillStyle = STAGE.lantern;
  context.beginPath();
  context.ellipse(0, 0, 13, 17, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#ffd97a';
  context.beginPath();
  context.ellipse(0, 0, 6, 12, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = '#241631';
  context.fillRect(-7, -19, 14, 4);
  context.fillRect(-7, 15, 14, 4);
  context.restore();
}

function drawShadow(context, fighter) {
  const heightFactor = 1 - Math.max(0, (GROUND_Y - fighter.y)) / 320;
  context.fillStyle = `rgba(0, 0, 0, ${0.32 * heightFactor})`;
  context.beginPath();
  context.ellipse(fighter.x, GROUND_Y + 8, 42 * heightFactor + 8, 7, 0, 0, Math.PI * 2);
  context.fill();
}

// One fighter, drawn as flat vector shapes: distinct silhouette per fighter,
// pose per state, attack limb extended per move, white flash while hurt.
export function drawFighter(context, fighter, frame) {
  const def = fighter.def;
  const dir = fighter.facing;
  const bob = Math.sin((frame + fighter.idleSeed) / 22) * 2;
  const crouch = fighter.state === 'block' || fighter.state === 'crouch' ? 16 : 0;
  const lean = fighter.state === 'hit' ? -dir * 10 : fighter.state === 'attack' ? dir * 6 : 0;
  const topY = fighter.y - def.height + crouch + (fighter.state === 'jump' ? 0 : bob * 0.2);
  const hipY = fighter.y - 62 + crouch;
  const flash = fighter.hitFlash > 0;

  context.save();
  context.translate(fighter.x + lean, 0);
  if (fighter.state === 'ko') {
    drawKnockedDown(context, fighter, def);
    context.restore();
    return;
  }
  context.scale(dir, 1);
  const ink = flash ? '#ffffff' : def.body;
  const dark = flash ? '#ffffff' : def.dark;
  const skin = flash ? '#ffffff' : def.skin;
  const trim = flash ? '#ffffff' : def.trim;

  // Legs: walk cycle swings them; crouch bends them; jump tucks them.
  const swing = fighter.state === 'walk' ? Math.sin(fighter.walkCycle / 6) * 12 : 0;
  const legSpread = fighter.state === 'jump' ? 10 : 14;
  context.strokeStyle = dark;
  context.lineWidth = def.slim ? 9 : 13;
  context.lineCap = 'round';
  context.beginPath();
  context.moveTo(0, hipY);
  context.lineTo(-legSpread + swing, fighter.y - 2);
  context.moveTo(0, hipY);
  context.lineTo(legSpread - swing, fighter.y - 2);
  context.stroke();

  // Torso: slim fox tunic vs broad ox armour, with a sash.
  context.fillStyle = ink;
  if (def.slim) {
    context.beginPath();
    context.moveTo(-13, hipY);
    context.lineTo(-16, topY + 34);
    context.lineTo(16, topY + 34);
    context.lineTo(13, hipY);
    context.closePath();
    context.fill();
  } else {
    roundRect(context, -24, topY + 30, 48, hipY - topY - 28, 10);
    context.fill();
    // Shoulder plates.
    context.fillStyle = dark;
    context.beginPath();
    context.arc(-20, topY + 38, 11, 0, Math.PI * 2);
    context.arc(20, topY + 38, 11, 0, Math.PI * 2);
    context.fill();
  }
  context.fillStyle = trim;
  context.fillRect(-16, hipY - 12, 32, 6);

  // Arms: pose depends on state; attack limbs reach out per move.
  drawArms(context, fighter, def, topY, hipY, ink, skin, trim);

  // Head with fighter-specific silhouette: fox ears vs ox horns.
  const headY = topY + 16;
  context.fillStyle = skin;
  context.beginPath();
  context.arc(2, headY, 15, 0, Math.PI * 2);
  context.fill();
  if (def.slim) {
    context.fillStyle = def.hair;
    context.beginPath();
    context.moveTo(-10, headY - 8);
    context.lineTo(-16, headY - 28);
    context.lineTo(-2, headY - 14);
    context.moveTo(8, headY - 10);
    context.lineTo(14, headY - 30);
    context.lineTo(18, headY - 12);
    context.fill();
    // Fox tail behind.
    context.strokeStyle = def.accent;
    context.lineWidth = 9;
    context.beginPath();
    context.moveTo(-12, hipY - 8);
    context.quadraticCurveTo(-34, hipY - 26, -26, hipY - 46);
    context.stroke();
  } else {
    context.strokeStyle = '#e8e0c8';
    context.lineWidth = 7;
    context.beginPath();
    context.moveTo(-10, headY - 8);
    context.quadraticCurveTo(-26, headY - 26, -30, headY - 34);
    context.moveTo(12, headY - 8);
    context.quadraticCurveTo(28, headY - 26, 32, headY - 34);
    context.stroke();
    context.fillStyle = def.hair;
    context.beginPath();
    context.arc(2, headY - 8, 14, Math.PI, 0);
    context.fill();
  }
  // Eye, always looking toward the opponent.
  context.fillStyle = '#1c1210';
  context.beginPath();
  context.arc(9, headY - 1, 2.5, 0, Math.PI * 2);
  context.fill();

  context.restore();
}

function drawArms(context, fighter, def, topY, hipY, ink, skin, trim) {
  const shoulderY = topY + 40;
  const guardX = 16;
  const guardY = shoulderY + 14;
  context.lineCap = 'round';

  if (fighter.state === 'attack' && fighter.attack) {
    const { name, frame, move } = fighter.attack;
    const extended = frame >= move.startup && frame < move.startup + move.active;
    const windup = frame < move.startup ? frame / move.startup : 1;
    const reach = name === 'kick' ? 58 : name === 'heavy' ? 46 : 34;
    const armY = name === 'heavy' ? shoulderY - 14 : shoulderY + 6;
    const ext = extended ? reach : reach * windup * 0.4;
    // Striking limb.
    context.strokeStyle = name === 'kick' ? def.dark : skin;
    context.lineWidth = name === 'kick' ? (def.slim ? 10 : 14) : 9;
    context.beginPath();
    context.moveTo(6, name === 'kick' ? hipY - 6 : armY);
    context.lineTo(14 + ext, name === 'kick' ? hipY - 20 : armY - (name === 'heavy' ? 16 : 0));
    context.stroke();
    // Rear guard arm stays up.
    context.strokeStyle = skin;
    context.lineWidth = 8;
    context.beginPath();
    context.moveTo(-6, shoulderY);
    context.lineTo(-14, guardY);
    context.stroke();
    return;
  }

  if (fighter.state === 'block') {
    // Crossed forearms in front: the block reads at a glance.
    context.strokeStyle = skin;
    context.lineWidth = 9;
    context.beginPath();
    context.moveTo(-4, shoulderY);
    context.lineTo(20, shoulderY + 4);
    context.moveTo(4, shoulderY + 16);
    context.lineTo(24, shoulderY + 2);
    context.stroke();
    context.strokeStyle = trim;
    context.lineWidth = 4;
    context.beginPath();
    context.moveTo(18, shoulderY - 2);
    context.lineTo(26, shoulderY + 8);
    context.stroke();
    return;
  }

  // Idle / walk / jump guard: fists up, elbows in.
  const bob = Math.sin((fighter.stateFrame + fighter.idleSeed) / 18) * 2;
  context.strokeStyle = skin;
  context.lineWidth = 8;
  context.beginPath();
  context.moveTo(4, shoulderY);
  context.lineTo(guardX, guardY + bob);
  context.moveTo(-6, shoulderY + 4);
  context.lineTo(-2, guardY + 6 + bob);
  context.stroke();
  // Gloves.
  context.fillStyle = trim;
  context.beginPath();
  context.arc(guardX, guardY + bob, 6, 0, Math.PI * 2);
  context.arc(-2, guardY + 6 + bob, 5, 0, Math.PI * 2);
  context.fill();
}

function drawKnockedDown(context, fighter, def) {
  // Lying flat on the terrace, head toward the opponent's side.
  // Note: drawFighter already translated the origin to the fighter's x,
  // so this only moves down to the ground line.
  context.save();
  context.translate(0, GROUND_Y + 4);
  context.scale(fighter.facing, 1);
  const flash = fighter.hitFlash > 0;
  const ink = flash ? '#ffffff' : def.body;
  const skin = flash ? '#ffffff' : def.skin;
  context.fillStyle = ink;
  roundRect(context, -58, -16, 96, 26, 10);
  context.fill();
  context.fillStyle = skin;
  context.beginPath();
  context.arc(48, -8, 14, 0, Math.PI * 2);
  context.fill();
  // Dizzy stars.
  context.fillStyle = '#ffd97a';
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * Math.PI * 2 + fighter.stateFrame / 20;
    context.beginPath();
    context.arc(48 + Math.cos(angle) * 22, -26 + Math.sin(angle) * 8, 3, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

export function drawSparks(context, sparks) {
  for (const spark of sparks) {
    const alpha = Math.max(0, spark.life / spark.maxLife);
    context.globalAlpha = alpha;
    context.fillStyle = spark.color;
    context.beginPath();
    context.arc(spark.x, spark.y, spark.size * alpha + 0.5, 0, Math.PI * 2);
    context.fill();
    // Star cross for the brightest sparks.
    if (spark.size > 4) {
      context.strokeStyle = '#fff3c9';
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(spark.x - spark.size * 2, spark.y);
      context.lineTo(spark.x + spark.size * 2, spark.y);
      context.moveTo(spark.x, spark.y - spark.size * 2);
      context.lineTo(spark.x, spark.y + spark.size * 2);
      context.stroke();
    }
  }
  context.globalAlpha = 1;
}

function drawHealthBar(context, x, y, width, health, alignRight, color) {
  context.fillStyle = 'rgba(10, 8, 18, 0.85)';
  roundRect(context, x - 3, y - 3, width + 6, 22, 6);
  context.fill();
  context.fillStyle = '#3a2f45';
  roundRect(context, x, y, width, 16, 4);
  context.fill();
  const filled = Math.max(0, (health / 100) * width);
  const gradient = context.createLinearGradient(x, y, x + width, y);
  if (alignRight) {
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, '#ffd97a');
  } else {
    gradient.addColorStop(0, '#ffd97a');
    gradient.addColorStop(1, color);
  }
  context.fillStyle = gradient;
  if (filled > 0) {
    if (alignRight) roundRect(context, x + width - filled, y, filled, 16, 4);
    else roundRect(context, x, y, filled, 16, 4);
    context.fill();
  }
}

function drawRoundPip(context, x, y, won) {
  context.fillStyle = won ? '#ffd97a' : 'rgba(255, 255, 255, 0.25)';
  context.strokeStyle = 'rgba(10, 8, 18, 0.8)';
  context.lineWidth = 2;
  context.beginPath();
  context.arc(x, y, 7, 0, Math.PI * 2);
  context.fill();
  context.stroke();
}

export function drawHud(context, game) {
  const { playerOne, playerTwo } = game;
  const timerSeconds = Math.max(0, Math.ceil(game.timerFrames / 60));
  const margin = 28;
  const barWidth = 360;
  const barY = 22;

  context.textBaseline = 'alphabetic';
  // Player one: name, health, round pips.
  context.textAlign = 'left';
  context.fillStyle = '#ffffff';
  context.font = 'bold 20px system-ui, sans-serif';
  context.fillText(`${playerOne.def.name} — ${playerOne.def.title}`, margin, barY + 38);
  drawHealthBar(context, margin, barY, barWidth, playerOne.health, false, '#ff7a3d');
  drawRoundPip(context, margin + 12, barY + 52, playerOne.roundsWon >= 1);
  drawRoundPip(context, margin + 32, barY + 52, playerOne.roundsWon >= 2);

  // Player two, mirrored. (Reset the fill: the round pips above leave a dim fill behind.)
  context.textAlign = 'right';
  context.fillStyle = '#ffffff';
  context.fillText(`${playerTwo.def.name} — ${playerTwo.def.title}`, CANVAS_WIDTH - margin, barY + 38);
  drawHealthBar(context, CANVAS_WIDTH - margin - barWidth, barY, barWidth, playerTwo.health, true, '#57c4b8');
  drawRoundPip(context, CANVAS_WIDTH - margin - 12, barY + 52, playerTwo.roundsWon >= 1);
  drawRoundPip(context, CANVAS_WIDTH - margin - 32, barY + 52, playerTwo.roundsWon >= 2);

  // Timer in the middle.
  context.textAlign = 'center';
  context.fillStyle = 'rgba(10, 8, 18, 0.85)';
  roundRect(context, CANVAS_WIDTH / 2 - 34, barY - 4, 68, 40, 8);
  context.fill();
  context.fillStyle = timerSeconds <= 10 ? '#ff5a4e' : '#ffffff';
  context.font = 'bold 28px system-ui, sans-serif';
  context.fillText(String(Math.max(0, Math.ceil(timerSeconds))), CANVAS_WIDTH / 2, barY + 26);

  // Round label under the timer.
  context.fillStyle = 'rgba(255, 255, 255, 0.85)';
  context.font = 'bold 13px system-ui, sans-serif';
  context.fillText(`ROUND ${game.roundNumber}`, CANVAS_WIDTH / 2, barY + 58);
}

export function drawCenterBanner(context, text, subtext, color = '#ffd97a') {
  context.save();
  context.textAlign = 'center';
  context.shadowColor = 'rgba(0, 0, 0, 0.6)';
  context.shadowBlur = 18;
  context.fillStyle = color;
  context.font = 'bold 84px system-ui, sans-serif';
  context.fillText(text, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 10);
  if (subtext) {
    context.shadowBlur = 8;
    context.fillStyle = '#ffffff';
    context.font = 'bold 22px system-ui, sans-serif';
    context.fillText(subtext, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 34);
  }
  context.restore();
}

export function drawTitleScreen(context, frame) {
  context.fillStyle = 'rgba(12, 8, 24, 0.45)';
  context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  context.textAlign = 'center';
  context.fillStyle = '#ffd97a';
  context.font = 'bold 76px system-ui, sans-serif';
  context.fillText('EMBER CLASH', CANVAS_WIDTH / 2, 168);
  context.fillStyle = '#ffffff';
  context.font = 'bold 24px system-ui, sans-serif';
  context.fillText('KIRA, the Ember Fox  vs  BATU, the Stone Ox', CANVAS_WIDTH / 2, 212);
  context.font = '18px system-ui, sans-serif';
  context.fillStyle = 'rgba(255, 255, 255, 0.9)';
  context.fillText('Best of 3 rounds on the Sunset Terrace — first to two round wins takes the match.', CANVAS_WIDTH / 2, 250);

  const pulse = 0.65 + Math.sin(frame / 24) * 0.35;
  context.globalAlpha = pulse;
  context.fillStyle = '#ffffff';
  context.font = 'bold 26px system-ui, sans-serif';
  context.fillText('CLICK OR PRESS ENTER TO FIGHT', CANVAS_WIDTH / 2, 318);
  context.globalAlpha = 1;

  context.font = '16px system-ui, sans-serif';
  context.fillStyle = 'rgba(255, 255, 255, 0.85)';
  context.fillText('P1 — A / D move · W jump · S block · F jab · G kick · H heavy', CANVAS_WIDTH / 2, 396);
  context.fillText('P2 — ← / → move · ↑ jump · ↓ block · K jab · L kick · J heavy', CANVAS_WIDTH / 2, 424);
  context.fillText('Double-tap back to dash away. Hold back or S / ↓ to guard.', CANVAS_WIDTH / 2, 452);
  context.fillStyle = 'rgba(255, 255, 255, 0.6)';
  context.font = '14px system-ui, sans-serif';
  context.fillText('An original game — art, sounds and fighters made for this bounty.', CANVAS_WIDTH / 2, 500);
}

export function drawMatchEnd(context, winner, loser) {
  context.fillStyle = 'rgba(12, 8, 24, 0.55)';
  context.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  context.textAlign = 'center';
  context.fillStyle = '#ffd97a';
  context.font = 'bold 64px system-ui, sans-serif';
  context.fillText(`${winner.def.name} WINS`, CANVAS_WIDTH / 2, 190);
  context.fillStyle = '#ffffff';
  context.font = 'bold 22px system-ui, sans-serif';
  context.fillText(`${winner.def.title} takes the Sunset Terrace, ${winner.roundsWon} rounds to ${loser.roundsWon}.`, CANVAS_WIDTH / 2, 232);
  context.font = '18px system-ui, sans-serif';
  context.fillStyle = 'rgba(255, 255, 255, 0.9)';
  context.fillText('Press R or click to fight again — or T for the title screen.', CANVAS_WIDTH / 2, 300);
}
