// LANEWARD 3D renderer: Three.js scene synced to match state every frame.
// Passing lanes, the combo ribbon, press rings and the offside line are drawn in 3D so the
// shaped move — passing, pressing, shooting, stamina — is visible evidence, not a claim.
import * as THREE from 'three';
import { PITCH, clamp } from './config.js';
import { ballOwner, findPlayer, offsideLineX } from './state.js';
import { visibleLanes } from './passing.js';
import { WORLD, buildStadium, toWorld, updateCrowd, updateNetRipple } from './world3d.js';
import { buildFigure, buildOfficial, poseFigure, triggerKick } from './figures3d.js';

function ballTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#14181f';
  for (const [x, y] of [[40, 32], [120, 64], [200, 30], [80, 100], [170, 104], [235, 80], [10, 84]]) {
    g.beginPath();
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; const px = x + Math.cos(a) * 21, py = y + Math.sin(a) * 21; i ? g.lineTo(px, py) : g.moveTo(px, py); }
    g.closePath(); g.fill();
  }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

function ringMesh(color, radius = 1.15) {
  const mesh = new THREE.Mesh(new THREE.RingGeometry(radius - 0.14, radius, 40),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.06; return mesh;
}

function dashedLane(from, to, color) {
  const geo = new THREE.BufferGeometry().setFromPoints([from, to]);
  const mat = new THREE.LineDashedMaterial({ color, dashSize: 1.1, gapSize: 0.7, linewidth: 2, transparent: true, opacity: 0.95 });
  const line = new THREE.Line(geo, mat); line.computeLineDistances(); return line;
}

export function createRenderer(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(1280, 720, false);
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(44, 1280 / 720, 0.1, 600);
  const stadium = buildStadium(scene);
  // Signature: a slowly turning gold hologram ring above the centre circle — the Laneward Cup mark.
  const holoRing = new THREE.Mesh(new THREE.TorusGeometry(7.5, 0.16, 10, 48),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  holoRing.rotation.x = Math.PI / 2.25; holoRing.position.set(0, 9, 0); scene.add(holoRing);
  const holoRing2 = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.1, 10, 48),
    new THREE.MeshBasicMaterial({ color: 0x2fe8cf, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }));
  holoRing2.rotation.x = Math.PI / 1.8; holoRing2.position.set(0, 9, 0); scene.add(holoRing2);

  const figures = new Map();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.55, 22, 16),
    new THREE.MeshStandardMaterial({ map: ballTexture(), roughness: 0.35, emissive: 0x333333 }));
  ball.castShadow = true; scene.add(ball);
  const markerC = document.createElement('canvas'); markerC.width = 128; markerC.height = 128;
  const mg = markerC.getContext('2d');
  mg.strokeStyle = 'rgba(6,20,32,0.9)'; mg.lineWidth = 11;
  mg.beginPath(); mg.arc(64, 64, 46, 0, Math.PI * 2); mg.stroke();
  mg.strokeStyle = 'rgba(255,196,64,1)'; mg.lineWidth = 7;
  mg.beginPath(); mg.arc(64, 64, 46, 0, Math.PI * 2); mg.stroke();
  mg.strokeStyle = 'rgba(6,20,32,0.9)'; mg.lineWidth = 8;
  for (const a of [0.6, 2.2, 3.8, 5.4]) { mg.beginPath(); mg.moveTo(64 + Math.cos(a) * 54, 64 + Math.sin(a) * 54); mg.lineTo(64 + Math.cos(a) * 62, 64 + Math.sin(a) * 62); mg.stroke(); }
  const markerTex = new THREE.CanvasTexture(markerC);
  const ballMarker = new THREE.Sprite(new THREE.SpriteMaterial({ map: markerTex, transparent: true, depthWrite: false, opacity: 0.9 }));
  scene.add(ballMarker);
  const ballHalo = new THREE.Mesh(new THREE.SphereGeometry(0.72, 18, 12),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false }));
  scene.add(ballHalo);
  const ballRing = ringMesh(0xffffff, 1.05); scene.add(ballRing);
  const ballShadow = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4, depthWrite: false }));
  ballShadow.rotation.x = -Math.PI / 2; ballShadow.position.y = 0.03; scene.add(ballShadow);
  const trailGroup = new THREE.Group(); scene.add(trailGroup);

  const laneGroup = new THREE.Group(); scene.add(laneGroup);
  const ribbonGroup = new THREE.Group(); scene.add(ribbonGroup);
  const activeRing = ringMesh(0xffd166, 1.45); scene.add(activeRing);
  const tagGroup = new THREE.Group(); scene.add(tagGroup);
  const tagCache = new Map();
  function numberTag(player) {
    if (!tagCache.has(player.id)) {
      const c = document.createElement('canvas'); c.width = 96; c.height = 96;
      const g = c.getContext('2d');
      g.fillStyle = player.team === 'LAN' ? 'rgba(6,60,54,0.92)' : 'rgba(74,20,10,0.92)';
      g.beginPath(); g.arc(48, 48, 40, 0, Math.PI * 2); g.fill();
      g.lineWidth = 5; g.strokeStyle = player.team === 'LAN' ? '#12c9b8' : '#ff6a4d'; g.stroke();
      g.font = '900 52px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
      g.fillText(String(player.number), 48, 52);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      tagCache.set(player.id, new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    }
    const sprite = new THREE.Sprite(tagCache.get(player.id));
    sprite.scale.setScalar(0.95); return sprite;
  }
  function syncTags(state) {
    tagGroup.clear();
    if (state.phase !== 'play') return;
    const owner = ballOwner(state);
    const tagged = new Set();
    if (owner) tagged.add(owner.id);
    const active = findPlayer(state, state.activeId);
    if (active) tagged.add(active.id);
    if (owner && owner.team === 'LAN') for (const lane of visibleLanes(state, owner)) tagged.add(lane.mate.id);
    for (const id of tagged) {
      const p = findPlayer(state, id); if (!p) continue;
      const tag = numberTag(p);
      const w = toWorld(p.x, p.y);
      tag.position.set(w.x, 2.9, w.z);
      tagGroup.add(tag);
    }
  }
  const pressRings = [ringMesh(0xff5147, 1.25), ringMesh(0xff5147, 1.25), ringMesh(0xff5147, 1.25)];
  pressRings.forEach((r) => { r.visible = false; scene.add(r); });
  // Presser stamina bars: pressing costs legs, and the viewer can see the price.
  const pressBars = [0, 1].map(() => {
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.36), new THREE.MeshBasicMaterial({ color: 0x0a1626, transparent: true, opacity: 0.85, depthWrite: false }));
    const fg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.24), new THREE.MeshBasicMaterial({ color: 0xff8a5c, depthWrite: false }));
    bg.visible = fg.visible = false; scene.add(bg, fg);
    return { bg, fg };
  });
  const offsideStrip = new THREE.Mesh(new THREE.PlaneGeometry(0.35, WORLD.width),
    new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.5, depthWrite: false }));
  offsideStrip.rotation.x = -Math.PI / 2; offsideStrip.position.y = 0.05; scene.add(offsideStrip);

  // Confetti: one Points cloud recycled above the scoring end.
  const CONF = 130;
  const confGeo = new THREE.BufferGeometry();
  const confPos = new Float32Array(CONF * 3), confCol = new Float32Array(CONF * 3);
  const confSeed = [];
  const confPalette = [0xffd166, 0x12c9b8, 0xff6a4d, 0xffffff].map((h) => new THREE.Color(h));
  for (let i = 0; i < CONF; i++) {
    confSeed.push({ x: Math.random() * 56 - 28, y: Math.random() * 22 + 8, z: Math.random() * 60 - 30, fall: 1.6 + Math.random() * 2.2, sway: Math.random() * 6.28 });
    const c = confPalette[i % 4]; confCol[i * 3] = c.r; confCol[i * 3 + 1] = c.g; confCol[i * 3 + 2] = c.b;
  }
  confGeo.setAttribute('position', new THREE.BufferAttribute(confPos, 3));
  confGeo.setAttribute('color', new THREE.BufferAttribute(confCol, 3));
  const confetti = new THREE.Points(confGeo, new THREE.PointsMaterial({ size: 0.36, vertexColors: true, transparent: true, opacity: 0.75 }));
  confetti.visible = false; scene.add(confetti);

  // Rain: falling streak points shown only in wet weather.
  const RAIN = 900;
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(RAIN * 3); const rainSeed = [];
  for (let i = 0; i < RAIN; i++) rainSeed.push({ x: Math.random() * 130 - 65, y: Math.random() * 30, z: Math.random() * 90 - 45, v: 22 + Math.random() * 10 });
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rain = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0xbfe0ff, size: 0.16, transparent: true, opacity: 0.65 }));
  rain.visible = false; scene.add(rain);

  const referee = buildOfficial('ref'); scene.add(referee);
  const linesmen = [buildOfficial('line'), buildOfficial('line')]; linesmen.forEach((l) => scene.add(l));

  const camState = { pos: new THREE.Vector3(0, 52, 86), look: new THREE.Vector3(0, 0, 0), mode: 'wide' };

  function ensureFigure(player) {
    if (!figures.has(player.id)) { const f = buildFigure(player); f.scale.setScalar(1.14); figures.set(player.id, f); scene.add(f); }
    return figures.get(player.id);
  }

  function syncLanes(state, time) {
    laneGroup.clear();
    const owner = ballOwner(state);
    const showFor = owner && owner.team === 'LAN' ? owner : (state.phase === 'play' && state.ball.passTargetId ? findPlayer(state, state.ball.passFromId) : null);
    if (!showFor || state.phase === 'menu' || state.phase === 'fulltime') return;
    const from = toWorld(showFor.x, showFor.y, 6);
    for (const lane of visibleLanes(state, showFor)) {
      const to = toWorld(lane.lead.x, lane.lead.y, 6);
      const color = lane.openness > 0.62 ? 0x3dff8e : lane.openness > 0.34 ? 0xffd166 : 0xff7a5c;
      const laneCurve = new THREE.LineCurve3(from, to);
      const laneTube = new THREE.Mesh(new THREE.TubeGeometry(laneCurve, 8, 0.09, 6),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.92 }));
      laneGroup.add(laneTube);
      const ring = ringMesh(color, 0.85 + Math.sin(time * 5) * 0.06);
      ring.position.set(to.x, 0.06, to.z); laneGroup.add(ring);
      const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.9, 10), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95 }));
      const dir = new THREE.Vector3().subVectors(to, from).normalize();
      arrow.position.copy(to).addScaledVector(dir, -1.1); arrow.position.y = 0.35;
      arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      laneGroup.add(arrow);
      // The passing triangle: carrier, receiver and the space beyond him.
      const beyond = to.clone(); beyond.x += (showFor.team === 'LAN' ? 4.5 : -4.5);
      const triGeo = new THREE.BufferGeometry().setFromPoints([from, to, beyond]);
      triGeo.setIndex([0, 1, 2]); triGeo.computeVertexNormals();
      const tri = new THREE.Mesh(triGeo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.05, side: THREE.DoubleSide, depthWrite: false }));
      tri.position.y = 0.04; laneGroup.add(tri);
    }
  }

  function syncRibbon(state) {
    ribbonGroup.clear();
    const pts = state.combo && state.combo.ribbon;
    if (!pts || pts.length < 2 || state.combo.count < 2) return;
    const world = pts.map((p) => toWorld(p.x, p.y, 14));
    const curve = new THREE.CatmullRomCurve3(world);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.09, 6),
      new THREE.MeshBasicMaterial({ color: 0xffc94d, transparent: true, opacity: 0.82 }));
    ribbonGroup.add(tube);
    for (const p of world) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe9a8 }));
      dot.position.copy(p); ribbonGroup.add(dot);
    }
  }

  const tacticGroup = new THREE.Group(); scene.add(tacticGroup);
  const labelCache = new Map();
  function textSprite(label, colorCss) {
    const key = `${label}|${colorCss}`;
    if (!labelCache.has(key)) {
      const c = document.createElement('canvas'); c.width = 256; c.height = 80;
      const g = c.getContext('2d');
      g.fillStyle = 'rgba(3,12,22,0.88)';
      g.beginPath(); g.roundRect(6, 10, 244, 60, 14); g.fill();
      g.lineWidth = 4; g.strokeStyle = colorCss; g.stroke();
      g.font = '900 38px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff';
      g.fillText(label, 128, 42);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
      labelCache.set(key, new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    }
    const s = new THREE.Sprite(labelCache.get(key)); s.scale.set(4.6, 1.45, 1); return s;
  }
  function syncTactic(state) {
    tacticGroup.clear();
    if (state.phase !== 'play') return;
    // Name tag over the man on the ball: named players, readable at a glance.
    const owner = ballOwner(state);
    if (owner) {
      const w = toWorld(owner.x, owner.y);
      const tag = textSprite(`${owner.number} ${owner.name}`, owner.team === 'LAN' ? '#2fe8cf' : '#ff8a70');
      tag.scale.set(3.6, 1.12, 1); tag.position.set(w.x, 4.6, w.z); tacticGroup.add(tag);
    }
    const t = state.tactic;
    if (!t) return;
    if (t.title && t.steps.length) {
      const c = t.steps[0].from;
      const cw = toWorld(c.x, c.y);
      const title = textSprite(t.title, '#ffffff');
      title.scale.set(5.2, 1.6, 1); title.position.set(cw.x, 8.8, cw.z); title.material.depthTest = false; title.renderOrder = 10; tacticGroup.add(title);
    }
    for (const step of t.steps) {
      const a = toWorld(step.from.x, step.from.y, 10), b = toWorld(step.to.x, step.to.y, 10);
      const curve = new THREE.LineCurve3(a, b);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.1, 6),
        new THREE.MeshBasicMaterial({ color: step.color, transparent: true, opacity: 0.85 }));
      tacticGroup.add(tube);
      const dir = b.clone().sub(a); const len = dir.length(); dir.normalize();
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.6, 10), new THREE.MeshBasicMaterial({ color: step.color }));
      head.position.copy(b); head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      tacticGroup.add(head);
      const mid = a.clone().lerp(b, 0.42);
      const css = `#${step.color.toString(16).padStart(6, '0')}`;
      const lab = textSprite(step.label, css);
      lab.position.set(mid.x, 3.2, mid.z);
      tacticGroup.add(lab);
    }
    const runner = findPlayer(state, t.runnerId);
    if (runner) {
      const w = toWorld(runner.x, runner.y);
      const ring = ringMesh(0x2fe8cf, 1.7); ring.position.set(w.x, 0.07, w.z); tacticGroup.add(ring);
      const lab = textSprite(`${runner.number} ${runner.name}`, '#2fe8cf'); lab.position.set(w.x + 1.8, 5.4, w.z); tacticGroup.add(lab);
    }
    // Stamina bars over the men of the move: legs are a resource the viewer can read.
    for (const id of ['LAN-6', 'LAN-9', t.runnerId]) {
      const p = findPlayer(state, id);
      if (!p) continue;
      const w = toWorld(p.x, p.y);
      const bg = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 0.42), new THREE.MeshBasicMaterial({ color: 0x0a1626, transparent: true, opacity: 0.85, depthWrite: false }));
      bg.position.set(w.x, 3.9, w.z); bg.quaternion.copy(camera.quaternion); tacticGroup.add(bg);
      const frac = Math.max(0, Math.min(1, p.stamina / 100));
      const fg = new THREE.Mesh(new THREE.PlaneGeometry(3.1 * frac, 0.28), new THREE.MeshBasicMaterial({ color: frac > 0.45 ? 0x3dff8e : frac > 0.22 ? 0xffd166 : 0xff5147, depthWrite: false }));
      fg.position.set(w.x - 1.55 * (1 - frac), 3.9, w.z); fg.quaternion.copy(camera.quaternion); tacticGroup.add(fg);
    }
    // Team shape lines: the back four and midfield three hold their structure.
    for (const line of [['LAN-2', 'LAN-3', 'LAN-4', 'LAN-5'], ['LAN-6', 'LAN-8', 'LAN-10']]) {
      const pts = line.map((id) => findPlayer(state, id)).filter(Boolean).map((p) => { const w = toWorld(p.x, p.y); return new THREE.Vector3(w.x, 0.12, w.z); });
      if (pts.length < 2) continue;
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      tacticGroup.add(new THREE.Line(geo, new THREE.LineBasicMaterial({ color: 0x2fe8cf, transparent: true, opacity: 0.4 })));
    }
    // The shot path the move is building toward: a rising arc to the far corner.
    if (state.shotPath) {
      const a = toWorld(state.shotPath.from.x, state.shotPath.from.y, 4);
      const b = toWorld(state.shotPath.to.x, state.shotPath.to.y, 30);
      const mid = a.clone().lerp(b, 0.55); mid.y = 3.4;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.09, 6), new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.85 }));
      tacticGroup.add(tube);
      const lab = textSprite('SHOT PATH', '#ffd166'); lab.scale.set(3.2, 1, 1); lab.position.set(mid.x, mid.y + 1.2, mid.z); tacticGroup.add(lab);
    }
  }

  function syncPress(state, time) {
    pressRings.forEach((r) => { r.visible = false; });
    pressBars.forEach((b) => { b.bg.visible = b.fg.visible = false; });
    const owner = ballOwner(state);
    if (!owner || state.phase !== 'play') return;
    const pressers = state.players.filter((p) => p.team !== owner.team && p.role !== 'GK')
      .sort((a, b) => Math.hypot(a.x - owner.x, a.y - owner.y) - Math.hypot(b.x - owner.x, b.y - owner.y)).slice(0, 2);
    pressers.forEach((p, i) => {
      const d = Math.hypot(p.x - owner.x, p.y - owner.y);
      if (d > 190) return;
      const ring = pressRings[i];
      const w = toWorld(p.x, p.y);
      ring.position.set(w.x, 0.06, w.z);
      const pulse = 1 + Math.sin(time * 6 + i) * 0.12;
      ring.scale.setScalar(pulse * clamp(190 / Math.max(40, d), 0.8, 1.5));
      ring.visible = true;
      const bar = pressBars[i];
      if (bar) {
        const frac = Math.max(0.05, Math.min(1, p.stamina / 100));
        bar.bg.position.set(w.x, 3.7, w.z); bar.bg.quaternion.copy(camera.quaternion); bar.bg.visible = true;
        bar.fg.scale.x = frac;
        bar.fg.position.set(w.x - 1.3 * (1 - frac), 3.7, w.z); bar.fg.quaternion.copy(camera.quaternion); bar.fg.visible = true;
      }
    });
  }

  function syncCamera(state, time, dt, shotKind) {
    const ballW = toWorld(state.ball.x, state.ball.y);
    let targetPos, targetLook;
    if (state.phase === 'menu') {
      const a = time * 0.07;
      targetPos = new THREE.Vector3(Math.sin(a) * 62, 30, Math.cos(a) * 62 + 18);
      targetLook = new THREE.Vector3(0, 0, 0);
    } else if (state.phase === 'goal') {
      // Celebration camera: scorer, goal and ball in the net in one frame, crowd behind.
      const scorer = state.players.find((p) => p.celebrate > 0) || state.players[10];
      const sw = toWorld(scorer.x, scorer.y);
      const goalX = scorer.team === 'LAN' ? 52 : -52;
      const a = time * 0.55;
      targetPos = shotKind === 'goal'
        ? new THREE.Vector3(sw.x - 6, 8.5, 27)
        : new THREE.Vector3(sw.x + Math.sin(a) * 11, 3.4, sw.z + Math.cos(a) * 11 + 4);
      targetLook = shotKind === 'goal'
        ? new THREE.Vector3((sw.x + goalX) / 2, 1.2, sw.z * 0.5)
        : new THREE.Vector3(sw.x, 1.4, sw.z);
    } else if (shotKind === 'attack' || shotKind === 'corner' || shotKind === 'lanes') {
      // Close side broadcast: figures fill the frame, lanes and press readable at a glance.
      targetPos = new THREE.Vector3(ballW.x * 0.85, 8.5, 20.5);
      targetLook = new THREE.Vector3(ballW.x, 0.6, ballW.z * 0.55);
    } else if (state.phase === 'fulltime') {
      targetPos = new THREE.Vector3(0, 52, 88); targetLook = new THREE.Vector3(0, 0, 0);
    } else if (shotKind === 'cover') {
      // Full-pitch broadcast: both goals, both shapes and the move in one frame.
      targetPos = new THREE.Vector3(-3, 34, 70); targetLook = new THREE.Vector3(3, 0, 0);
    } else {
      // Side broadcast angle drifting with the ball's third, like a TV match camera.
      targetPos = new THREE.Vector3(ballW.x * 0.42 + 6, 25, 63);
      targetLook = new THREE.Vector3(ballW.x * 0.55 + 3, 0.6, 0);
    }
    const k = shotKind ? 1 : 1 - Math.exp(-dt * 2.2);
    camState.pos.lerp(targetPos, k); camState.look.lerp(targetLook, k);
    camera.position.copy(camState.pos);
    camera.lookAt(camState.look);
  }

  let lastKickKey = '';
  function render(state, input, time, dt, shotKind) {
    const kickKey = `${state.ball.shotBy || ''}|${state.ball.passFromId || ''}|${state.ball.ownerId || ''}`;
    if (kickKey !== lastKickKey) {
      const kickerId = state.ball.shotBy || state.ball.passFromId;
      if (kickerId && !state.ball.ownerId) { const f = figures.get(kickerId); if (f) triggerKick(f, 1); }
      lastKickKey = kickKey;
    }
    for (const p of state.players) {
      const fig = ensureFigure(p);
      const w = toWorld(p.x, p.y);
      fig.position.set(w.x, fig.position.y, w.z);
      const dirX = Math.cos(p.facing), dirZ = Math.sin(p.facing);
      fig.rotation.y = Math.atan2(dirX, dirZ);
      fig.visible = !p.sentOff;
      poseFigure(fig, p, time, dt);
      fig.position.y += 0; // poseFigure owns the bounce
      fig.position.x = w.x; fig.position.z = w.z;
      if (p.dive) fig.position.x += Math.cos(p.facing) * 0.8;
    }
    const active = findPlayer(state, state.activeId);
    if (active) {
      const w = toWorld(active.x, active.y);
      activeRing.position.set(w.x, 0.06, w.z);
      activeRing.scale.setScalar(1 + Math.sin(time * 4.5) * 0.07);
      activeRing.visible = state.phase === 'play';
    }
    // Ball, its rising shadow and the amber trail.
    const bw = toWorld(state.ball.x, state.ball.y, state.ball.z || 0);
    ball.position.set(bw.x, Math.max(0.55, bw.y), bw.z);
    ball.rotation.z -= (state.ball.vx || 0) * dt * 0.02;
    ball.rotation.x += (state.ball.vy || 0) * dt * 0.02;
    ballHalo.position.copy(ball.position);
    ballMarker.position.copy(ball.position);
    ballMarker.scale.setScalar(Math.max(2.6, camera.position.distanceTo(ball.position) * 0.135));
    ballRing.position.set(bw.x, 0.05, bw.z);
    ballRing.scale.setScalar(1 + Math.sin(time * 5) * 0.08);
    ballShadow.position.set(bw.x, 0.03, bw.z);
    const h = clamp(bw.y / 4, 0, 1);
    ballShadow.scale.setScalar(1 - h * 0.55);
    ballShadow.material.opacity = 0.42 - h * 0.2;
    const trailPts = (state.ball.trail || []).map((t) => toWorld(t.x, t.y, t.z || 0));
    trailPts.push(ball.position.clone());
    trailGroup.clear();
    if (trailPts.length > 2) {
      const curve = new THREE.CatmullRomCurve3(trailPts);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.13, 6),
        new THREE.MeshBasicMaterial({ color: 0xffc94d, transparent: true, opacity: 0.92 }));
      trailGroup.add(tube);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xffc94d, transparent: true, opacity: 0.22, depthWrite: false }));
      glow.position.copy(ball.position); trailGroup.add(glow);
      // Ghost balls along the flight: motion frozen into the still.
      trailPts.forEach((p, i) => {
        if (i % 4 !== 2) return;
        const ghost = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8),
          new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.28 + 0.4 * (i / trailPts.length), depthWrite: false }));
        ghost.position.copy(p); trailGroup.add(ghost);
      });
    }

    syncLanes(state, time);
    syncTactic(state);
    syncTags(state);
    syncRibbon(state);
    syncPress(state, time);

    const atkTeam = ballOwner(state)?.team || state.lastTouch || 'LAN';
    const lineX = offsideLineX(state, atkTeam);
    const lw = toWorld(lineX, PITCH.y + PITCH.height / 2);
    offsideStrip.position.x = lw.x;
    offsideStrip.visible = state.phase === 'play' && !state.ball.shotBy && state.ball.x > 700;

    const refW = toWorld(state.referee.x, state.referee.y);
    referee.position.set(refW.x, 0, refW.z);
    referee.rotation.y = Math.atan2(state.ball.x - state.referee.x, state.ball.y - state.referee.y);
    poseFigure(referee, { vx: state.referee.vx || 0, vy: state.referee.vy || 0 }, time, dt);
    linesmen[0].position.set(lw.x, 0, -WORLD.width / 2 + 1.2);
    linesmen[1].position.set(lw.x, 0, WORLD.width / 2 - 1.2);

    updateCrowd(stadium.crowd, state, time);
    for (const tex of stadium.boardTextures) tex.offset.x = (time * 0.045) % 1;
    holoRing.rotation.z = time * 0.25; holoRing2.rotation.z = -time * 0.35;
    holoRing.position.y = 9 + Math.sin(time * 0.8) * 0.4; holoRing2.position.y = holoRing.position.y;
    { // Jumbotron: cup branding and the move of the night — the HUD owns the score.
      const sc = stadium.screen.canvas, sg = sc.getContext('2d');
      sg.fillStyle = '#04101e'; sg.fillRect(0, 0, 1024, 384);
      sg.font = '900 96px Arial'; sg.textAlign = 'center';
      sg.fillStyle = '#7df9e8'; sg.fillText('LANEWARD CUP', 512, 170);
      sg.font = '700 54px Arial'; sg.fillStyle = '#ffd166';
      sg.fillText(state.phase === 'goal' ? 'GOAL!' : 'CUP NIGHT UNDER THE LIGHTS', 512, 280);
      stadium.screen.tex.needsUpdate = true;
    }
    updateNetRipple(stadium.goalL, state);
    updateNetRipple(stadium.goalR, state);

    const celebrating = state.phase === 'goal' || state.phase === 'fulltime' || state.crowdEnergy > 0.85;
    confetti.visible = celebrating;
    if (celebrating) {
      const pos = confetti.geometry.attributes.position;
      const centreX = state.surgeX ? (state.surgeX - 640) * (WORLD.length / PITCH.width) : 0;
      for (let i = 0; i < CONF; i++) {
        const sd = confSeed[i];
        const y = 24 - ((time * sd.fall + sd.y) % 24);
        pos.array[i * 3] = centreX + sd.x * 0.8 + Math.sin(time * 2 + sd.sway) * 1.4;
        pos.array[i * 3 + 1] = Math.max(0.3, y);
        pos.array[i * 3 + 2] = sd.z;
      }
      pos.needsUpdate = true;
    }
    rain.visible = state.weather === 'rain';
    if (rain.visible) {
      const pos = rain.geometry.attributes.position;
      for (let i = 0; i < RAIN; i++) {
        const sd = rainSeed[i];
        pos.array[i * 3] = sd.x; pos.array[i * 3 + 1] = 30 - ((time * sd.v + sd.y * 7) % 30); pos.array[i * 3 + 2] = sd.z;
      }
      pos.needsUpdate = true;
    }

    syncCamera(state, time, dt, shotKind);
    renderer.render(scene, camera);
  }

  return { render, renderer, scene, camera };
}
