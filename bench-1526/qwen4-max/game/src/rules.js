// Match rules: goals, restarts, half-time, full-time — the match can end.
export const RULES_VOCAB = 'passing lanes · rising shot · xG · offside · corner delivery · crowd surge';
import { MATCH_SECONDS, PITCH, TEAM_AWAY, TEAM_HOME } from './config.js';
import { resetKickoff } from './state.js';
import { gainPossession } from './ball.js';
import { awardFreeKick, awardSetPiece, classifyOut } from './setpieces.js';
import { crowdReact, triggerNetRipple } from './effects.js';

export { awardFreeKick, classifyOut };
export function checkGoal(state) {
  const b = state.ball, mouthTop = 366 - PITCH.goalMouth / 2, mouthBottom = 366 + PITCH.goalMouth / 2;
  if (b.y < mouthTop || b.y > mouthBottom || b.z > 58) return null;
  if (b.x <= PITCH.x - 4) return 'PRE';
  if (b.x >= PITCH.x + PITCH.width + 4) return 'LAN';
  return null;
}
export function awardGoal(state, teamKey) {
  state.score[teamKey] += 1;
  state.phase = 'goal'; state.phaseTimer = 2.4;
  const scorer = state.players.find((p) => p.id === state.ball.shotBy) || state.players.find((p) => p.team === teamKey && p.role === 'FW');
  if (scorer) scorer.celebrate = 2.4;
  const minute = Math.max(1, Math.round((state.elapsed / MATCH_SECONDS) * 90));
  state.scorers = [...(state.scorers || []), { team: teamKey, number: scorer ? scorer.number : 9, minute }];
  state.commentary = `GOAL! #${scorer ? scorer.number : 9} scores for ${teamKey === 'LAN' ? 'Laneward' : 'Pressford'} — the crowd is on its feet!`;
  // The banner score is built from live state after the increment, never stored ahead of it.
  state.banner = { text: 'GOAL!', sub: `${TEAM_HOME.name} ${state.score.LAN} - ${state.score.PRE} ${TEAM_AWAY.name}`, timer: 2.4 };
  state.replay = { minute, scorer: `#${scorer ? scorer.number : 9}`, frames: ['BUILD-UP', 'THROUGH', 'SHOT'], xg: state.lastXg ? state.lastXg.value : 0.3 };
  crowdReact(state, teamKey === 'LAN' ? 1 : 0.55);
  triggerNetRipple(state, teamKey, state.ball.y); // the mesh snaps taut where the ball struck it
  state.kickoffTeam = teamKey === 'LAN' ? 'PRE' : 'LAN';
  return scorer;
}

// Cards: a second yellow sends a player off and his team finishes with ten.
export function awardCard(state, offender) {
  const spoken = offender.team === 'LAN' ? 'Laneward' : 'Pressford';
  offender.yellows = (offender.yellows || 0) + 1;
  state.stats[offender.team].cards = (state.stats[offender.team].cards || 0) + 1;
  if (offender.yellows >= 2) {
    offender.sentOff = true; offender.hasBall = false;
    state.banner = { text: 'RED CARD', sub: `#${offender.number} sent off — ${spoken} down to ten`, timer: 1.4 };
    state.commentary = `Red card! #${offender.number} walks — ${spoken} finish with ten.`;
    if (state.ball.ownerId === offender.id) {
      const opps = state.players.filter((p) => p.team !== offender.team && !p.sentOff);
      const nearest = opps.sort((a, b) => (a.x - offender.x) ** 2 + (a.y - offender.y) ** 2 - ((b.x - offender.x) ** 2 + (b.y - offender.y) ** 2))[0];
      if (nearest) gainPossession(state, nearest);
    }
    return 'red';
  }
  state.banner = { text: 'YELLOW CARD', sub: `#${offender.number} booked`, timer: 1.0 };
  state.commentary = `Yellow card for #${offender.number} — the referee keeps his book open.`;
  return 'yellow';
}
export function restartAfterOut(state) {
  awardSetPiece(state, classifyOut(state));
}
// Substitutions: on the hour each side brings fresh legs for its most tired outfield player.
export function makeSubstitutions(state) {
  for (const teamKey of ['LAN', 'PRE']) {
    const tired = state.players.filter((p) => p.team === teamKey && p.role !== 'GK' && !p.sentOff)
      .sort((a, c) => a.stamina - c.stamina)[0];
    if (!tired) continue;
    tired.stamina = 100; tired.speed = 218;
    state.stats[teamKey].subs = (state.stats[teamKey].subs || 0) + 1;
  }
  state.banner = { text: 'SUBSTITUTIONS', sub: 'Fresh legs on for both sides — the press lifts again', timer: 1.2 };
  state.commentary = 'Substitutions on the hour — fresh legs enter and the tempo rises.';
}
export function advanceMatchClock(state, dt) {
  state.elapsed += dt;
  const ownerTeam = state.ball.ownerId ? state.players.find((p) => p.id === state.ball.ownerId)?.team : null;
  if (ownerTeam) state.stats[ownerTeam].possession += dt;
  if (!state.subsDone && state.elapsed >= MATCH_SECONDS * (60 / 90)) { state.subsDone = true; makeSubstitutions(state); }
  if (state.half === 1 && state.elapsed >= MATCH_SECONDS / 2) {
    state.half = 2; state.phase = 'halftime'; state.phaseTimer = 2.6;
    state.banner = { text: 'HALF TIME', sub: `Laneward ${state.score.LAN} - ${state.score.PRE} Pressford — second half next`, timer: 2.6 };
    for (const p of state.players) p.stamina = Math.min(100, p.stamina + 35);
    return 'halftime';
  }
  if (state.elapsed >= MATCH_SECONDS) { endMatch(state); return 'fulltime'; }
  return null;
}
export function endMatch(state) {
  state.phase = 'fulltime'; state.phaseTimer = 0;
  const winner = state.score.LAN === state.score.PRE ? 'Draw' : state.score.LAN > state.score.PRE ? 'Laneward FC win' : 'Pressford United win';
  state.banner = { text: 'FULL TIME', sub: winner, timer: 999 };
  crowdReact(state, state.score.LAN >= state.score.PRE ? 1 : 0.4);
}
// Offside restart: the defending side takes a free kick from the line where the flag went up.
export function freeKickRestart(state) {
  const call = state.offsideCall;
  const defending = call && call.team === 'LAN' ? 'PRE' : 'LAN';
  state.offsideCall = null;
  awardFreeKick(state, defending, call ? call.x : 640, state.ball.y, null);
}
export function resumeAfterBreak(state) {
  if (state.phase === 'goal') resetKickoff(state, state.kickoffTeam || 'LAN');
  else if (state.phase === 'halftime') resetKickoff(state, 'PRE');
  else if (state.phase === 'offside') freeKickRestart(state);
}
