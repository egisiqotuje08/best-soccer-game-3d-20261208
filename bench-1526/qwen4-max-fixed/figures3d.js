import * as THREE from 'three';
import { TEAM_AWAY, TEAM_HOME } from './config.js';

const TAU = Math.PI * 2;
const SKINS = [0xf2c79b, 0xc98a5e, 0x8a5a3b, 0xf8dcc0, 0xb77954, 0x6e4525];
const HAIR = [0x1c1108, 0x3a2410, 0x0d0d0d, 0x5a3a1a, 0x222222, 0x4a2c14];
const IRIS = [0x493526, 0x354b48, 0x252322, 0x65503a, 0x42566b, 0x35271f];
const BOOTS = [0xff5147, 0xffd166, 0x12c9b8, 0xf8f9fa, 0x10131a];
const resources = new Map();
const playerResources = new Map();
const officialResources = new Map();
let fabricTexture;
let shadowTexture;

// Resources are shared across figures, including repeated builds of the same player.
// Geometry stays small and faceted enough to retain a crisp broadcast silhouette.
function own(map, key, create) {
  let resource = map.get(key);
  if (!resource) { resource = create(); map.set(key, resource); }
  return resource;
}
function geometry(key, create) { return own(resources, `g:${key}`, create); }
function material(color, roughness = 0.8, metalness = 0) {
  return own(resources, `m:${color}:${roughness}:${metalness}`, () =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness }));
}
function canvasTexture(key, width, height, draw, color = true) {
  return own(resources, `t:${key}`, () => {
    const c = document.createElement('canvas');
    c.width = width; c.height = height;
    draw(c.getContext('2d'), width, height);
    const texture = new THREE.CanvasTexture(c);
    if (color) texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  });
}
function hex(value) { return new THREE.Color(value).getHex(); }
function css(value) { return `#${value.toString(16).padStart(6, '0')}`; }
function shade(value, amount) {
  const c = new THREE.Color(value);
  c.lerp(new THREE.Color(amount < 0 ? 0x000000 : 0xffffff), Math.abs(amount));
  return css(c.getHex());
}
function seeded(seed) {
  let state = (seed + 1) >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
function mesh(parent, geo, mat, x = 0, y = 0, z = 0, shadow = true) {
  const object = new THREE.Mesh(geo, mat);
  object.position.set(x, y, z);
  object.castShadow = shadow;
  parent.add(object);
  return object;
}
function ellipsoid(parent, mat, x, y, z, sx, sy, sz, detail = 12) {
  const object = mesh(parent, geometry(`sphere:${detail}`, () =>
    new THREE.SphereGeometry(1, detail, Math.max(6, detail - 4))), mat, x, y, z);
  object.scale.set(sx, sy, sz);
  return object;
}
function box(parent, mat, x, y, z, w, h, d) {
  const object = mesh(parent, geometry('box', () => new THREE.BoxGeometry(1, 1, 1)), mat, x, y, z);
  object.scale.set(w, h, d);
  return object;
}
function tube(parent, points, radius, mat, segments = 12) {
  const key = points.join(',');
  const geo = geometry(`tube:${radius}:${segments}:${key}`, () => {
    const curve = new THREE.CatmullRomCurve3(points.map((_, i) =>
      new THREE.Vector3(points[i * 3], points[i * 3 + 1], points[i * 3 + 2])));
    return new THREE.TubeGeometry(curve, segments, radius, 5, false);
  });
  return mesh(parent, geo, mat);
}
function ringY(radius, thickness = 0.008) {
  const geo = geometry(`ringY:${radius}:${thickness}`, () =>
    new THREE.TorusGeometry(radius, thickness, 5, 20));
  geo.rotateX(Math.PI / 2);
  return geo;
}

// A subtle woven bump map is shared by every kit; folds are modelled into the
// shirt rather than painted as large dark patches over the sponsor or number.
function fabric() {
  if (!fabricTexture) {
    fabricTexture = canvasTexture('fabric', 128, 128, g => {
      g.fillStyle = '#888888'; g.fillRect(0, 0, 128, 128);
      for (let y = 0; y < 128; y += 4) {
        for (let x = 0; x < 128; x += 4) {
          g.fillStyle = ((x + y) % 8) ? '#969696' : '#777777';
          g.fillRect(x, y, 3, 1);
          g.fillStyle = '#808080'; g.fillRect(x + 1, y + 1, 1, 3);
        }
      }
    }, false);
    fabricTexture.wrapS = fabricTexture.wrapT = THREE.RepeatWrapping;
    fabricTexture.repeat.set(5, 4);
  }
  return fabricTexture;
}
function cloth(color, textured = false) {
  return own(resources, `cloth:${color}:${textured}`, () =>
    new THREE.MeshStandardMaterial({
      color, roughness: 0.88, bumpMap: textured ? fabric() : null,
      bumpScale: textured ? 0.0018 : 0
    }));
}

function torsoGeometry(kind) {
  return geometry(`torso:${kind}`, () => {
    // Chest breadth exceeds waist breadth; depth is shallower than shoulder width.
    const levels = kind === 'official'
      ? [[1.075, .182, .111], [1.16, .191, .119], [1.36, .218, .135], [1.59, .247, .139], [1.675, .226, .115]]
      : [[1.075, .174, .108], [1.15, .181, .115], [1.34, .207, .13], [1.585, .242, .139], [1.675, .218, .112]];
    const sides = 20, positions = [], uvs = [], indices = [];
    for (let row = 0; row < levels.length; row++) {
      const [y, width, depth] = levels[row];
      for (let j = 0; j <= sides; j++) {
        const angle = j / sides * TAU;
        const fold = row > 0 && row < 4
          ? Math.sin(angle * 7 + row * 1.8) * .0035 + Math.sin(angle * 11 - row) * .0015 : 0;
        positions.push(Math.sin(angle) * (width + fold), y,
          Math.cos(angle) * (depth + fold));
        uvs.push(j / sides, (y - 1.075) / .6);
        if (row < levels.length - 1 && j < sides) {
          const a = row * (sides + 1) + j, b = a + sides + 1;
          indices.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices); geo.computeVertexNormals();
    return geo;
  });
}

function kitTexture(team, number, isGk, official) {
  return canvasTexture(`kit:${team.key}:${number}:${isGk}:${official}`, 1024, 512, g => {
    const shirt = official ? (official === 'ref' ? '#202730' : '#e4b936')
      : isGk ? (team.key === 'LAN' ? '#e9b735' : '#344951') : team.shirt;
    const trim = official ? '#e4b936' : team.key === 'LAN' ? '#ffd166' : '#ffffff';
    g.fillStyle = shirt; g.fillRect(0, 0, 1024, 512);
    const light = g.createLinearGradient(0, 0, 0, 512);
    light.addColorStop(0, 'rgba(255,255,255,.07)');
    light.addColorStop(.55, 'rgba(255,255,255,0)');
    light.addColorStop(1, 'rgba(0,0,0,.12)');
    g.fillStyle = light; g.fillRect(0, 0, 1024, 512);

    // Fine tonal knit, not noise over the lettering.
    g.fillStyle = 'rgba(255,255,255,.035)';
    for (let x = 0; x < 1024; x += 6) g.fillRect(x, 0, 1, 512);
    g.fillStyle = 'rgba(0,0,0,.025)';
    for (let y = 0; y < 512; y += 6) g.fillRect(0, y, 1024, 1);

    if (!official && !isGk) {
      g.fillStyle = team.shirtDark;
      g.globalAlpha = .22;
      for (let x = 32; x < 1024; x += 128) g.fillRect(x, 0, 22, 512);
      g.globalAlpha = 1;
      g.fillStyle = trim;
      g.beginPath(); g.moveTo(0, 445); g.lineTo(1024, 375);
      g.lineTo(1024, 393); g.lineTo(0, 463); g.closePath(); g.fill();
    }
    if (isGk && !official) {
      g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 2;
      for (let y = 40; y < 512; y += 36) {
        g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y + 40); g.stroke();
      }
    }
    // Restrained seam shading at the sides and under the chest.
    for (const x of [256, 768]) {
      const seam = g.createLinearGradient(x - 16, 0, x + 16, 0);
      seam.addColorStop(0, 'rgba(0,0,0,0)');
      seam.addColorStop(.5, 'rgba(0,0,0,.12)');
      seam.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = seam; g.fillRect(x - 16, 30, 32, 450);
    }
    g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 492, 1024, 20);
    g.fillStyle = trim; g.fillRect(0, 0, 1024, 13);

    const word = team.key === 'LAN' ? 'LANEWARD' : 'PRESSFORD';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (official) {
      g.fillStyle = official === 'ref' ? '#f4f5f3' : '#17212a';
      g.font = '900 54px Arial';
      g.fillText(official === 'ref' ? 'MATCH OFFICIAL' : 'ASSISTANT', 0, 225);
      g.fillText(official === 'ref' ? 'MATCH OFFICIAL' : 'ASSISTANT', 1024, 225);
      g.font = '900 140px Arial'; g.fillText('R', 512, 245);
      g.fillStyle = '#10151b'; g.fillRect(690, 150, 100, 115);
      g.strokeStyle = trim; g.lineWidth = 4; g.strokeRect(694, 154, 92, 107);
      return;
    }

    // Front spans the cylindrical UV seam, so both halves join without clipping.
    g.fillStyle = trim;
    g.font = '900 66px Arial';
    g.fillText(word, 0, 246); g.fillText(word, 1024, 246);
    g.font = '700 20px Arial';
    g.fillText(isGk ? 'GOALKEEPER' : 'FOOTBALL CLUB', 0, 293);
    g.fillText(isGk ? 'GOALKEEPER' : 'FOOTBALL CLUB', 1024, 293);
    g.font = '900 66px Arial';
    g.fillText(String(number), 112, 135); g.fillText(String(number), 912, 135);

    // Small embroidered crest on the opposite chest.
    g.fillStyle = trim;
    g.beginPath(); g.moveTo(810, 105); g.lineTo(850, 105);
    g.lineTo(847, 143); g.lineTo(830, 158); g.lineTo(813, 143);
    g.closePath(); g.fill();
    g.fillStyle = shirt; g.font = '900 27px Arial'; g.fillText(team.key[0], 830, 129);

    // The back occupies half the circumference: a genuinely readable full number.
    g.fillStyle = trim; g.font = '900 38px Arial';
    g.fillText(word, 512, 78);
    g.font = '900 278px Arial';
    g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = 'rgba(0,0,0,.35)';
    g.strokeText(String(number), 512, 266);
    g.fillText(String(number), 512, 266);
    g.font = '700 24px Arial'; g.fillText('FIRST TEAM', 512, 437);
  });
}

function faceTexture(skin, hair, seed) {
  return canvasTexture(`face:${skin}:${hair}:${seed}`, 512, 512, g => {
    const base = css(skin), dark = shade(skin, -.28), light = shade(skin, .16);
    const gradient = g.createRadialGradient(230, 215, 30, 256, 260, 310);
    gradient.addColorStop(0, light); gradient.addColorStop(.58, base);
    gradient.addColorStop(1, dark);
    g.fillStyle = gradient; g.fillRect(0, 0, 512, 512);

    // Cheekbone and orbital shading remain subtle; eyes/brows carry recognition.
    g.fillStyle = 'rgba(92,49,32,.10)';
    g.beginPath(); g.ellipse(139, 291, 52, 34, -.2, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(373, 291, 52, 34, .2, 0, TAU); g.fill();
    g.fillStyle = css(hair);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(512, 0); g.lineTo(512, 105);
    g.quadraticCurveTo(390, 67, 256, 91 + seed % 3 * 8);
    g.quadraticCurveTo(112, 65, 0, 110); g.closePath(); g.fill();

    const eyeY = 223;
    for (const x of [164, 348]) {
      const direction = x < 256 ? 1 : -1;
      g.fillStyle = dark;
      g.beginPath(); g.ellipse(x, eyeY + 3, 48, 23, 0, 0, TAU); g.fill();
      g.fillStyle = '#e8e5dc';
      g.beginPath(); g.moveTo(x - 40, eyeY);
      g.quadraticCurveTo(x, eyeY - 23, x + 40, eyeY);
      g.quadraticCurveTo(x, eyeY + 19, x - 40, eyeY); g.fill();
      g.fillStyle = css(IRIS[seed % IRIS.length]);
      g.beginPath(); g.arc(x + direction * 2, eyeY, 14, 0, TAU); g.fill();
      g.fillStyle = '#111313';
      g.beginPath(); g.arc(x + direction * 2, eyeY, 7, 0, TAU); g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(x - 3, eyeY - 8, 5, 5);
      g.strokeStyle = css(hair); g.lineWidth = 12; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x - 43, 181 + direction * 3);
      g.quadraticCurveTo(x, 165, x + 42, 181 - direction * 3); g.stroke();
      g.strokeStyle = 'rgba(70,38,26,.45)'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(x - 34, eyeY + 29);
      g.quadraticCurveTo(x, eyeY + 37, x + 34, eyeY + 28); g.stroke();
    }
    const nose = g.createLinearGradient(228, 0, 282, 0);
    nose.addColorStop(0, 'rgba(80,40,25,.22)');
    nose.addColorStop(.5, 'rgba(255,245,225,.22)');
    nose.addColorStop(1, 'rgba(80,40,25,.18)');
    g.fillStyle = nose;
    g.beginPath(); g.moveTo(245, 218); g.lineTo(229, 304);
    g.quadraticCurveTo(256, 324, 283, 304); g.lineTo(267, 218); g.fill();
    g.fillStyle = shade(skin, -.43);
    g.beginPath(); g.ellipse(237, 311, 9, 4, -.2, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(275, 311, 9, 4, .2, 0, TAU); g.fill();

    g.fillStyle = shade(skin, -.27);
    g.beginPath(); g.moveTo(202, 365); g.quadraticCurveTo(235, 350, 256, 358);
    g.quadraticCurveTo(278, 350, 310, 365);
    g.quadraticCurveTo(256, 391, 202, 365); g.fill();
    g.strokeStyle = shade(skin, -.52); g.lineWidth = 4;
    g.beginPath(); g.moveTo(204, 366);
    g.quadraticCurveTo(256, 374 + seed % 3 * 3, 308, 366); g.stroke();
    g.strokeStyle = 'rgba(255,232,212,.3)'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(226, 386); g.quadraticCurveTo(256, 393, 286, 386); g.stroke();

    if (seed % 4 === 0 || seed % 7 === 0) {
      const random = seeded(seed);
      g.fillStyle = 'rgba(30,23,18,.16)';
      for (let i = 0; i < 360; i++) {
        const x = 115 + random() * 282, y = 337 + random() * 125;
        if (Math.abs(x - 256) < 65 && y < 400) continue;
        g.fillRect(x, y, 2, 3);
      }
    }
  });
}

function headGeometry() {
  return geometry('athlete-head', () => {
    const geo = new THREE.SphereGeometry(1, 24, 18);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const jaw = y < -.15 ? 1 - (-y - .15) * .24 : 1;
      p.setXYZ(i, p.getX(i) * .112 * jaw, y * .148, p.getZ(i) * .108);
    }
    geo.computeVertexNormals();
    return geo;
  });
}
function hairCap(style) {
  return geometry(`hair-cap:${style}`, () => {
    const extent = style === 0 ? .39 : style === 4 ? .49 : .46;
    const geo = new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI * extent);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const ripple = style === 2 ? 1 + .045 * Math.sin(Math.atan2(x, z) * 10) : 1;
      p.setXYZ(i, x * .116 * ripple, y * .153, z * .112 * ripple);
    }
    geo.computeVertexNormals();
    return geo;
  });
}

function buildHead(parent, skin, hairColor, number, headY) {
  const pivot = new THREE.Group(); pivot.position.y = 1.735; parent.add(pivot);
  const localY = headY - 1.735;
  const skinMat = material(skin, .72);
  mesh(pivot, headGeometry(), skinMat, 0, localY, 0);
  const faceMat = own(resources, `face-mat:${skin}:${hairColor}:${number}`, () =>
    new THREE.MeshStandardMaterial({
      map: faceTexture(skin, hairColor, number), roughness: .78,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1
    }));
  const faceGeo = geometry('face-patch', () => {
    const geo = new THREE.PlaneGeometry(.184, .232, 10, 12);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      const z = .108 * Math.sqrt(Math.max(.05, 1 - (x / .112) ** 2 - (y / .148) ** 2)) + .0018;
      p.setZ(i, z);
    }
    geo.computeVertexNormals();
    return geo;
  });
  mesh(pivot, faceGeo, faceMat, 0, localY, 0, false);

  ellipsoid(pivot, skinMat, -.111, localY - .006, -.003, .018, .032, .018);
  ellipsoid(pivot, skinMat, .111, localY - .006, -.003, .018, .032, .018);
  const earInner = material(shade(skin, -.22), .9);
  ellipsoid(pivot, earInner, -.122, localY - .005, .004, .006, .018, .009, 8);
  ellipsoid(pivot, earInner, .122, localY - .005, .004, .006, .018, .009, 8);
  // A geometric nose bridge supplements the painted nostrils and catches side light.
  ellipsoid(pivot, skinMat, 0, localY - .014, .106, .014, .032, .021, 10);
  ellipsoid(pivot, skinMat, 0, localY - .037, .119, .021, .013, .018, 10);

  const style = number % 6;
  const hairMat = material(hairColor, .94);
  const cap = mesh(pivot, hairCap(style), hairMat, 0, localY + .003, -.004);
  if (style === 1 || style === 3) {
    const quiff = ellipsoid(pivot, hairMat, 0, localY + .133, .035,
      style === 1 ? .095 : .075, .045, .088);
    quiff.rotation.z = style === 1 ? -.16 : .12;
    for (let i = 0; i < 4; i++) {
      tube(pivot, [-.075 + i * .039, localY + .13, .09,
        -.065 + i * .039, localY + .174, .035,
        -.055 + i * .039, localY + .145, -.045],
      .004, material(shade(hairColor, .08), .95), 8);
    }
  } else if (style === 2) {
    const curlGeo = geometry('curl', () => new THREE.IcosahedronGeometry(.024, 1));
    for (let i = 0; i < 17; i++) {
      const a = i * 2.39996, r = .025 + .067 * Math.sqrt(i / 17);
      mesh(pivot, curlGeo, hairMat, Math.cos(a) * r,
        localY + .145 - r * .35, Math.sin(a) * r);
    }
  } else if (style === 4) {
    ellipsoid(pivot, hairMat, 0, localY + .015, -.112, .055, .065, .048);
    mesh(pivot, ringY(.043, .006), material(0x252a2c, .8), 0, localY + .015, -.13)
      .rotation.x = Math.PI / 2;
  } else if (style === 5) {
    // Short swept crop with a visible part rather than another identical skull cap.
    for (let i = 0; i < 5; i++) {
      tube(pivot, [-.085 + i * .032, localY + .095, .083,
        -.07 + i * .032, localY + .151, .015,
        -.045 + i * .032, localY + .13, -.065],
      .007, hairMat, 8);
    }
  }
  return pivot;
}

function joint(parent, y) {
  const pivot = new THREE.Group(); pivot.position.y = y; parent.add(pivot);
  return pivot;
}
function limbSegment(parent, length, topRadius, bottomRadius, mat, depth = 1, muscle = 0) {
  const geo = geometry(`limb:${length}:${topRadius}:${bottomRadius}`, () =>
    new THREE.CylinderGeometry(topRadius, bottomRadius, length, 12, 3));
  const segment = mesh(parent, geo, mat, 0, -length / 2, 0);
  segment.scale.z = depth;
  if (muscle) ellipsoid(parent, mat, 0, -length * .29, -.008,
    topRadius * 1.04, length * .34, topRadius * depth * 1.08);
  return segment;
}

function bootGeometry() {
  return geometry('boot-shell', () => {
    const outline = new THREE.Shape();
    outline.moveTo(-.052, -.095);
    outline.lineTo(.052, -.095); outline.lineTo(.064, .075);
    outline.quadraticCurveTo(.066, .155, .025, .17);
    outline.lineTo(-.032, .17); outline.quadraticCurveTo(-.068, .15, -.064, .08);
    outline.closePath();
    const geo = new THREE.ExtrudeGeometry(outline, {
      depth: .064, bevelEnabled: true, bevelThickness: .012,
      bevelSize: .009, bevelSegments: 2, steps: 1, curveSegments: 5
    });
    geo.rotateX(Math.PI / 2); geo.translate(0, .012, 0);
    return geo;
  });
}
function buildLeg(body, side, skin, sockColor, bootColor, shortsColor, isGk) {
  const hip = joint(body, .955); hip.position.x = side * .108;
  const skinMat = material(skin, .77);
  limbSegment(hip, .435, .087, .064, skinMat, .94, 1);
  // Shorts cover the upper thigh, with separate hems instead of a pelvis box.
  limbSegment(hip, .225, .108, .101, cloth(shortsColor), .99);
  mesh(hip, ringY(.101, .005), cloth(sockColor), 0, -.222, 0).scale.z = .99;
  const knee = joint(hip, -.435);
  ellipsoid(knee, skinMat, 0, -.005, .008, .063, .062, .061);
  limbSegment(knee, .415, .058, .039, skinMat, .96, 1);
  const sockMat = cloth(sockColor);
  limbSegment(knee, .305, .061, .042, sockMat, .98);
  mesh(knee, ringY(.061, .006), sockMat, 0, -.116, 0).scale.z = .98;
  const bandMat = material(isGk ? 0x26323a : 0xf2f3ef, .87);
  for (const y of [-.145, -.17]) {
    mesh(knee, ringY(.057 - (-y - .145) * .045, .004), bandMat, 0, y, 0).scale.z = .98;
  }
  const ankle = joint(knee, -.415);
  const bootMat = material(bootColor, .43, .04);
  mesh(ankle, bootGeometry(), bootMat, 0, -.027, .025);
  const sole = box(ankle, material(0x15191e, .72), 0, -.091, .047, .12, .018, .25);
  sole.rotation.x = -.018;
  const accent = material(bootColor === 0xf8f9fa ? 0x222a32 : 0xf5f3e9, .55);
  for (const s of [-1, 1]) {
    const mark = box(ankle, accent, s * .063, -.025, .045, .004, .016, .087);
    mark.rotation.x = -.38;
  }
  for (let i = 0; i < 3; i++) {
    box(ankle, accent, 0, .012 - i * .004, .025 + i * .023, .045, .005, .005);
  }
  const studGeo = geometry('stud', () => new THREE.CylinderGeometry(.009, .007, .012, 6));
  for (const x of [-.04, .04]) for (const z of [-.055, .13]) {
    mesh(ankle, studGeo, material(0x9da5ad, .4, .45), x, -.104, z);
  }
  return { hip, knee, ankle };
}

function buildArm(body, side, shirtColor, skin, isGk, sleeveTrim) {
  const shoulder = joint(body, 1.625); shoulder.position.x = side * .255;
  const shirtMat = cloth(shirtColor, true);
  ellipsoid(shoulder, shirtMat, 0, -.025, 0, .082, .085, .081);
  limbSegment(shoulder, .175, .079, .069, shirtMat, .98);
  mesh(shoulder, ringY(.069, .006), cloth(sleeveTrim), 0, -.173, 0).scale.z = .98;
  limbSegment(shoulder, .295, .059, .043, material(skin, .77), .94, 1);
  const elbow = joint(shoulder, -.295);
  ellipsoid(elbow, material(skin, .77), 0, 0, 0, .044, .044, .043);
  limbSegment(elbow, .265, .046, .029, material(skin, .77), .92, 1);
  const wrist = joint(elbow, -.265);
  const handMat = material(isGk ? 0xe8ece7 : skin, isGk ? .68 : .78);
  ellipsoid(wrist, handMat, 0, -.045, .006, isGk ? .047 : .034, .057, .025);
  ellipsoid(wrist, handMat, -side * .031, -.035, .017, .016, .034, .019, 8);
  if (isGk) {
    const latex = material(0xf1f2e9, .62);
    ellipsoid(wrist, latex, 0, -.047, .025, .045, .052, .012);
    for (let i = 0; i < 4; i++) {
      ellipsoid(wrist, latex, -.031 + i * .021, -.087, .012, .011, .028, .019, 8);
    }
    mesh(wrist, ringY(.034, .011), material(0x202a31, .7), 0, .004, 0);
    box(wrist, material(0xe9b735, .65), 0, .004, .034, .047, .022, .008);
  } else {
    for (let i = 0; i < 3; i++) {
      const finger = ellipsoid(wrist, material(skin, .78), -.019 + i * .019,
        -.087, .008, .010, .025, .014, 8);
      finger.rotation.x = -.18;
    }
  }
  return { shoulder, elbow, wrist };
}

function addContactShadow(root) {
  if (!shadowTexture) {
    shadowTexture = canvasTexture('contact-shadow', 128, 128, g => {
      const gradient = g.createRadialGradient(64, 64, 8, 64, 64, 62);
      gradient.addColorStop(0, 'rgba(0,0,0,.55)');
      gradient.addColorStop(.45, 'rgba(0,0,0,.3)');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gradient; g.fillRect(0, 0, 128, 128);
    });
  }
  const mat = own(resources, 'shadow-material', () => new THREE.MeshBasicMaterial({
    map: shadowTexture, transparent: true, opacity: .65,
    depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1
  }));
  const shadow = mesh(root, geometry('shadow-plane', () => new THREE.PlaneGeometry(.86, .64)),
    mat, 0, .012, .025, false);
  shadow.rotation.x = -Math.PI / 2;
  shadow.renderOrder = 1;
  return shadow;
}

function assembleFigure(options) {
  const { team, number, isGk, official, skin, hairColor } = options;
  const root = new THREE.Group();
  const shadow = addContactShadow(root);
  const body = new THREE.Group(); root.add(body);
  const shirtColor = official ? (official === 'ref' ? 0x202730 : 0xe4b936)
    : isGk ? (team.key === 'LAN' ? 0xe9b735 : 0x344951) : hex(team.shirt);
  const shortsColor = official ? 0x171d25 : isGk ? 0x1c252c : hex(team.shorts);
  const socksColor = official ? 0x171d25 : isGk ? shirtColor : hex(team.socks);
  const trim = official ? 0xe4b936 : team.key === 'LAN' ? 0xffd166 : 0xffffff;
  const bootColor = official ? 0x10131a : BOOTS[number % BOOTS.length];

  const legL = buildLeg(body, -1, skin, socksColor, bootColor, shortsColor, isGk);
  const legR = buildLeg(body, 1, skin, socksColor, bootColor, shortsColor, isGk);
  const pelvis = ellipsoid(body, cloth(shortsColor), 0, 1.018, 0, .198, .135, .122);
  pelvis.scale.z = .119;
  // Waistband and drawstring sit above the articulated shorts.
  mesh(body, ringY(.178, .008), cloth(shade(shortsColor, -.15)), 0, 1.092, 0).scale.z = .64;
  tube(body, [-.018, 1.085, .119, -.025, 1.052, .126, -.018, 1.033, .125],
    .003, material(0xe4e6df, .9), 6);
  tube(body, [.012, 1.085, .119, .022, 1.057, .126, .017, 1.04, .125],
    .003, material(0xe4e6df, .9), 6);

  const upper = new THREE.Group(); upper.position.y = 1.09; body.add(upper);
  const shirt = new THREE.Group(); shirt.position.y = -1.09; upper.add(shirt);
  const kitMat = own(resources, `kit-mat:${team.key}:${number}:${isGk}:${official}`, () =>
    new THREE.MeshStandardMaterial({
      map: kitTexture(team, number, isGk, official),
      roughness: .86, bumpMap: fabric(), bumpScale: .0015
    }));
  mesh(shirt, torsoGeometry(official ? 'official' : 'player'), kitMat);
  const armL = buildArm(shirt, -1, shirtColor, skin, isGk, trim);
  const armR = buildArm(shirt, 1, shirtColor, skin, isGk, trim);

  mesh(shirt, geometry('neck', () => new THREE.CylinderGeometry(.052, .065, .145, 12)),
    material(skin, .76), 0, 1.724, 0);
  const collar = mesh(shirt, ringY(.068, .012), cloth(trim), 0, 1.681, 0);
  collar.scale.z = .84;
  if (!official) {
    tube(shirt, [-.047, 1.682, .045, 0, 1.642, .094, .047, 1.682, .045],
      .006, cloth(shade(shirtColor, -.25)), 10);
  } else {
    box(shirt, material(0x111820, .85), 0, 1.627, .139, .026, .09, .008);
    if (official === 'ref') {
      box(shirt, material(0x11151b, .65), -.115, 1.51, .137, .088, .105, .014);
      box(shirt, material(0xe4b936, .7), -.115, 1.555, .147, .075, .008, .004);
      // Whistle lanyard and a compact pocket card.
      tube(shirt, [-.045, 1.69, .055, -.085, 1.52, .15, .015, 1.43, .15, .06, 1.68, .055],
        .003, material(0x11151b, .9), 16);
      ellipsoid(shirt, material(0xaeb8bf, .35, .6), .015, 1.425, .153, .018, .011, .01, 8);
    }
  }
  const head = buildHead(shirt, skin, hairColor, number, 1.895);
  root.scale.setScalar(1.32);
  root.userData = {
    legL, legR, armL, armR, head, body, upper, shadow,
    phase: (number * 1.7) % TAU, kick: 0, kickLeg: 1,
    motion: 0, diveAmount: 0, celebrateAmount: 0, idleTime: number * .31,
    isGk, official: !!official
  };
  return root;
}

export function buildFigure(player) {
  const team = player.team === 'LAN' ? TEAM_HOME : TEAM_AWAY;
  const number = player.number;
  const isGk = player.role === 'GK';
  return own(playerResources, `${team.key}:${number}:${isGk}`, () => assembleFigure({
    team, number, isGk, official: null,
    skin: SKINS[number % SKINS.length], hairColor: HAIR[number % HAIR.length]
  }));
}

export function buildOfficial(kind) {
  return own(officialResources, kind, () => assembleFigure({
    team: TEAM_HOME, number: kind === 'ref' ? 1 : 7, isGk: false, official: kind,
    skin: kind === 'ref' ? 0xf2c79b : 0xb77954,
    hairColor: kind === 'ref' ? 0x1c1108 : 0x3a2410
  }));
}

// Animation uses only scalar temporaries and writes existing transforms.
// Positive X rotation swings a hanging limb forward (+Z); knees flex backwards.
export function poseFigure(figure, player, time, dt) {
  const u = figure.userData;
  const step = Math.max(0, Math.min(dt || 0, .05));
  const blend = 1 - Math.exp(-step * 16);
  const speed = Math.hypot(player.vx || 0, player.vy || 0);
  const moving = Math.min(1, speed / 200);
  u.motion += (moving - u.motion) * blend;
  u.idleTime += step;
  u.phase += step * (2.2 + u.motion * 12.8);
  if (u.phase > TAU) u.phase -= TAU;
  const run = u.motion;
  const s = Math.sin(u.phase), c = Math.cos(u.phase);
  const idle = Math.sin(u.idleTime * 2.1);
  const breath = Math.sin(u.idleTime * 2.8);

  u.diveAmount += ((player.dive ? 1 : 0) - u.diveAmount) * (1 - Math.exp(-step * 12));
  u.celebrateAmount += ((player.celebrate > 0 ? 1 : 0) - u.celebrateAmount) * blend;
  const dive = u.diveAmount;
  const celebrate = u.celebrateAmount * (1 - dive);
  if (u.kick > 0) u.kick = Math.max(0, u.kick - step * 2.5);

  // Three distinct shot phases: load behind the ball, extend through contact,
  // then follow through. The timer reaches zero instead of freezing mid-swing.
  let kickHip = 0, kickKnee = 0, kickAnkle = 0, kickLean = 0, kickTwist = 0;
  let supportHip = 0, supportKnee = 0, kickArm = 0;
  if (u.kick > 0) {
    const progress = 1 - u.kick;
    if (progress < .28) {
      const load = Math.sin(progress / .28 * Math.PI / 2);
      kickHip = .68 * load;
      kickKnee = -1.12 * load;
      kickAnkle = -.18 * load;
      kickLean = .1 * load;
      kickTwist = -.2 * load;
      supportKnee = -.22 * load;
      kickArm = -.4 * load;
    } else if (progress < .53) {
      const strike = (progress - .28) / .25;
      const ease = strike * strike * (3 - 2 * strike);
      kickHip = .68 - 1.98 * ease;
      kickKnee = -1.12 + 1.02 * ease;
      kickAnkle = -.18 + .43 * ease;
      kickLean = .1 - .27 * ease;
      kickTwist = -.2 + .43 * ease;
      supportKnee = -.22 + .12 * ease;
      kickArm = -.4 + 1.15 * ease;
    } else {
      const follow = (progress - .53) / .47;
      const recover = 1 - follow * follow * (3 - 2 * follow);
      kickHip = -1.3 * recover - .12 * Math.sin(follow * Math.PI);
      kickKnee = -.1 - .48 * Math.sin(follow * Math.PI);
      kickAnkle = .25 * recover;
      kickLean = -.17 * recover;
      kickTwist = .23 * recover;
      supportHip = -.12 * recover;
      supportKnee = -.1 - .16 * Math.sin(follow * Math.PI);
      kickArm = .75 * recover;
    }
  }
  const kicking = u.kick > 0 ? Math.min(1, u.kick * 8) : 0;
  const free = (1 - kicking) * (1 - dive) * (1 - celebrate);
  const stride = .13 + run * .64;
  const recoveryL = Math.max(0, -Math.sin(u.phase - .65));
  const recoveryR = Math.max(0, -Math.sin(u.phase + Math.PI - .65));
  const kneeFlex = .12 + run * 1.02;
  const armSwing = s * (.08 + run * .62);
  const ready = u.isGk ? 1 - run : 0;
  const bounce = Math.abs(Math.sin(time * 6.5 + u.phase));
  const dir = player.diveDir || 1;

  figure.rotation.set(
    run * .075 * free + kickLean * kicking - dive * .12,
    s * run * .055 * free + kickTwist * kicking,
    dir * dive * 1.24
  );
  // Keep the lowest boot near the pitch during a sideways dive.
  figure.position.y = Math.max(0,
    (.012 + Math.abs(c) * .038 * run) * free +
    Math.sin(Math.min(1, (1 - u.kick) * 2) * Math.PI) * .025 * kicking +
    bounce * .17 * celebrate + dive * .43
  );
  u.body.rotation.y = -s * run * .075 * free;
  u.upper.rotation.y = s * run * .13 * free - kickTwist * .45 * kicking;
  u.upper.rotation.x = breath * .009 * (1 - run) - run * .025 * free;
  u.upper.rotation.z = -s * run * .025 * free - dir * dive * .12;

  // Counter-rotating pelvis/shoulders, recovery-only knee flex and planted feet.
  const leftHip = (s * stride + idle * .012) * free + supportHip * kicking +
    .18 * celebrate + dive * .36;
  const rightHip = (-s * stride - idle * .012) * free + supportHip * kicking -
    .16 * celebrate - dive * .48;
  const leftKnee = (-.035 - recoveryL * kneeFlex) * free + supportKnee * kicking -
    bounce * .38 * celebrate - dive * .48;
  const rightKnee = (-.035 - recoveryR * kneeFlex) * free + supportKnee * kicking -
    bounce * .38 * celebrate - dive * .22;

  u.legL.hip.rotation.set(
    u.kickLeg < 0 ? kickHip * kicking + leftHip : leftHip,
    0, -.025 * (1 - run) - dive * .08
  );
  u.legR.hip.rotation.set(
    u.kickLeg > 0 ? kickHip * kicking + rightHip : rightHip,
    0, .025 * (1 - run) + dive * .08
  );
  u.legL.knee.rotation.x = u.kickLeg < 0 ? kickKnee * kicking + leftKnee : leftKnee;
  u.legR.knee.rotation.x = u.kickLeg > 0 ? kickKnee * kicking + rightKnee : rightKnee;
  u.legL.ankle.rotation.x = (-leftHip - leftKnee) * .62 * free * (1 - run * .4) +
    (u.kickLeg < 0 ? kickAnkle * kicking : -.08 * kicking) - dive * .25;
  u.legR.ankle.rotation.x = (-rightHip - rightKnee) * .62 * free * (1 - run * .4) +
    (u.kickLeg > 0 ? kickAnkle * kicking : -.08 * kicking) - dive * .25;

  const spread = player.hasBall ? .13 : .065;
  const leftArmX = (-armSwing - ready * .32) * free;
  const rightArmX = (armSwing - ready * .32) * free;
  u.armL.shoulder.rotation.set(
    leftArmX + (u.kickLeg > 0 ? kickArm : -kickArm * .45) * kicking - dive * .35,
    0,
    -(spread + ready * .24) * free - .16 * celebrate - dive * 2.55
  );
  u.armR.shoulder.rotation.set(
    rightArmX + (u.kickLeg < 0 ? -kickArm : kickArm * .45) * kicking - dive * .35,
    0,
    (spread + ready * .24) * free + .16 * celebrate + dive * 2.7
  );
  const elbowBase = -.24 - run * .78 - ready * .55;
  u.armL.elbow.rotation.x = elbowBase * free - Math.max(0, -armSwing) * .35 * free -
    .2 * kicking - .35 * celebrate - dive * .12;
  u.armR.elbow.rotation.x = elbowBase * free - Math.max(0, armSwing) * .35 * free -
    .2 * kicking - .35 * celebrate - dive * .08;
  u.armL.elbow.rotation.z = -.035 - celebrate * (.24 + Math.sin(time * 6.5) * .12);
  u.armR.elbow.rotation.z = .035 + celebrate * (.24 + Math.sin(time * 6.5) * .12);
  u.armL.wrist.rotation.x = -.1 - ready * .25 - celebrate * .2;
  u.armR.wrist.rotation.x = -.1 - ready * .25 - celebrate * .2;

  // Stabilize the gaze against torso twist and lean; no per-frame lookAt vectors.
  u.head.rotation.set(
    -figure.rotation.x - u.upper.rotation.x * .7 + dive * .2,
    -figure.rotation.y - u.upper.rotation.y * .8 - u.body.rotation.y,
    -figure.rotation.z * .65 + s * run * .018 * free
  );
  u.shadow.scale.set(1 + dive * .75, 1 - dive * .18, 1);
  u.shadow.position.x = dir * dive * .32;
}

export function triggerKick(figure, leg = 1) {
  figure.userData.kick = 1;
  figure.userData.kickLeg = leg;
}