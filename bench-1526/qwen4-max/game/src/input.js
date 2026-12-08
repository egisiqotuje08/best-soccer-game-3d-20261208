// Keyboard and mouse input: movement keys, mouse aim, pass, through pass, charged shot, press.
export function createInput(canvas) {
  const input = { keys: new Set(), mouseX: 900, mouseY: 366, mouseDown: false, rightDown: false,
    pressed: new Set(), released: new Set(), clicked: false, rightClicked: false };
  const toGame = (event) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((event.clientX - r.left) / r.width) * 1280, y: ((event.clientY - r.top) / r.height) * 720 };
  };
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
    if (!input.keys.has(k)) input.pressed.add(k);
    input.keys.add(k);
  });
  window.addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); input.keys.delete(k); input.released.add(k); });
  canvas.addEventListener('mousemove', (e) => { const p = toGame(e); input.mouseX = p.x; input.mouseY = p.y; });
  canvas.addEventListener('mousedown', (e) => {
    const p = toGame(e); input.mouseX = p.x; input.mouseY = p.y;
    if (e.button === 0) { input.mouseDown = true; input.clicked = true; }
    if (e.button === 2) { input.rightDown = true; input.rightClicked = true; }
  });
  window.addEventListener('mouseup', (e) => { if (e.button === 0) input.mouseDown = false; if (e.button === 2) input.rightDown = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  return input;
}
export function moveVector(input) {
  let x = 0, y = 0;
  if (input.keys.has('a') || input.keys.has('arrowleft')) x -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) x += 1;
  if (input.keys.has('w') || input.keys.has('arrowup')) y -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) y += 1;
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len, active: x !== 0 || y !== 0 };
}
export function aimAngle(input, from) { return Math.atan2(input.mouseY - from.y, input.mouseX - from.x); }
export function sprintHeld(input) { return input.keys.has('shift'); }
export function consumeFrameInput(input) { input.pressed.clear(); input.released.clear(); input.clicked = false; input.rightClicked = false; }
