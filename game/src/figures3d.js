// Realistic low-poly footballers: human proportions, articulated two-segment limbs, sharp kit/face textures.
// Run cycle bends knees and elbows, shots swing the kicking leg, keepers dive, scorers celebrate.
import * as THREE from 'three';
import { TEAM_AWAY, TEAM_HOME } from './config.js';

const SKINS = [0xf2c79b, 0xc98a5e, 0x8a5a3b, 0xf8dcc0, 0xb77954, 0x6e4525];
const HAIR = [0x1c1108, 0x3a2410, 0x0d0d0d, 0x5a3a1a, 0x222222, 0x4a2c14];

function kitTexture(team, number, isGk, front = false) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  const shirt = isGk ? (team.key === 'LAN' ? '#ffd166' : '#22252b') : team.shirt;
  const dark = isGk ? '#c9a13b' : team.shirtDark;
  g.fillStyle = shirt; g.fillRect(0, 0, 512, 512);
  // Woven shading + side panels so the shirt reads as cloth, not a flat block.
  const grad = g.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, 'rgba(0,0,0,0.20)'); grad.addColorStop(0.5, 'rgba(255,255,255,0.10)'); grad.addColorStop(1, 'rgba(0,0,0,0.20)');
  g.fillStyle = grad; g.fillRect(0, 0, 512, 512);
  g.fillStyle = dark; g.fillRect(0, 0, 56, 512); g.fillRect(456, 0, 56, 512);
  g.fillStyle = team.key === 'LAN' ? '#ffd166' : '#ffffff';
  g.beginPath(); g.moveTo(0, 300); g.lineTo(512, 180); g.lineTo(512, 232); g.lineTo(0, 352); g.closePath(); g.fill(); // diagonal sash
  g.fillStyle = 'rgba(255,255,255,0.92)'; g.fillRect(196, 18, 120, 30); // collar
  if (front) {
    // Chest: small number + club wordmark, like a real shirt front.
    g.font = '900 92px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,0.4)'; g.strokeText(String(number), 400, 110);
    g.fillStyle = '#ffffff'; g.fillText(String(number), 400, 110);
    g.font = '900 64px Arial'; g.fillText(team.key === 'LAN' ? 'LANEWARD' : 'PRESSFORD', 256, 230);
    g.font = '700 40px Arial'; g.fillStyle = 'rgba(255,255,255,0.85)';
    g.fillText(team.key === 'LAN' ? 'LANEWARD PARK' : 'PRESSFORD UNITED', 256, 420);
  } else {
    // Back number, large and sharp.
    g.font = '900 300px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 22; g.strokeStyle = 'rgba(0,0,0,0.45)'; g.strokeText(String(number), 256, 210);
    g.fillStyle = '#ffffff'; g.fillText(String(number), 256, 210);
    g.font = '700 44px Arial'; g.fillText(team.key === 'LAN' ? 'LANEWARD' : 'PRESSFORD', 256, 420);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

// Wrap-around kit for the tapered torso: wordmark at the front seam, big number on the back.
function kitCylinderTexture(team, number, isGk) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  const shirt = isGk ? (team.key === 'LAN' ? '#ffd166' : '#22252b') : team.shirt;
  const dark = isGk ? '#c9a13b' : team.shirtDark;
  g.fillStyle = shirt; g.fillRect(0, 0, 1024, 512);
  const grad = g.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, 'rgba(255,255,255,0.12)'); grad.addColorStop(1, 'rgba(0,0,0,0.16)');
  g.fillStyle = grad; g.fillRect(0, 0, 1024, 512);
  g.fillStyle = dark; g.fillRect(0, 0, 1024, 46); // collar band
  g.fillStyle = team.key === 'LAN' ? '#ffd166' : '#ffffff';
  g.beginPath(); g.moveTo(0, 330); g.lineTo(1024, 190); g.lineTo(1024, 248); g.lineTo(0, 388); g.closePath(); g.fill(); // diagonal sash
  g.textAlign = 'center'; g.textBaseline = 'middle';
  // Back number centred at u=0.5.
  g.font = '900 270px Arial'; g.lineWidth = 20; g.strokeStyle = 'rgba(0,0,0,0.45)';
  g.strokeText(String(number), 512, 190); g.fillStyle = '#ffffff'; g.fillText(String(number), 512, 190);
  g.font = '700 42px Arial'; g.fillText(team.key === 'LAN' ? 'LANEWARD' : 'PRESSFORD', 512, 400);
  // Front wordmark straddling the u=0 seam.
  g.font = '900 74px Arial';
  g.fillText(team.key === 'LAN' ? 'LANEWARD' : 'PRESSFORD', 0, 180); g.fillText(team.key === 'LAN' ? 'LANEWARD' : 'PRESSFORD', 1024, 180);
  g.font = '900 84px Arial'; g.fillText(String(number), 150, 100); g.fillText(String(number), 874, 100);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

function faceTexture(skinHex, hairHex, seed) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  const skin = `#${skinHex.toString(16).padStart(6, '0')}`;
  const hair = `#${hairHex.toString(16).padStart(6, '0')}`;
  g.fillStyle = skin; g.fillRect(0, 0, 256, 256);
  g.fillStyle = hair; g.fillRect(0, 0, 256, 64); // hairline
  g.fillRect(0, 0, 26, 120); g.fillRect(230, 0, 26, 120);
  // Eyes, brows, nose, mouth — simple, high-contrast, readable at broadcast distance.
  g.fillStyle = '#14100c';
  g.fillRect(58, 104, 44, 10); g.fillRect(154, 104, 44, 10); // brows
  g.fillStyle = '#ffffff'; g.fillRect(64, 122, 32, 16); g.fillRect(160, 122, 32, 16);
  g.fillStyle = '#14100c'; g.beginPath(); g.arc(80, 130, 6, 0, Math.PI * 2); g.arc(176, 130, 6, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(128, 132); g.lineTo(122, 162); g.lineTo(134, 162); g.stroke(); // nose
  g.strokeStyle = '#7a3b2e'; g.lineWidth = 7;
  g.beginPath();
  if (seed % 3 === 0) g.arc(128, 178, 26, 0.15 * Math.PI, 0.85 * Math.PI); // smile
  else { g.moveTo(104, 190); g.lineTo(152, 190); }
  g.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return tex;
}

function segment(w, h, d, color, pivotY) {
  const pivot = new THREE.Group(); pivot.position.y = pivotY;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
  mesh.position.y = -h / 2; mesh.castShadow = true; pivot.add(mesh);
  return pivot;
}

function buildLeg(skin, socks, bootColor) {
  const hip = segment(0.17, 0.44, 0.19, skin, 0.92); // thigh
  const knee = segment(0.14, 0.42, 0.16, skin, -0.44); // shin, pivots at knee
  hip.children[0].add(knee);
  const sock = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.26, 0.17), new THREE.MeshStandardMaterial({ color: socks, roughness: 0.9 }));
  sock.position.y = -0.3; knee.children[0].add(sock);
  const boot = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.09, 0.31), new THREE.MeshStandardMaterial({ color: bootColor, roughness: 0.45 }));
  boot.position.set(0, -0.42, 0.06); knee.children[0].add(boot);
  return { hip, knee };
}

function buildArm(shirtColor, skin) {
  const shoulder = segment(0.13, 0.34, 0.14, shirtColor, 1.52); // upper arm (sleeve)
  const elbow = segment(0.11, 0.3, 0.12, skin, -0.34); // forearm
  shoulder.children[0].add(elbow);
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.12), new THREE.MeshStandardMaterial({ color: skin, roughness: 0.8 }));
  hand.position.y = -0.34; elbow.children[0].add(hand);
  return { shoulder, elbow };
}

export function buildFigure(player) {
  const team = player.team === 'LAN' ? TEAM_HOME : TEAM_AWAY;
  const isGk = player.role === 'GK';
  const skin = SKINS[player.number % SKINS.length];
  const hairColor = HAIR[player.number % HAIR.length];
  const shirtHex = isGk ? (player.team === 'LAN' ? 0xffd166 : 0x22252b) : new THREE.Color(team.shirt).getHex();
  const shortsHex = isGk ? 0x14181f : new THREE.Color(team.shorts).getHex();
  const socksHex = isGk ? 0xffd166 : new THREE.Color(team.socks).getHex();
  const g = new THREE.Group();

  const bootColor = [0xff5147, 0xffd166, 0x12c9b8, 0xf8f9fa, 0x10131a][player.number % 5];
  const legL = buildLeg(skin, socksHex, bootColor); legL.hip.position.x = -0.11;
  const legR = buildLeg(skin, socksHex, bootColor); legR.hip.position.x = 0.11;

  const shorts = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.32, 0.27), new THREE.MeshStandardMaterial({ color: shortsHex, roughness: 0.9 }));
  shorts.position.y = 0.98; shorts.castShadow = true;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.29), new THREE.MeshBasicMaterial({ color: player.team === 'LAN' ? 0xffd166 : 0xffffff }));
  stripe.position.y = 0.86;

  const sideMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.82 });
  const torsoMats = [new THREE.MeshStandardMaterial({ map: kitCylinderTexture(team, player.number, isGk), roughness: 0.68, emissive: 0x111111 }), sideMat, sideMat];
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.185, 0.62, 12), torsoMats);
  torso.scale.z = 0.62; torso.position.y = 1.42; torso.castShadow = true;
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), sideMat);
  chest.scale.set(1.15, 0.62, 0.68); chest.position.y = 1.7; chest.castShadow = true;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.12, 8), new THREE.MeshStandardMaterial({ color: skin, roughness: 0.75 }));
  neck.position.y = 1.8;
  const shoulderL = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), sideMat);
  shoulderL.position.set(-0.3, 1.68, 0);
  const shoulderR = shoulderL.clone(); shoulderR.position.x = 0.3;

  const armL = buildArm(shirtHex, skin); armL.shoulder.position.x = -0.32;
  const armR = buildArm(shirtHex, skin); armR.shoulder.position.x = 0.32;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 18), new THREE.MeshStandardMaterial({ color: skin, roughness: 0.72 }));
  head.position.y = 1.92; head.castShadow = true;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24),
    new THREE.MeshBasicMaterial({ map: faceTexture(skin, hairColor, player.number), transparent: false }));
  face.position.set(0, 1.92, 0.163);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.16, 18, 10, 0, Math.PI * 2, 0, Math.PI * (0.42 + (player.number % 3) * 0.07)),
    new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.95 }));
  hair.position.y = 1.95;

  // Contact shadow blob: grounds the figure with a crisp dark ellipse under the boots.
  const blob = new THREE.Mesh(new THREE.CircleGeometry(0.42, 18),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.02;

  g.add(legL.hip, legR.hip, shorts, stripe, torso, chest, neck, shoulderL, shoulderR, armL.shoulder, armR.shoulder, head, face, hair, blob);
  g.scale.setScalar(1.32);
  g.userData = { legL, legR, armL, armR, head, phase: (player.number * 1.7) % (Math.PI * 2), kick: 0, kickLeg: 1 };
  return g;
}

export function buildOfficial(kind) {
  const g = new THREE.Group();
  const shirt = kind === 'ref' ? 0x14181f : 0x8a93a6;
  const skin = 0xf2c79b;
  const legL = buildLeg(0x14181f, 0x14181f, 0x10131a); legL.hip.position.x = -0.11;
  const legR = buildLeg(0x14181f, 0x14181f, 0x10131a); legR.hip.position.x = 0.11;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.6, 0.28), new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.85 }));
  torso.position.y = 1.42; torso.castShadow = true;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.09, 0.3), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  trim.position.y = 1.6;
  const armL = buildArm(shirt, skin); armL.shoulder.position.x = -0.32;
  const armR = buildArm(shirt, skin); armR.shoulder.position.x = 0.32;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 24, 18), new THREE.MeshStandardMaterial({ color: skin, roughness: 0.72 }));
  head.position.y = 1.92; head.castShadow = true;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.24), new THREE.MeshBasicMaterial({ map: faceTexture(skin, 0x1c1108, 1) }));
  face.position.set(0, 1.92, 0.163);
  g.add(legL.hip, legR.hip, torso, trim, armL.shoulder, armR.shoulder, head, face);
  g.userData = { legL, legR, armL, armR, head, phase: kind === 'ref' ? 0.4 : 2.1, kick: 0, kickLeg: 1 };
  return g;
}

// Pose one figure from match state: knee-bent run cycle, kick swing, keeper dive, celebration.
export function poseFigure(figure, player, time, dt) {
  const u = figure.userData;
  const speed = Math.hypot(player.vx || 0, player.vy || 0);
  const runAmount = Math.min(1, speed / 200);
  u.phase += dt * (4.5 + runAmount * 8.5);
  const s = Math.sin(u.phase);
  figure.rotation.set(0, 0, 0);
  figure.position.y = Math.abs(Math.cos(u.phase)) * 0.05 * runAmount;

  if (u.kick > 0) {
    u.kick -= dt * 3.2;
    const k = Math.sin(Math.max(0, u.kick) * Math.PI);
    const leg = u.kickLeg > 0 ? u.legR : u.legL;
    const other = u.kickLeg > 0 ? u.legL : u.legR;
    leg.hip.rotation.x = -1.5 * k; leg.knee.rotation.x = 0.5 * k;
    other.hip.rotation.x = 0.3 * k; other.knee.rotation.x = 0.2;
    u.armL.shoulder.rotation.x = 0.7 * k; u.armR.shoulder.rotation.x = -0.7 * k;
    figure.rotation.x = -0.12 * k;
    return;
  }
  if (player.dive) {
    const dir = player.diveDir || 1;
    figure.rotation.z = dir * 1.3;
    figure.position.y = 0.5;
    u.armL.shoulder.rotation.z = -2.7; u.armR.shoulder.rotation.z = -3.0;
    u.armL.elbow.rotation.x = -0.2; u.armR.elbow.rotation.x = -0.1;
    u.legL.hip.rotation.x = 0.5; u.legL.knee.rotation.x = 0.4;
    u.legR.hip.rotation.x = -0.3; u.legR.knee.rotation.x = 0.3;
    return;
  }
  if (player.celebrate > 0) {
    figure.position.y = Math.abs(Math.sin(time * 7 + u.phase)) * 0.2;
    u.armL.shoulder.rotation.z = -2.95 + Math.sin(time * 7) * 0.22;
    u.armR.shoulder.rotation.z = 2.95 - Math.sin(time * 7) * 0.22;
    u.armL.elbow.rotation.x = -0.3; u.armR.elbow.rotation.x = -0.3;
    u.legL.hip.rotation.x = 0.2; u.legR.hip.rotation.x = -0.2;
    return;
  }
  // Run cycle: thighs swing, knees bend on the recovery, elbows pump.
  u.legL.hip.rotation.x = s * (0.25 + runAmount * 0.65);
  u.legR.hip.rotation.x = -s * (0.25 + runAmount * 0.65);
  u.legL.knee.rotation.x = Math.max(0, -s) * (0.3 + runAmount * 0.9);
  u.legR.knee.rotation.x = Math.max(0, s) * (0.3 + runAmount * 0.9);
  u.armL.shoulder.rotation.x = -s * (0.2 + runAmount * 0.55);
  u.armR.shoulder.rotation.x = s * (0.2 + runAmount * 0.55);
  u.armL.elbow.rotation.x = -0.5 - runAmount * 0.5;
  u.armR.elbow.rotation.x = -0.5 - runAmount * 0.5;
  u.armL.shoulder.rotation.z = 0.1; u.armR.shoulder.rotation.z = -0.1;
  figure.rotation.x = runAmount * 0.1;
  if (player.hasBall) { u.armL.shoulder.rotation.z = 0.3; u.armR.shoulder.rotation.z = -0.3; }
}

export function triggerKick(figure, leg = 1) {
  figure.userData.kick = 1;
  figure.userData.kickLeg = leg;
}
