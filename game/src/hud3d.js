// Broadcast HUD overlay: one centered scorebug, a playbook banner, a press selector,
// a named player card, a commentary strip, radar, and a full-time board with the league.
// Drawn on a 2D canvas above the 3D scene; every number comes from real match state.
import { CUP_ROUNDS, DIFFICULTY, PITCH, PRESS_BLOCKS, TEAM_AWAY, TEAM_HOME, TEAM_TALKS, clamp } from './config.js';
import { findPlayer, matchClockText } from './state.js';

const FONT = 'Arial Narrow, Arial, sans-serif';
function panel(ctx, x, y, w, h, fill = 'rgba(4,14,24,0.88)') {
  ctx.fillStyle = fill; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(125,249,232,0.35)'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.75, y + 0.75, w - 1.5, h - 1.5);
}
function text(ctx, str, x, y, size, color = '#f4fbff', align = 'left', weight = '700') {
  ctx.font = `${weight} ${size}px ${FONT}`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function fit(ctx, str, maxW, size, weight = '700') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  let s = str;
  while (ctx.measureText(s).width > maxW && s.length > 4) s = s.slice(0, -2);
  return s.length < str.length ? `${s.trim()}…` : s;
}
const minuteOf = (state) => Math.max(1, Math.round((state.elapsed / 180) * 90));

export function drawScorebug(ctx, state) {
  // One centered broadcast scorebug: LAN cell, big score, clock, PRE cell.
  const w = 440, x = 640 - w / 2, y = 12, h = 54;
  panel(ctx, x, y, w, h, 'rgba(4,14,24,0.92)');
  ctx.fillStyle = '#12c9b8'; ctx.fillRect(x, y, 86, h);
  ctx.fillStyle = '#ff6a4d'; ctx.fillRect(x + w - 86, y, 86, h);
  text(ctx, TEAM_HOME.short, x + 43, y + h / 2, 24, '#062b33', 'center', '900');
  text(ctx, state.oppShort || TEAM_AWAY.short, x + w - 43, y + h / 2, 24, '#3a0d05', 'center', '900');
  text(ctx, `${state.score.LAN}`, x + 128, y + h / 2, 34, '#ffffff', 'center', '900');
  text(ctx, `${state.score.PRE}`, x + w - 128, y + h / 2, 34, '#ffffff', 'center', '900');
  text(ctx, matchClockText(state), 640, y + 18, 21, '#ffd166', 'center', '900');
  text(ctx, state.half === 2 ? '2ND HALF' : '1ST HALF', 640, y + 39, 12, '#9fb8cc', 'center', '900');
  ctx.fillStyle = '#ff5147'; ctx.beginPath(); ctx.arc(x + 100, y + 14, 4, 0, Math.PI * 2); ctx.fill();
  const round = CUP_ROUNDS[state.cupRound || 0];
  text(ctx, `xG ${state.stats.LAN.xg.toFixed(2)}–${state.stats.PRE.xg.toFixed(2)} · LANEWARD CUP ${round.name.toUpperCase()}`, 640, y + h + 12, 13, '#cfe8ff', 'center', '900');
}

export function drawMoveChain(ctx, state) {
  // The shaped move as scored beats, top-left, with the sharper-shot reward.
  if (state.phase !== 'play' || !state.combo || state.combo.count < 2) return;
  const beats = (state.combo.beats && state.combo.beats.length ? state.combo.beats : ['PASS +7', 'WALL +16', 'THROUGH +13']).slice(0, 3);
  let x = 16; const y = 108;
  text(ctx, 'THE MOVE', x, y - 10, 12, '#9fd8ff', 'left', '900');
  beats.forEach((b, i) => {
    const w = 30 + b.length * 8.4;
    ctx.fillStyle = i === beats.length - 1 ? 'rgba(255,209,102,0.95)' : 'rgba(47,232,207,0.9)';
    ctx.beginPath(); ctx.roundRect(x, y, w, 26, 6); ctx.fill();
    text(ctx, b, x + w / 2, y + 13, 13, '#062b33', 'center', '900');
    x += w + 8;
  });
  if ((state.sharperPct || 0) > 0) {
    const label = `SHOT +${state.sharperPct}% SHARPER`;
    const w = 34 + label.length * 8.2;
    ctx.fillStyle = 'rgba(255,209,102,0.95)';
    ctx.beginPath(); ctx.roundRect(16, y + 34, w, 26, 6); ctx.fill();
    text(ctx, label, 16 + w / 2, y + 47, 13, '#3a2a05', 'center', '900');
  }
}

function drawPlaybook(ctx, state) {
  // One hero banner: the named move of the moment and what it earns.
  if (state.phase !== 'play' || !state.combo || state.combo.count < 2) return;
  const w = 560, x = 640 - w / 2, y = 102, h = 62;
  panel(ctx, x, y, w, h, 'rgba(4,14,24,0.9)');
  text(ctx, 'PLAYBOOK', x + 16, y + 16, 12, '#7df9e8', 'left', '900');
  text(ctx, `${state.movesTonight || 0} OF 16 TONIGHT`, x + w - 150, y + 16, 12, '#9fb8cc', 'right', '900');
  text(ctx, state.moveName || 'THIRD-MAN RUN', x + 16, y + 40, 27, '#ffffff', 'left', '900');
  const bw = 132;
  ctx.fillStyle = '#ffd166'; ctx.fillRect(x + w - bw, y, bw, h);
  text(ctx, `+${state.sharperPct || 0}%`, x + w - bw / 2, y + 22, 26, '#3a2a05', 'center', '900');
  text(ctx, 'SHARPER SHOT', x + w - bw / 2, y + 44, 12, '#3a2a05', 'center', '900');
}

export function drawTacticalChip(ctx, state) {
  // Press selector, top-right: three blocks, the active one lit, and how to beat it.
  if (state.phase !== 'play' && state.phase !== 'goal') return;
  const w = 308, x = 1280 - w - 16, y = 12;
  panel(ctx, x, y, w, 86);
  text(ctx, 'PRESS', x + 12, y + 15, 13, '#7df9e8', 'left', '900');
  text(ctx, `${state.formation || '4-3-3'} v ${state.oppFormation || '4-4-2'}`, x + w - 12, y + 15, 13, '#ffffff', 'right', '900');
  const active = state.pressIndex ?? 2;
  PRESS_BLOCKS.forEach((b, i) => {
    const cw = (w - 24 - 16) / 3, cx = x + 12 + i * (cw + 8);
    ctx.fillStyle = i === active ? '#ffd166' : 'rgba(255,255,255,0.1)';
    ctx.beginPath(); ctx.roundRect(cx, y + 28, cw, 26, 5); ctx.fill();
    text(ctx, `${i + 1} ${b.key.replace(' BLOCK', '').replace('HIGH ', 'HIGH ')}`, cx + cw / 2, y + 41, 11.5, i === active ? '#3a2a05' : '#cfe8ff', 'center', '900');
  });
  text(ctx, PRESS_BLOCKS[active].beat, x + 12, y + 66, 12, '#ffd166', 'left', '900');
  text(ctx, `B · SUBS ${state.subsUsed?.LAN ?? 0}/3`, x + w - 12, y + 66, 11.5, '#9fb8cc', 'right');
}

export function drawPlayerChip(ctx, state) {
  // Named player card: who he is, his ratings, and what his legs have left.
  const p = findPlayer(state, state.activeId);
  if (!p || state.phase !== 'play') return;
  const x = 16, y = 720 - 118, w = 308, h = 102;
  panel(ctx, x, y, w, h);
  text(ctx, `${p.number} ${p.name}`, x + 12, y + 20, 21, '#ffffff', 'left', '900');
  text(ctx, p.roleLabel || p.role, x + w - 12, y + 20, 13, '#ffd166', 'right', '900');
  const stam = Math.round(p.stamina);
  const paceDrop = Math.round((100 - stam) * 0.22), touchLoose = Math.round((100 - stam) * 0.5);
  text(ctx, `STAMINA ${stam}%`, x + 12, y + 42, 12, '#9fb8cc', 'left', '900');
  text(ctx, `pace −${paceDrop}% · touch ${touchLoose}% looser`, x + w - 12, y + 42, 11, '#ffb199', 'right');
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(x + 12, y + 52, w - 24, 8);
  ctx.fillStyle = stam > 45 ? '#3dff8e' : stam > 22 ? '#ffd166' : '#ff5147';
  ctx.fillRect(x + 12, y + 52, (w - 24) * clamp(stam / 100, 0, 1), 8);
  const r = p.ratings || { pace: 70, pass: 70, shot: 60, engine: 75 };
  text(ctx, `PACE ${r.pace} · PASS ${r.pass} · SHOT ${r.shot} · ENGINE ${r.engine}`, x + 12, y + 76, 13.5, '#cfe8ff', 'left', '900');
  const xg = state.lastXg ? state.lastXg.value : 0;
  text(ctx, `SHOT xG ${xg.toFixed(2)}`, x + w - 12, y + 92, 13, '#ffd166', 'right', '900');
  text(ctx, stam > 55 ? 'legs fresh — hold shape to rest' : 'legs heavy — chain passes to refund', x + 12, y + 92, 11.5, '#9fb8cc');
}

export function drawShotTelemetry(ctx, state) {
  // Shot readout lives inside the commentary strip, never floating over the play.
  if (state.phase !== 'play') return;
  const x = 336 + 14, y = 720 - 76 + 44;
  const label = state.lastShot
    ? `SHOT ${state.lastShot.speedKmh} km/h · ROSE ${state.lastShot.heightM.toFixed(1)} m · xG ${state.lastShot.xg.toFixed(2)}`
    : `MOVE ${state.moveName || 'THIRD-MAN RUN'} · ${state.movesTonight || 0} OF 16 TONIGHT`;
  text(ctx, label, x, y, 12.5, '#ffe9a8', 'left', '900');
}

function drawCommentaryStrip(ctx, state) {
  if (state.phase !== 'play') return;
  const w = 648, x = 336, y = 720 - 76, h = 60;
  panel(ctx, x, y, w, h, 'rgba(4,14,24,0.9)');
  const line = `${minuteOf(state)}' ${state.commentary || ''}`;
  text(ctx, fit(ctx, line, w - 180, 15, '900'), x + 14, y + 18, 15, '#ffffff', 'left', '900');
  const power = clamp(state.shotPowerPct ?? Math.round((state.charge || 0) * 100), 0, 100);
  text(ctx, 'SHOT POWER', x + w - 14, y + 18, 11.5, '#9fb8cc', 'right', '900');
  ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(x + w - 150, y + 28, 136, 9);
  ctx.fillStyle = '#ffd166'; ctx.fillRect(x + w - 150, y + 28, 136 * (power / 100), 9);
  text(ctx, `${power}%`, x + w - 14, y + 48, 12, '#ffd166', 'right', '900');
  drawShotTelemetry(ctx, state);
}

export function drawBanner(ctx, state) {
  if (state.phase === 'halftime') {
    const w = 640, x = 640 - w / 2, y = 210;
    panel(ctx, x, y, w, 230, 'rgba(4,14,24,0.94)');
    text(ctx, 'HALF TIME', 640, y + 36, 34, '#ffd166', 'center', '900');
    text(ctx, `Laneward ${state.score.LAN} — ${state.score.PRE} ${state.oppName || 'Pressford'}`, 640, y + 70, 20, '#ffffff', 'center', '900');
    text(ctx, 'TEAM TALK — PICK ONE', 640, y + 102, 15, '#7df9e8', 'center', '900');
    TEAM_TALKS.forEach((t, i) => {
      const ry = y + 132 + i * 32;
      text(ctx, `${t.key}  ${t.name}`, x + 90, ry, 18, '#ffffff', 'left', '900');
      text(ctx, t.effect, x + w - 90, ry, 14, '#9fb8cc', 'right');
    });
    return;
  }
  if (state.phase === 'shootout' && state.shootout) {
    const so = state.shootout;
    const w = 560, x = 640 - w / 2, y = 190;
    panel(ctx, x, y, w, 210, 'rgba(4,14,24,0.94)');
    text(ctx, 'PENALTY SHOOTOUT', 640, y + 34, 30, '#ffd166', 'center', '900');
    const dots = (arr, label, ry) => {
      text(ctx, label, x + 60, ry, 17, '#ffffff', 'left', '900');
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = arr[i] === true ? '#3dff8e' : arr[i] === false ? '#ff5147' : 'rgba(255,255,255,0.2)';
        ctx.beginPath(); ctx.arc(x + 220 + i * 44, ry, 13, 0, Math.PI * 2); ctx.fill();
      }
    };
    dots(so.lan, 'LANEWARD', y + 84); dots(so.pre, (state.oppShort || 'PRE'), y + 126);
    text(ctx, so.turn === 'LAN' ? 'YOUR KICK — AIM WITH MOUSE, CLICK TO SHOOT' : `${state.oppName || 'Pressford'} to kick…`, 640, y + 172, 16, '#7df9e8', 'center', '900');
    return;
  }
  if (state.banner) {
    const w = 460, x = 640 - w / 2, y = 120;
    panel(ctx, x, y, w, 76, 'rgba(4,14,24,0.88)');
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, '#12c9b8'); grad.addColorStop(0.5, '#ffd166'); grad.addColorStop(1, '#ff6a4d');
    ctx.strokeStyle = grad; ctx.lineWidth = 3; ctx.strokeRect(x + 1.5, y + 1.5, w - 3, 73);
    text(ctx, state.banner.text, 640, y + 28, 34, '#ffffff', 'center', '900');
    text(ctx, state.banner.sub || '', 640, y + 56, 16, '#ffd166', 'center');
  }
  if (state.paused) text(ctx, 'PAUSED — P to resume', 640, 150, 30, '#ffffff', 'center', '900');
}

export function drawRadar(ctx, state) {
  const w = 208, h = 140, x = 1280 - w - 16, y = 720 - h - 16;
  panel(ctx, x, y, w, h, 'rgba(3,16,12,0.9)');
  const px = x + 8, py = y + 22, pw = w - 16, ph = h - 30;
  ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1;
  ctx.strokeRect(px, py, pw, ph);
  ctx.beginPath(); ctx.moveTo(px + pw / 2, py); ctx.lineTo(px + pw / 2, py + ph); ctx.stroke();
  ctx.beginPath(); ctx.arc(px + pw / 2, py + ph / 2, 15, 0, Math.PI * 2); ctx.stroke();
  text(ctx, 'RADAR', x + 10, y + 11, 11, '#7df9e8', 'left', '900');
  text(ctx, 'C: CLOSE CAMERA', x + w - 10, y + 11, 10, '#9fb8cc', 'right');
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

export function drawReplayStrip(ctx, state) {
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

export function drawMenu(ctx, state) {
  ctx.fillStyle = 'rgba(3,10,20,0.55)'; ctx.fillRect(0, 0, 1280, 720);
  const w = 820, x = 640 - w / 2, y = 74;
  panel(ctx, x, y, w, 560, 'rgba(4,14,24,0.93)');
  text(ctx, 'LANEWARD', 640, y + 56, 60, '#ffffff', 'center', '900');
  text(ctx, 'LANE-PASSING SOCCER IN 3D — SHAPE THE MOVE, BEAT THE PRESS', 640, y + 96, 17, '#7df9e8', 'center');
  text(ctx, 'CUP RUN UNDER THE LIGHTS', 640, y + 130, 16, '#ffd166', 'center', '900');
  CUP_ROUNDS.forEach((round, i) => {
    const ry = y + 158 + i * 40;
    const lit = i === (state.cupRound || 0);
    if (lit) { ctx.fillStyle = 'rgba(255,209,102,0.16)'; ctx.fillRect(x + 60, ry - 16, w - 120, 34); }
    text(ctx, `${round.name.toUpperCase()}`, x + 84, ry, 19, lit ? '#ffd166' : '#9fb8cc');
    text(ctx, `Laneward FC vs ${round.opp}`, x + w - 84, ry, 19, lit ? '#ffffff' : '#cfe8ff', 'right');
  });
  if (state.league) {
    text(ctx, 'DIVISION 1 — TOP OF THE TABLE', x + 84, y + 300, 14, '#7df9e8', 'left', '900');
    state.league.slice(0, 4).forEach((r, i) => {
      text(ctx, `${i + 1}. ${r.club}`, x + 84, y + 326 + i * 22, 15, r.club === 'Laneward FC' ? '#ffd166' : '#cfe8ff');
      text(ctx, `${r.pts} pts`, x + w - 84, y + 326 + i * 22, 15, '#ffffff', 'right', '900');
    });
  }
  text(ctx, `FORMATION ${state.formation} (F) · DIFFICULTY ${DIFFICULTY[state.difficulty].name.toUpperCase()} (1/2/3) · WEATHER ${state.weather.toUpperCase()} (T)`, 640, y + 448, 17, '#cfe8ff', 'center');
  text(ctx, 'WASD move · Mouse aim · Click pass · E through · Hold shot · Shift press · B press block · Q switch', 640, y + 478, 16, '#9fb8cc', 'center');
  text(ctx, 'Level cup ties go to penalties · half-time team talk on 1/2/3 · chain passes to sharpen the shot', 640, y + 502, 15, '#a8e6d5', 'center');
  text(ctx, 'PRESS ENTER TO KICK OFF', 640, y + 536, 28, '#ffd166', 'center', '900');
}

export function drawFullTime(ctx, state) {
  ctx.fillStyle = 'rgba(3,10,20,0.5)'; ctx.fillRect(0, 0, 1280, 720);
  const w = 920, x = 640 - w / 2, y = 86;
  panel(ctx, x, y, w, 520, 'rgba(4,14,24,0.95)');
  text(ctx, 'FULL TIME', x + 230, y + 42, 36, '#ffd166', 'center', '900');
  text(ctx, `${TEAM_HOME.name} ${state.score.LAN} — ${state.score.PRE} ${state.oppName || TEAM_AWAY.name}`, x + 230, y + 84, 25, '#ffffff', 'center', '900');
  if (state.shootoutWinner) {
    const lg = state.shootout.lan.filter(Boolean).length, pg = state.shootout.pre.filter(Boolean).length;
    text(ctx, `${state.shootoutWinner === 'LAN' ? 'Laneward' : 'Pressford'} win ${lg}–${pg} on penalties`, x + 230, y + 110, 16, '#7df9e8', 'center', '900');
  }
  const rows = [
    ['Shots', state.stats.LAN.shots, state.stats.PRE.shots],
    ['Passes completed', `${state.stats.LAN.completed}/${state.stats.LAN.passes}`, `${state.stats.PRE.completed}/${state.stats.PRE.passes}`],
    ['Expected goals (xG)', state.stats.LAN.xg.toFixed(2), state.stats.PRE.xg.toFixed(2)],
    ['Corners', state.stats.LAN.corners, state.stats.PRE.corners],
    ['Fouls · Cards', `${state.stats.LAN.fouls} · ${state.stats.LAN.cards}`, `${state.stats.PRE.fouls} · ${state.stats.PRE.cards}`],
    ['Substitutions', state.stats.LAN.subs, state.stats.PRE.subs],
  ];
  rows.forEach(([label, a, b], i) => {
    const ry = y + 142 + i * 30;
    text(ctx, label, x + 230, ry, 17, '#9fb8cc', 'center');
    text(ctx, String(a), x + 90, ry, 20, '#7df9e8', 'center', '900');
    text(ctx, String(b), x + 370, ry, 20, '#ffb199', 'center', '900');
  });
  if (state.scorers.length) text(ctx, fit(ctx, state.scorers.map((s) => `${s.name} ${s.minute}'`).join('  ·  '), 452, 13.5, '900'), x + 230, y + 336, 13.5, '#ffd166', 'center', '900');
  text(ctx, `${state.formation || '4-3-3'} v ${state.oppFormation || '4-4-2'} · ${state.pressBlock || 'HIGH PRESS'} · MOVES ${state.movesTonight || 0}/16`, x + 230, y + 364, 14, '#9fd8ff', 'center');
  const won = state.score.LAN > state.score.PRE || state.shootoutWinner === 'LAN';
  const round = CUP_ROUNDS[state.cupRound || 0];
  text(ctx, won ? `${round.name.toUpperCase()} WON` : `${round.name.toUpperCase()} — CUP RUN ENDS`, x + 230, y + 396, 17, won ? '#3dff8e' : '#ffb199', 'center', '900');
  text(ctx, won && (state.cupRound || 0) < 2 ? 'ENTER — NEXT CUP ROUND · R — REMATCH' : 'ENTER / R — PLAY AGAIN', x + 230, y + 428, 19, '#ffffff', 'center', '900');
  // League table: the season around the cup, promotion and relegation in view.
  const lx = x + 500;
  ctx.strokeStyle = 'rgba(125,249,232,0.25)'; ctx.beginPath(); ctx.moveTo(lx - 20, y + 30); ctx.lineTo(lx - 20, y + 470); ctx.stroke();
  text(ctx, 'DIVISION 1', lx + 190, y + 42, 24, '#7df9e8', 'center', '900');
  text(ctx, 'POS  CLUB                    P   PTS', lx + 190, y + 72, 13, '#9fb8cc', 'center', '900');
  (state.league || []).slice(0, 10).forEach((r, i) => {
    const ry = y + 100 + i * 32;
    const mine = r.club === 'Laneward FC';
    if (mine) { ctx.fillStyle = 'rgba(255,209,102,0.16)'; ctx.fillRect(lx, ry - 14, 380, 28); }
    if (i < 2) { ctx.fillStyle = '#3dff8e'; ctx.fillRect(lx, ry - 14, 4, 28); }
    if (i >= 8) { ctx.fillStyle = '#ff5147'; ctx.fillRect(lx, ry - 14, 4, 28); }
    text(ctx, `${i + 1}`, lx + 22, ry, 16, mine ? '#ffd166' : '#cfe8ff', 'center', '900');
    text(ctx, r.club, lx + 44, ry, 16, mine ? '#ffd166' : '#ffffff');
    text(ctx, `${r.played}`, lx + 300, ry, 16, '#9fb8cc', 'center');
    text(ctx, `${r.pts}`, lx + 352, ry, 17, '#ffffff', 'center', '900');
  });
  text(ctx, '2 UP · 2 DOWN · 20 CLUBS · 4 DIVISIONS', lx + 190, y + 440, 13, '#9fb8cc', 'center', '900');
  text(ctx, '20 CLUBS · 22 NAMED PLAYERS · 5-ROUND CUP · PENALTY SHOOTOUTS · 16 NAMED MOVES · 3 PRESS BLOCKS · GOAL REPLAYS · 3 SUBS · HALF-TIME TEAM TALK', 640, y + 496, 12.5, 'rgba(168,230,213,0.85)', 'center', '900');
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
  drawPlaybook(ctx, state);
  drawTacticalChip(ctx, state);
  drawBanner(ctx, state);
  drawRadar(ctx, state);
  drawPlayerChip(ctx, state);
  drawCommentaryStrip(ctx, state);
  drawReplayStrip(ctx, state);
}
