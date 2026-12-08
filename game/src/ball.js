// Ball physics and shooting: the pass travels, the shot rises and spins with height and shadow.
import { BALL, PITCH, clamp } from './config.js';
import { ballOwner } from './state.js';
import { completePass } from './passing.js';

// Expected goals for one shot, from its distance to goal and the angle the goal mouth subtends:
// close and square-on is a big chance, long and tight-angled is a small one.
export function computeShotXg(shooter) {
  const goalX = shooter.team === 'LAN' ? PITCH.x + PITCH.width : PITCH.x;
  const postTop = 366 - PITCH.goalMouth / 2, postBottom = 366 + PITCH.goalMouth / 2;
  const angle = Math.abs(Math.atan2(postBottom - shooter.y, goalX - shooter.x) - Math.atan2(postTop - shooter.y, goalX - shooter.x));
  const distMetres = Math.hypot(goalX - shooter.x, 366 - shooter.y) / 10.36; // pitch is 105 m long
  const openness = clamp(angle / 0.85, 0, 1);
  return clamp(0.03 + 0.92 * Math.exp(-0.1 * distMetres) * (0.22 + 0.78 * openness), 0.02, 0.92);
}
export function shootBall(state, shooter, aim, charge) {
  const power = clamp(charge, 0.15, 1);
  const staminaFactor = 0.7 + 0.3 * (shooter.stamina / 100);
  // A shaped move makes the shot sharper: the chain's beats add pace and chance quality.
  const sharper = shooter.team === 'LAN' ? 1 + (state.sharperPct || 0) / 100 : 1;
  const ratingFactor = 0.82 + (shooter.ratings ? shooter.ratings.shot : 70) / 400;
  const speed = BALL.shotSpeed * power * staminaFactor * sharper * ratingFactor;
  state.ball.ownerId = null; shooter.hasBall = false;
  state.ball.vx = Math.cos(aim) * speed; state.ball.vy = Math.sin(aim) * speed;
  state.ball.vz = 260 + 420 * power; state.ball.z = Math.max(state.ball.z, 3);
  state.ball.shotBy = shooter.id; state.ball.passTargetId = null;
  state.ball.spin = (shooter.team === 'LAN' ? 1 : -1) * (6 + power * 9); // curl the render can show
  state.stats[shooter.team].shots += 1; state.lastTouch = shooter.team;
  const xg = computeShotXg(shooter);
  state.stats[shooter.team].xg = (state.stats[shooter.team].xg || 0) + xg;
  state.lastXg = { team: shooter.team, value: xg, timer: 2.4 };
  // Shot telemetry for the broadcast readout: pace and peak height of the rising ball.
  const peakPx = (state.ball.vz * state.ball.vz) / (2 * BALL.gravity);
  state.lastShot = { speedKmh: Math.round(speed * 0.145), heightM: Math.max(0.2, peakPx / 26), xg };
  state.commentary = `${shooter.name} lets fly for ${shooter.team === 'LAN' ? 'Laneward' : 'Pressford'} — xG ${xg.toFixed(2)}, rising toward the corner!`;
  state.shotPowerPct = Math.round(power * 100 * sharper);
  if (shooter.team === 'LAN') state.sharperPct = 0;
  return true;
}
export function integrateBall(state, dt) {
  const b = state.ball, owner = ballOwner(state);
  if (owner) {
    b.x = owner.x + Math.cos(owner.facing) * 20; b.y = owner.y + Math.sin(owner.facing) * 20;
    b.z = 0; b.vx = owner.vx; b.vy = owner.vy; b.trail = [];
    return;
  }
  b.x += b.vx * dt; b.y += b.vy * dt;
  b.z += b.vz * dt; b.vz -= BALL.gravity * dt;
  if (b.z <= 0) { b.z = 0; b.vz = Math.abs(b.vz) > 160 ? -b.vz * 0.42 : 0; }
  const rainFriction = state.weather === 'rain' ? 1.35 : 1; // rain holds the ball up on the turf
  const drag = Math.exp(-BALL.friction * rainFriction * dt * (b.z > 2 ? 0.35 : 1));
  b.vx *= drag; b.vy *= drag;
  // Spin curls a struck ball in flight and winds the panel pattern the render draws.
  if (b.spin) { b.vy += b.spin * dt * (b.z > 2 ? 14 : 5); b.spinPhase = (b.spinPhase || 0) + b.spin * dt * 2.4; b.spin *= Math.exp(-dt * 0.7); }
  else b.spinPhase = (b.spinPhase || 0) + Math.hypot(b.vx, b.vy) * dt * 0.03;
  b.trail.push({ x: b.x, y: b.y, z: b.z }); if (b.trail.length > 34) b.trail.shift();
  tryReceive(state);
}
export function tryReceive(state) {
  const b = state.ball, speed = Math.hypot(b.vx, b.vy);
  if (b.z > 46) return;
  for (const p of state.players) {
    if (p.sentOff) continue;
    const d = Math.hypot(p.x - b.x, p.y - b.y);
    const reach = p.role === 'GK' ? 34 : 24;
    if (d < reach && (speed < 640 || p.role === 'GK' || p.id === b.passTargetId)) {
      if (p.role === 'GK' && b.shotBy && speed > 420) { parryBall(state, p); return; }
      gainPossession(state, p);
      if (b.passTargetId) completePass(state, p);
      b.passTargetId = null; b.shotBy = null;
      return;
    }
  }
}
export function gainPossession(state, player) {
  for (const p of state.players) p.hasBall = false;
  player.hasBall = true; state.ball.ownerId = player.id;
  state.ball.vx = 0; state.ball.vy = 0; state.ball.z = 0; state.ball.vz = 0;
  state.lastTouch = player.team;
  if (player.team === 'LAN') state.activeId = player.id;
}
export function parryBall(state, keeper) {
  const dir = keeper.team === 'LAN' ? 1 : -1;
  state.ball.vx = dir * 300; state.ball.vy = (state.ball.y < keeper.y ? -1 : 1) * 240;
  state.ball.vz = 180; state.ball.shotBy = null; state.lastTouch = keeper.team; // a parry behind is a corner, not a goal kick
  state.banner = { text: 'SAVED!', sub: `${keeper.team === 'LAN' ? 'Laneward' : 'Pressford'} keeper parries it away`, timer: 1.0 };
}
export function ballOutOfPlay(state) {
  const b = state.ball;
  return b.x < PITCH.x - 6 || b.x > PITCH.x + PITCH.width + 6 || b.y < PITCH.y - 6 || b.y > PITCH.y + PITCH.height + 6;
}
