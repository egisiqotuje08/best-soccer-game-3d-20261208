// Passing into lanes: directional pass with receiver lead, through pass to space, lane combos.
import { BALL, STAMINA, clamp, distance } from './config.js';
import { awardOffside, isOffsidePosition, offsideLineX, teammatesOf } from './state.js';
import { refundStamina } from './players.js';

export function laneOpenness(state, from, to) {
  let worst = 1;
  for (const opp of state.players.filter((p) => p.team !== from.team)) {
    const t = clamp(((opp.x - from.x) * (to.x - from.x) + (opp.y - from.y) * (to.y - from.y)) / Math.max(1, distance(from, to) ** 2), 0, 1);
    const px = from.x + (to.x - from.x) * t, py = from.y + (to.y - from.y) * t;
    worst = Math.min(worst, clamp(Math.hypot(opp.x - px, opp.y - py) / 90, 0, 1));
  }
  return worst;
}
export function findLaneReceiver(state, passer, aim) {
  let best = null, bestScore = -Infinity;
  for (const mate of teammatesOf(state, passer)) {
    if (mate.role === 'GK') continue;
    const lead = { x: mate.x + mate.vx * 0.35, y: mate.y + mate.vy * 0.35 };
    const angle = Math.atan2(lead.y - passer.y, lead.x - passer.x);
    let diff = Math.abs(angle - aim); if (diff > Math.PI) diff = 2 * Math.PI - diff;
    // A receiver beyond the offside line is a wasted pass: the lane picker steers clear of him.
    const offsidePenalty = isOffsidePosition(state, mate, passer.team) ? 1.7 : 0;
    const score = laneOpenness(state, passer, lead) * 2 - diff * 1.4 - distance(passer, lead) / 900 - offsidePenalty;
    if (score > bestScore) { bestScore = score; best = { mate, lead }; }
  }
  return best;
}
export function passBall(state, passer, aim, through = false) {
  const pick = findLaneReceiver(state, passer, aim);
  if (!pick) return false;
  // Offside is judged the moment the pass is played: a receiver beyond the line stops play.
  if (isOffsidePosition(state, pick.mate, passer.team)) {
    state.stats[passer.team].passes += 1;
    awardOffside(state, passer.team, offsideLineX(state, passer.team));
    return true;
  }
  const target = through
    ? { x: pick.lead.x + Math.cos(aim) * 130, y: pick.lead.y + Math.sin(aim) * 130 }
    : pick.lead;
  const d = Math.max(30, distance(passer, target));
  const rainDrag = state.weather === 'rain' ? 0.93 : 1; // a wet ball skids slower off the boot
  const speed = BALL.passSpeed * (through ? 1.12 : 1) * clamp(d / 260, 0.75, 1.25) * rainDrag;
  state.ball.ownerId = null; passer.hasBall = false;
  state.ball.vx = ((target.x - passer.x) / d) * speed;
  state.ball.vy = ((target.y - passer.y) / d) * speed;
  state.ball.vz = through ? 120 : 0; state.ball.z = Math.max(state.ball.z, 2);
  state.ball.passTargetId = pick.mate.id; state.ball.passFromId = passer.id; state.ball.through = through;
  state.stats[passer.team].passes += 1; state.lastTouch = passer.team;
  return true;
}
export function throughPass(state, passer, aim) { return passBall(state, passer, aim, true); }
export function completePass(state, receiver) {
  const from = state.players.find((p) => p.id === state.ball.passFromId);
  if (!from || from.team !== receiver.team) { state.combo = { count: 0, timer: 0, ribbon: [] }; return; }
  state.stats[receiver.team].completed += 1;
  state.combo.count = state.combo.timer > 0 ? state.combo.count + 1 : 1;
  state.combo.timer = 2.5;
  // Each shaped link earns a scored beat; the chain makes the next shot sharper.
  const beatNames = ['PASS', 'WALL', 'THROUGH', 'SWITCH', 'CUTBACK'];
  const beatPts = [7, 16, 13, 11, 15];
  const bi = Math.min(state.combo.count - 1, beatNames.length - 1);
  state.combo.beats = [...(state.combo.beats || []), `${beatNames[bi]} +${beatPts[bi]}`].slice(-4);
  state.sharperPct = Math.min(45, (state.sharperPct || 0) + beatPts[bi]);
  if (state.combo.count >= 3) { state.moveName = ['THIRD-MAN RUN', 'WALL PASS', 'SWITCH OF PLAY', 'CUTBACK'][state.combo.count % 4]; state.movesTonight = Math.min(16, (state.movesTonight || 0) + 1); }
  state.combo.ribbon.push({ x: receiver.x, y: receiver.y });
  if (state.combo.ribbon.length > 5) state.combo.ribbon.shift();
  refundStamina(from, state.combo.count >= 3 ? STAMINA.comboRefund : STAMINA.passRefund);
  if (state.combo.count >= 3) {
    state.banner = { text: `LANE COMBO x${state.combo.count}`, sub: 'Shaped move: stamina refunded', timer: 1.1 };
    state.commentary = `Lane combo x${state.combo.count} — Laneward are shaping the move, Pressford cannot get near it.`;
  }
}
export function visibleLanes(state, passer) {
  const forward = passer.team === 'LAN' ? 1 : -1;
  return teammatesOf(state, passer).filter((m) => m.role !== 'GK' && (m.x - passer.x) * forward > -30).map((mate) => {
    const lead = { x: mate.x + mate.vx * 0.35, y: mate.y + mate.vy * 0.35 };
    return { mate, lead, openness: laneOpenness(state, passer, lead) };
  }).sort((a, b) => b.openness - a.openness).slice(0, 3);
}
