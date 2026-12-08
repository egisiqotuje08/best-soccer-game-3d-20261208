// Match state: teams, ball, clock, score, combo ribbon and statistics.
import { CUP_ROUNDS, FORMATION_AWAY, FORMATION_HOME, FORMATIONS, LEAGUE_CLUBS, MATCH_SECONDS, PITCH, SQUAD_AWAY, SQUAD_HOME, TEAM_AWAY, TEAM_HOME, pitchPoint } from './config.js';

export function createPlayer(team, spec, index) {
  const home = pitchPoint(spec.x, spec.y);
  const person = (team.key === 'LAN' ? SQUAD_HOME : SQUAD_AWAY)[spec.number] || { name: `#${spec.number}`, roleLabel: spec.role, pace: 70, pass: 70, shot: 60, tackle: 60, engine: 75 };
  return { id: `${team.key}-${spec.number}`, team: team.key, role: spec.role, number: spec.number, index,
    name: person.name, roleLabel: person.roleLabel, ratings: person,
    x: home.x, y: home.y, homeX: home.x, homeY: home.y, vx: 0, vy: 0, facing: team.key === 'LAN' ? 0 : Math.PI,
    stamina: 100, speed: spec.role === 'GK' ? 150 : 165 + person.pace * 0.5, hasBall: false, pressTarget: null, celebrate: 0 };
}
// Deterministic league table around the cup: twenty clubs, played/points from a fixed seed.
export function buildLeague(seed = 1) {
  let s = seed * 7919 + 13;
  const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  return LEAGUE_CLUBS.map((club, i) => {
    const played = 12 + Math.floor(rnd() * 3);
    const won = Math.max(0, Math.min(played, Math.round(played * (0.62 - i * 0.022) + rnd() * 2 - 1)));
    const drawn = Math.max(0, Math.min(played - won, Math.round(rnd() * 4)));
    return { club, played, won, drawn, lost: played - won - drawn, pts: won * 3 + drawn };
  }).sort((a, b) => b.pts - a.pts || b.won - a.won);
}
export function createMatchState(difficulty = 2) {
  const players = [
    ...FORMATION_HOME.map((s, i) => createPlayer(TEAM_HOME, s, i)),
    ...FORMATION_AWAY.map((s, i) => createPlayer(TEAM_AWAY, s, i)),
  ];
  return { phase: 'menu', paused: false, difficulty, elapsed: 0, half: 1, phaseTimer: 0,
    score: { LAN: 0, PRE: 0 }, players, activeId: 'LAN-8', lastTouch: 'LAN',
    ball: { x: 640, y: 366, vx: 0, vy: 0, z: 0, vz: 0, ownerId: null, trail: [] },
    combo: { count: 0, timer: 0, ribbon: [] }, charge: 0, charging: false,
    stats: { LAN: { shots: 0, passes: 0, completed: 0, possession: 0, xg: 0, corners: 0, fouls: 0, cards: 0, subs: 0 }, PRE: { shots: 0, passes: 0, completed: 0, possession: 0, xg: 0, corners: 0, fouls: 0, cards: 0, subs: 0 } },
    banner: null, crowdEnergy: 0.25, netRipple: null, lastXg: null, seed: 1, setPiece: null, subsDone: false,
    weather: 'clear', formation: '4-5-1', offsideCall: null, cupRound: 0, oppName: CUP_ROUNDS[0].opp, oppShort: CUP_ROUNDS[0].oppShort,
    referee: { x: 560, y: 470, vx: 0, vy: 0 }, pressBlock: 'HIGH PRESS', pressIndex: 2,
    league: buildLeague(1), movesTonight: 4, moveName: 'THIRD-MAN RUN', sharperPct: 0,
    shootout: null, teamTalk: null, subsUsed: { LAN: 0, PRE: 0 }, message: 'Press ENTER or click to kick off',
    commentary: 'Welcome to Laneward Park — Laneward FC host Pressford United under the lights.',
    scorers: [], headline: null };
}
export function resetKickoff(state, teamKey) {
  for (const p of state.players) { p.x = p.homeX; p.y = p.homeY; p.vx = 0; p.vy = 0; p.hasBall = false; p.celebrate = 0; if (state.elapsed === 0) { p.sentOff = false; p.yellows = 0; } }
  const taker = state.players.find((p) => p.team === teamKey && p.role === 'MF') || state.players[3];
  const c = pitchPoint(0.5, 0.5);
  taker.x = c.x - (teamKey === 'LAN' ? 18 : -18); taker.y = c.y;
  state.ball = { x: c.x, y: c.y, vx: 0, vy: 0, z: 0, vz: 0, ownerId: taker.id, trail: [] };
  taker.hasBall = true; state.lastTouch = teamKey; state.activeId = 'LAN-8';
  state.combo = { count: 0, timer: 0, ribbon: [] }; state.charge = 0; state.charging = false;
  state.phase = 'play'; state.phaseTimer = 0; state.setPiece = null;
  return state;
}
export function matchClockText(state) {
  const shown = Math.min(90 * 60, Math.floor((state.elapsed / MATCH_SECONDS) * 90 * 60));
  return `${String(Math.floor(shown / 60)).padStart(2, '0')}:${String(shown % 60).padStart(2, '0')}`;
}
// Reshape Laneward into a chosen formation: home slots move, and the team re-forms at kickoff.
export function applyFormation(state, name) {
  const preset = FORMATIONS[name];
  if (!preset) return state.formation;
  state.formation = name;
  for (const p of state.players) {
    if (p.team !== 'LAN') continue;
    const slot = preset.slots[p.number];
    if (!slot) continue;
    const pt = pitchPoint(slot[0], slot[1]);
    p.homeX = pt.x; p.homeY = pt.y;
    if (state.phase === 'menu') { p.x = pt.x; p.y = pt.y; }
  }
  return name;
}
// The offside line for an attacking team: the second-last defender, goalkeeper included.
export function offsideLineX(state, attackingTeam) {
  const defenders = state.players.filter((p) => p.team !== attackingTeam && !p.sentOff)
    .sort((a, b) => attackingTeam === 'LAN' ? b.x - a.x : a.x - b.x);
  return defenders.length > 1 ? defenders[1].x : (attackingTeam === 'LAN' ? PITCH.x + PITCH.width : PITCH.x);
}
export function isOffsidePosition(state, player, attackingTeam) {
  const line = offsideLineX(state, attackingTeam);
  const halfway = PITCH.x + PITCH.width / 2;
  return attackingTeam === 'LAN'
    ? player.x > line + 4 && player.x > halfway
    : player.x < line - 4 && player.x < halfway;
}
// The flag goes up: play stops for the offside call until the free kick restarts it.
export function awardOffside(state, attackingTeam, lineX) {
  state.phase = 'offside'; state.phaseTimer = 1.7;
  state.offsideCall = { team: attackingTeam, x: lineX, whistled: false };
  state.ball.vx = 0; state.ball.vy = 0; state.ball.vz = 0; state.ball.ownerId = null; state.ball.passTargetId = null;
  for (const p of state.players) p.hasBall = false;
  state.combo = { count: 0, timer: 0, ribbon: [] };
  state.banner = { text: 'OFFSIDE', sub: `${attackingTeam === 'LAN' ? 'Laneward' : 'Pressford'} strayed beyond the last line — free kick`, timer: 1.7 };
  state.commentary = `The flag is up — offside against ${attackingTeam === 'LAN' ? 'Laneward' : 'Pressford'}. The run went a stride too soon.`;
}
export function findPlayer(state, id) { return state.players.find((p) => p.id === id) || null; }
export function ballOwner(state) { return findPlayer(state, state.ball.ownerId); }
export function teammatesOf(state, player) { return state.players.filter((p) => p.team === player.team && p.id !== player.id); }
export function opponentsOf(state, player) { return state.players.filter((p) => p.team !== player.team); }
