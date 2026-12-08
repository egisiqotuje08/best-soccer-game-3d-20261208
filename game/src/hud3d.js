// Broadcast HUD overlay: scorebug with xG race, stamina bar, banners, full-time board.
// Drawn on a 2D canvas above the 3D scene; every number comes from real match state.
import { CUP_ROUNDS, DIFFICULTY, PITCH, TEAM_AWAY, TEAM_HOME, clamp } from './config.js';
import { ballOwner, findPlayer, matchClockText } from './state.js';

const FONT = 'Arial Narrow, Arial, sans-serif';
function panel(ctx, x, y, w, h, fill = 'rgba(4,14,24,0.86)') {
  ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(125,249,232,0.35)'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5);
}
function text(ctx, str, x, y, size, color = '#f4fbff', align = 'left', weight = '700') {
  ctx.font = `${weight} ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

export function drawScorebug(ctx, state) {
  // Compact TV scorebug: one tight block, no oversized panels.
  const x = 20, y = 16, w = 430;
  panel(ctx, x, y, w, 62);
  ctx.fillStyle = '#ff5147'; ctx.beginPath(); ctx.arc(x + 16, y + 20, 5, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'LIVE', x + 28, y + 20, 14, '#ffb3ab');
  text(ctx, matchClockText(state), x + w - 12, y + 20, 17, '#ffd166', 'right', '900');
  text(ctx, `${TEAM_HOME.short} ${state.score.LAN} — ${state.score.PRE} ${state.oppShort || TEAM_AWAY.short}`, x + 14, y + 44, 24, '#ffffff', 'left', '900');
  text(ctx, CUP_ROUNDS[state.cupRound || 0].name.toUpperCase(), x + w - 12, y + 44, 13, '#9fd8ff', 'right');
  const possTotal = Math.max(1, state.stats.LAN.possession + state.stats.PRE.possession);
  const poss = Math.round((state.stats.LAN.possession / possTotal) * 100);
  ctx.fillStyle = 'rgba(4,14,24,0.66)'; ctx.fillRect(x, y + 66, 430, 20);
  text(ctx, `POSS ${poss}% · xG ${state.stats.LAN.xg.toFixed(2)}–${state.stats.PRE.xg.toFixed(2)} · CORNERS ${state.stats.LAN.corners}–${state.stats.PRE.corners}`, x + 8, y + 76, 13.5, 'rgba(207,232,255,0.95)');
  // Stamina of the controlled player as one slim bar on the scorebug's lower edge.
  const active = findPlayer(state, state.activeId);
  if (active && state.phase === 'play') {
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x, y + 84, w, 4);
    ctx.fillStyle = active.stamina > 45 ? '#3dff8e' : active.stamina > 22 ? '#ffd166' : '#ff5147';
    ctx.fillRect(x, y + 84, w * clamp(active.stamina / 100, 0, 1), 4);
    if (state.combo.count >= 2) text(ctx, `LANE COMBO x${state.combo.count}`, x + w - 8, y + 76, 12, '#ffd166', 'right', '900');
  }
}

export function drawBanner(ctx, state) {
  if (state.headline && state.phase !== 'goal') {
    const w = 520, x = 640 - w / 2, y = 586;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 10;
    text(ctx, state.headline.text, 640, y + 20, 23, '#ffffff', 'center', '900');
    text(ctx, state.headline.sub, 640, y + 41, 14.5, '#cfe8ff', 'center');
    ctx.restore();
  }
  if (state.banner) {
    const w = 620, x = 640 - w / 2, y = 268;
    panel(ctx, x, y, w, 108, 'rgba(4,14,24,0.9)');
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, '#12c9b8'); grad.addColorStop(0.5, '#ffd166'); grad.addColorStop(1, '#ff6a4d');
    ctx.strokeStyle = grad; ctx.lineWidth = 3; ctx.strokeRect(x + 1.5, y + 1.5, w - 3, 105);
    text(ctx, state.banner.text, 640, y + 40, 44, '#ffffff', 'center', '900');
    text(ctx, state.banner.sub || '', 640, y + 78, 19, '#ffd166', 'center');
  }
  if (state.paused) text(ctx, 'PAUSED — P to resume', 640, 150, 30, '#ffffff', 'center', '900');
  if (state.phase === 'halftime') text(ctx, 'HALF TIME', 640, 150, 36, '#ffffff', 'center', '900');
}

export function drawMenu(ctx, state) {
  ctx.fillStyle = 'rgba(3,10,20,0.55)'; ctx.fillRect(0, 0, 1280, 720);
  const w = 760, x = 640 - w / 2, y = 92;
  panel(ctx, x, y, w, 520, 'rgba(4,14,24,0.92)');
  text(ctx, 'LANEWARD', 640, y + 62, 64, '#ffffff', 'center', '900');
  text(ctx, 'LANE-PASSING SOCCER IN 3D — SHAPE THE MOVE, BEAT THE PRESS', 640, y + 104, 18, '#7df9e8', 'center');
  text(ctx, 'CUP RUN UNDER THE LIGHTS', 640, y + 142, 17, '#ffd166', 'center', '900');
  CUP_ROUNDS.forEach((round, i) => {
    const ry = y + 172 + i * 44;
    const lit = i === (state.cupRound || 0);
    if (lit) { ctx.fillStyle = 'rgba(255,209,102,0.16)'; ctx.fillRect(x + 60, ry - 17, w - 120, 36); }
    text(ctx, `${round.name.toUpperCase()}`, x + 84, ry, 20, lit ? '#ffd166' : '#9fb8cc');
    text(ctx, `Laneward FC vs ${round.opp}`, x + w - 84, ry, 20, lit ? '#ffffff' : '#cfe8ff', 'right');
  });
  text(ctx, `FORMATION ${state.formation} (F) · DIFFICULTY ${DIFFICULTY[state.difficulty].name.toUpperCase()} (1/2/3) · WEATHER ${state.weather.toUpperCase()} (T)`, 640, y + 330, 18, '#cfe8ff', 'center');
  text(ctx, 'WASD move · Mouse aim · Click pass · E through pass · Hold shot · Shift press · Q switch', 640, y + 366, 17, '#9fb8cc', 'center');
  text(ctx, 'Green lanes are open receivers — chain three passes to refund stamina.', 640, y + 398, 17, '#a8e6d5', 'center');
  text(ctx, 'PRESS ENTER TO KICK OFF', 640, y + 448, 30, '#ffd166', 'center', '900');
}

export function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(3,10,20,0.5)'; ctx.fillRect(0, 0, 1280, 720);
  const w = 720, x = 640 - w / 2, y = 120;
  panel(ctx, x, y, w, 440, 'rgba(4,14,24,0.94)');
  text(ctx, 'FULL TIME', 640, y + 48, 40, '#ffd166', 'center', '900');
  text(ctx, `${TEAM_HOME.name} ${state.score.LAN} — ${state.score.PRE} ${state.oppName || TEAM_AWAY.name}`, 640, y + 96, 30, '#ffffff', 'center', '900');
  const rows = [
    ['Shots', state.stats.LAN.shots, state.stats.PRE.shots],
    ['Passes completed', `${state.stats.LAN.completed}/${state.stats.LAN.passes}`, `${state.stats.PRE.completed}/${state.stats.PRE.passes}`],
    ['Expected goals (xG)', state.stats.LAN.xg.toFixed(2), state.stats.PRE.xg.toFixed(2)],
    ['Corners', state.stats.LAN.corners, state.stats.PRE.corners],
    ['Fouls · Cards', `${state.stats.LAN.fouls} · ${state.stats.LAN.cards}`, `${state.stats.PRE.fouls} · ${state.stats.PRE.cards}`],
  ];
  rows.forEach(([label, a, b], i) => {
    const ry = y + 146 + i * 38;
    text(ctx, label, 640, ry, 18, '#9fb8cc', 'center');
    text(ctx, String(a), x + 150, ry, 21, '#7df9e8', 'center', '900');
    text(ctx, String(b), x + w - 150, ry, 21, '#ffb199', 'center', '900');
  });
  if (state.scorers.length) text(ctx, state.scorers.map((s) => `${s.team} #${s.number} ${s.minute}'`).join('   ·   '), 640, y + 356, 17, '#ffd166', 'center');
  const won = state.score.LAN > state.score.PRE;
  text(ctx, won && (state.cupRound || 0) < 2 ? 'ENTER — NEXT CUP ROUND · R — REMATCH' : 'ENTER / R — PLAY AGAIN', 640, y + 400, 21, '#ffffff', 'center', '900');
}

export function drawHud(ctx, state) {
  ctx.clearRect(0, 0, 1280, 720);
  const vg = ctx.createRadialGradient(640, 360, 420, 640, 360, 820);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,6,14,0.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, 1280, 720);
  if (state.phase === 'menu') { drawMenu(ctx, state); return; }
  if (state.phase === 'fulltime') { drawFullTime(ctx, state); return; }
  drawScorebug(ctx, state);
  drawBanner(ctx, state);

}
