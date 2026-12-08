// Low-poly 3D player figures: numbered kits, run-cycle legs, keeper dive, goal celebration.
// Every figure is built once and posed from match state each frame — stamina shows in the stride.
import * as THREE from 'three';
import { TEAM_AWAY, TEAM_HOME } from './config.js';

const SKINS = [0xf2c79b, 0xc98a5e, 0x8a5a3b, 0xf8dcc0, 0xb77954, 0x6e4525];
const HAIR = [0x1c1108, 0x3a2410, 0x0d0d0d, 0x5a3a1a, 0x222222];

function numberTexture(number, fg) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.clearRect(0, 0, 128, 128);
  g.font = '900 84px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 10; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.strokeText(String(number), 64, 68);
  g.fillStyle = fg; g.fillText(String(number), 64, 68);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; return tex;
}

function limb(w, h, d, color, pivotY) {
  const pivot = new THREE.Group(); pivot.position.y = pivotY;
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
  mesh.position.y = -h / 2; mesh.castShadow = true; pivot.add(mesh);
  return pivot;
}

export function buildFigure(player) {
  const team = player.team === 'LAN' ? TEAM_HOME : TEAM_AWAY;
  const isGk = player.role === 'GK';
  const shirt = isGk ? (player.team === 'LAN' ? 0xffd166 : 0x22252b) : new THREE.Color(team.shirt).getHex();
  const shorts = isGk ? 0x14181f : new THREE.Color(team.shorts).getHex();
  const socks = isGk ? 0xffd166 : new THREE.Color(team.socks).getHex();
  const skin = SKINS[player.number % SKINS.length];
  const g = new THREE.Group();

  const legL = limb(0.16, 0.78, 0.18, skin, 0.82); legL.position.x = -0.13;
  const legR = limb(0.16, 0.78, 0.18, skin, 0.82); legR.position.x = 0.13;
  const sockL = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.3, 0.19), new THREE.MeshStandardMaterial({ color: socks, roughness: 0.9 }));
  sockL.position.y = -0.62; legL.children[0].add(sockL);
  const sockR = sockL.clone(); legR.children[0].add(sockR);
  const bootL = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.09, 0.3), new THREE.MeshStandardMaterial({ color: 0x10131a, roughness: 0.5 }));
  bootL.position.set(0, -0.76, 0.05); legL.children[0].add(bootL);
  const bootR = bootL.clone(); legR.children[0].add(bootR);

  const shortsMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.28), new THREE.MeshStandardMaterial({ color: shorts, roughness: 0.9 }));
  shortsMesh.position.y = 0.94; shortsMesh.castShadow = true;

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.58, 0.3), new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.8 }));
  torso.position.y = 1.36; torso.castShadow = true;
  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 0.32),
    new THREE.MeshStandardMaterial({ color: player.team === 'LAN' ? 0xffd166 : 0xffffff, roughness: 0.7 }));
  sash.position.y = 1.24;
  const numPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4),
    new THREE.MeshBasicMaterial({ map: numberTexture(player.number, '#ffffff'), transparent: true }));
  numPlane.position.set(0, 1.42, -0.16); numPlane.rotation.y = Math.PI;

  const armL = limb(0.13, 0.62, 0.14, shirt, 1.6); armL.position.x = -0.33;
  const armR = limb(0.13, 0.62, 0.14, shirt, 1.6); armR.position.x = 0.33;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), new THREE.MeshStandardMaterial({ color: skin, roughness: 0.75 }));
  head.position.y = 1.83; head.castShadow = true;
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.175, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
    new THREE.MeshStandardMaterial({ color: HAIR[player.number % HAIR.length], roughness: 0.95 }));
  hair.position.y = 1.86;

  g.add(legL, legR, shortsMesh, torso, sash, numPlane, armL, armR, head, hair);
  g.userData = { legL, legR, armL, armR, head, phase: (player.number * 1.7) % (Math.PI * 2) };
  g.scale.setScalar(1.48); // slightly heroic proportions so kits read at broadcast distance
  return g;
}

export function buildOfficial(kind) {
  const g = new THREE.Group();
  const shirt = kind === 'ref' ? 0x14181f : 0x8a93a6;
  const legL = limb(0.15, 0.78, 0.17, 0x14181f, 0.82); legL.position.x = -0.12;
  const legR = limb(0.15, 0.78, 0.17, 0x14181f, 0.82); legR.position.x = 0.12;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.58, 0.29), new THREE.MeshStandardMaterial({ color: shirt, roughness: 0.85 }));
  torso.position.y = 1.36; torso.castShadow = true;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.09, 0.31), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
  trim.position.y = 1.55;
  const armL = limb(0.12, 0.6, 0.13, shirt, 1.6); armL.position.x = -0.32;
  const armR = limb(0.12, 0.6, 0.13, shirt, 1.6); armR.position.x = 0.32;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), new THREE.MeshStandardMaterial({ color: 0xf2c79b, roughness: 0.75 }));
  head.position.y = 1.82; head.castShadow = true;
  g.add(legL, legR, torso, trim, armL, armR, head);
  g.userData = { legL, legR, armL, armR, head, phase: kind === 'ref' ? 0.4 : 2.1 };
  return g;
}

// Pose one figure from its match state: stride from speed, dive for keepers, arms up in celebration.
export function poseFigure(figure, player, time, dt) {
  const u = figure.userData;
  const speed = Math.hypot(player.vx || 0, player.vy || 0);
  const runAmount = Math.min(1, speed / 190);
  u.phase += dt * (4 + runAmount * 9);
  const swing = Math.sin(u.phase) * (0.15 + runAmount * 0.75);
  figure.rotation.set(0, 0, 0);
  figure.position.y = Math.abs(Math.sin(u.phase)) * 0.06 * runAmount;

  if (player.dive) {
    const dir = player.diveDir || 1;
    figure.rotation.z = dir * 1.25;
    figure.position.y = 0.55;
    u.armL.rotation.z = -2.6; u.armR.rotation.z = -2.9;
    u.armL.rotation.x = 0.2; u.armR.rotation.x = -0.2;
    u.legL.rotation.x = 0.5; u.legR.rotation.x = -0.3;
    return;
  }
  if (player.celebrate > 0) {
    figure.position.y = Math.abs(Math.sin(time * 7 + u.phase)) * 0.22;
    u.armL.rotation.z = -2.9 + Math.sin(time * 7) * 0.25;
    u.armR.rotation.z = 2.9 - Math.sin(time * 7) * 0.25;
    u.legL.rotation.x = 0.25; u.legR.rotation.x = -0.25;
    return;
  }
  u.legL.rotation.x = swing; u.legR.rotation.x = -swing;
  u.armL.rotation.x = -swing * 0.8; u.armR.rotation.x = swing * 0.8;
  u.armL.rotation.z = 0.12; u.armR.rotation.z = -0.12;
  figure.rotation.x = runAmount * 0.14; // lean into the run
  if (player.hasBall) { u.armL.rotation.z = 0.35; u.armR.rotation.z = -0.35; }
}
