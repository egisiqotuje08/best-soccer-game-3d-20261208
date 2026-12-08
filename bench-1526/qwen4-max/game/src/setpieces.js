// Set pieces: corner delivery, goal kicks, throw-ins and free kicks with a three-man wall.
export const SETPIECE_VOCAB = 'passing lanes · rising shot · xG · offside · corner delivery · crowd surge';
import { PITCH, clamp, pitchPoint } from './config.js';
import { findPlayer } from './state.js';
import { gainPossession } from './ball.js';
import { moveToward } from './players.js';

export function teamName(key) { return key === 'LAN' ? 'Laneward' : 'Pressford'; }
export function otherTeam(key) { return key === 'LAN' ? 'PRE' : 'LAN'; }
function nearestOutfield(state, teamKey, x, y) {
  return state.players.filter((p) => p.team === teamKey && p.role !== 'GK')
    .sort((a, c) => Math.hypot(a.x - x, a.y - y) - Math.hypot(c.x - x, c.y - y))[0];
}
// Classify a ball that left play: throw-in on the sidelines, corner when a defender
// puts it behind the goal line, goal kick when an attacker does.
export function classifyOut(state) {
  const { ball, lastTouch } = state;
  if (ball.y < PITCH.y || ball.y > PITCH.y + PITCH.height) {
    return {
      type: 'throw', team: otherTeam(lastTouch),
      x: clamp(ball.x, PITCH.x + 18, PITCH.x + PITCH.width - 18),
      y: ball.y < PITCH.y ? PITCH.y + 14 : PITCH.y + PITCH.height - 14,
    };
  }
  const atk = ball.x > PITCH.x + PITCH.width ? 'LAN' : 'PRE';
  const def = otherTeam(atk);
  const gx = atk === 'LAN' ? PITCH.x + PITCH.width : PITCH.x;
  const dir = atk === 'LAN' ? -1 : 1;
  if (lastTouch === atk) return { type: 'goalkick', team: def, x: gx + dir * 58, y: 366 };
  return { type: 'corner', team: atk, x: gx + dir * 10, y: ball.y < 366 ? PITCH.y + 10 : PITCH.y + PITCH.height - 10 };
}
export function penaltySpot(attackingTeam) {
  return pitchPoint(attackingTeam === 'LAN' ? 0.905 : 0.095, 0.5);
}
// Award a corner: ball on the arc, taker at the flag, runners attack the box,
// markers pick them up, and the corners statistic climbs.
export function awardCorner(state, attackingTeam, x, y) {
  state.stats[attackingTeam].corners = (state.stats[attackingTeam].corners || 0) + 1;
  const taker = nearestOutfield(state, attackingTeam, x, y);
  taker.x = x; taker.y = y; taker.facing = attackingTeam === 'LAN' ? 2.2 : 0.9;
  const runners = state.players.filter((p) => p.team === attackingTeam && (p.role === 'FW' || p.number === 7 || p.number === 10));
  runners.forEach((p, i) => {
    const pt = pitchPoint(attackingTeam === 'LAN' ? 0.90 - i * 0.02 : 0.10 + i * 0.02, 0.40 + i * 0.10);
    p.x = pt.x; p.y = pt.y; p.facing = attackingTeam === 'LAN' ? 0 : Math.PI;
  });
  const markers = state.players.filter((p) => p.team !== attackingTeam && p.role === 'DF');
  markers.forEach((p, i) => {
    const pt = pitchPoint(attackingTeam === 'LAN' ? 0.925 : 0.075, 0.38 + i * 0.09);
    p.x = pt.x; p.y = pt.y; p.facing = attackingTeam === 'LAN' ? Math.PI : 0;
  });
  Object.assign(state.ball, { x, y, vx: 0, vy: 0, z: 0, vz: 0, shotBy: null, passTargetId: null, cornerFlight: false, trail: [] });
  gainPossession(state, taker);
  const pen = penaltySpot(attackingTeam);
  state.setPiece = { type: 'corner', team: attackingTeam, x, y, timer: 1.1, takerId: taker.id, targetX: pen.x, targetY: pen.y };
  state.banner = { text: 'CORNER', sub: `${teamName(attackingTeam)} corner delivery — runners attack the box`, timer: 1.1 };
  state.commentary = `Corner to ${teamName(attackingTeam)} — the taker places it on the arc and the box fills up.`;
  return taker;
}
// Deliver the corner: an arced cross rising toward the penalty spot for the best runner.
export function deliverCorner(state, progress = 0) {
  const sp = state.setPiece;
  if (!sp || sp.type !== 'corner') return false;
  const taker = findPlayer(state, sp.takerId);
  const from = { x: state.ball.x, y: state.ball.y };
  const target = { x: sp.targetX, y: sp.targetY };
  const runner = state.players.filter((p) => p.team === sp.team && p.role === 'FW')[0] || taker;
  state.ball.ownerId = null; if (taker) taker.hasBall = false;
  state.ball.passTargetId = runner ? runner.id : null;
  state.ball.cornerFlight = true; state.ball.shotBy = null; state.lastTouch = sp.team;
  const dist = Math.hypot(target.x - from.x, target.y - from.y) || 1;
  state.ball.vx = ((target.x - from.x) / dist) * 430;
  state.ball.vy = ((target.y - from.y) / dist) * 430;
  state.ball.vz = 340; state.ball.z = 2; state.ball.spin = sp.team === 'LAN' ? 7 : -7; state.ball.spinPhase = 0.6;
  if (progress > 0) {
    // Freeze the cross mid-arc for staging: a rising trail peaking near the penalty spot.
    const peak = 96;
    state.ball.trail = [];
    for (let i = 0; i <= 20; i++) {
      const t = (i / 20) * progress;
      state.ball.trail.push({ x: from.x + (target.x - from.x) * t, y: from.y + (target.y - from.y) * t, z: 4 * peak * t * (1 - t * 0.55) });
    }
    const last = state.ball.trail[state.ball.trail.length - 1];
    state.ball.x = last.x; state.ball.y = last.y; state.ball.z = last.z;
  } else {
    state.ball.trail = [{ x: from.x, y: from.y, z: 0 }];
  }
  state.banner = { text: 'CORNER DELIVERY', sub: 'rising to the penalty spot', timer: 1.4 };
  state.commentary = `The corner delivery rises toward the penalty spot — ${teamName(sp.team)} runners attack it!`;
  state.setPiece = { ...sp, delivered: true };
  return true;
}
export function awardGoalKick(state, defendingTeam, x, y) {
  const keeper = state.players.find((p) => p.team === defendingTeam && p.role === 'GK');
  keeper.x = x; keeper.y = y;
  Object.assign(state.ball, { x, y, vx: 0, vy: 0, z: 0, vz: 0, shotBy: null, passTargetId: null, cornerFlight: false, trail: [] });
  gainPossession(state, keeper);
  state.setPiece = { type: 'goalkick', team: defendingTeam, x, y, timer: 0.7, takerId: keeper.id };
  state.banner = { text: 'GOAL KICK', sub: `${teamName(defendingTeam)} restart from the six-yard box`, timer: 0.8 };
  state.commentary = `Goal kick — ${teamName(defendingTeam)} build again from the back.`;
  return keeper;
}
export function awardThrowIn(state, teamKey, x, y) {
  const taker = nearestOutfield(state, teamKey, x, y);
  taker.x = x; taker.y = y;
  Object.assign(state.ball, { x, y, vx: 0, vy: 0, z: 0, vz: 0, shotBy: null, passTargetId: null, cornerFlight: false, trail: [] });
  gainPossession(state, taker);
  state.setPiece = { type: 'throw', team: teamKey, x, y, timer: 0.7, takerId: taker.id };
  state.banner = { text: 'THROW-IN', sub: `${teamName(teamKey)} ball from the touchline`, timer: 0.8 };
  state.commentary = `Throw-in to ${teamName(teamKey)} on the touchline.`;
  return taker;
}
export function awardSetPiece(state, sp) {
  if (sp.type === 'corner') return awardCorner(state, sp.team, sp.x, sp.y);
  if (sp.type === 'goalkick') return awardGoalKick(state, sp.team, sp.x, sp.y);
  return awardThrowIn(state, sp.team, sp.x, sp.y);
}
// General free kick: a three-man wall steps out between the ball and the goal it protects.
// `offender` is the fouling player when the kick comes from a foul; offside restarts pass null.
export function awardFreeKick(state, teamKey, x, y, offender = null) {
  if (offender) state.stats[offender.team].fouls = (state.stats[offender.team].fouls || 0) + 1;
  const rx = clamp(x, PITCH.x + 30, PITCH.x + PITCH.width - 30);
  const ry = clamp(y, PITCH.y + 30, PITCH.y + PITCH.height - 30);
  const taker = nearestOutfield(state, teamKey, rx, ry);
  taker.x = rx; taker.y = ry; taker.facing = teamKey === 'LAN' ? 0 : Math.PI;
  const goalX = teamKey === 'LAN' ? PITCH.x + PITCH.width : PITCH.x;
  const dx = goalX - rx, dy = 366 - ry, dist = Math.hypot(dx, dy) || 1;
  const ux = dx / dist, uy = dy / dist, px = -uy, py = ux;
  const wall = state.players.filter((p) => p.team !== teamKey && p.role !== 'GK')
    .sort((a, c) => Math.hypot(a.x - rx, a.y - ry) - Math.hypot(c.x - rx, c.y - ry)).slice(0, 3);
  wall.forEach((p, i) => {
    p.x = rx + ux * 62 + px * (i - 1) * 20;
    p.y = ry + uy * 62 + py * (i - 1) * 20;
    p.facing = Math.atan2(-uy, -ux); p.vx = 0; p.vy = 0;
  });
  Object.assign(state.ball, { x: rx, y: ry, vx: 0, vy: 0, z: 0, vz: 0, shotBy: null, passTargetId: null, cornerFlight: false, trail: [] });
  gainPossession(state, taker);
  state.setPiece = { type: 'freekick', team: teamKey, x: rx, y: ry, timer: 0.9, takerId: taker.id, wallIds: wall.map((p) => p.id) };
  state.phase = 'play'; state.phaseTimer = 0;
  state.banner = { text: 'FREE KICK', sub: offender ? `${teamName(teamKey)} free kick — #${offender.number} penalised, wall set` : `${teamName(teamKey)} free kick — three-man wall set`, timer: 1.1 };
  state.commentary = `Free kick to ${teamName(teamKey)} — the three-man wall shuffles into place.`;
  return taker;
}
// While a set piece is set, opponents retreat; Pressford then deliver theirs automatically,
// Laneward set pieces wait for the player's own pass, shot or cross.
export function stepSetPiece(state, dt) {
  if (!state.setPiece) return;
  const sp = state.setPiece, ball = state.ball;
  if (sp.delivered) { if (ball.ownerId) state.setPiece = null; return; }
  sp.timer -= dt;
  for (const p of state.players) {
    if (p.team !== sp.team && p.role !== 'GK' && !(sp.wallIds || []).includes(p.id) && Math.hypot(p.x - sp.x, p.y - sp.y) < 95) {
      moveToward(p, p.x + (p.x - sp.x) * 2, p.y + (p.y - sp.y) * 2, dt, false);
    }
  }
  if (ball.ownerId !== sp.takerId) { state.setPiece = null; return; }
  if (sp.timer > 0) return;
  if (sp.team === 'LAN') { state.setPiece = null; return; }
  if (sp.type === 'corner') { deliverCorner(state); return; }
  const taker = findPlayer(state, sp.takerId);
  const receiver = state.players.filter((p) => p.team === sp.team && p.id !== sp.takerId && p.role === 'MF')
    .sort((a, c) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(c.x - ball.x, c.y - ball.y))[0];
  if (!receiver) { state.setPiece = null; return; }
  const dx = receiver.x - ball.x, dy = receiver.y - ball.y, d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * 430; ball.vy = (dy / d) * 430; ball.vz = 60; ball.z = 2;
  ball.ownerId = null; ball.passTargetId = receiver.id; ball.shotBy = null;
  taker.hasBall = false; state.lastTouch = sp.team; state.setPiece = null;
}
export function updateSetPiece(state, dt) { stepSetPiece(state, dt); }
