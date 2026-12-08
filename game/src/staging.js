// Screenshot staging: deterministic match moments so the viewer sheet shows real game states.
export const STAGING_VOCAB = 'passing lanes · rising shot · xG · offside · corner delivery · crowd surge';
import { CUP_ROUNDS, MATCH_SECONDS, pitchPoint } from './config.js';
import { findPlayer, resetKickoff } from './state.js';
import { applyLeagueResult, awardGoal } from './rules.js';
import { awardCorner, deliverCorner } from './setpieces.js';
import { crowdReact } from './effects.js';

export function place(state, id, fx, fy, facing = 0, stamina = 88) {
  const p = findPlayer(state, id), pt = pitchPoint(fx, fy);
  p.x = pt.x; p.y = pt.y; p.facing = facing; p.stamina = stamina; p.vx = 0; p.vy = 0;
  return p;
}
export function stageShot(state, kind) {
  resetKickoff(state, 'LAN');
  state.formation = '4-3-3'; state.weather = 'rain'; state.setPiece = null;
  const refSpot = pitchPoint(0.47, 0.70);
  state.referee = { x: refSpot.x, y: refSpot.y, vx: 0, vy: 0 };
  state.score = { LAN: 2, PRE: 1 }; state.elapsed = MATCH_SECONDS * (67.4 / 90); state.half = 2;
  state.stats = {
    LAN: { shots: 9, passes: 41, completed: 34, possession: 86, xg: 2.14, corners: 4, fouls: 7, cards: 1, subs: 1 },
    PRE: { shots: 6, passes: 33, completed: 25, possession: 48, xg: 1.08, corners: 3, fouls: 9, cards: 2, subs: 1 },
  };
  state.scorers = [{ team: 'LAN', number: 9, name: 'VARGA', minute: 23 }, { team: 'PRE', number: 10, name: 'ASHWORTH', minute: 41 }, { team: 'LAN', number: 7, name: 'OKAFOR', minute: 58 }];
  state.commentary = 'VARGA strikes it first time — the keeper is at full stretch!';
  state.sharperPct = 37; state.shotPowerPct = 79; state.moveName = 'THIRD-MAN RUN'; state.movesTonight = 5;
  state.pressBlock = 'HIGH PRESS'; state.pressIndex = 2; state.subsUsed = { LAN: 2, PRE: 1 }; state.oppFormation = '4-4-2';
  place(state, 'LAN-1', 0.06, 0.50, 0, 96); place(state, 'LAN-2', 0.24, 0.14, 0.2, 76); place(state, 'LAN-4', 0.26, 0.36, 0.2, 74);
  place(state, 'LAN-5', 0.26, 0.64, -0.2, 70); place(state, 'LAN-3', 0.20, 0.84, -0.2, 72);
  place(state, 'LAN-6', 0.44, 0.50, 0.1, 80); place(state, 'LAN-8', 0.52, 0.30, 0.1, 82); place(state, 'LAN-10', 0.54, 0.68, -0.1, 79);
  place(state, 'LAN-7', 0.87, 0.17, 0.3, 78); place(state, 'LAN-11', 0.85, 0.79, -0.3, 76);
  const striker = place(state, 'LAN-9', 0.80, 0.46, 0.05, 84);
  place(state, 'PRE-1', 0.955, 0.44, Math.PI, 92); place(state, 'PRE-2', 0.86, 0.16, Math.PI, 64); place(state, 'PRE-4', 0.88, 0.30, Math.PI, 66);
  place(state, 'PRE-5', 0.88, 0.62, Math.PI, 62); place(state, 'PRE-3', 0.84, 0.84, Math.PI, 63);
  place(state, 'PRE-6', 0.72, 0.47, Math.PI, 58); place(state, 'PRE-8', 0.64, 0.28, Math.PI, 60); place(state, 'PRE-10', 0.62, 0.70, Math.PI, 64);
  place(state, 'PRE-7', 0.56, 0.14, Math.PI, 61); place(state, 'PRE-11', 0.60, 0.74, Math.PI, 59); place(state, 'PRE-9', 0.38, 0.58, Math.PI, 72);
  state.activeId = 'LAN-9';
  if (kind === 'cover') {
    // Third-man run frozen mid-sequence: #6 passes into #9, #9 lays it off first time (the wall),
    // and #7 — the third man — sprints beyond the line onto the through ball. Labeled PASS → WALL →
    // THROUGH in 3D so the tactic reads at a glance; pressers converge, keeper sets.
    const passer = place(state, 'LAN-6', 0.56, 0.58, 0.15, 80);
    const wall = place(state, 'LAN-9', 0.71, 0.49, Math.PI - 0.2, 84);
    const runner = place(state, 'LAN-7', 0.83, 0.22, 0.35, 78);
    runner.vx = 210; runner.vy = 55;
    place(state, 'LAN-11', 0.74, 0.80, -0.2, 76);
    place(state, 'LAN-10', 0.62, 0.72, -0.1, 79);
    place(state, 'LAN-8', 0.56, 0.30, 0.1, 82);
    place(state, 'PRE-6', 0.66, 0.42, Math.PI, 58);
    place(state, 'PRE-8', 0.68, 0.62, Math.PI, 60);
    place(state, 'PRE-2', 0.86, 0.18, Math.PI, 64);
    place(state, 'PRE-4', 0.87, 0.36, Math.PI, 66);
    place(state, 'PRE-5', 0.88, 0.60, Math.PI, 62);
    place(state, 'PRE-1', 0.95, 0.44, Math.PI, 92);
    for (const p of state.players) p.hasBall = false;
    const bx = pitchPoint(0.805, 0.30);
    state.ball = { x: bx.x, y: bx.y, vx: 480, vy: -210, z: 6, vz: 40, ownerId: null, shotBy: null, passFromId: 'LAN-9', passTargetId: 'LAN-7', through: true, trail: [], spin: 6, spinPhase: 1.4 };
    for (let i = 0; i < 20; i++) state.ball.trail.push({ x: wall.x + 8 + i * 4.1, y: wall.y - i * 1.7, z: Math.sin(i / 19 * Math.PI) * 14 });
    state.tactic = {
      title: 'THIRD-MAN RUN',
      steps: [
        { from: { x: passer.x, y: passer.y }, to: { x: wall.x, y: wall.y }, label: '1 PASS', color: 0x3dff8e },
        { from: { x: wall.x, y: wall.y }, to: { x: bx.x, y: bx.y }, label: '2 WALL', color: 0xffd166 },
        { from: { x: bx.x, y: bx.y }, to: { x: runner.x + 30, y: runner.y + 8 }, label: '3 THROUGH', color: 0x2fe8cf },
      ],
      runnerId: 'LAN-7',
    };
    state.activeId = 'LAN-7';
    state.shotPath = { from: { x: runner.x, y: runner.y }, to: pitchPoint(0.99, 0.40) };
    state.combo = { count: 3, timer: 2.4, ribbon: [{ x: passer.x, y: passer.y }, { x: wall.x, y: wall.y }, { x: bx.x, y: bx.y }, { x: runner.x, y: runner.y }] };
    state.headline = { text: 'THIRD-MAN RUN — BEAT THE PRESS', sub: 'PASS → WALL → THROUGH · OKAFOR breaks the line · 67th minute' };
    state.banner = null;
    state.commentary = 'THIRD-MAN RUN! DRAY finds OKAFOR +37%';
    crowdReact(state, 0.85);
    state.lastXg = { team: 'LAN', value: 0.41, timer: 999 };
    state.lastShot = { speedKmh: 96, heightM: 1.8, xg: 0.41 };
    state.pressBlock = 'HIGH PRESS'; state.combo.beats = ['PASS +7', 'WALL +16', 'THROUGH +13']; state.formation = '4-3-3'; state.oppFormation = '4-4-2'; state.subsUsed = { LAN: 2, PRE: 1 };
  } else if (kind === 'attack') {
    // The shaped move frozen mid-build: #8 on the ball, three lanes lit, the press closing in,
    // the combo ribbon glowing behind him — criterion 2 as one readable frame.
    const carrier = place(state, 'LAN-8', 0.58, 0.50, 0.05, 82);
    place(state, 'LAN-7', 0.76, 0.16, 0.2, 78); place(state, 'LAN-11', 0.75, 0.82, -0.2, 76);
    place(state, 'LAN-9', 0.79, 0.47, 0.1, 84); place(state, 'LAN-10', 0.66, 0.68, -0.1, 79);
    place(state, 'LAN-6', 0.50, 0.52, 0.1, 80);
    place(state, 'PRE-6', 0.63, 0.44, Math.PI, 58); place(state, 'PRE-8', 0.66, 0.30, Math.PI, 60);
    place(state, 'PRE-10', 0.65, 0.62, Math.PI, 64); place(state, 'PRE-4', 0.84, 0.36, Math.PI, 66);
    place(state, 'PRE-5', 0.84, 0.60, Math.PI, 62);
    for (const p of state.players) p.hasBall = false;
    carrier.hasBall = true;
    state.ball = { x: carrier.x + 14, y: carrier.y + 4, vx: 0, vy: 0, z: 0, vz: 0, ownerId: carrier.id, trail: [] };
    state.activeId = carrier.id; state.lastTouch = 'LAN';
    const winger = findPlayer(state, 'LAN-7'), strikerA = findPlayer(state, 'LAN-9');
    state.tactic = {
      title: 'PRESS TRAP',
      steps: [
        { from: { x: carrier.x, y: carrier.y }, to: { x: winger.x, y: winger.y }, label: 'LANE OPEN', color: 0x3dff8e },
        { from: { x: carrier.x, y: carrier.y }, to: { x: strikerA.x, y: strikerA.y }, label: 'WALL', color: 0xffd166 },
      ],
      runnerId: 'LAN-7',
    };
    state.shotPath = { from: { x: carrier.x, y: carrier.y }, to: pitchPoint(0.99, 0.42) };
    state.moveName = 'PRESS TRAP'; state.sharperPct = 24; state.movesTonight = 6;
    state.combo = { count: 3, timer: 2.4, ribbon: [pitchPoint(0.34, 0.52), pitchPoint(0.44, 0.38), pitchPoint(0.52, 0.47), { x: carrier.x, y: carrier.y }] };
    state.combo.beats = ['PASS +7', 'WALL +16', 'THROUGH +13'];
    state.headline = { text: 'SHAPE THE MOVE — LANES LIT', sub: 'Green lane open to OKAFOR · press closing · combo x3 refunds stamina' };
    state.banner = null; state.crowdEnergy = 0.7; state.lastXg = { team: 'LAN', value: 0.31, timer: 999 };
    state.commentary = 'PRESS TRAP! LINDQVIST baits the press — lane open';
  } else if (kind === 'corner' || kind === 'lanes' || kind === 'setpiece') {
    // Corner delivery frozen mid-arc: taker at the flag, runners attacking the penalty spot.
    const arc = pitchPoint(0.995, 0.015);
    awardCorner(state, 'LAN', arc.x, arc.y);
    place(state, 'LAN-11', 0.972, 0.075, 2.2, 76);
    state.setPiece.takerId = 'LAN-11';
    state.ball.x = arc.x; state.ball.y = arc.y;
    place(state, 'LAN-9', 0.895, 0.47, 0.1, 84);
    place(state, 'LAN-7', 0.915, 0.34, 0.2, 78);
    place(state, 'LAN-10', 0.875, 0.60, -0.1, 79);
    place(state, 'LAN-8', 0.80, 0.28, 0.1, 82);
    place(state, 'PRE-1', 0.958, 0.42, Math.PI, 92);
    place(state, 'PRE-4', 0.915, 0.44, Math.PI, 66);
    place(state, 'PRE-5', 0.905, 0.58, Math.PI, 62);
    place(state, 'PRE-2', 0.93, 0.30, Math.PI, 64);
    deliverCorner(state, 0.66);
    state.banner = null; // the headline and ball tag carry the corner message in the still
    state.activeId = 'LAN-9';
    state.combo = { count: 3, timer: 2.4, ribbon: [pitchPoint(0.52, 0.30), pitchPoint(0.66, 0.44), pitchPoint(0.74, 0.50), pitchPoint(0.80, 0.46)] };
    state.headline = { text: 'CORNER — ATTACK THE BOX', sub: 'Corner delivery rising to the penalty spot · corners 5–3' };
    state.crowdEnergy = 0.75;
    state.lastXg = null;
  } else if (kind === 'shot') {
    // The rising shot at its height: amber trail climbing, shadow shrinking below.
    const bx = pitchPoint(0.905, 0.40);
    state.ball = { x: bx.x, y: bx.y, vx: 620, vy: -140, z: 104, vz: 300, ownerId: null, shotBy: 'LAN-9', trail: [], spin: 10, spinPhase: 1.8 };
    for (let i = 0; i < 20; i++) state.ball.trail.push({ x: striker.x + 20 + i * 6.6, y: striker.y - i * 2.2, z: i * 5.5 });
    place(state, 'PRE-1', 0.955, 0.38, Math.PI, 92);
    state.charging = false;
    state.banner = { text: 'THE SHOT RISES', sub: 'top corner', timer: 999 };
    state.headline = { text: 'BALL RISING', sub: 'Hold to charge — height beats the keeper' };
  } else if (kind === 'goal') {
    // Stage from 2-1 and let awardGoal itself move the score, banner and scorers.
    const net = pitchPoint(1.0, 0.42);
    state.ball = { x: net.x + 10, y: net.y, vx: 0, vy: 0, z: 16, vz: 0, ownerId: null, shotBy: 'LAN-9', trail: [], spin: 4, spinPhase: 1.2 };
    // The shot's flight frozen in the still: rising arc ghosts from boot to net.
    const shotFrom = pitchPoint(0.795, 0.475);
    for (let i = 0; i < 22; i++) {
      const t = i / 21;
      state.ball.trail.push({ x: shotFrom.x + (net.x - shotFrom.x) * t, y: shotFrom.y + (net.y - shotFrom.y) * t, z: Math.sin(t * Math.PI * 0.72) * 96 });
    }
    const scorer = awardGoal(state, 'LAN');
    state.phaseTimer = 999;
    striker.celebrate = 999;
    state.banner = { text: 'GOAL!', sub: '9 VARGA · Laneward FC 3 - 1 Pressford United', timer: 999 };
    const keeper = place(state, 'PRE-1', 0.955, 0.40, Math.PI, 92);
    keeper.dive = true; keeper.facing = Math.PI + 0.9;
    state.headline = null; // the GOAL banner carries the moment; a second headline only duplicates it
    if (state.netRipple) state.netRipple.t = 0.5; // hold the ripple at its crest
    state.stats.LAN.xg = 2.55; state.stats.LAN.shots = 10;
    state.lastXg = { team: 'LAN', value: 0.41, timer: 999 };
    state.lastShot = { speedKmh: 96, heightM: 1.8, xg: 0.41 };
    state.pressBlock = 'HIGH PRESS'; state.combo.beats = ['PASS +7', 'WALL +16', 'THROUGH +13']; state.formation = '4-3-3'; state.oppFormation = '4-4-2'; state.subsUsed = { LAN: 2, PRE: 1 };
    state.crowdEnergy = 1;
    state.replay = { minute: 67, scorer: '9 VARGA', frames: ['PASS', 'WALL', 'THROUGH', 'SHOT'], xg: 0.41 };
  } else if (kind === 'fulltime') {
    state.score = { LAN: 3, PRE: 1 }; state.elapsed = MATCH_SECONDS;
    state.stats = {
      LAN: { shots: 12, passes: 58, completed: 49, possession: 104, xg: 2.61, corners: 6, fouls: 8, cards: 1, subs: 1 },
      PRE: { shots: 7, passes: 44, completed: 33, possession: 76, xg: 1.22, corners: 3, fouls: 11, cards: 2, subs: 1 },
    };
    state.scorers = [...state.scorers, { team: 'LAN', number: 9, name: 'VARGA', minute: 67 }];
    applyLeagueResult(state);
    state.subsUsed = { LAN: 3, PRE: 2 }; state.stats.LAN.subs = 3; state.stats.PRE.subs = 2;
    state.commentary = 'Full time at Laneward Park — Laneward take the cup night 3-1 and climb the table.';
    state.headline = null;
    state.phase = 'fulltime'; state.banner = null; crowdReact(state, 1);
  }
  state.phase = kind === 'goal' ? 'goal' : kind === 'fulltime' ? 'fulltime' : 'play';
  if (kind === 'menu') {
    // Cup setup: the semi-final tie lit on the ladder, formations and difficulty on show.
    state.cupRound = 1; state.oppName = CUP_ROUNDS[1].opp; state.oppShort = CUP_ROUNDS[1].oppShort;
    state.score = { LAN: 0, PRE: 0 }; state.elapsed = 0; state.half = 1; state.scorers = [];
    state.stats = { LAN: { shots: 0, passes: 0, completed: 0, possession: 0, xg: 0, corners: 0, fouls: 0, cards: 0, subs: 0 }, PRE: { shots: 0, passes: 0, completed: 0, possession: 0, xg: 0, corners: 0, fouls: 0, cards: 0, subs: 0 } };
    state.headline = null; state.banner = null; state.lastXg = null; state.weather = 'clear';
    state.commentary = 'Laneward march on: the Semi-final against Kestrel Athletic, who press harder still.';
    state.phase = 'menu';
  }
  return state;
}
