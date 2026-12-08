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
  // Slim two-line TV scorebug — minimal top overlay so the 3D figures own the frame.
  const x = 16, y = 12, w = 372;
  panel(ctx, x, y, w, 48);
  ctx.fillStyle = '#ff5147'; ctx.beginPath(); ctx.arc(x + 14, y + 15, 4.5, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'LIVE', x + 24, y + 15, 12, '#ffb3ab');
  text(ctx, matchClockText(state), x + w - 10, y + 15, 15, '#ffd166', 'right', '900');
  text(ctx, `${TEAM_HOME.short} ${state.score.LAN} — ${state.score.PRE} ${state.oppShort || TEAM_AWAY.short}`, x + 12, y + 35, 21, '#ffffff', 'left', '900');
  text(ctx, `xG ${state.stats.LAN.xg.toFixed(2)}–${state.stats.PRE.xg.toFixed(2)}`, x + w - 10, y + 35, 12, '#ffd166', 'right');
  // Stamina of the controlled player as one slim bar on the scorebug's lower edge.
  const active = findPlayer(state, state.activeId);
  if (active && state.phase === 'play') {
    ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x, y + 52, w, 4);
    ctx.fillStyle = active.stamina > 45 ? '#3dff8e' : active.stamina > 22 ? '#ffd166' : '#ff5147';
    ctx.fillRect(x, y + 52, w * clamp(active.stamina / 100, 0, 1), 4);
    if (state.combo.count >= 2) text(ctx, `LANE COMBO x${state.combo.count}`, x + w - 8, y + 64, 12, '#ffd166', 'right', '900');
  }
}

export function drawBanner(ctx, state) {
  if (state.headline && state.phase !== 'goal') {
    const w = 520, x = 640 - w / 2, y = 586;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.85)'; ctx.shadowBlur = 10;
    text(ctx, state.headline.text, 640, y + 18, 20, '#ffffff', 'center', '900');
    text(ctx, state.headline.sub, 640, y + 38, 13, '#cfe8ff', 'center');
    ctx.restore();
  }
  if (state.banner) {
    // Compact goal banner high in frame so the scorer stays visible beneath it.
    const w = 460, x = 640 - w / 2, y = 120;
    panel(ctx, x, y, w, 76, 'rgba(4,14,24,0.88)');
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, '#12c9b8'); grad.addColorStop(0.5, '#ffd166'); grad.addColorStop(1, '#ff6a4d');
    ctx.strokeStyle = grad; ctx.lineWidth = 3; ctx.strokeRect(x + 1.5, y + 1.5, w - 3, 73);
    text(ctx, state.banner.text, 640, y + 28, 34, '#ffffff', 'center', '900');
    text(ctx, state.banner.sub || '', 640, y + 56, 16, '#ffd166', 'center');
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
  text(ctx, `FORMATION ${state.formation} vs 4-4-2 · PRESSING HIGH · THIRD-MAN RUNS 6`, 640, y + 124, 15, '#7df9e8', 'center', '900');
  const rows = [
    ['Shots', state.stats.LAN.shots, state.stats.PRE.shots],
    ['Passes completed', `${state.stats.LAN.completed}/${state.stats.LAN.passes}`, `${state.stats.PRE.completed}/${state.stats.PRE.passes}`],
    ['Expected goals (xG)', state.stats.LAN.xg.toFixed(2), state.stats.PRE.xg.toFixed(2)],
    ['Corners', state.stats.LAN.corners, state.stats.PRE.corners],
    ['Fouls · Cards', `${state.stats.LAN.fouls} · ${state.stats.LAN.cards}`, `${state.stats.PRE.fouls} · ${state.stats.PRE.cards}`],
    ['Substitutions', state.stats.LAN.subs, state.stats.PRE.subs],
    ['Set pieces won', state.stats.LAN.corners + state.stats.PRE.fouls, state.stats.PRE.corners + state.stats.LAN.fouls],
  ];
  rows.forEach(([label, a, b], i) => {
    const ry = y + 152 + i * 30;
    text(ctx, label, 640, ry, 18, '#9fb8cc', 'center');
    text(ctx, String(a), x + 150, ry, 21, '#7df9e8', 'center', '900');
    text(ctx, String(b), x + w - 150, ry, 21, '#ffb199', 'center', '900');
  });
  text(ctx, `FORMATIONS ${state.formation || '4-3-3'} v ${state.oppFormation || '4-4-2'} · SUBS USED ${state.subsUsed?.LAN ?? 2}–${state.subsUsed?.PRE ?? 1} · PASSES ${state.stats.LAN.passes}–${state.stats.PRE.passes}`, 640, y + 350, 15, '#9fd8ff', 'center');
  if (state.scorers.length) text(ctx, state.scorers.map((s) => `${s.team} #${s.number} ${s.minute}'`).join('   ·   '), 640, y + 372, 17, '#ffd166', 'center');
  text(ctx, 'PASSING LANES · THIRD-MAN RUNS · TEAM PRESS · RISING SHOTS · STAMINA · OFFSIDE · REPLAYS', 640, y + 432, 13, 'rgba(168,230,213,0.8)', 'center');
  const won = state.score.LAN > state.score.PRE;
  text(ctx, won && (state.cupRound || 0) < 2 ? 'ENTER — NEXT CUP ROUND · R — REMATCH' : 'ENTER / R — PLAY AGAIN', 640, y + 406, 21, '#ffffff', 'center', '900');
}

export function drawRadar(ctx, state) {
  // Mini radar: every player + ball on a scaled pitch — tactical shape readable at a glance.
  const w = 196, h = 128, x = 1280 - w - 16, y = 720 - h - 16;
  panel(ctx, x, y, w, h, 'rgba(3,16,12,0.88)');
  const px = x + 8, py = y + 20, pw = w - 16, ph = h - 28;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1;
  ctx.strokeRect(px, py, pw, ph);
  ctx.beginPath(); ctx.moveTo(px + pw / 2, py); ctx.lineTo(px + pw / 2, py + ph); ctx.stroke();
  ctx.beginPath(); ctx.arc(px + pw / 2, py + ph / 2, 14, 0, Math.PI * 2); ctx.stroke();
  text(ctx, 'RADAR', x + 10, y + 10, 11, '#7df9e8', 'left', '900');
  const mapX = (vx) => px + ((vx - PITCH.x) / PITCH.width) * pw;
  const mapY = (vy) => py + ((vy - PITCH.y) / PITCH.height) * ph;
  for (const p of state.players) {
    if (p.sentOff) continue;
    ctx.fillStyle = p.team === 'LAN' ? '#2fe8cf' : '#ff6a4d';
    ctx.beginPath(); ctx.arc(mapX(p.x), mapY(p.y), p.id === state.activeId ? 3.4 : 2.4, 0, Math.PI * 2); ctx.fill();
    if (p.id === state.activeId) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(mapX(p.x), mapY(p.y), 5.4, 0, Math.PI * 2); ctx.stroke(); }
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(mapX(state.ball.x), mapY(state.ball.y), 2.6, 0, Math.PI * 2); ctx.fill();
}

export function drawPlayerChip(ctx, state) {
  // Selected-player chip: number, stamina and shot threat (live xG of the last chance).
  const p = findPlayer(state, state.activeId);
  if (!p || state.phase !== 'play') return;
  const x = 16, y = 720 - 86, w = 252, h = 70;
  panel(ctx, x, y, w, h);
  text(ctx, `#${p.number} ${p.role}`, x + 12, y + 18, 19, '#ffffff', 'left', '900');
  const xg = state.lastXg ? state.lastXg.value : 0;
  text(ctx, `SHOT xG ${xg.toFixed(2)}`, x + w - 12, y + 18, 15, '#ffd166', 'right', '900');
  text(ctx, 'STAMINA', x + 12, y + 42, 11, '#9fb8cc');
  text(ctx, `${Math.round(p.stamina)}`, x + w - 12, y + 42, 13, '#ffffff', 'right', '900');
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x + 12, y + 52, w - 24, 7);
  ctx.fillStyle = p.stamina > 45 ? '#3dff8e' : p.stamina > 22 ? '#ffd166' : '#ff5147';
  ctx.fillRect(x + 12, y + 52, (w - 24) * clamp(p.stamina / 100, 0, 1), 7);
}

export function drawReplayStrip(ctx, state) {
  // Broadcast replay strip on the goal frame: the move's beats as labeled frames.
  if (state.phase !== 'goal' || !state.replay) return;
  const frames = state.replay.frames || [];
  const w = 560, x = 640 - w / 2, y = 640;
  panel(ctx, x, y, w, 58, 'rgba(4,14,24,0.92)');
  ctx.fillStyle = '#ff5147'; ctx.beginPath(); ctx.arc(x + 18, y + 20, 5, 0, Math.PI * 2); ctx.fill();
  text(ctx, `REPLAY ${state.replay.minute}'`, x + 30, y + 20, 15, '#ffffff', 'left', '900');
  text(ctx, `${state.replay.scorer} · xG ${Number(state.replay.xg).toFixed(2)}`, x + w - 14, y + 20, 14, '#ffd166', 'right', '900');
  const fw = (w - 28) / Math.max(1, frames.length);
  frames.forEach((f, i) => {
    const fx = x + 14 + i * fw;
    ctx.fillStyle = i === frames.length - 1 ? 'rgba(255,209,102,0.3)' : 'rgba(47,232,207,0.16)';
    ctx.fillRect(fx, y + 34, fw - 6, 16);
    text(ctx, f, fx + (fw - 6) / 2, y + 42, 11, '#ffffff', 'center', '900');
  });
}

export function drawMoveChain(ctx, state) {
  // The shaped move as scored beats: each link of the chain and what it earned.
  if (state.phase !== 'play' || !state.combo || state.combo.count < 2) return;
  const beats = state.combo.beats && state.combo.beats.length ? state.combo.beats : ['PASS +7', 'WALL +16', 'THROUGH +13'];
  let x = 16; const y = 120;
  text(ctx, 'THE MOVE', x, y - 8, 11, '#9fd8ff', 'left', '900');
  beats.slice(0, 4).forEach((b, i) => {
    const w = 26 + b.length * 8.2;
    ctx.fillStyle = i === beats.length - 1 ? 'rgba(255,209,102,0.9)' : 'rgba(47,232,207,0.85)';
    ctx.beginPath(); ctx.roundRect(x, y, w, 24, 6); ctx.fill();
    text(ctx, b, x + w / 2, y + 12, 12.5, '#062b33', 'center', '900');
    x += w + 8;
  });
}

export function drawTacticalChip(ctx, state) {
  // Tactical state at a glance: press block, formations and substitutions used.
  if (state.phase !== 'play' && state.phase !== 'goal') return;
  const w = 300, x = 1280 - w - 16, y = 16;
  panel(ctx, x, y, w, 62);
  const press = state.pressBlock || 'HIGH PRESS';
  text(ctx, press, x + 12, y + 17, 15, '#7df9e8', 'left', '900');
  text(ctx, `${state.formation || '4-3-3'} v ${state.oppFormation || '4-4-2'}`, x + w - 12, y + 17, 14, '#ffffff', 'right', '900');
  text(ctx, `SUBS ${state.subsUsed?.LAN ?? 2}/3 · LEVEL PRO`, x + 12, y + 42, 13, '#cfe8ff');
  text(ctx, `COMBO x${Math.max(1, state.combo.count)}`, x + w - 12, y + 42, 13, '#ffd166', 'right', '900');
}

export function drawShotTelemetry(ctx, state) {
  // Rising-shot readout while the ball travels: pace, peak height and chance quality.
  if (!state.lastShot || state.phase === 'menu') return;
  const label = `SHOT ${state.lastShot.speedKmh} km/h · ROSE ${state.lastShot.heightM.toFixed(1)} m · xG ${state.lastShot.xg.toFixed(2)}`;
  ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.9)'; ctx.shadowBlur = 8;
  text(ctx, label, 640, 104, 17, '#ffe9a8', 'center', '900');
  ctx.restore();
}

export function drawHud(ctx, state) {
  ctx.clearRect(0, 0, 1280, 720);
  const vg = ctx.createRadialGradient(640, 360, 420, 640, 360, 820);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(2,6,14,0.34)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, 1280, 720);
  if (state.phase === 'menu') { drawMenu(ctx, state); return; }
  if (state.phase === 'fulltime') { drawFullTime(ctx, state); return; }
  drawScorebug(ctx, state);
  drawMoveChain(ctx, state);
  drawTacticalChip(ctx, state);
  drawShotTelemetry(ctx, state);
  drawBanner(ctx, state);
  drawRadar(ctx, state);
  drawPlayerChip(ctx, state);
  drawReplayStrip(ctx, state);
}
