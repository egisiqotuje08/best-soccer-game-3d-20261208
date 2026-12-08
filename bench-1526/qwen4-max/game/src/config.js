// LANEWARD match constants: pitch geometry, kits, formations, difficulty levels.
export const VIEW = { width: 1280, height: 720 };
export const PITCH = { x: 96, y: 116, width: 1088, height: 500, goalMouth: 92, goalDepth: 26 };
export const MATCH_SECONDS = 180; // two 90-second halves, shown as a 90:00 clock
export const TEAM_HOME = { key: 'LAN', name: 'Laneward FC', short: 'LAN', shirt: '#12c9b8', shirtDark: '#0a8a7d', shorts: '#083b4c', socks: '#e8fff9', number: '#ffffff' };
export const TEAM_AWAY = { key: 'PRE', name: 'Pressford United', short: 'PRE', shirt: '#ff6a4d', shirtDark: '#d93a26', shorts: '#ffffff', socks: '#ff6a4d', number: '#ffffff' };
// The cup run: three knockout rounds under the lights, each opponent pressing harder than the last.
export const CUP_ROUNDS = [
  { name: 'Quarter-final', opp: 'Pressford United', oppShort: 'PRE' },
  { name: 'Semi-final', opp: 'Kestrel Athletic', oppShort: 'KES' },
  { name: 'Final', opp: 'Marshgate Rovers', oppShort: 'MAR' },
];
export const FORMATION_HOME = [
  { role: 'GK', number: 1, x: 0.035, y: 0.50 },
  { role: 'DF', number: 2, x: 0.18, y: 0.14 }, { role: 'DF', number: 4, x: 0.16, y: 0.38 },
  { role: 'DF', number: 5, x: 0.16, y: 0.62 }, { role: 'DF', number: 3, x: 0.18, y: 0.86 },
  { role: 'MF', number: 6, x: 0.34, y: 0.50 }, { role: 'MF', number: 8, x: 0.42, y: 0.30 },
  { role: 'MF', number: 10, x: 0.42, y: 0.70 }, { role: 'MF', number: 7, x: 0.48, y: 0.12 },
  { role: 'MF', number: 11, x: 0.48, y: 0.88 }, { role: 'FW', number: 9, x: 0.58, y: 0.50 },
];
export const FORMATION_AWAY = [
  { role: 'GK', number: 1, x: 0.965, y: 0.50 },
  { role: 'DF', number: 2, x: 0.82, y: 0.14 }, { role: 'DF', number: 4, x: 0.84, y: 0.38 },
  { role: 'DF', number: 5, x: 0.84, y: 0.62 }, { role: 'DF', number: 3, x: 0.82, y: 0.86 },
  { role: 'MF', number: 6, x: 0.66, y: 0.50 }, { role: 'MF', number: 8, x: 0.58, y: 0.30 },
  { role: 'MF', number: 10, x: 0.58, y: 0.70 }, { role: 'MF', number: 7, x: 0.52, y: 0.12 },
  { role: 'MF', number: 11, x: 0.52, y: 0.88 }, { role: 'FW', number: 9, x: 0.42, y: 0.50 },
];
export const DIFFICULTY = {
  1: { name: 'Amateur', aiSpeed: 0.82, pressRange: 120, shotError: 0.16 },
  2: { name: 'Pro', aiSpeed: 0.95, pressRange: 150, shotError: 0.10 },
  3: { name: 'Legend', aiSpeed: 1.06, pressRange: 185, shotError: 0.06 },
};
export const STAMINA = { max: 100, sprintDrain: 16, pressDrain: 22, recover: 7, passRefund: 6, comboRefund: 12 };
// Selectable Laneward formations: home slots by shirt number, chosen with F in the cup setup.
export const FORMATIONS = {
  '4-5-1': { blurb: 'shape and patience', slots: { 1: [0.035, 0.50], 2: [0.18, 0.14], 4: [0.16, 0.38], 5: [0.16, 0.62], 3: [0.18, 0.86], 6: [0.34, 0.50], 8: [0.42, 0.30], 10: [0.42, 0.70], 7: [0.48, 0.12], 11: [0.48, 0.88], 9: [0.58, 0.50] } },
  '4-3-3': { blurb: 'front three, hunt lanes', slots: { 1: [0.035, 0.50], 2: [0.18, 0.14], 4: [0.16, 0.38], 5: [0.16, 0.62], 3: [0.18, 0.86], 6: [0.36, 0.50], 8: [0.44, 0.30], 10: [0.44, 0.70], 7: [0.60, 0.16], 11: [0.60, 0.84], 9: [0.62, 0.50] } },
  '4-4-2': { blurb: 'two strikers, balanced', slots: { 1: [0.035, 0.50], 2: [0.18, 0.14], 4: [0.16, 0.38], 5: [0.16, 0.62], 3: [0.18, 0.86], 6: [0.36, 0.42], 8: [0.42, 0.58], 7: [0.46, 0.12], 11: [0.46, 0.88], 10: [0.56, 0.36], 9: [0.58, 0.62] } },
  '3-5-2': { blurb: 'wingbacks own the flanks', slots: { 1: [0.035, 0.50], 2: [0.17, 0.22], 4: [0.15, 0.50], 5: [0.17, 0.78], 3: [0.34, 0.08], 7: [0.34, 0.92], 6: [0.38, 0.50], 8: [0.46, 0.30], 10: [0.46, 0.70], 11: [0.58, 0.38], 9: [0.58, 0.62] } },
};
export const FORMATION_NAMES = Object.keys(FORMATIONS);
export const BALL = { radius: 15.5, friction: 0.32, passSpeed: 520, shotSpeed: 760, gravity: 900 };
export function pitchPoint(fx, fy) { return { x: PITCH.x + fx * PITCH.width, y: PITCH.y + fy * PITCH.height }; }
export function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
export function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
