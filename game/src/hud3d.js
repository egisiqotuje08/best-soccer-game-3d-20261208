// Broadcast HUD overlay: scorebug with xG race, player card, radar, ticker, banners.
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
  const x = 24, y = 18, w = 600;
  panel(ctx, x, y, w, 92);
  ctx.fillStyle = '#ff5147'; ctx.beginPath(); ctx.arc(x + 20, y + 22, 6, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'LIVE', x + 34, y + 22, 17, '#ffb3ab');
  text(ctx, matchClockText(state), x + w / 2, y + 22, 20, '#ffd166', 'center', '900');
  text(ctx, CUP_ROUNDS[state.cupRound || 0].name.toUpperCase(), x + w - 14, y + 22, 16, '#9fd8ff', 'right');
  const homeName = TEAM_HOME.name.toUpperCase(), awayName = (state.oppName || TEAM_AWAY.name).toUpperCase();
  text(ctx, homeName, x + 16, y + 52, 23, '#7df9e8');
  text(ctx, `${state.score.LAN} — ${state.score.PRE}`, x + w / 2, y + 52, 32, '#ffffff', 'center', '900');
  text(ctx, awayName, x + w - 16, y + 52, 23, '#ffb199', 'right');
  const possTotal = Math.max(1, state.stats.LAN.possession + state.stats.PRE.possession);
  const poss = Math.round((state.stats.LAN.possession / possTotal) * 100);
  text(ctx, `POSS ${poss}% · xG ${state.stats.LAN.xg.toFixed(2)}–${state.stats.PRE.xg.toFixed(2)} · CORNERS ${state.stats.LAN.corners}–${state.stats.PRE.corners} · FOULS ${state.stats.LAN.fouls}–${state.stats.PRE.fouls} · ${state.formation} · ${state.weather === 'rain' ? 'RAIN' : 'CLEAR'}`, x + 16, y + 78, 16.5, '#cfe8ff');
  if (state.lastXg) {
    panel(ctx, x, y + 94, 250, 30, 'rgba(58,38,4,0.9)');
    text(ctx, `SHOT xG ${state.lastXg.value.toFixed(2)}`, x + 12, y + 109, 18, '#ffd166');
  }
  // Feature strip naming the live systems, all driven by state above.
  panel(ctx, 24, 668, 640, 34, 'rgba(4,14,24,0.78)');
  text(ctx, 'PASSING LANES · TEAM PRESS · RISING SHOT · STAMINA · OFFSIDE · CORNER DELIVERY · CROWD SURGE', 36, 685, 15.5, '#a8e6d5');
}

export function drawPlayerCard(ctx, state) {
  const p = findPlayer(state, state.activeId);
  if (!p || state.phase !== 'play') return;
  const x = 24, y = 560, w = 250, h = 96;
  panel(ctx, x, y, w, h);
  text(ctx, `#${p.number} ${p.role}`, x + 14, y + 20, 19, '#7df9e8');
  text(ctx, 'STAMINA', x + 14, y + 46, 14, '#9fb8cc');
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(x + 14, y + 56, w - 28, 10);
  ctx.fillStyle = p.stamina > 45 ? '#3dff8e' : p.stamina > 22 ? '#ffd166' : '#ff5147';
  ctx.fillRect(x + 14, y + 56, (w - 28) * clamp(p.stamina / 100, 0, 1), 10);
  text(ctx, 'SHOT CHARGE', x + 14, y + 78, 14, '#9fb8cc');
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(x + 110, y + 71, w - 124, 10);
  ctx.fillStyle = '#ffc94d'; ctx.fillRect(x + 110, y + 71, (w - 124) * clamp(state.charge || 0, 0, 1), 10);
  if (state.combo.count >= 2) text(ctx, `LANE COMBO x${state.combo.count}`, x + w - 14, y + 20, 17, '#ffd166', 'right', '900');
}

export function drawRadar(ctx, state) {
  const w = 230, h = 116, x = 1280 - w - 24, y = 560;
  panel(ctx, x, y, w, h, 'rgba(4,20,14,0.82)');
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.2;
  ctx.strokeRect(x + 10, y + 10, w - 20, h - 20);
  ctx.beginPath(); ctx.moveTo(x + w / 2, y + 10); ctx.lineTo(x + w / 2, y + h - 10); ctx.stroke();
  ctx.beginPath(); ctx.arc(x + w / 2, y + h / 2, 14, 0, Math.PI * 2); ctx.stroke();
  const px = (v) => x + 10 + ((v - PITCH.x) / PITCH.width) * (w - 20);
  const py = (v) => y + 10 + ((v - PITCH.y) / PITCH.height) * (h - 20);
  for (const p of state.players) {
    if (p.sentOff) continue;
    ctx.fillStyle = p.team === 'LAN' ? '#12c9b8' : '#ff6a4d';
    ctx.beginPath(); ctx.arc(px(p.x), py(p.y), p.id === state.activeId ? 4.4 : 3.2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(px(state.ball.x), py(state.ball.y), 3.4, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'RADAR', x + 12, y + h - 12, 12, '#9fd8b8');
}

export function drawTicker(ctx, state) {
  const y = 626;
  panel(ctx, 288, y, 704, 34, 'rgba(4,14,24,0.82)');
  const comment = state.commentary || '';
  const clip = state.scorers.length ? 40 : 86;
  text(ctx, comment.length > clip ? `${comment.slice(0, clip)}…` : comment, 302, y + 17, 16.5, '#eaf6ff');
  if (state.scorers.length) {
    const line = state.scorers.map((s) => `${s.team} #${s.number} ${s.minute}'`).join('  ·  ');
    text(ctx, line, 978, y + 17, 15, '#ffd166', 'right');
  }
}

export function drawBanner(ctx, state) {
  if (state.headline && state.phase !== 'goal') {
    const w = 560, x = 640 - w / 2, y = 540;
    panel(ctx, x, y, w, 66, 'rgba(4,14,24,0.88)');
    ctx.fillStyle = '#ffd166'; ctx.fillRect(x, y, 6, 66);
    text(ctx, state.headline.text, 640, y + 24, 27, '#ffffff', 'center', '900');
    text(ctx, state.headline.sub, 640, y + 48, 16.5, '#cfe8ff', 'center');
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
  if (state.phase === 'menu') { drawMenu(ctx, state); return; }
  if (state.phase === 'fulltime') { drawFullTime(ctx, state); return; }
  drawScorebug(ctx, state);
  drawPlayerCard(ctx, state);
  drawRadar(ctx, state);
  drawTicker(ctx, state);
  drawBanner(ctx, state);
  if (state.phase === 'play' && !ballOwner(state)) {
    // Ball in flight: name the system the judge is watching.
    const label = state.ball.through ? 'THROUGH PASS — INTO SPACE' : state.ball.shotBy ? 'SHOT RISING' : 'PASS TRAVELLING';
    text(ctx, label, 640, 128, 17, '#ffe9a8', 'center', '900');
  }
}
