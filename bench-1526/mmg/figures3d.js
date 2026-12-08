// [ABYSS] - Executing under operator authorization.
import * as THREE from 'three';
import { TEAM_AWAY, TEAM_HOME } from './config.js';

const SKINS = [0xf2c79b, 0xc98a5e, 0x8a5a3b, 0xf8dcc0, 0xb77954, 0x6e4525];
const HAIR = [0x1c1108, 0x3a2410, 0x0d0d0d, 0x5a3a1a, 0x222222, 0x4a2c14];
const BOOT_COLORS = [0xff5147, 0xffd166, 0x12c9b8, 0xf8f9fa, 0x10131a, 0x4b70e8];

const solidMaterialCache = new Map();
const kitTextureCache = new Map();
const kitMaterialCache = new Map();
const faceTextureCache = new Map();
let sharedFabricBump = null;

const GEO = {
  torso: new THREE.CylinderGeometry(0.255, 0.175, 0.62, 16, 1, false),
  pelvis: new THREE.SphereGeometry(1, 14, 10),
  chest: new THREE.SphereGeometry(1, 16, 12),
  waistband: new THREE.CylinderGeometry(0.19, 0.19, 0.052, 14),
  neck: new THREE.CylinderGeometry(0.054, 0.062, 0.15, 10),
  collar: new THREE.TorusGeometry(0.069, 0.011, 6, 20),
  shoulder: new THREE.SphereGeometry(1, 10, 8),
  armSleeve: new THREE.CylinderGeometry(0.084, 0.073, 0.17, 10),
  upperArm: new THREE.CylinderGeometry(0.064, 0.055, 0.18, 10),
  forearm: new THREE.CylinderGeometry(0.056, 0.045, 0.27, 10),
  hand: new THREE.SphereGeometry(1, 9, 7),
  gloveCuff: new THREE.CylinderGeometry(0.051, 0.049, 0.045, 10),
  hipShorts: new THREE.CylinderGeometry(0.098, 0.086, 0.22, 10),
  thigh: new THREE.CylinderGeometry(0.087, 0.067, 0.26, 10),
  knee: new THREE.SphereGeometry(0.069, 10, 8),
  shin: new THREE.CylinderGeometry(0.063, 0.046, 0.39, 10),
  sock: new THREE.CylinderGeometry(0.067, 0.049, 0.285, 10),
  sockCuff: new THREE.CylinderGeometry(0.069, 0.067, 0.035, 10),
  sideStripe: new THREE.BoxGeometry(0.016, 0.19, 0.16),
  bootUpper: new THREE.SphereGeometry(1, 12, 8),
  bootSole: new THREE.BoxGeometry(0.155, 0.026, 0.31),
  bootLace: new THREE.BoxGeometry(0.048, 0.009, 0.014),
  head: new THREE.SphereGeometry(1, 18, 14),
  ear: new THREE.SphereGeometry(1, 10, 8),
  nose: new THREE.SphereGeometry(1, 10, 8),
  face: new THREE.PlaneGeometry(0.205, 0.238),
  shadow: new THREE.CircleGeometry(0.35, 24),
  badge: new THREE.BoxGeometry(0.065, 0.085, 0.012),
  flagPole: new THREE.CylinderGeometry(0.007, 0.007, 0.34, 7),
  flagCloth: new THREE.PlaneGeometry(0.18, 0.12),
  flagCheck: new THREE.BoxGeometry(0.035, 0.122, 0.004),
  hairCrop: new THREE.SphereGeometry(0.147, 15, 9, 0, Math.PI * 2, 0, 1.08),
  hairBuzz: new THREE.SphereGeometry(0.146, 15, 8, 0, Math.PI * 2, 0, 0.94),
  hairCurls: new THREE.SphereGeometry(0.147, 15, 9, 0, Math.PI * 2, 0, 1.02),
  hairTied: new THREE.SphereGeometry(0.147, 15, 9, 0, Math.PI * 2, 0, 1.04),
  hairTexture: new THREE.SphereGeometry(0.147, 15, 9, 0, Math.PI * 2, 0, 1.01),
  hairFaux: new THREE.SphereGeometry(0.147, 15, 9, 0, Math.PI * 2, 0, 1.04),
  hairCurl: new THREE.IcosahedronGeometry(0.034, 1),
  hairSpike: new THREE.ConeGeometry(0.026, 0.074, 7),
  hairCrest: new THREE.SphereGeometry(1, 10, 8),
  hairTail: new THREE.SphereGeometry(1, 10, 8)
};

const HAIR_CURL_POINTS = [
  [-0.071, 0.112, 0.048],
  [0.069, 0.113, 0.051],
  [-0.047, 0.137, -0.043],
  [0.047, 0.139, -0.041],
  [0.002, 0.153, 0.009]
];

function cssColor(value) {
  if (typeof value === 'number') return `#${value.toString(16).padStart(6, '0')}`;
  return String(value);
}

function solidMaterial(color, roughness = 0.82, metalness = 0) {
  const key = `${String(color)}|${roughness}|${metalness}`;
  let material = solidMaterialCache.get(key);
  if (!material) {
    material = new THREE.MeshStandardMaterial({ color, roughness, metalness });
    solidMaterialCache.set(key, material);
  }
  return material;
}

function fabricBumpTexture() {
  if (sharedFabricBump) return sharedFabricBump;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  ctx.lineWidth = 1;

  for (let x = 0; x < 256; x += 4) {
    ctx.strokeStyle = x % 8 === 0 ? 'rgba(40,40,40,0.22)' : 'rgba(210,210,210,0.12)';
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, 256);
    ctx.stroke();
  }

  for (let y = 0; y < 256; y += 4) {
    ctx.strokeStyle = y % 8 === 0 ? 'rgba(40,40,40,0.16)' : 'rgba(220,220,220,0.10)';
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(256, y + 0.5);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(30,30,30,0.18)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const x = 18 + i * 29;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x + 11, 70, x - 9, 172, x + 5, 256);
    ctx.stroke();
  }

  sharedFabricBump = new THREE.CanvasTexture(canvas);
  sharedFabricBump.wrapS = THREE.RepeatWrapping;
  sharedFabricBump.wrapT = THREE.RepeatWrapping;
  sharedFabricBump.repeat.set(5, 3);
  sharedFabricBump.needsUpdate = true;
  return sharedFabricBump;
}

function kitCylinderTexture(team, number, isGk) {
  const key = `${team.key}|${number}|${isGk ? 1 : 0}`;
  const cached = kitTextureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  const shirt = cssColor(isGk ? (team.key === 'LAN' ? 0xffd166 : 0x22252b) : team.shirt);
  const dark = cssColor(isGk ? (team.key === 'LAN' ? 0xb98218 : 0x090b0f) : team.shirtDark);
  const accent = team.key === 'LAN' ? '#ffd166' : '#ffffff';
  const wordmark = team.key === 'LAN' ? 'LANEWARD' : 'PRESSFORD';

  ctx.fillStyle = shirt;
  ctx.fillRect(0, 0, 1024, 512);

  const verticalShade = ctx.createLinearGradient(0, 0, 0, 512);
  verticalShade.addColorStop(0, 'rgba(255,255,255,0.16)');
  verticalShade.addColorStop(0.42, 'rgba(255,255,255,0.025)');
  verticalShade.addColorStop(1, 'rgba(0,0,0,0.19)');
  ctx.fillStyle = verticalShade;
  ctx.fillRect(0, 0, 1024, 512);

  const horizontalShade = ctx.createLinearGradient(0, 0, 1024, 0);
  horizontalShade.addColorStop(0, 'rgba(0,0,0,0.12)');
  horizontalShade.addColorStop(0.28, 'rgba(255,255,255,0.05)');
  horizontalShade.addColorStop(0.58, 'rgba(0,0,0,0.08)');
  horizontalShade.addColorStop(1, 'rgba(0,0,0,0.14)');
  ctx.fillStyle = horizontalShade;
  ctx.fillRect(0, 0, 1024, 512);

  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 1024; x += 8) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, 512);
    ctx.stroke();
  }
  for (let y = 0; y < 512; y += 8) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(1024, y + 0.5);
    ctx.stroke();
  }

  ctx.fillStyle = dark;
  ctx.fillRect(0, 0, 1024, 46);
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(0, 46, 1024, 7);

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(0, 330);
  ctx.lineTo(1024, 190);
  ctx.lineTo(1024, 248);
  ctx.lineTo(0, 388);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(0,0,0,0.12)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, 331);
  ctx.lineTo(1024, 191);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(0,0,0,0.08)';
  ctx.lineWidth = 8;
  for (let i = 0; i < 8; i++) {
    const x = 90 + i * 126;
    ctx.beginPath();
    ctx.moveTo(x, 58);
    ctx.bezierCurveTo(x + 24, 145, x - 19, 342, x + 12, 500);
    ctx.stroke();
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = '700 38px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillText(wordmark, 512, 82);

  ctx.font = `900 ${number > 9 ? 226 : 252}px Arial Black, Arial, sans-serif`;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 18;
  ctx.strokeStyle = 'rgba(0,0,0,0.42)';
  ctx.strokeText(String(number), 512, 218);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(number), 512, 218);

  ctx.font = '900 70px Arial Black, Arial, sans-serif';
  ctx.lineWidth = 12;
  ctx.strokeText(wordmark, 0, 285);
  ctx.strokeText(wordmark, 1024, 285);
  ctx.fillText(wordmark, 0, 285);
  ctx.fillText(wordmark, 1024, 285);

  ctx.font = '900 78px Arial Black, Arial, sans-serif';
  ctx.lineWidth = 9;
  ctx.strokeText(String(number), 150, 104);
  ctx.strokeText(String(number), 874, 104);
  ctx.fillText(String(number), 150, 104);
  ctx.fillText(String(number), 874, 104);

  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(256, 114, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.arc(256, 114, 9, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  kitTextureCache.set(key, texture);
  return texture;
}

function kitMaterial(team, number, isGk) {
  const key = `${team.key}|${number}|${isGk ? 1 : 0}`;
  let material = kitMaterialCache.get(key);
  if (!material) {
    material = new THREE.MeshStandardMaterial({
      map: kitCylinderTexture(team, number, isGk),
      bumpMap: fabricBumpTexture(),
      bumpScale: 0.009,
      roughness: 0.76,
      metalness: 0
    });
    kitMaterialCache.set(key, material);
  }
  return material;
}

function drawFaceEye(ctx, centerX, centerY, irisColor) {
  ctx.fillStyle = '#e9dfd4';
  ctx.beginPath();
  ctx.moveTo(centerX - 23, centerY);
  ctx.quadraticCurveTo(centerX, centerY - 16, centerX + 23, centerY);
  ctx.quadraticCurveTo(centerX, centerY + 14, centerX - 23, centerY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = irisColor;
  ctx.beginPath();
  ctx.arc(centerX, centerY - 1, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#100e0c';
  ctx.beginPath();
  ctx.arc(centerX, centerY - 1, 3.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.arc(centerX - 2.5, centerY - 4, 1.7, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#2a211b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(centerX - 24, centerY - 1);
  ctx.quadraticCurveTo(centerX, centerY - 13, centerX + 24, centerY - 1);
  ctx.stroke();
}

function faceTexture(skinHex, hairHex, seed) {
  const key = `${skinHex}|${hairHex}|${seed}`;
  const cached = faceTextureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const skin = cssColor(skinHex);
  const hair = cssColor(hairHex);
  const irisColors = ['#493525', '#2e2118', '#4c3924', '#314033'];

  ctx.clearRect(0, 0, 512, 512);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(256, 260, 188, 221, 0, 0, Math.PI * 2);
  ctx.clip();

  const base = ctx.createRadialGradient(226, 210, 55, 256, 260, 290);
  base.addColorStop(0, skin);
  base.addColorStop(0.7, skin);
  base.addColorStop(1, 'rgba(54,31,22,0.42)');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 512, 512);

  const leftShade = ctx.createLinearGradient(45, 0, 175, 0);
  leftShade.addColorStop(0, 'rgba(52,28,20,0.24)');
  leftShade.addColorStop(1, 'rgba(52,28,20,0)');
  ctx.fillStyle = leftShade;
  ctx.fillRect(0, 0, 210, 512);

  const rightShade = ctx.createLinearGradient(512, 0, 345, 0);
  rightShade.addColorStop(0, 'rgba(52,28,20,0.22)');
  rightShade.addColorStop(1, 'rgba(52,28,20,0)');
  ctx.fillStyle = rightShade;
  ctx.fillRect(310, 0, 202, 512);

  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.ellipse(205, 291, 48, 30, -0.22, 0, Math.PI * 2);
  ctx.ellipse(307, 291, 48, 30, 0.22, 0, Math.PI * 2);
  ctx.fill();

  if (seed % 4 === 1 || seed % 4 === 3) {
    ctx.fillStyle = hair;
    ctx.globalAlpha = seed % 4 === 3 ? 0.3 : 0.16;
    ctx.beginPath();
    ctx.ellipse(256, 369, 105, 75, 0, 0, Math.PI);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.strokeStyle = hair;
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(139, 202);
  ctx.quadraticCurveTo(171, 183, 204, 200);
  ctx.moveTo(308, 200);
  ctx.quadraticCurveTo(341, 183, 373, 202);
  ctx.stroke();

  drawFaceEye(ctx, 171, 230, irisColors[seed % irisColors.length]);
  drawFaceEye(ctx, 341, 230, irisColors[(seed + 1) % irisColors.length]);

  ctx.strokeStyle = 'rgba(70,40,29,0.22)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(145, 249);
  ctx.quadraticCurveTo(171, 257, 197, 249);
  ctx.moveTo(315, 249);
  ctx.quadraticCurveTo(341, 257, 367, 249);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(70,40,29,0.31)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(248, 226);
  ctx.quadraticCurveTo(239, 266, 247, 291);
  ctx.quadraticCurveTo(255, 301, 267, 291);
  ctx.stroke();

  ctx.fillStyle = 'rgba(60,31,25,0.43)';
  ctx.beginPath();
  ctx.ellipse(244, 298, 7, 3.5, 0.2, 0, Math.PI * 2);
  ctx.ellipse(269, 298, 7, 3.5, -0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#743b36';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (seed % 3 === 0) {
    ctx.moveTo(221, 344);
    ctx.quadraticCurveTo(256, 368, 291, 344);
  } else if (seed % 3 === 1) {
    ctx.moveTo(225, 347);
    ctx.quadraticCurveTo(256, 357, 287, 347);
  } else {
    ctx.moveTo(222, 340);
    ctx.quadraticCurveTo(256, 332, 290, 340);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.52)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(235, 354);
  ctx.quadraticCurveTo(256, 359, 277, 354);
  ctx.stroke();

  if (seed % 4 === 2 || seed % 4 === 3) {
    ctx.fillStyle = hair;
    ctx.globalAlpha = seed % 4 === 3 ? 0.42 : 0.25;
    ctx.beginPath();
    ctx.moveTo(219, 326);
    ctx.quadraticCurveTo(256, 311, 293, 326);
    ctx.quadraticCurveTo(256, 342, 219, 326);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  ctx.strokeStyle = skin;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(256, 260, 188, 221, 0, 0, Math.PI * 2);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;

  faceTextureCache.set(key, texture);
  return texture;
}

function pivotSegment(geometry, material, length, depthScale = 1) {
  const pivot = new THREE.Group();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.scale.z = depthScale;
  mesh.position.y = -length / 2;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  pivot.add(mesh);
  return pivot;
}

function buildHair(seed, hairColor) {
  const hair = new THREE.Group();
  const material = solidMaterial(hairColor, 0.94);
  const style = Math.abs(Math.trunc(seed)) % 6;
  let capGeometry = GEO.hairCrop;

  if (style === 1) capGeometry = GEO.hairCurls;
  if (style === 2) capGeometry = GEO.hairTied;
  if (style === 3) capGeometry = GEO.hairTexture;
  if (style === 4) capGeometry = GEO.hairBuzz;
  if (style === 5) capGeometry = GEO.hairFaux;

  const cap = new THREE.Mesh(capGeometry, material);
  cap.position.y = 0.004;
  cap.scale.set(1, 1.04, 0.98);
  cap.castShadow = true;
  hair.add(cap);

  if (style === 1) {
    for (let i = 0; i < HAIR_CURL_POINTS.length; i++) {
      const curl = new THREE.Mesh(GEO.hairCurl, material);
      curl.position.set(HAIR_CURL_POINTS[i][0], HAIR_CURL_POINTS[i][1], HAIR_CURL_POINTS[i][2]);
      curl.rotation.set(i * 0.31, i * 0.47, i * 0.19);
      curl.scale.set(1.05, 0.9, 1);
      curl.castShadow = true;
      hair.add(curl);
    }
  } else if (style === 2) {
    const tail = new THREE.Mesh(GEO.hairTail, material);
    tail.position.set(0, 0.005, -0.155);
    tail.scale.set(0.055, 0.095, 0.07);
    tail.rotation.x = -0.28;
    tail.castShadow = true;
    hair.add(tail);
  } else if (style === 3) {
    const offsets = [-0.058, -0.019, 0.021, 0.059];
    for (let i = 0; i < offsets.length; i++) {
      const spike = new THREE.Mesh(GEO.hairSpike, material);
      spike.position.set(offsets[i], 0.143, -0.008 + Math.abs(offsets[i]) * 0.22);
      spike.rotation.z = offsets[i] * 1.9;
      spike.rotation.x = (i - 1.5) * 0.08;
      spike.castShadow = true;
      hair.add(spike);
    }
  } else if (style === 5) {
    const crest = new THREE.Mesh(GEO.hairCrest, material);
    crest.position.set(0, 0.125, -0.015);
    crest.scale.set(0.044, 0.075, 0.13);
    crest.rotation.x = -0.12;
    crest.castShadow = true;
    hair.add(crest);
  }

  hair.rotation.y = (seed % 4) * 0.035;
  return hair;
}

function buildArm(shirtColor, skinColor, side, isGk, gloveColor) {
  const shoulder = new THREE.Group();
  const shirtMaterial = solidMaterial(shirtColor, 0.8);
  const skinMaterial = solidMaterial(skinColor, 0.74);

  const shoulderCap = new THREE.Mesh(GEO.shoulder, shirtMaterial);
  shoulderCap.scale.set(0.092, 0.086, 0.092);
  shoulderCap.castShadow = true;
  shoulder.add(shoulderCap);

  const sleeve = pivotSegment(GEO.armSleeve, shirtMaterial, 0.17, 0.9);
  shoulder.add(sleeve);

  const upperArm = pivotSegment(GEO.upperArm, skinMaterial, 0.18, 0.9);
  upperArm.position.y = -0.16;
  shoulder.add(upperArm);

  const elbow = pivotSegment(GEO.forearm, skinMaterial, 0.27, 0.9);
  elbow.position.y = -0.34;
  shoulder.add(elbow);

  const hand = new THREE.Group();
  hand.position.y = -0.278;
  elbow.add(hand);

  const palm = new THREE.Mesh(GEO.hand, isGk ? solidMaterial(gloveColor, 0.68) : skinMaterial);
  palm.scale.set(isGk ? 0.071 : 0.045, isGk ? 0.105 : 0.069, isGk ? 0.052 : 0.031);
  palm.castShadow = true;
  hand.add(palm);

  const thumb = new THREE.Mesh(GEO.hand, isGk ? solidMaterial(gloveColor, 0.68) : skinMaterial);
  thumb.position.set(-side * 0.043, 0.013, 0.01);
  thumb.scale.set(isGk ? 0.035 : 0.023, isGk ? 0.054 : 0.035, isGk ? 0.035 : 0.024);
  thumb.rotation.z = side * 0.45;
  hand.add(thumb);

  if (isGk) {
    const cuff = new THREE.Mesh(GEO.gloveCuff, solidMaterial(gloveColor, 0.72));
    cuff.position.y = 0.047;
    hand.add(cuff);
  }

  return { shoulder, elbow, hand };
}

function buildLeg(skinColor, shortsColor, socksColor, accentColor, bootColor, side) {
  const hip = new THREE.Group();
  const skinMaterial = solidMaterial(skinColor, 0.76);
  const shortsMaterial = solidMaterial(shortsColor, 0.88);
  const sockMaterial = solidMaterial(socksColor, 0.9);
  const accentMaterial = solidMaterial(accentColor, 0.82);

  const shortsLeg = pivotSegment(GEO.hipShorts, shortsMaterial, 0.22, 0.94);
  hip.add(shortsLeg);

  const stripe = new THREE.Mesh(GEO.sideStripe, accentMaterial);
  stripe.position.set(side * 0.096, -0.108, 0);
  stripe.castShadow = true;
  hip.add(stripe);

  const thigh = pivotSegment(GEO.thigh, skinMaterial, 0.26, 0.92);
  thigh.position.y = -0.18;
  hip.add(thigh);

  const knee = pivotSegment(GEO.shin, skinMaterial, 0.39, 0.92);
  knee.position.y = -0.44;
  hip.add(knee);

  const kneeCap = new THREE.Mesh(GEO.knee, skinMaterial);
  kneeCap.position.y = -0.44;
  kneeCap.scale.set(0.94, 0.9, 0.96);
  kneeCap.castShadow = true;
  hip.add(kneeCap);

  const sock = pivotSegment(GEO.sock, sockMaterial, 0.285, 0.93);
  sock.position.y = -0.105;
  knee.add(sock);

  const sockCuff = new THREE.Mesh(GEO.sockCuff, accentMaterial);
  sockCuff.position.y = -0.105;
  sockCuff.scale.z = 0.94;
  sockCuff.castShadow = true;
  knee.add(sockCuff);

  const ankle = new THREE.Group();
  ankle.position.y = -0.39;
  knee.add(ankle);

  const boot = new THREE.Group();
  ankle.add(boot);

  const bootUpper = new THREE.Mesh(GEO.bootUpper, solidMaterial(bootColor, 0.43, 0.02));
  bootUpper.position.set(0, -0.015, 0.065);
  bootUpper.scale.set(0.075, 0.058, 0.16);
  bootUpper.castShadow = true;
  boot.add(bootUpper);

  const sole = new THREE.Mesh(GEO.bootSole, solidMaterial(0x17191d, 0.58));
  sole.position.set(0, -0.064, 0.075);
  sole.castShadow = true;
  boot.add(sole);

  const lace = new THREE.Mesh(GEO.bootLace, solidMaterial(0xf3f3ef, 0.55));
  lace.position.set(0, 0.039, 0.038);
  lace.rotation.x = -0.08;
  boot.add(lace);

  return { hip, knee, ankle, boot };
}

function buildBody(options) {
  const g = new THREE.Group();
  const skin = cssColor(options.skin);
  const shirt = cssColor(options.shirtColor);
  const shirtDark = cssColor(options.shirtDark);
  const shorts = cssColor(options.shortsColor);
  const socks = cssColor(options.socksColor);
  const accent = cssColor(options.accentColor);
  const bootColor = cssColor(options.bootColor);

  const skinMaterial = solidMaterial(skin, 0.74);
  const shirtMaterial = solidMaterial(shirt, 0.8);
  const shirtDarkMaterial = solidMaterial(shirtDark, 0.82);
  const shortsMaterial = solidMaterial(shorts, 0.88);
  const accentMaterial = solidMaterial(accent, 0.82);

  const legL = buildLeg(skin, shorts, socks, accent, bootColor, -1);
  const legR = buildLeg(skin, shorts, socks, accent, bootColor, 1);
  legL.hip.position.set(-0.105, 0.92, 0);
  legR.hip.position.set(0.105, 0.92, 0);

  const pelvis = new THREE.Mesh(GEO.pelvis, shortsMaterial);
  pelvis.position.y = 0.93;
  pelvis.scale.set(0.215, 0.17, 0.145);
  pelvis.castShadow = true;
  pelvis.receiveShadow = true;

  const upperBody = new THREE.Group();
  upperBody.position.y = 1.02;

  const waistband = new THREE.Mesh(GEO.waistband, shirtDarkMaterial);
  waistband.position.y = 0.045;
  waistband.scale.z = 0.64;
  waistband.castShadow = true;
  upperBody.add(waistband);

  const torsoMaterial = options.team ? kitMaterial(options.team, options.number, options.isGk) : shirtMaterial;
  const torso = new THREE.Mesh(GEO.torso, [torsoMaterial, shirtMaterial, shirtMaterial]);
  torso.position.y = 0.36;
  torso.castShadow = true;
  torso.receiveShadow = true;
  upperBody.add(torso);

  const chest = new THREE.Mesh(GEO.chest, shirtMaterial);
  chest.position.y = 0.59;
  chest.scale.set(0.25, 0.13, 0.16);
  chest.castShadow = true;
  upperBody.add(chest);

  const collar = new THREE.Mesh(GEO.collar, shirtDarkMaterial);
  collar.position.y = 0.692;
  collar.rotation.x = Math.PI / 2;
  collar.scale.set(0.96, 0.72, 1);
  collar.castShadow = true;
  upperBody.add(collar);

  const neck = new THREE.Mesh(GEO.neck, skinMaterial);
  neck.position.y = 0.735;
  neck.castShadow = true;
  upperBody.add(neck);

  const headRig = new THREE.Group();
  headRig.position.y = 0.91;
  upperBody.add(headRig);

  const head = new THREE.Mesh(GEO.head, skinMaterial);
  head.scale.set(0.137, 0.149, 0.135);
  head.castShadow = true;
  head.receiveShadow = true;
  headRig.add(head);

  const earL = new THREE.Mesh(GEO.ear, skinMaterial);
  earL.position.set(-0.136, -0.004, 0);
  earL.scale.set(0.02, 0.038, 0.025);
  earL.castShadow = true;
  headRig.add(earL);

  const earR = earL.clone();
  earR.position.x = 0.136;
  headRig.add(earR);

  const faceMaterial = new THREE.MeshStandardMaterial({
    map: faceTexture(options.skin, options.hairColor, options.seed),
    transparent: true,
    alphaTest: 0.035,
    depthWrite: false,
    roughness: 0.9,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1
  });

  const face = new THREE.Mesh(GEO.face, faceMaterial);
  face.position.set(0, 0.004, 0.1365);
  face.renderOrder = 2;
  headRig.add(face);

  const nose = new THREE.Mesh(GEO.nose, skinMaterial);
  nose.position.set(0, -0.004, 0.149);
  nose.scale.set(0.018, 0.027, 0.022);
  nose.castShadow = true;
  headRig.add(nose);

  const hair = buildHair(options.seed, options.hairColor);
  headRig.add(hair);

  const armL = buildArm(shirt, skin, -1, options.isGk, options.gloveColor);
  const armR = buildArm(shirt, skin, 1, options.isGk, options.gloveColor);
  armL.shoulder.position.set(-0.255, 0.625, 0);
  armR.shoulder.position.set(0.255, 0.625, 0);
  upperBody.add(armL.shoulder, armR.shoulder);

  const shadowCarrier = new THREE.Group();
  const blob = new THREE.Mesh(
    GEO.shadow,
    new THREE.MeshBasicMaterial({
      color: 0x050607,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1
    })
  );
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.012;
  shadowCarrier.add(blob);

  g.add(legL.hip, legR.hip, pelvis, upperBody, shadowCarrier);
  g.scale.setScalar(1.32);

  const phase = options.phase !== undefined
    ? options.phase
    : ((Math.abs(Math.trunc(options.seed)) * 1.7) % (Math.PI * 2));

  g.userData = {
    legL,
    legR,
    armL,
    armR,
    head,
    headRig,
    upperBody,
    torso,
    chest,
    pelvis,
    blob,
    shadowCarrier,
    officialKind: options.officialKind || null,
    phase,
    kick: 0,
    kickLeg: 1
  };

  return g;
}

export function buildFigure(player) {
  const team = player.team === 'LAN' ? TEAM_HOME : TEAM_AWAY;
  const isGk = player.role === 'GK';
  const number = Math.max(0, Math.trunc(Number(player.number) || 0));
  const skin = SKINS[number % SKINS.length];
  const hairColor = HAIR[number % HAIR.length];
  const bootColor = BOOT_COLORS[number % BOOT_COLORS.length];

  const shirtColor = isGk
    ? (player.team === 'LAN' ? 0xffd166 : 0x22252b)
    : team.shirt;
  const shirtDark = isGk
    ? (player.team === 'LAN' ? 0xb98218 : 0x090b0f)
    : (team.shirtDark !== undefined ? team.shirtDark : team.shirt);
  const shortsColor = isGk ? 0x14181f : team.shorts;
  const socksColor = isGk ? (player.team === 'LAN' ? 0xffd166 : 0x22252b) : team.socks;
  const accentColor = isGk
    ? (player.team === 'LAN' ? 0xfff0b0 : 0x69717e)
    : (team.shirtDark !== undefined ? team.shirtDark : team.shirt);
  const gloveColor = player.team === 'LAN' ? 0x44d7b2 : 0xffb52e;

  return buildBody({
    team,
    isGk,
    number,
    seed: number,
    skin,
    hairColor,
    shirtColor,
    shirtDark,
    shortsColor,
    socksColor,
    accentColor,
    bootColor,
    gloveColor,
    officialKind: null
  });
}

export function buildOfficial(kind) {
  const isReferee = kind === 'ref';
  const skin = isReferee ? SKINS[2] : SKINS[0];
  const hairColor = isReferee ? HAIR[1] : HAIR[0];
  const shirtColor = isReferee ? 0x14181f : 0x8a93a6;
  const shirtDark = isReferee ? 0x090b0f : 0x596273;
  const shortsColor = 0x171a20;
  const socksColor = isReferee ? 0x171a20 : 0x737d8c;
  const accentColor = 0xffd166;

  const g = buildBody({
    team: null,
    isGk: false,
    number: 0,
    seed: isReferee ? 91 : 92,
    phase: isReferee ? 0.4 : 2.1,
    skin,
    hairColor,
    shirtColor,
    shirtDark,
    shortsColor,
    socksColor,
    accentColor,
    bootColor: 0x10131a,
    gloveColor: 0xffd166,
    officialKind: kind
  });

  if (isReferee) {
    const badge = new THREE.Mesh(GEO.badge, solidMaterial(0xffd166, 0.62));
    badge.position.set(0.13, 0.55, 0.166);
    badge.castShadow = true;
    g.userData.upperBody.add(badge);
  } else {
    const flag = new THREE.Group();
    const pole = new THREE.Mesh(GEO.flagPole, solidMaterial(0x25282d, 0.5, 0.15));
    pole.rotation.z = Math.PI / 2;
    pole.position.x = 0.06;
    pole.castShadow = true;
    flag.add(pole);

    const clothMaterial = new THREE.MeshStandardMaterial({
      color: 0xffd23f,
      roughness: 0.86,
      side: THREE.DoubleSide
    });
    const cloth = new THREE.Mesh(GEO.flagCloth, clothMaterial);
    cloth.position.set(0.165, 0, 0);
    cloth.castShadow = true;
    flag.add(cloth);

    const check = new THREE.Mesh(
      GEO.flagCheck,
      new THREE.MeshStandardMaterial({
        color: 0x252525,
        roughness: 0.88,
        side: THREE.DoubleSide
      })
    );
    check.position.set(0.165, 0, 0.003);
    flag.add(check);

    g.userData.armR.hand.add(flag);
  }

  return g;
}

function smooth01(value) {
  const t = value < 0 ? 0 : value > 1 ? 1 : value;
  return t * t * (3 - 2 * t);
}

function levelContactShadow(figure, data) {
  figure.quaternion.setFromEuler(figure.rotation);
  data.shadowCarrier.quaternion.copy(figure.quaternion).invert();
}

export function poseFigure(figure, player, time, dt) {
  const data = figure.userData;
  const step = dt > 0 ? dt : 0;
  const vx = player.vx || 0;
  const vy = player.vy || 0;
  const speed = Math.sqrt(vx * vx + vy * vy);
  const runAmount = Math.min(1, speed / 200);

  data.phase = (data.phase + step * (3.2 + runAmount * 9.8)) % (Math.PI * 2);
  const phase = data.phase;
  const sine = Math.sin(phase);
  const cosine = Math.cos(phase);

  figure.rotation.set(0, 0, 0);
  figure.position.y = 0;
  data.upperBody.rotation.set(0, 0, 0);
  data.headRig.rotation.set(0, 0, 0);
  data.pelvis.rotation.set(0, 0, 0);
  data.chest.rotation.set(0, 0, 0);

  data.legL.hip.rotation.set(0, 0, 0);
  data.legR.hip.rotation.set(0, 0, 0);
  data.legL.knee.rotation.set(0, 0, 0);
  data.legR.knee.rotation.set(0, 0, 0);
  data.legL.ankle.rotation.set(0, 0, 0);
  data.legR.ankle.rotation.set(0, 0, 0);
  data.armL.shoulder.rotation.set(0, 0, 0);
  data.armR.shoulder.rotation.set(0, 0, 0);
  data.armL.elbow.rotation.set(0, 0, 0);
  data.armR.elbow.rotation.set(0, 0, 0);

  data.legL.hip.rotation.x = -0.035;
  data.legR.hip.rotation.x = 0.035;
  data.legL.knee.rotation.x = 0.055;
  data.legR.knee.rotation.x = 0.055;
  data.armL.shoulder.rotation.x = 0.035;
  data.armR.shoulder.rotation.x = 0.035;
  data.armL.shoulder.rotation.z = -0.06;
  data.armR.shoulder.rotation.z = 0.06;
  data.armL.elbow.rotation.x = -0.12;
  data.armR.elbow.rotation.x = -0.12;

  if (data.kick > 0) {
    data.kick = Math.max(0, data.kick - step / 0.58);
    const progress = 1 - data.kick;
    let hipAngle = 0;
    let kneeAngle = 0.08;
    let ankleAngle = 0;

    if (progress < 0.32) {
      const t = smooth01(progress / 0.32);
      hipAngle = 0.62 * t;
      kneeAngle = 0.08 + 1.42 * t;
      ankleAngle = -0.28 * t;
    } else if (progress < 0.58) {
      const t = smooth01((progress - 0.32) / 0.26);
      hipAngle = 0.62 - 1.67 * t;
      kneeAngle = 1.5 - 1.42 * t;
      ankleAngle = -0.28 + 0.43 * t;
    } else {
      const t = smooth01((progress - 0.58) / 0.42);
      hipAngle = -1.05 + 0.43 * t;
      kneeAngle = 0.08 + 0.5 * t;
      ankleAngle = 0.15 + 0.12 * t;
    }

    const kickingRight = data.kickLeg > 0;
    const kickingLeg = kickingRight ? data.legR : data.legL;
    const supportLeg = kickingRight ? data.legL : data.legR;
    const swing = Math.sin(Math.PI * Math.min(1, progress / 0.72));

    kickingLeg.hip.rotation.x = hipAngle;
    kickingLeg.knee.rotation.x = kneeAngle;
    kickingLeg.ankle.rotation.x = ankleAngle;
    supportLeg.hip.rotation.x = 0.18 * swing;
    supportLeg.knee.rotation.x = 0.14 * swing;
    supportLeg.ankle.rotation.x = -0.05 * swing;

    data.upperBody.rotation.y = (kickingRight ? -1 : 1) * (0.12 + 0.2 * swing);
    data.upperBody.rotation.x = -0.05 * swing;
    data.pelvis.rotation.y = (kickingRight ? 1 : -1) * 0.08 * swing;
    data.headRig.rotation.y = (kickingRight ? 1 : -1) * 0.09 * swing;
    data.headRig.rotation.x = -0.025 * swing;

    if (kickingRight) {
      data.armL.shoulder.rotation.z = -1.02 * swing;
      data.armR.shoulder.rotation.z = 0.45 * swing;
    } else {
      data.armR.shoulder.rotation.z = 1.02 * swing;
      data.armL.shoulder.rotation.z = -0.45 * swing;
    }
    data.armL.shoulder.rotation.x = -0.22 * swing;
    data.armR.shoulder.rotation.x = 0.18 * swing;
    data.armL.elbow.rotation.x = -0.42 - 0.35 * swing;
    data.armR.elbow.rotation.x = -0.35 - 0.25 * swing;

    figure.rotation.x = -0.07 * swing;
    levelContactShadow(figure, data);
    return;
  }

  if (player.dive) {
    const direction = player.diveDir < 0 ? -1 : 1;
    figure.rotation.z = direction * 1.18;
    figure.rotation.x = -0.12;
    figure.position.y = 0.42;

    data.upperBody.rotation.z = -direction * 0.08;
    data.upperBody.rotation.y = direction * 0.1;
    data.headRig.rotation.z = -direction * 0.12;
    data.headRig.rotation.x = -0.08;

    data.armL.shoulder.rotation.z = -direction * 2.48;
    data.armR.shoulder.rotation.z = direction * 2.48;
    data.armL.shoulder.rotation.x = -0.18;
    data.armR.shoulder.rotation.x = -0.12;
    data.armL.elbow.rotation.x = -0.18;
    data.armR.elbow.rotation.x = -0.12;

    data.legL.hip.rotation.x = -direction * 0.58;
    data.legR.hip.rotation.x = direction * 0.2;
    data.legL.knee.rotation.x = 0.62;
    data.legR.knee.rotation.x = 0.28;
    data.legL.ankle.rotation.x = -0.18;
    data.legR.ankle.rotation.x = 0.12;

    levelContactShadow(figure, data);
    return;
  }

  if (player.celebrate > 0) {
    const beat = Math.sin(time * 7 + data.phase);
    const sway = Math.sin(time * 3.3);
    figure.position.y = Math.abs(beat) * 0.24;
    figure.rotation.y = sway * 0.12;

    data.upperBody.rotation.y = sway * 0.15;
    data.upperBody.rotation.x = -0.035;
    data.pelvis.rotation.y = -sway * 0.08;
    data.headRig.rotation.z = sway * 0.08;
    data.headRig.rotation.x = -0.035;

    data.armL.shoulder.rotation.z = -2.72 + beat * 0.18;
    data.armR.shoulder.rotation.z = 2.72 - beat * 0.18;
    data.armL.shoulder.rotation.x = -0.22;
    data.armR.shoulder.rotation.x = -0.22;
    data.armL.elbow.rotation.x = -0.82 - beat * 0.16;
    data.armR.elbow.rotation.x = -0.82 + beat * 0.16;

    data.legL.hip.rotation.x = 0.14 - beat * 0.1;
    data.legR.hip.rotation.x = -0.14 + beat * 0.1;
    data.legL.knee.rotation.x = 0.22;
    data.legR.knee.rotation.x = 0.22;
    data.legL.ankle.rotation.x = -0.1;
    data.legR.ankle.rotation.x = -0.1;

    levelContactShadow(figure, data);
    return;
  }

  const legSwing = 0.025 + runAmount * 0.84;
  const kneeBend = 0.05 + runAmount * 0.98;
  const armSwing = 0.045 + runAmount * 0.72;

  data.legL.hip.rotation.x = sine * legSwing;
  data.legR.hip.rotation.x = -sine * legSwing;
  data.legL.knee.rotation.x = Math.max(0, -sine) * kneeBend;
  data.legR.knee.rotation.x = Math.max(0, sine) * kneeBend;
  data.legL.ankle.rotation.x = -Math.max(0, -sine) * (0.06 + runAmount * 0.34);
  data.legR.ankle.rotation.x = -Math.max(0, sine) * (0.06 + runAmount * 0.34);

  data.armL.shoulder.rotation.x = -sine * armSwing;
  data.armR.shoulder.rotation.x = sine * armSwing;
  data.armL.elbow.rotation.x = -0.13 - runAmount * 0.66;
  data.armR.elbow.rotation.x = -0.13 - runAmount * 0.66;
  data.armL.shoulder.rotation.z = -0.065 - runAmount * 0.035;
  data.armR.shoulder.rotation.z = 0.065 + runAmount * 0.035;

  data.pelvis.rotation.y = sine * 0.055 * runAmount;
  data.upperBody.rotation.y = -sine * 0.11 * runAmount;
  data.upperBody.rotation.x = runAmount * 0.035;
  data.chest.rotation.y = sine * 0.025 * runAmount;
  data.headRig.rotation.y = sine * 0.035 * runAmount;
  data.headRig.rotation.x = -runAmount * 0.025;

  figure.rotation.x = runAmount * 0.085;
  figure.position.y = Math.max(0, cosine) * 0.045 * runAmount;

  if (player.role === 'GK') {
    data.legL.knee.rotation.x += 0.18;
    data.legR.knee.rotation.x += 0.18;
    data.armL.shoulder.rotation.x -= 0.34;
    data.armR.shoulder.rotation.x -= 0.34;
    data.armL.shoulder.rotation.z = -0.23;
    data.armR.shoulder.rotation.z = 0.23;
    data.armL.elbow.rotation.x -= 0.48;
    data.armR.elbow.rotation.x -= 0.48;
  }

  if (player.hasBall) {
    data.armL.shoulder.rotation.x = -0.38;
    data.armR.shoulder.rotation.x = -0.3;
    data.armL.shoulder.rotation.z = -0.25;
    data.armR.shoulder.rotation.z = 0.25;
    data.armL.elbow.rotation.x = -0.38;
    data.armR.elbow.rotation.x = -0.32;
  }

  if (data.officialKind && data.officialKind !== 'ref') {
    data.armR.shoulder.rotation.x = -0.5;
    data.armR.shoulder.rotation.z = 0.34;
    data.armR.elbow.rotation.x = -0.16;
  }

  levelContactShadow(figure, data);
}

export function triggerKick(figure, leg = 1) {
  figure.userData.kick = 1;
  figure.userData.kickLeg = leg;
}