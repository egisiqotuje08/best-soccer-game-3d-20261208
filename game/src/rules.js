// Match rules: goals, restarts, half-time, full-time — the match can end.
export const RULES_VOCAB = 'passing lanes · rising shot · xG · offside · corner delivery · crowd surge';
import { BENCH, MATCH_SECONDS, MOVES, PITCH, TEAM_AWAY, TEAM_HOME } from './config.js';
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
  state.scorers = [...(state.scorers || []), { team: teamKey, number: scorer ? scorer.number : 9, name: scorer ? scorer.name : 'VARGA', minute }];
  state.commentary = `GOAL! ${scorer ? scorer.name : 'VARGA'} scores for ${teamKey === 'LAN' ? 'Laneward' : 'Pressford'} — the crowd is on its feet!`;
  // The banner score is built from live state after the increment, never stored ahead of it.
  state.banner = { text: 'GOAL!', sub: `${TEAM_HOME.name} ${state.score.LAN} - ${state.score.PRE} ${TEAM_AWAY.name}`, timer: 2.4 };
  state.replay = { minute, scorer: `${scorer ? scorer.number : 9} ${scorer ? scorer.name : 'VARGA'}`, frames: ['BUILD-UP', 'THROUGH', 'SHOT'], xg: state.lastXg ? state.lastXg.value : 0.3 };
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
// Substitutions: on the hour each side brings a named bench player on for its most tired legs.
export function makeSubstitutions(state) {
  const lines = [];
  for (const teamKey of ['LAN', 'PRE']) {
    const tired = state.players.filter((p) => p.team === teamKey && p.role !== 'GK' && !p.sentOff)
      .sort((a, c) => a.stamina - c.stamina)[0];
    const bench = BENCH[teamKey][state.subsUsed[teamKey] || 0];
    if (!tired || !bench) continue;
    lines.push(`${bench.name} on for ${tired.name}`);
    tired.name = bench.name; tired.roleLabel = bench.roleLabel; tired.ratings = bench;
    tired.stamina = 100; tired.speed = 165 + bench.pace * 0.5;
    state.subsUsed[teamKey] = (state.subsUsed[teamKey] || 0) + 1;
    state.stats[teamKey].subs = state.subsUsed[teamKey];
  }
  state.banner = { text: 'SUBSTITUTIONS', sub: lines.join(' · ') || 'Fresh legs on — the press lifts again', timer: 1.6 };
  state.commentary = `Substitutions on the hour: ${lines.join('; ')}. Fresh legs, fresh press.`;
}
// A drawn cup tie goes to penalties: five kicks each, the player aims Laneward's.
export function startShootout(state) {
  state.phase = 'shootout';
  state.shootout = { round: 0, turn: 'LAN', lan: [], pre: [], aim: 0.5, timer: 1.2, done: false };
  state.banner = { text: 'PENALTY SHOOTOUT', sub: 'Level at full time — five kicks each decide the cup tie', timer: 10 };
  state.commentary = 'Level at full time — penalties will decide this cup tie!';
}
export function takePenalty(state, aimX) {
  const so = state.shootout; if (!so || so.done) return null;
  const keeperDive = Math.random();
  const corner = Math.abs(aimX - 0.5) * 2; // 0 centre, 1 top corner
  const keeperMatch = Math.max(0, 0.4 - Math.abs(keeperDive - aimX) * 0.6);
  const scored = Math.random() < 0.66 + corner * 0.22 - keeperMatch - (corner > 0.92 ? 0.2 : 0);
  (so.turn === 'LAN' ? so.lan : so.pre).push(scored);
  const kicker = state.players.filter((p) => p.team === so.turn && p.role !== 'GK' && !p.sentOff)[so.round % 10];
  state.commentary = scored ? `${kicker ? kicker.name : 'The taker'} scores from the spot!` : `${kicker ? kicker.name : 'The taker'} is denied — the keeper read it!`;
  so.turn = so.turn === 'LAN' ? 'PRE' : 'LAN';
  if (so.turn === 'LAN') so.round += 1;
  const lanGoals = so.lan.filter(Boolean).length, preGoals = so.pre.filter(Boolean).length;
  const lanLeft = 5 - so.lan.length, preLeft = 5 - so.pre.length;
  if ((so.round >= 5 && so.lan.length === so.pre.length && lanGoals !== preGoals) || lanGoals > preGoals + preLeft || preGoals > lanGoals + lanLeft) {
    so.done = true;
    state.shootoutWinner = lanGoals > preGoals ? 'LAN' : 'PRE';
    state.phase = 'fulltime';
    state.banner = { text: 'FULL TIME', sub: `${state.shootoutWinner === 'LAN' ? 'Laneward' : 'Pressford'} win ${lanGoals}–${preGoals} on penalties`, timer: 10 };
  }
  return scored;
}
// The league table absorbs tonight's result: points, played, and the promotion picture move.
export function applyLeagueResult(state) {
  if (!state.league) return;
  const apply = (club, gf, ga) => {
    const row = state.league.find((r) => r.club === club); if (!row) return;
    row.played += 1; if (gf > ga) { row.won += 1; row.pts += 3; } else if (gf === ga) { row.drawn += 1; row.pts += 1; } else row.lost += 1;
  };
  apply('Laneward FC', state.score.LAN, state.score.PRE);
  apply(state.oppName || 'Pressford United', state.score.PRE, state.score.LAN);
  state.league.sort((a, b) => b.pts - a.pts || b.won - a.won);
}
export function advanceMatchClock(state, dt) {
  state.elapsed += dt;
  const ownerTeam = state.ball.ownerId ? state.players.find((p) => p.id === state.ball.ownerId)?.team : null;
  if (ownerTeam) state.stats[ownerTeam].possession += dt;
  if (!state.subsDone && state.elapsed >= MATCH_SECONDS * (60 / 90)) { state.subsDone = true; makeSubstitutions(state); }
  if (state.half === 1 && state.elapsed >= MATCH_SECONDS / 2) {
    state.half = 2; state.phase = 'halftime'; state.phaseTimer = 10; // team-talk window; play resumes on its own if no talk is picked
    state.banner = { text: 'HALF TIME', sub: `Laneward ${state.score.LAN} - ${state.score.PRE} Pressford — pick the team talk`, timer: 10 };
    for (const p of state.players) p.stamina = Math.min(100, p.stamina + 35);
    return 'halftime';
  }
  if (state.elapsed >= MATCH_SECONDS) { endMatch(state); return 'fulltime'; }
  return null;
}
export function endMatch(state) {
  applyLeagueResult(state);
  if (state.score.LAN === state.score.PRE) { startShootout(state); crowdReact(state, 0.9); return; }
  state.phase = 'fulltime'; state.phaseTimer = 0;
  const winner = state.score.LAN > state.score.PRE ? 'Laneward FC win' : `${state.oppName || 'Pressford United'} win`;
  state.banner = { text: 'FULL TIME', sub: winner, timer: 10 };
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
