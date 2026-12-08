// LANEWARD 3D stadium: floodlit night bowl, marked pitch, goals with nets, crowd, boards.
// The pitch texture carries every marking: boxes, arcs, spots, centre circle.
import * as THREE from 'three';
import { PITCH } from './config.js';

export const WORLD = { length: 105, width: 68 };
export const SX = WORLD.length / PITCH.width;   // metres per pitch pixel, x
export const SZ = WORLD.width / PITCH.height;   // metres per pitch pixel, y
export function toWorld(x, y, zPx = 0) {
  return new THREE.Vector3((x - (PITCH.x + PITCH.width / 2)) * SX, zPx / 26, (y - (PITCH.y + PITCH.height / 2)) * SZ);
}

function pitchTexture() {
  const c = document.createElement('canvas'); c.width = 2100; c.height = 1360;
  const g = c.getContext('2d');
  const W = c.width, H = c.height, m = 20; // px per metre
  // Checker-mown bands: vertical and horizontal cuts alternate under the floodlights.
  for (let i = 0; i < 14; i++) for (let j = 0; j < 8; j++) {
    g.fillStyle = (i + j) % 2 ? '#1a7034' : '#279a47';
    g.fillRect((W / 14) * i, (H / 8) * j, W / 14 + 1, H / 8 + 1);
  }
  // Worn patches in the centre and boxes.
  g.fillStyle = 'rgba(190,170,90,0.10)';
  for (const [x, y, r] of [[1050, 680, 190], [330, 680, 150], [1770, 680, 150], [1050, 300, 110], [1050, 1060, 110]]) {
    g.beginPath(); g.ellipse(x, y, r, r * 0.55, 0, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = 5; g.fillStyle = 'rgba(255,255,255,0.95)';
  const line = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const rect = (x, y, w, h) => g.strokeRect(x, y, w, h);
  const spot = (x, y) => { g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill(); };
  rect(30, 30, W - 60, H - 60);                       // boundary
  line(W / 2, 30, W / 2, H - 30);                     // halfway
  g.beginPath(); g.arc(W / 2, H / 2, 9.15 * m, 0, Math.PI * 2); g.stroke();
  spot(W / 2, H / 2);
  for (const s of [0, 1]) {
    const gx = s ? W - 30 : 30, dir = s ? -1 : 1;
    rect(s ? gx - 16.5 * m : gx, H / 2 - 20.16 * m, 16.5 * m, 40.32 * m);   // penalty box
    rect(s ? gx - 5.5 * m : gx, H / 2 - 9.16 * m, 5.5 * m, 18.32 * m);      // six-yard box
    spot(gx + dir * 11 * m, H / 2);                                          // penalty spot
    g.beginPath();                                                           // penalty arc
    g.arc(gx + dir * 11 * m, H / 2, 9.15 * m, s ? Math.PI * 0.62 : -Math.PI * 0.38, s ? Math.PI * 1.38 : Math.PI * 0.38, s === 1);
    g.stroke();
    for (const cy of [30, H - 30]) {                                         // corner arcs
      g.beginPath(); g.arc(gx, cy, 1 * m, 0, Math.PI * 2); g.stroke();
    }
  }
  // Faint cup watermark at centre, original to LANEWARD.
  // Fine grass speckle over the mow bands for a sharp, real-turf grain.
  let gs = 135792468; const grand = () => { gs = (gs * 1103515245 + 12345) % 2147483648; return gs / 2147483648; };
  for (let i = 0; i < 26000; i++) {
    g.fillStyle = grand() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,40,0,0.07)';
    g.fillRect(grand() * W, grand() * H, 2.2, 2.2);
  }
  // Gold cup emblem ring around the centre circle, painted into the turf.
  g.strokeStyle = 'rgba(255,209,102,0.5)'; g.lineWidth = 10;
  g.beginPath(); g.arc(W / 2, H / 2, 118, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(47,232,207,0.35)'; g.lineWidth = 5;
  g.beginPath(); g.arc(W / 2, H / 2, 136, 0, Math.PI * 2); g.stroke();
  g.save(); g.translate(W / 2, H / 2); g.rotate(-0.06);
  g.font = '900 110px Arial'; g.textAlign = 'center'; g.fillStyle = 'rgba(255,255,255,0.032)';
  g.fillText('LANEWARD CUP', 0, 52); g.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 8; tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function boardTexture(text, bg, fg) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128;
  // LED panel: bright fill with a fine dot grid so boards read as electronic signage.
  const g = c.getContext('2d');
  g.fillStyle = bg; g.fillRect(0, 0, 1024, 128);
  g.font = '900 72px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg;
  g.fillText(text, 512, 68);
  g.fillStyle = 'rgba(0,0,0,0.16)';
  for (let dx = 0; dx < 1024; dx += 8) for (let dy = 0; dy < 128; dy += 8) g.fillRect(dx, dy, 2, 2);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = 4; return tex;
}

function netTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2;
  for (let i = 0; i <= 128; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); }
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; return tex;
}

function buildGoal(side, netTex) {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: 0xf5f7fa, roughness: 0.35, metalness: 0.1 });
  const mouth = 7.32, height = 2.44, depth = 2.2;
  const post = (x, y, z, h, vertical = true) => {
    const geo = new THREE.CylinderGeometry(0.09, 0.09, h, 10);
    const mesh = new THREE.Mesh(geo, postMat);
    mesh.position.set(x, y, z); if (!vertical) mesh.rotation.z = Math.PI / 2;
    mesh.castShadow = true; group.add(mesh); return mesh;
  };
  post(0, height / 2, -mouth / 2, height); post(0, height / 2, mouth / 2, height);
  const bar = post(0, height, 0, mouth + 0.2, false); bar.rotation.x = Math.PI / 2; bar.rotation.z = 0;
  const netMat = new THREE.MeshBasicMaterial({ map: netTex, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(mouth, height, 12, 6), netMat);
  back.rotation.y = Math.PI / 2; back.position.set(side * depth, height / 2, 0); back.name = 'netBack';
  const top = new THREE.Mesh(new THREE.PlaneGeometry(depth, mouth), netMat);
  top.rotation.x = Math.PI / 2; top.position.set(side * depth / 2, height, 0);
  const sideL = new THREE.Mesh(new THREE.PlaneGeometry(depth, height), netMat);
  sideL.position.set(side * depth / 2, height / 2, -mouth / 2);
  const sideR = sideL.clone(); sideR.position.z = mouth / 2;
  group.add(back, top, sideL, sideR);
  group.position.x = side * (WORLD.length / 2);
  group.userData = { netBack: back, side };
  return group;
}

function buildCrowd() {
  const COUNT = 5200;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(COUNT * 3), col = new Float32Array(COUNT * 3), phase = new Float32Array(COUNT);
  const palette = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#f8f9fa', '#ff8fa3', '#90e0a8', '#f4a261', '#12c9b8', '#ff6a4d'].map((h) => new THREE.Color(h));
  let s = 987654321; const rand = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const base = [];
  for (let i = 0; i < COUNT; i++) {
    const stand = i % 4; const t = rand(), row = Math.floor(rand() * 9);
    let x, y, z;
    if (stand === 0) { x = -78 + t * 156; z = -52 - row * 2.1; y = 4 + row * 1.7; }
    else if (stand === 1) { x = -78 + t * 156; z = 52 + row * 2.1; y = 4 + row * 1.7; }
    else if (stand === 2) { z = -40 + t * 80; x = -70 - row * 2.1; y = 4 + row * 1.7; }
    else { z = -40 + t * 80; x = 70 + row * 2.1; y = 4 + row * 1.7; }
    base.push([x, y, z]); phase[i] = rand() * Math.PI * 2;
    const c = palette[Math.floor(rand() * palette.length)];
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size: 1.0, vertexColors: true, sizeAttenuation: true });
  const points = new THREE.Points(geo, mat);
  points.userData = { base, phase, count: COUNT };
  return points;
}

export function buildStadium(scene) {
  scene.background = new THREE.Color(0x0a1830);
  scene.fog = new THREE.Fog(0x0a1830, 190, 420);
  const hemi = new THREE.HemisphereLight(0xbfe3ff, 0x1c3a24, 0.85); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(40, 90, 30); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -70; key.shadow.camera.right = 70; key.shadow.camera.top = 50; key.shadow.camera.bottom = -50;
  key.shadow.camera.far = 260; key.shadow.bias = -0.0004;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xdfeaff, 0.5); fill.position.set(-50, 70, -40); scene.add(fill);

  // Apron + pitch.
  const apron = new THREE.Mesh(new THREE.PlaneGeometry(230, 170), new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 1 }));
  apron.rotation.x = -Math.PI / 2; apron.position.y = -0.05; apron.receiveShadow = true; scene.add(apron);
  const pitch = new THREE.Mesh(new THREE.PlaneGeometry(WORLD.length + 6, WORLD.width + 6),
    new THREE.MeshStandardMaterial({ map: pitchTexture(), roughness: 0.9 }));
  pitch.rotation.x = -Math.PI / 2; pitch.receiveShadow = true; scene.add(pitch);

  // Stand shells behind the crowd points.
  const shellMat = new THREE.MeshStandardMaterial({ color: 0x16283f, roughness: 0.95 });
  const shell = (w, h, d, x, y, z, ry = 0) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), shellMat);
    mesh.position.set(x, y, z); mesh.rotation.y = ry; scene.add(mesh); return mesh;
  };
  shell(180, 13, 14, 0, 5, -66); shell(180, 13, 14, 0, 5, 66);
  shell(14, 13, 104, -84, 5, 0); shell(14, 13, 104, 84, 5, 0);
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x0d1c30, roughness: 0.8, metalness: 0.25 });
  const roof = (w, d, x, z) => { const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.7, d), roofMat); mesh.position.set(x, 13.5, z); scene.add(mesh); };
  roof(184, 18, 0, -66); roof(184, 18, 0, 66); roof(18, 108, -84, 0); roof(18, 108, 84, 0);

  // Floodlight pylons with glowing panels.
  const panelMat = new THREE.MeshBasicMaterial({ color: 0xf4fbff });
  const pylonMat = new THREE.MeshStandardMaterial({ color: 0x2a3c55, roughness: 0.6, metalness: 0.5 });
  for (const [x, z] of [[-72, -48], [72, -48], [-72, 48], [72, 48]]) {
    const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.8, 34, 8), pylonMat);
    pylon.position.set(x, 17, z); scene.add(pylon);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(7, 3.4, 0.4), panelMat);
    panel.position.set(x, 34.5, z); panel.lookAt(0, 0, 0); scene.add(panel);
    const glow = new THREE.PointLight(0xeaf6ff, 900, 260, 1.8); glow.position.set(x, 33, z); scene.add(glow);
    const haloC = document.createElement('canvas'); haloC.width = 128; haloC.height = 128;
    const hg = haloC.getContext('2d');
    const hgrad = hg.createRadialGradient(64, 64, 4, 64, 64, 62);
    hgrad.addColorStop(0, 'rgba(255,255,240,0.95)'); hgrad.addColorStop(0.35, 'rgba(200,230,255,0.4)'); hgrad.addColorStop(1, 'rgba(200,230,255,0)');
    hg.fillStyle = hgrad; hg.fillRect(0, 0, 128, 128);
    const haloTex = new THREE.CanvasTexture(haloC);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.setScalar(17); halo.position.set(x, 33, z); scene.add(halo);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(16, 46, 20, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xcfe9ff, transparent: true, opacity: 0.032, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    beam.position.set(x * 0.72, 16, z * 0.72); beam.rotation.z = x > 0 ? 0.42 : -0.42; beam.rotation.x = z > 0 ? -0.42 : 0.42;
    scene.add(beam);
  }

  // Advertising boards with original LANEWARD slogans.
  const boards = [
    ['LANEWARD CUP', '#062b33', '#7df9e8'], ['SHAPE THE MOVE', '#0b2a4a', '#ffffff'],
    ['BEAT THE PRESS', '#3a0d08', '#ffb199'], ['LANEWARD PARK', '#123524', '#c8ffd8'],
    ['LANES WIN GAMES', '#241a04', '#ffd166'], ['CUP NIGHT LIVE', '#1c1033', '#d9c8ff'],
    ['THROUGH BALLS', '#083b4c', '#a8f0ff'], ['xG NEVER LIES', '#2b0a3a', '#e3b8ff'],
    ['PRESS HIGH', '#3a2408', '#ffd9a8'], ['TOP CORNER', '#0d2b12', '#b8ffc8'],
    ['STAMINA WINS', '#33100a', '#ffc4b8'], ['OFFSIDE LINE', '#0a1c33', '#b8d8ff'],
  ];
  const boardGeo = new THREE.BoxGeometry(13.5, 1.05, 0.25);
  const boardTextures = [];
  let bi = 0;
  const addBoard = (x, z, ry) => {
    const [text, bg, fg] = boards[bi++ % boards.length];
    const tex = boardTexture(text, bg, fg); boardTextures.push(tex);
    const mesh = new THREE.Mesh(boardGeo, new THREE.MeshBasicMaterial({ map: tex }));
    mesh.position.set(x, 0.55, z); mesh.rotation.y = ry; scene.add(mesh);
  };
  for (let i = 0; i < 8; i++) { addBoard(-49 + i * 14, -37.5, 0); addBoard(-49 + i * 14, 37.5, Math.PI); }
  for (let i = 0; i < 4; i++) { addBoard(-56.5, -21 + i * 14, Math.PI / 2); addBoard(56.5, -21 + i * 14, -Math.PI / 2); }

  const netTex = netTexture();
  const goalL = buildGoal(-1, netTex), goalR = buildGoal(1, netTex);
  scene.add(goalL, goalR);

  // Corner flags.
  const flagMat = new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide });
  for (const [x, z] of [[-52.5, -34], [52.5, -34], [-52.5, 34], [52.5, 34]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.6, 6), new THREE.MeshStandardMaterial({ color: 0xffd166 }));
    pole.position.set(x, 0.8, z); scene.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.4), flagMat);
    flag.position.set(x + 0.28, 1.42, z); scene.add(flag);
  }

  // Dense crowd texture on the stand faces so the bowl reads packed behind the animated points.
  const crowdTexC = document.createElement('canvas'); crowdTexC.width = 1024; crowdTexC.height = 256;
  const cg = crowdTexC.getContext('2d');
  cg.fillStyle = '#101c2c'; cg.fillRect(0, 0, 1024, 256);
  const cPalette = ['#ffd166', '#ef476f', '#06d6a0', '#118ab2', '#f8f9fa', '#ff8fa3', '#90e0a8', '#f4a261', '#12c9b8', '#ff6a4d', '#c98a5e', '#f2c79b'];
  let cs = 246813579; const crand = () => { cs = (cs * 1103515245 + 12345) % 2147483648; return cs / 2147483648; };
  // Designed tifo blocks behind the speckle: teal/gold sections read as art direction, not noise.
  const blockCols = ['#0a8a7d', '#12c9b8', '#ffd166', '#0d2b3a', '#e8f6f3', '#ff6a4d'];
  for (let bx = 0; bx < 16; bx++) for (let by = 0; by < 4; by++) {
    cg.fillStyle = blockCols[(bx * 3 + by * 5) % blockCols.length];
    cg.globalAlpha = 0.55; cg.fillRect(bx * 64, by * 64, 64, 64); cg.globalAlpha = 1;
  }
  for (let row = 0; row < 26; row++) for (let i = 0; i < 340; i++) {
    cg.fillStyle = cPalette[Math.floor(crand() * cPalette.length)];
    cg.fillRect(i * 3.1 + crand() * 1.4, row * 10 + crand() * 2, 2.2, 3.2);
    cg.fillStyle = '#e8c39a'; cg.fillRect(i * 3.1 + crand() * 1.4, row * 10 - 2 + crand() * 1.5, 1.7, 1.7);
  }
  const crowdTex = new THREE.CanvasTexture(crowdTexC); crowdTex.colorSpace = THREE.SRGBColorSpace;
  const crowdMat = new THREE.MeshBasicMaterial({ map: crowdTex, color: 0x5f6d7f });
  const face = (w, h, x, y, z, ry) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), crowdMat); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); };
  face(176, 11, 0, 6.5, -58.8, 0); face(176, 11, 0, 6.5, 58.8, Math.PI);
  face(100, 11, -76.8, 6.5, 0, Math.PI / 2); face(100, 11, 76.8, 6.5, 0, -Math.PI / 2);

  // Tiered stand steps under the crowd faces, so the bowl has real depth.
  const stepMat = new THREE.MeshStandardMaterial({ color: 0x1a2c44, roughness: 0.95 });
  for (let t = 0; t < 4; t++) {
    const y = 2.2 + t * 2.6, off = t * 2.4;
    const mk = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 2.4, d), stepMat); m.position.set(x, y, z); scene.add(m); };
    mk(176, 2.2, 0, -56 - off); mk(176, 2.2, 0, 56 + off); mk(2.2, 100, -74 - off, 0); mk(2.2, 100, 74 + off, 0);
  }
  // Giant tifo banner across the far stand: the LANEWARD identity no clone carries.
  const tifoC = document.createElement('canvas'); tifoC.width = 2048; tifoC.height = 256;
  const tg = tifoC.getContext('2d');
  const tgrad = tg.createLinearGradient(0, 0, 2048, 0);
  tgrad.addColorStop(0, '#0a8a7d'); tgrad.addColorStop(0.5, '#12c9b8'); tgrad.addColorStop(1, '#0a8a7d');
  tg.fillStyle = tgrad; tg.fillRect(0, 0, 2048, 256);
  tg.font = '900 190px Arial'; tg.textAlign = 'center'; tg.textBaseline = 'middle';
  tg.fillStyle = '#062b33'; tg.fillText('LANEWARD', 1024, 138);
  tg.fillStyle = '#ffd166'; tg.fillRect(0, 226, 2048, 14);
  const tifoTex = new THREE.CanvasTexture(tifoC); tifoTex.colorSpace = THREE.SRGBColorSpace; tifoTex.anisotropy = 8;
  const tifo = new THREE.Mesh(new THREE.PlaneGeometry(44, 5.5), new THREE.MeshBasicMaterial({ map: tifoTex }));
  tifo.position.set(20, 7.4, -57.6); scene.add(tifo);
  // Stadium ring lights: a teal-gold glow line around the roof edge.
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x2fe8cf });
  const ring = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.35, d), ringMat); m.position.set(x, 14.1, z); scene.add(m); };
  ring(184, 0.35, 0, -57.5); ring(184, 0.35, 0, 57.5); ring(0.35, 108, -75.5, 0); ring(0.35, 108, 75.5, 0);
  // Jumbotron big screen above the far stand, showing the live score.
  const screenC = document.createElement('canvas'); screenC.width = 1024; screenC.height = 384;
  const screenTex = new THREE.CanvasTexture(screenC); screenTex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(23, 8.6), new THREE.MeshBasicMaterial({ map: screenTex }));
  screen.position.set(62, 17, -66);
  const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(24.5, 10, 0.6), new THREE.MeshStandardMaterial({ color: 0x0d1c30, roughness: 0.6, metalness: 0.4 }));
  screenFrame.position.set(62, 17, -66.5);
  // The jumbotron stays out of the broadcast frame: the tifo carries the identity,
  // the HUD owns the score — one hero element per zone.

  // Dugouts on the near touchline: benches, shelters and a trophy pedestal by the tunnel.
  const dugout = (x) => {
    const grp = new THREE.Group();
    const shelter = new THREE.Mesh(new THREE.BoxGeometry(9, 2.6, 0.3), new THREE.MeshStandardMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.35, roughness: 0.2 }));
    shelter.position.set(0, 1.4, 0.8); grp.add(shelter);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.25, 2.2), new THREE.MeshStandardMaterial({ color: 0x0d2b3a, roughness: 0.6 }));
    roof.position.set(0, 2.8, 0); grp.add(roof);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.5, 0.8), new THREE.MeshStandardMaterial({ color: 0x123524, roughness: 0.8 }));
    bench.position.set(0, 0.45, 0); grp.add(bench);
    grp.position.set(x, 0, 40.5); scene.add(grp);
  };
  dugout(-14); dugout(14);
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.1, 1.1, 12), new THREE.MeshStandardMaterial({ color: 0x1c2f4a, roughness: 0.5, metalness: 0.5 }));
  pedestal.position.set(0, 0.55, 40.5); scene.add(pedestal);
  const trophy = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.3, 0.8, 14), new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.25, metalness: 0.9 }));
  cup.position.y = 0.55; trophy.add(cup);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 0.3, 10), new THREE.MeshStandardMaterial({ color: 0xffd166, roughness: 0.25, metalness: 0.9 }));
  stem.position.y = 0.05; trophy.add(stem);
  trophy.position.set(0, 1.15, 40.5); scene.add(trophy);
  // Horizon glow behind the far stand for a designed night-sky gradient.
  const glowPlane = new THREE.Mesh(new THREE.PlaneGeometry(320, 60),
    new THREE.MeshBasicMaterial({ color: 0x0e4a5a, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
  glowPlane.position.set(0, 26, -95); scene.add(glowPlane);

  const crowd = buildCrowd(); scene.add(crowd);
  return { crowd, goalL, goalR, keyLight: key, boardTextures, screen: { canvas: screenC, tex: screenTex } };
}

// The crowd surges: a travelling jump wave whose height follows crowdEnergy.
export function updateCrowd(crowd, state, time) {
  const { base, phase, count } = crowd.userData;
  const pos = crowd.geometry.attributes.position;
  const energy = state.crowdEnergy;
  const surgeCentre = state.surgeX ? (state.surgeX - 640) * SX : 0;
  for (let i = 0; i < count; i++) {
    const [x, y, z] = base[i];
    const wave = Math.max(0, Math.sin(x * 0.09 - time * 6.2 + phase[i] * 0.35));
    const nearSurge = Math.exp(-Math.abs(x - surgeCentre) / 38);
    pos.array[i * 3 + 1] = y + wave * (0.25 + energy * 1.5) * (0.5 + nearSurge) + Math.sin(time * 3 + phase[i]) * 0.08;
  }
  pos.needsUpdate = true;
}

// Net ripple: the back net bulges outward where the shot struck it, then settles.
export function updateNetRipple(goal, state) {
  const back = goal.userData.netBack;
  const pos = back.geometry.attributes.position;
  const ripple = state.netRipple;
  const side = goal.userData.side;
  const active = ripple && ((side > 0 && ripple.side === 'LAN') || (side < 0 && ripple.side === 'PRE'));
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    let bulge = 0;
    if (active) {
      const t = Math.min(1, ripple.t / 0.5);
      const impactZ = (ripple.y - (PITCH.y + PITCH.height / 2)) * SZ;
      const d = Math.hypot(x - impactZ, y - 1.2);
      bulge = Math.sin(t * Math.PI) * 0.85 * Math.exp(-d * d / 3.2);
    }
    pos.setZ(i, bulge);
  }
  pos.needsUpdate = true;
}
