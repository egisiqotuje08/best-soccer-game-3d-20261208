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
// Named squads: every shirt number is a person with a role and five ratings that drive play.
export const SQUAD_HOME = {
  1: { name: 'HALLORAN', roleLabel: 'GOALKEEPER', pace: 52, pass: 74, shot: 20, tackle: 40, engine: 70 },
  2: { name: 'BRAMWELL', roleLabel: 'FULL-BACK', pace: 84, pass: 72, shot: 48, tackle: 78, engine: 86 },
  3: { name: 'SORREL', roleLabel: 'FULL-BACK', pace: 81, pass: 75, shot: 52, tackle: 76, engine: 83 },
  4: { name: 'KESTREL', roleLabel: 'CENTRE-BACK', pace: 68, pass: 70, shot: 44, tackle: 88, engine: 79 },
  5: { name: 'MARLOWE', roleLabel: 'CENTRE-BACK', pace: 66, pass: 73, shot: 47, tackle: 86, engine: 81 },
  6: { name: 'DRAY', roleLabel: 'DEEP PLAYMAKER', pace: 74, pass: 91, shot: 63, tackle: 72, engine: 88 },
  7: { name: 'OKAFOR', roleLabel: 'WINGER', pace: 93, pass: 84, shot: 79, tackle: 55, engine: 82 },
  8: { name: 'LINDQVIST', roleLabel: 'MIDFIELDER', pace: 79, pass: 87, shot: 71, tackle: 69, engine: 90 },
  9: { name: 'VARGA', roleLabel: 'STRIKER', pace: 88, pass: 76, shot: 92, tackle: 48, engine: 84 },
  10: { name: 'FENNICK', roleLabel: 'PLAYMAKER', pace: 82, pass: 90, shot: 77, tackle: 58, engine: 80 },
  11: { name: 'OSEI', roleLabel: 'WINGER', pace: 91, pass: 81, shot: 74, tackle: 52, engine: 85 },
};
export const SQUAD_AWAY = {
  1: { name: 'PRYCE', roleLabel: 'GOALKEEPER', pace: 50, pass: 68, shot: 18, tackle: 38, engine: 66 },
  2: { name: 'HOBSON', roleLabel: 'FULL-BACK', pace: 80, pass: 69, shot: 45, tackle: 79, engine: 82 },
  3: { name: 'TALLIS', roleLabel: 'FULL-BACK', pace: 78, pass: 71, shot: 50, tackle: 77, engine: 80 },
  4: { name: 'ROOK', roleLabel: 'CENTRE-BACK', pace: 64, pass: 66, shot: 41, tackle: 87, engine: 76 },
  5: { name: 'BRADDOCK', roleLabel: 'CENTRE-BACK', pace: 63, pass: 68, shot: 43, tackle: 85, engine: 78 },
  6: { name: 'MOSS', roleLabel: 'ANCHOR', pace: 70, pass: 79, shot: 55, tackle: 82, engine: 84 },
  7: { name: 'QUILL', roleLabel: 'WINGER', pace: 89, pass: 78, shot: 72, tackle: 50, engine: 79 },
  8: { name: 'HARNESS', roleLabel: 'MIDFIELDER', pace: 76, pass: 82, shot: 66, tackle: 74, engine: 87 },
  9: { name: 'COLT', roleLabel: 'STRIKER', pace: 86, pass: 70, shot: 88, tackle: 45, engine: 81 },
  10: { name: 'ASHWORTH', roleLabel: 'PLAYMAKER', pace: 79, pass: 86, shot: 73, tackle: 54, engine: 77 },
  11: { name: 'WREN', roleLabel: 'WINGER', pace: 88, pass: 77, shot: 69, tackle: 49, engine: 82 },
};
// Bench: three named substitutes per side, brought on for the most tired legs.
export const BENCH = {
  LAN: [{ name: 'TALBOT', roleLabel: 'MIDFIELDER', pace: 80, pass: 83, shot: 68, tackle: 66, engine: 92 },
        { name: 'RIVAS', roleLabel: 'STRIKER', pace: 90, pass: 72, shot: 85, tackle: 44, engine: 80 },
        { name: 'QUARRY', roleLabel: 'CENTRE-BACK', pace: 65, pass: 69, shot: 40, tackle: 84, engine: 78 }],
  PRE: [{ name: 'FELL', roleLabel: 'MIDFIELDER', pace: 77, pass: 80, shot: 64, tackle: 70, engine: 89 },
        { name: 'DRAKE', roleLabel: 'STRIKER', pace: 87, pass: 68, shot: 83, tackle: 42, engine: 78 },
        { name: 'STILE', roleLabel: 'FULL-BACK', pace: 82, pass: 70, shot: 46, tackle: 75, engine: 81 }],
};
// Press blocks the player can set with B: deeper blocks save legs, higher blocks hunt the ball.
export const PRESS_BLOCKS = [
  { key: 'LOW BLOCK', pressRange: 90, drain: 0.7, beat: 'BEAT IT: SWITCH THE PLAY' },
  { key: 'MID BLOCK', pressRange: 140, drain: 1.0, beat: 'BEAT IT: THROUGH BALL' },
  { key: 'HIGH PRESS', pressRange: 200, drain: 1.35, beat: 'BEAT IT: THROUGH BALL — THE SPACE IS BEHIND THEM' },
];
// Sixteen named moves: shaping one earns a sharper shot, counted through the night.
export const MOVES = ['THIRD-MAN RUN', 'WALL PASS', 'OVERLAP', 'SWITCH OF PLAY', 'CUTBACK', 'ONE-TWO', 'DIAGONAL RUN', 'PRESS TRAP', 'THROUGH BALL', 'BACK-HEEL LAYOFF', 'WIDE ROTATION', 'DOUBLE WALL', 'INVERTED RUN', 'CHANNEL BALL', 'THIRD-MAN LAYOFF', 'COUNTER PRESS'];
// The league around the cup: twenty clubs, four divisions, two up and two down.
export const LEAGUE_CLUBS = ['Laneward FC', 'Pressford United', 'Kestrel Athletic', 'Marshgate Rovers', 'Saltmarsh Athletic', 'Kelling Town', 'Brineford City', 'Halloway Rovers', 'Cinderford United', 'Eastvale FC', 'Millbrook Town', 'Stonehaven', 'Ravensworth', 'Port Lisk', 'Gallowgate', 'Thornwick City', 'Ashcombe Rovers', 'Dunmere United', 'Fenwick Town', 'Lowmarsh FC'];
// Half-time team talks: one choice, one real effect on the second half.
export const TEAM_TALKS = [
  { key: '1', name: 'RAISE THE PRESS', effect: 'press range +25%, legs drain faster' },
  { key: '2', name: 'SHAPE THE MOVE', effect: 'pass refund +50%, moves sharpen faster' },
  { key: '3', name: 'SAVE THE LEGS', effect: 'stamina +20 now, press range −20%' },
];
export const BALL = { radius: 15.5, friction: 0.32, passSpeed: 520, shotSpeed: 760, gravity: 900 };
export function pitchPoint(fx, fy) { return { x: PITCH.x + fx * PITCH.width, y: PITCH.y + fy * PITCH.height }; }
export function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
export function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
