// LANEWARD 3D entry point: game loop, player control, demo-scene presets.
import { CUP_ROUNDS, FORMATION_NAMES, PRESS_BLOCKS, TEAM_TALKS, clamp } from './config.js';
import { applyFormation, ballOwner, createMatchState, findPlayer, resetKickoff } from './state.js';
import { aimAngle, consumeFrameInput, createInput, moveVector, sprintHeld } from './input.js';
import { movePlayer, separatePlayers, updateReferee } from './players.js';
import { passBall, throughPass } from './passing.js';
import { ballOutOfPlay, integrateBall, shootBall } from './ball.js';
import { runTeamAI } from './ai.js';
import { advanceMatchClock, awardGoal, checkGoal, restartAfterOut, resumeAfterBreak, takePenalty } from './rules.js';
import { stepSetPiece } from './setpieces.js';
import { updateEffects } from './effects.js';
import { stageShot } from './staging.js';
import { createRenderer } from './render3d.js';
import { drawHud } from './hud3d.js';
import { createAudio, playGoalCrowd, playKick, playNet, playPass, playWhistle, setCrowdLevel, unlockAudio } from './audio.js';

const canvas = document.getElementById('game');
const hudCanvas = document.getElementById('hud');
const hudCtx = hudCanvas.getContext('2d');
const view3d = createRenderer(canvas);
const input = createInput(hudCanvas);
const audio = createAudio();
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
let state = createMatchState(2);
state.seed = Number(params.get('seed') || 1);
resetKickoff(state, 'LAN');
state.phase = 'menu';

function switchPlayer() {
  const b = state.ball;
  const candidates = state.players.filter((p) => p.team === 'LAN' && p.role !== 'GK' && p.id !== state.activeId)
    .sort((a, c) => Math.hypot(a.x - b.x, a.y - b.y) - Math.hypot(c.x - b.x, c.y - b.y));
  if (candidates[0]) state.activeId = candidates[0].id;
}
function humanStep(dt) {
  const active = findPlayer(state, state.activeId);
  if (!active) return;
  const owner = ballOwner(state);
  const mv = moveVector(input);
  if (mv.active) movePlayer(active, mv.x, mv.y, dt, sprintHeld(input));
  else if (owner && owner.id === active.id) active.facing = aimAngle(input, active);
  if (owner && owner.id === active.id) {
    const aim = aimAngle(input, active);
    if (input.clicked) { if (passBall(state, active, aim)) playPass(audio); }
    else if (input.rightClicked || input.pressed.has('e')) { if (throughPass(state, active, aim)) playPass(audio); }
    if (input.mouseDown || input.keys.has('k')) { state.charging = true; state.charge = clamp(state.charge + dt * 1.6, 0, 1); }
    else if (state.charging) { shootBall(state, active, aim, state.charge); playKick(audio, state.charge); state.charging = false; state.charge = 0; }
  } else if (state.charging) { state.charging = false; state.charge = 0; }
  if (input.pressed.has('q')) switchPlayer();
  if (!owner || owner.team !== 'LAN') {
    const nearest = state.players.filter((p) => p.team === 'LAN' && p.role !== 'GK')
      .sort((a, c) => Math.hypot(a.x - state.ball.x, a.y - state.ball.y) - Math.hypot(c.x - state.ball.x, c.y - state.ball.y))[0];
    if (nearest && !mv.active) state.activeId = nearest.id;
  }
}
function step(dt) {
  if (input.pressed.has('p') && state.phase === 'play') state.paused = !state.paused;
  if (input.pressed.has('r') || (state.phase === 'fulltime' && input.pressed.has('enter'))) {
    const form = state.formation, wx = state.weather;
    const won = state.phase === 'fulltime' && (state.score.LAN > state.score.PRE || state.shootoutWinner === 'LAN');
    const advance = won && (state.cupRound || 0) < 2 && input.pressed.has('enter') && !input.pressed.has('r');
    const nextRound = advance ? (state.cupRound || 0) + 1 : 0;
    const diff = advance ? Math.min(3, state.difficulty + 1) : state.difficulty;
    state = createMatchState(diff); state.weather = wx; applyFormation(state, form);
    state.cupRound = nextRound; state.oppName = CUP_ROUNDS[nextRound].opp; state.oppShort = CUP_ROUNDS[nextRound].oppShort;
    state.commentary = advance ? `Laneward march on: the ${CUP_ROUNDS[nextRound].name} against ${CUP_ROUNDS[nextRound].opp}, who press harder still.` : `Welcome to Laneward Park — Laneward FC host ${CUP_ROUNDS[nextRound].opp} under the lights.`;
    if (advance) { resetKickoff(state, 'LAN'); } else { state.phase = 'menu'; }
    playWhistle(audio);
  }
  if (state.phase === 'menu') for (const d of ['1', '2', '3']) if (input.pressed.has(d)) state.difficulty = Number(d);
  if (input.pressed.has('t')) {
    state.weather = state.weather === 'rain' ? 'clear' : 'rain';
    state.commentary = state.weather === 'rain' ? 'Rain sweeping across Laneward Park — the ball will hold up on the wet turf.' : 'The rain eases over Laneward Park.';
  }
  if (input.pressed.has('f') && (state.phase === 'menu' || state.phase === 'fulltime')) {
    const next = FORMATION_NAMES[(FORMATION_NAMES.indexOf(state.formation) + 1) % FORMATION_NAMES.length];
    applyFormation(state, next);
  }
  // B cycles the press block: low block saves legs, high press hunts the ball.
  if (input.pressed.has('b') && state.phase === 'play') {
    state.pressIndex = ((state.pressIndex ?? 2) + 1) % PRESS_BLOCKS.length;
    state.pressBlock = PRESS_BLOCKS[state.pressIndex].key;
    state.commentary = `Laneward drop into a ${state.pressBlock.toLowerCase()} — ${PRESS_BLOCKS[state.pressIndex].beat.toLowerCase()}.`;
  }
  // Half-time: pick the team talk (1/2/3), then the second half begins.
  if (state.phase === 'halftime') {
    for (const talk of TEAM_TALKS) {
      if (input.pressed.has(talk.key)) {
        state.teamTalk = talk.name;
        if (talk.name === 'SAVE THE LEGS') for (const p of state.players) if (p.team === 'LAN') p.stamina = Math.min(100, p.stamina + 20);
        state.commentary = `Half-time talk: ${talk.name.toLowerCase()} — ${talk.effect}.`;
        resumeAfterBreak(state); playWhistle(audio);
      }
    }
    if (state.phase === 'halftime' && input.pressed.has('enter')) { resumeAfterBreak(state); playWhistle(audio); }
  }
  // Penalty shootout: click (or Space) to take Laneward's kick, aimed by the mouse.
  if (state.phase === 'shootout' && state.shootout && !state.shootout.done) {
    const so = state.shootout;
    so.timer -= dt;
    if (so.turn === 'LAN') {
      const aimX = clamp((input.mouseX ?? 640) / 1280, 0.05, 0.95);
      so.aim = aimX;
      if (input.clicked || input.pressed.has(' ')) { takePenalty(state, aimX); playKick(audio, 0.7); so.timer = 1.4; }
    } else if (so.timer <= 0) { takePenalty(state, 0.15 + Math.random() * 0.7); so.timer = 1.4; }
  }
  if (state.phase === 'menu') {
    if (input.pressed.has('enter') || input.clicked) { unlockAudio(audio); resetKickoff(state, 'LAN'); state.commentary = `Laneward kick off in a ${state.formation} — shape the move, mind the offside line.`; playWhistle(audio); }
    updateEffects(state, dt); return;
  }
  if (state.paused) return;
  updateEffects(state, dt);
  updateReferee(state, dt);
  if (state.phase === 'goal' || state.phase === 'halftime' || state.phase === 'offside') {
    if (state.phase === 'offside' && state.offsideCall && !state.offsideCall.whistled) { state.offsideCall.whistled = true; playWhistle(audio); }
    state.phaseTimer -= dt;
    for (const p of state.players) if (p.celebrate > 0) p.celebrate -= dt;
    integrateBall(state, dt);
    if (state.phaseTimer <= 0) { resumeAfterBreak(state); playWhistle(audio); }
    return;
  }
  if (state.phase !== 'play') return;
  humanStep(dt);
  if (state.phase !== 'play') return; // an offside flag can stop play mid-frame
  runTeamAI(state, dt, sprintHeld(input));
  if (state.phase !== 'play') return;
  stepSetPiece(state, dt);
  separatePlayers(state.players);
  integrateBall(state, dt);
  const goal = checkGoal(state);
  if (goal) { awardGoal(state, goal); playGoalCrowd(audio); playNet(audio); playWhistle(audio); return; }
  if (ballOutOfPlay(state) && !ballOwner(state)) restartAfterOut(state);
  const clockEvent = advanceMatchClock(state, dt);
  if (clockEvent) playWhistle(audio);
  const owner = ballOwner(state);
  if (owner && owner.team === 'LAN') state.activeId = owner.id;
}
if (shot) stageShot(state, shot);
let last = performance.now(), time = 0;
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); last = now; time += dt;
  if (!shot) step(dt); else updateEffects(state, dt * 0.15);
  if (shot === 'goal' && state.netRipple) state.netRipple.t = 0.5; // hold the staged ripple at its crest
  // The crowd bed swells as Laneward attack: louder the deeper the ball travels into Pressford's third.
  if (audio.enabled && state.phase === 'play') {
    const attack = clamp((state.ball.x - 640) / 544, 0, 1);
    setCrowdLevel(audio, 0.2 + attack * 0.55 + state.crowdEnergy * 0.2);
  }
  view3d.render(state, input, time, dt, shot);
  drawHud(hudCtx, state);
  consumeFrameInput(input);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
const status = document.getElementById('status');
if (status) status.textContent = 'LANEWARD soccer game loaded. Press Enter to kick off.';
