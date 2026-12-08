// Headless playtest: kickoff -> move -> pass -> charged shot -> AI match to full time.
import { createMatchState, resetKickoff, ballOwner, findPlayer } from './game/src/state.js';
import { movePlayer, separatePlayers, updateReferee } from './game/src/players.js';
import { passBall } from './game/src/passing.js';
import { shootBall, integrateBall, ballOutOfPlay } from './game/src/ball.js';
import { runTeamAI } from './game/src/ai.js';
import { advanceMatchClock, awardGoal, checkGoal, restartAfterOut, resumeAfterBreak, takePenalty } from './game/src/rules.js';
import { stepSetPiece } from './game/src/setpieces.js';
import { updateEffects } from './game/src/effects.js';

let fails = 0;
const ok = (cond, name) => { console.log(`${cond ? 'PASS' : 'FAIL'} ${name}`); if (!cond) fails++; };
// Deterministic randomness so the playtest verdict is stable run to run.
let rngState = 123456789;
Math.random = () => { rngState = (rngState * 1103515245 + 12345) % 2147483648; return rngState / 2147483648; };

const state = createMatchState(2);
state.seed = 7;
resetKickoff(state, 'LAN');
ok(state.phase === 'play', 'kickoff enters play');
ok(Boolean(ballOwner(state)), 'kickoff has a ball owner');

const dt = 1 / 30;
function step() {
  updateEffects(state, dt);
  updateReferee(state, dt);
  if (state.phase === 'goal' || state.phase === 'halftime' || state.phase === 'offside') {
    state.phaseTimer -= dt;
    for (const p of state.players) if (p.celebrate > 0) p.celebrate -= dt;
    integrateBall(state, dt);
    if (state.phaseTimer <= 0) resumeAfterBreak(state);
    return;
  }
  if (state.phase === 'shootout') { takePenalty(state, 0.2 + (guard % 5) * 0.15); return; }
  if (state.phase !== 'play') return;
  runTeamAI(state, dt, false);
  if (state.phase !== 'play') return;
  stepSetPiece(state, dt);
  separatePlayers(state.players);
  integrateBall(state, dt);
  const goal = checkGoal(state);
  if (goal) { awardGoal(state, goal); return; }
  if (ballOutOfPlay(state) && !ballOwner(state)) restartAfterOut(state);
  advanceMatchClock(state, dt);
  const owner = ballOwner(state);
  if (owner && owner.team === 'LAN') state.activeId = owner.id;
}

// Human-style sequence: dribble right, pass into a lane, then a charged rising shot.
const carrier = ballOwner(state);
const startX = carrier.x;
for (let i = 0; i < 12; i++) { movePlayer(carrier, 1, 0, dt, false); step(); }
ok(carrier.x > startX + 5 || ballOwner(state) !== carrier, 'carrier moves upfield');
// Pass at the first moment a Laneward player holds the ball (the press may win it back first).
let passed = false;
for (let i = 0; i < 300 && !passed; i++) {
  const owner = ballOwner(state);
  if (owner && owner.team === 'LAN' && state.phase === 'play') {
    for (const aim of [0.2, 0, -0.3, 0.5, -0.6, 0.9, -1.0]) { if (passBall(state, owner, aim)) { passed = true; break; } }
  }
  if (!passed) step();
}
ok(passed, 'pass released into a lane');
for (let i = 0; i < 40; i++) step();
let shot = false;
for (let i = 0; i < 300 && !shot; i++) {
  const owner = ballOwner(state);
  if (owner && owner.team === 'LAN' && state.phase === 'play') { shootBall(state, owner, -0.05, 0.9); shot = true; break; }
  step();
}
ok(shot, 'charged shot taken');
for (let i = 0; i < 60; i++) step();
ok(state.ball.z >= 0 && Number.isFinite(state.ball.x), 'ball stays finite after shot');

// Full match to full time under AI both ways.
let guard = 0;
while (state.phase !== 'fulltime' && guard < 30000) { step(); guard++; }
ok(state.phase === 'fulltime', `match reaches full time (steps ${guard}, score ${state.score.LAN}-${state.score.PRE})`);
ok(state.stats.LAN.passes >= 1, `human pass recorded (LAN passes ${state.stats.LAN.passes}, PRE ${state.stats.PRE.passes})`);
ok(state.stats.LAN.shots + state.stats.PRE.shots > 0, `shots taken (${state.stats.LAN.shots}+${state.stats.PRE.shots})`);
const nan = state.players.some((p) => !Number.isFinite(p.x + p.y + p.stamina)) || !Number.isFinite(state.ball.x + state.ball.y);
ok(!nan, 'no NaN in players or ball');
const stam = state.players.every((p) => p.stamina >= 0 && p.stamina <= 100);
ok(stam, 'stamina stays in range');
console.log(fails === 0 ? 'PLAYTEST ALL PASS' : `PLAYTEST ${fails} FAILURES`);
process.exit(fails === 0 ? 0 : 1);
