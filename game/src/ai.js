// Team AI: pressing the ball carrier, holding shape, lane runs, goalkeeper positioning.
import { DIFFICULTY, PITCH, PRESS_BLOCKS, STAMINA, clamp, distance } from './config.js';
import { ballOwner } from './state.js';
import { drainStamina, moveToward } from './players.js';
import { passBall } from './passing.js';
import { shootBall } from './ball.js';
import { awardFreeKick } from './setpieces.js';
import { awardCard } from './rules.js';

export function pressBallCarrier(state, presser, dt) {
  const owner = ballOwner(state);
  if (!owner || owner.team === presser.team) return false;
  const tired = presser.stamina < 12;
  moveToward(presser, owner.x, owner.y, dt, !tired);
  drainStamina(presser, STAMINA.pressDrain, dt);
  if (distance(presser, owner) < 30 && !tired) {
    // A tired presser lunges late: the referee whistles a free kick instead of a steal.
    const foulChance = (presser.stamina < 35 ? 0.22 : 0.08) * dt * 3.2;
    if (Math.random() < foulChance) { awardFreeKick(state, owner.team, owner.x, owner.y, presser); if (Math.random() < 0.45) awardCard(state, presser); return true; }
    const stealChance = 0.55 + (presser.stamina - owner.stamina) / 220;
    if (Math.random() < stealChance * dt * 3.2) {
      owner.hasBall = false; presser.hasBall = true;
      state.ball.ownerId = presser.id; state.lastTouch = presser.team;
      state.combo = { count: 0, timer: 0, ribbon: [] };
      state.banner = { text: 'PRESS WINS IT BACK', sub: 'The press creates the chance', timer: 0.9 };
      return true;
    }
  }
  return false;
}
export function teamShapeTarget(state, player) {
  const b = state.ball, owner = ballOwner(state);
  const shiftX = (b.x - 640) * 0.22, shiftY = (b.y - 366) * 0.16;
  let tx = player.homeX + shiftX, ty = player.homeY + shiftY;
  if (owner && owner.team === player.team && player.role !== 'GK') {
    // Lane run: attackers drift into open space ahead of the ball.
    const attackDir = player.team === 'LAN' ? 1 : -1;
    if (player.role === 'FW') { tx += attackDir * 90; ty += (player.homeY < 366 ? -1 : 1) * 26; }
    if (player.role === 'MF') tx += attackDir * 36;
  }
  return { x: clamp(tx, PITCH.x + 16, PITCH.x + PITCH.width - 16), y: clamp(ty, PITCH.y + 16, PITCH.y + PITCH.height - 16) };
}
export function goalkeeperStep(state, keeper, dt) {
  const b = state.ball;
  const gx = keeper.team === 'LAN' ? PITCH.x + 26 : PITCH.x + PITCH.width - 26;
  const gy = clamp(b.y, 366 - PITCH.goalMouth / 2 + 12, 366 + PITCH.goalMouth / 2 - 12);
  moveToward(keeper, gx, gy, dt, Math.abs(b.vx) > 320);
}
export function aiCarrierDecision(state, carrier, dt) {
  carrier.aiTimer = (carrier.aiTimer || 0) - dt;
  const goalX = carrier.team === 'LAN' ? PITCH.x + PITCH.width : PITCH.x;
  const distGoal = Math.abs(goalX - carrier.x);
  const diff = DIFFICULTY[state.difficulty];
  moveToward(carrier, goalX, 366 + (carrier.homeY - 366) * 0.4, dt, carrier.stamina > 30);
  if (carrier.aiTimer > 0) return;
  carrier.aiTimer = 0.7 + Math.random() * 0.6;
  const aim = Math.atan2(366 + (Math.random() - 0.5) * 60 - carrier.y, goalX - carrier.x);
  if (distGoal < 330) shootBall(state, carrier, aim + (Math.random() - 0.5) * diff.shotError, 0.55 + Math.random() * 0.4);
  else passBall(state, carrier, aim, Math.random() < 0.3);
}
export function runTeamAI(state, dt, humanPressing) {
  const owner = ballOwner(state), diff = DIFFICULTY[state.difficulty];
  for (const p of state.players) {
    if (p.sentOff) continue;
    if (p.role === 'GK') { goalkeeperStep(state, p, dt); continue; }
    if (p.id === state.activeId && p.team === 'LAN') continue;
    if (owner && p.id === owner.id) { if (p.team !== 'LAN' && !(state.setPiece && state.setPiece.takerId === p.id)) aiCarrierDecision(state, p, dt); continue; }
    const defending = owner && owner.team !== p.team;
    const nearestDefender = defending && state.players.filter((q) => q.team === p.team && q.role !== 'GK')
      .sort((a, b) => distance(a, owner) - distance(b, owner))[0];
    // Laneward's chosen press block sets how far the hunt reaches; the half-time talk bends it.
    const block = PRESS_BLOCKS[state.pressIndex ?? 2];
    const talkRange = state.teamTalk === 'RAISE THE PRESS' ? 1.25 : state.teamTalk === 'SAVE THE LEGS' ? 0.8 : 1;
    const lanRange = block.pressRange * talkRange;
    const shouldPress = defending && (p === nearestDefender || (p.team === 'LAN' && humanPressing && distance(p, owner) < lanRange) || (p.team === 'LAN' && block.key === 'HIGH PRESS' && distance(p, owner) < lanRange * 0.7));
    if (shouldPress) pressBallCarrier(state, p, dt);
    else { const t = teamShapeTarget(state, p); moveToward(p, t.x, t.y, dt, false); }
  }
}
