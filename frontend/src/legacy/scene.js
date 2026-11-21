// Extracted from the mobile prototype (three.js building scene). Needs window.THREE.
/* global THREE */

(function () {
  const PAL = {
    green: [0x4FE57A, 0x06D63E, 0x04A32E],
    white: [0xFFFFFF, 0xF1F0EC, 0xDEDCD5],
    gray:  [0x4B4E4B, 0x343634, 0x232523]
  };
  // The light turns with the scene, so each side keeps its own fixed shade while it rotates.
  // Light comes from the L's inner corner side, so shade and shadows fall diagonally toward the rounded outer corner.
  const LIGHT_BASE = new THREE.Vector3(-0.6, 1, -0.6).normalize();
  const LIGHT = LIGHT_BASE.clone();
  const Y_AXIS = new THREE.Vector3(0, 1, 0);

  // Flat 3-shade shading: each surface takes exactly one palette shade by how it faces a fixed light.
  const VS = [
    'varying vec3 vN;',
    'void main(){',
    '  vec4 p = vec4(position, 1.0);',
    '  vec3 n = normal;',
    '#ifdef USE_INSTANCING',
    '  p = instanceMatrix * p;',
    '  n = mat3(instanceMatrix) * n;',
    '#endif',
    '  vN = normalize(mat3(modelMatrix) * n);',
    '  gl_Position = projectionMatrix * viewMatrix * modelMatrix * p;',
    '}'
  ].join('\n');
  const FS_WALL = 'uniform vec3 c0; uniform vec3 c1; uniform vec3 c2; uniform vec3 L; varying vec3 vN; void main(){ float d = dot(normalize(vN), L); gl_FragColor = vec4(d > 0.62 ? c0 : (d > 0.04 ? c1 : c2), 1.0); }';
  // Window glass: always one shade lighter than the wall it sits in, so it reads on both lit and shaded walls.
  const FS_GLASS = 'uniform vec3 c0; uniform vec3 c1; uniform vec3 c2; uniform vec3 L; varying vec3 vN; void main(){ float d = dot(normalize(vN), L); gl_FragColor = vec4(d > 0.04 ? c0 : c1, 1.0); }';
  function shaded(name, fs) {
    const p = PAL[name];
    return new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color(p[0]) }, c1: { value: new THREE.Color(p[1]) }, c2: { value: new THREE.Color(p[2]) }, L: { value: LIGHT } },
      vertexShader: VS, fragmentShader: fs || FS_WALL
    });
  }
  // Leaves use only the two lighter greens, so round plants never get a dark rim that looks like an outline.
  const FS_LEAF = 'uniform vec3 c0; uniform vec3 c1; uniform vec3 c2; uniform vec3 L; varying vec3 vN; void main(){ float d = dot(normalize(vN), L); gl_FragColor = vec4(d > 0.5 ? c0 : c1, 1.0); }';
  const M = { leaf: shaded('green', FS_LEAF), green: shaded('green'), white: shaded('white'), gray: shaded('gray'), glass: shaded('white', FS_GLASS), plate: shaded('white') };
  const litMat = new THREE.MeshBasicMaterial({ color: PAL.green[0] });
  const roofInset = new THREE.MeshBasicMaterial({ color: PAL.white[1] });
  const shadowMat = new THREE.MeshBasicMaterial({ color: PAL.gray[2], transparent: true, opacity: 0.12, depthWrite: false });
  const plateShadowMat = new THREE.MeshBasicMaterial({ color: PAL.green[2], transparent: true, opacity: 0.45, depthWrite: false });
  // Soft halo around a lit window: even in the middle, fading only at the edges (no bright dot).
  const glowTex = (function () {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 256, 128);   // opaque: the canvas only holds strength, the color comes from the material
    g.fillStyle = 'rgba(255,255,255,0.03)';
    for (let k = 0; k < 14; k++) {
      const i = 4 + k * 2.6, r = Math.max(2, 24 - k * 1.4);
      const x = i, y = i * 0.75, w = 256 - 2 * i, h = 128 - 2 * i * 0.75;
      g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
      g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h);
      g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); g.fill();
    }
    const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; return t;
  })();
  const glowMat = new THREE.MeshBasicMaterial({ color: PAL.green[0], alphaMap: glowTex, transparent: true, depthWrite: false });
  // Even green light over the whole glass of a lit window
  // Solid (not see-through) so the pieces of a long window never overlap into stripes. Same color as the old 32% green over the glass.
  const TINT_DAY = 0xC7F7D4, TINT_NIGHT = 0x3A965A;
  const tintMat = new THREE.MeshBasicMaterial({ color: TINT_DAY, side: THREE.DoubleSide });

  // Shape helpers. Shapes are drawn in (x, -z) and laid flat, so world z = -shape y.
  function rrShape(w, d, r) {
    const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
    s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  }
  // The corner building: front arm along the street, right arm going back, big rounded corner at front right.
  const R = 14, CX = 11, CZ = 16;
  function lShape(o) {
    const s = new THREE.Shape();
    s.moveTo(-25 - o, -6 + o);
    s.lineTo(-25 - o, -30 - o);
    s.lineTo(CX, -30 - o);
    s.absarc(CX, -CZ, R + o, -Math.PI / 2, 0, false);
    s.lineTo(25 + o, 30 + o);
    s.lineTo(1 - o, 30 + o);
    s.lineTo(1 - o, -6 + o);
    s.closePath();
    return s;
  }
  function sector(r0, r1) {
    const s = new THREE.Shape();
    s.absarc(CX, -CZ, r1, -Math.PI / 2, 0, false);
    s.absarc(CX, -CZ, r0, 0, -Math.PI / 2, true);
    s.closePath();
    return s;
  }
  function extrude(shape, h, mat, y) {
    const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 18 });
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, mat);
    m.position.y = y;
    return m;
  }
  function flatShape(shape, mat, y) {
    const g = new THREE.ShapeGeometry(shape, 18);
    g.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, mat);
    m.position.y = y;
    return m;
  }
  function box(w, h, d, mat, x, y, z) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; }

  // Sample an outline every ~1 unit, with tangent, outward normal and "near a sharp corner" flag.
  function inPoly(pts, x, z) {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i], b = pts[j];
      if ((a.y > z) !== (b.y > z) && x < (b.x - a.x) * (z - a.y) / (b.y - a.y) + a.x) c = !c;
    }
    return c;
  }
  function samples(o) {
    const sh = lShape(o);
    const N = Math.round(sh.getLength());
    const pts = sh.getSpacedPoints(N).slice(0, N).map((p) => new THREE.Vector2(p.x, -p.y));
    const out = pts.map((p, i) => {
      const a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N];
      const t = new THREE.Vector2(b.x - a.x, b.y - a.y).normalize();
      let n = new THREE.Vector2(-t.y, t.x);
      if (inPoly(pts, p.x + n.x * 0.6, p.y + n.y * 0.6)) n.negate();
      return { p, t, n, blocked: false };
    });
    for (let i = 0; i < N; i++) {
      const a = pts[(i - 2 + N) % N], b = pts[i], c = pts[(i + 2) % N];
      const d1 = new THREE.Vector2(b.x - a.x, b.y - a.y).normalize(), d2 = new THREE.Vector2(c.x - b.x, c.y - b.y).normalize();
      if (d1.dot(d2) < Math.cos(35 * Math.PI / 180)) for (let k = -3; k <= 3; k++) out[(i + k + N) % N].blocked = true;
    }
    return out;
  }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  // Irregular window runs along an outline, so floors never line up into a grid.
  function windowRuns(S, rand, minW, maxW, minG, maxG, skip) {
    const N = S.length, res = [];
    let s = Math.floor(rand() * 4);
    while (s < N) {
      s += Math.floor(minG + rand() * (maxG - minG));
      const w = Math.floor(minW + rand() * (maxW - minW));
      const run = [];
      for (let k = 0; k <= w && s < N; k++, s++) {
        if (S[s].blocked || (skip && skip(S[s]))) { if (run.length) break; continue; }
        run.push(s);
      }
      if (run.length >= 3) res.push(run);
    }
    return res;
  }

  // Scene, camera, renderer
  const host = document.getElementById('scene');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, -500, 500);
  const world = new THREE.Group();
  scene.add(world);

  const TOP = 2, PLATE = 88, HALF = PLATE / 2;
  // Square white ground plate
  world.add(extrude(rrShape(PLATE, PLATE, 8), 2, M.plate, 0));
  const ps = flatShape(rrShape(PLATE, PLATE, 8), plateShadowMat, -0.05);
  ps.position.x = 3; ps.position.z = 3;
  world.add(ps);

  function roundShadow(r, x, z) {
    const m = flatShape(new THREE.Shape().absarc(0, 0, r, 0, Math.PI * 2, false), shadowMat, TOP + 0.03);
    m.position.x = x + 0.6; m.position.z = z + 0.6; world.add(m);
  }
  function place3(o, x, y, z) { o.position.set(x, y, z); return o; }
  function blob(r, mat, x, y, z, sy) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat);
    b.scale.set(1, sy || 1, 1); b.position.set(x, y, z); world.add(b); return b;
  }
  // Tree in the back yard of the L: square tree pit, tapered trunk with two branches, a cluster crown
  const TX = -12, TZ = -16;
  roundShadow(6, TX, TZ);
  [[0, -3.5, 7.4, 0.8], [0, 3.5, 7.4, 0.8], [-3.5, 0, 0.8, 6], [3.5, 0, 0.8, 6]].forEach(([dx, dz, w, d]) => world.add(box(w, 0.6, d, M.white, TX + dx, TOP + 0.3, TZ + dz)));
  world.add(place3(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.95, 9, 9), M.gray), TX, TOP + 4.5, TZ));
  [[-1, 0.7], [1, -0.6]].forEach(([side, tw]) => {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 4, 7), M.gray);
    br.position.set(TX + side * 1.3, TOP + 7.2, TZ + tw);
    br.rotation.z = -side * 0.75;
    world.add(br);
  });
  [[0, 13.2, 0, 4.6], [-3.4, 11.4, 1.2, 3.3], [3.3, 11.8, -0.9, 3.5], [0.7, 16.2, 0.4, 3.1], [-1.5, 12.2, -3, 3.1], [1.8, 11, 3, 2.7]].forEach(([dx, y, dz, r]) => blob(r, M.leaf, TX + dx, TOP + y, TZ + dz, 1.05));
  // Bush at the front left: a few leafy blobs with tiny white flowers
  const BX = -38, BZ = 24;
  roundShadow(5.2, BX, BZ);
  const bushBlobs = [[0, 2.7, 0, 3.0], [-2.7, 2.0, 1.4, 2.3], [2.5, 2.0, -1.2, 2.4], [-0.6, 1.8, 2.8, 2.0], [1.3, 4.1, 0.5, 1.9], [-1.8, 3.4, -1.6, 1.8]];
  bushBlobs.forEach(([dx, y, dz, r]) => blob(r, M.leaf, BX + dx, TOP + y, BZ + dz, 0.9));
  const fr = rng(31);
  for (let i = 0; i < 11; i++) {
    const [dx, y, dz, r] = bushBlobs[i % bushBlobs.length];
    const a = fr() * Math.PI * 2, up = 0.35 + fr() * 0.55;
    const k = Math.sqrt(1 - up * up);
    blob(0.42, M.white, BX + dx + Math.cos(a) * k * r, TOP + y + up * r * 0.9, BZ + dz + Math.sin(a) * k * r);
  }
  // Streetlight at the front, by the rounded corner
  // Streetlight at the front left by the bush, its lamp reaching in toward the front of the building
  const LX = -39, LZ = 33.5;
  roundShadow(1.1, LX, LZ);
  world.add(box(1.2, 20, 1.2, M.gray, LX, TOP + 10, LZ));
  world.add(box(6, 1, 1, M.gray, LX + 2.6, TOP + 19.5, LZ));
  const lampHead = box(3, 1.3, 3, M.white, LX + 5, TOP + 18.4, LZ);
  world.add(lampHead);
  // Night only: the lamp glows yellow-orange, with a soft halo and a warm pool of light on the ground.
  // Soft glows are stored as a gray strength map on an opaque canvas, and colored by the material.
  // (A see-through canvas loses color precision in its faint pixels, which showed up as colored specks.)
  // Pixels are calculated one by one (no browser gradient): Safari adds random dither dots to gradients, which showed as green specks.
  function radialTex(stops) {
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N;
    const g = c.getContext('2d'), img = g.createImageData(N, N);
    const at = (d) => { for (let i = 1; i < stops.length; i++) { const [o0, a0] = stops[i - 1], [o1, a1] = stops[i]; if (d <= o1) { const t = (d - o0) / (o1 - o0); return a0 + (a1 - a0) * t * t * (3 - 2 * t); } } return 0; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const d = Math.min(1, Math.hypot(x + 0.5 - N / 2, y + 0.5 - N / 2) / (N / 2)), v = Math.round(at(d) * 255), k = (y * N + x) * 4;
      img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; return t;
  }
  const LAMP = 0xFFB52E;
  const lampLitMat = new THREE.MeshBasicMaterial({ color: LAMP });
  const lampHalo = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xFFB446, alphaMap: radialTex([[0, 0.85], [0.25, 0.45], [1, 0]]), transparent: true, depthWrite: false }));
  lampHalo.scale.set(4, 4, 1); lampHalo.position.set(LX + 5, TOP + 17.5, LZ);
  // At night the lamp head is dark on top and sides; only its underside glows
  const lampBulb = box(2.7, 0.12, 2.7, lampLitMat, LX + 5, TOP + 18.4 - 0.7, LZ);
  lampBulb.visible = false; world.add(lampBulb);   // only a small glow on the bulb, nothing up into the sky
  // A cone of light from the lamp down to the street: strongest under the lamp, fading toward the ground
  const coneTex = (function () {
    const c = document.createElement('canvas'); c.width = 4; c.height = 128;
    const g = c.getContext('2d'), img = g.createImageData(4, 128);
    for (let y = 0; y < 128; y++) { const t = y / 127, v = Math.round(t < 0.6 ? 107 + (41 - 107) * t / 0.6 : 41 + (10 - 41) * (t - 0.6) / 0.4); for (let x = 0; x < 4; x++) { const k = (y * 4 + x) * 4; img.data[k] = img.data[k + 1] = img.data[k + 2] = v; img.data[k + 3] = 255; } }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; t.flipY = true; return t;
  })();
  const CONE_H = 17.4;
  const lampCone = new THREE.Mesh(new THREE.ConeGeometry(7.5, CONE_H, 28, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xFFB446, alphaMap: coneTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  lampCone.position.set(LX + 5, TOP + CONE_H / 2, LZ);
  lampCone.visible = false; world.add(lampCone);
  const lampPool = flatShape(new THREE.Shape().absarc(0, 0, 1, 0, Math.PI * 2, false),
    new THREE.MeshBasicMaterial({ color: 0xFFB52E, alphaMap: radialTex([[0, 0.7], [0.5, 0.32], [1, 0]]), transparent: true, depthWrite: false }), TOP + 0.06);
  lampPool.scale.set(9, 1, 9); lampPool.position.x = LX + 5; lampPool.position.z = LZ;
  // map the radial texture onto the unit circle (ShapeGeometry UVs are in shape units, -1..1)
  (function () { const uv = lampPool.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.5 + 0.5, uv.getY(i) * 0.5 + 0.5); uv.needsUpdate = true; })();
  lampHalo.visible = lampPool.visible = false;
  world.add(lampHalo); world.add(lampPool);
  // Bench against the back wall of the building, facing out to the back sidewalk
  const BNX = 13, BNZ = -33.2;
  const bsh = flatShape(rrShape(9, 4, 0.8), shadowMat, TOP + 0.03);
  bsh.position.x = BNX + 0.6; bsh.position.z = BNZ + 0.4; world.add(bsh);
  world.add(box(8, 0.5, 2.6, M.white, BNX, TOP + 2.1, BNZ));
  world.add(box(8, 2.4, 0.5, M.white, BNX, TOP + 3.6, BNZ + 1.3));
  [[-3.4, 1.1], [3.4, 1.1], [-3.4, -1.1], [3.4, -1.1]].forEach(([dx, dz]) => world.add(box(0.5, 1.9, 0.5, M.gray, BNX + dx, TOP + 0.95, BNZ + dz)));

  // The building
  const G = 11;            // ground floor height
  const FLOOR = 10;
  let building = null, runs = [], paneUnlit = null, paneLit = null, tintMesh = null, doorGlow = null, nightPick = Math.random;
  let night = false;
  // A small white pot with a leafy plant; the seed picks one of three plant shapes.
  let potPick = Math.random;
  function pot(x, y, z, seed) {
    if (potPick() > 0.4) return; // only some balcony spots get a plant
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.62, 1.4, 12), M.white);
    p.position.set(x, y + 0.7, z);
    building.add(p);
    const kind = Math.abs(Math.round(seed)) % 3;
    const leaf = (r, dx, dy, dz, sy) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), M.leaf);
      b.scale.set(1, sy || 1, 1); b.position.set(x + dx, y + 1.4 + dy, z + dz); building.add(b);
    };
    if (kind === 0) { leaf(1.15, 0, 0.9, 0); leaf(0.7, 0.6, 1.7, 0.2); }
    else if (kind === 1) { leaf(0.75, 0, 0.8, 0, 1.2); leaf(0.6, 0, 1.9, 0, 1.3); leaf(0.42, 0, 2.8, 0, 1.3); }
    else { leaf(0.75, -0.6, 0.6, 0); leaf(0.75, 0.6, 0.6, 0.2); leaf(0.65, 0, 1.2, -0.4); }
  }
  const DOOR = { x: -12, z: 27 };
  const nearDoor = (s) => Math.abs(s.p.x - DOOR.x) < 4.5 && s.p.y > 20;

  function paneMatrix(S, i, j, yc, h, off) {
    off = off === undefined ? 0.12 : off;
    const a = S[i], b = S[j];
    const mx = (a.p.x + b.p.x) / 2, mz = (a.p.y + b.p.y) / 2;
    const len = Math.hypot(b.p.x - a.p.x, b.p.y - a.p.y) + 0.08;
    const nx = (a.n.x + b.n.x) / 2, nz = (a.n.y + b.n.y) / 2;
    const tx = b.p.x - a.p.x, tz = b.p.y - a.p.y;
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(-tz, tx));
    return new THREE.Matrix4().compose(new THREE.Vector3(mx + nx * off, yc, mz + nz * off), q, new THREE.Vector3(len, h, 1));
  }
  // A window run: glass segments, an even green tint over each segment, and a soft halo on straight walls.
  function makeRun(S, run, yc, h, lit, upper) {
    const mats = [], tints = [];
    for (let k = 0; k < run.length - 1; k++) {
      mats.push(paneMatrix(S, run[k], run[k + 1], yc, h));
      tints.push(paneMatrix(S, run[k], run[k + 1], yc, h + 0.2, 0.34));
    }
    const first = S[run[0]].t, lastT = S[run[run.length - 1]].t;
    let glow = null;
    if (first.dot(lastT) > 0.995) {
      // straight window: one single piece of light, so there are no joins that could show as stripes
      tints.length = 0; tints.push(paneMatrix(S, run[0], run[run.length - 1], yc, h + 0.2, 0.34));
      const a = S[run[0]].p, b = S[run[run.length - 1]].p, m = S[run[Math.floor(run.length / 2)]];
      glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMat);
      glow.scale.set(Math.hypot(b.x - a.x, b.y - a.y) + 4, h + 4, 1);
      glow.position.set((a.x + b.x) / 2 + m.n.x * 0.3, yc, (a.y + b.y) / 2 + m.n.y * 0.3);
      glow.rotation.y = Math.atan2(m.n.x, m.n.y);
      building.add(glow);
    }
    // At night: the ground floor is dark, and only about half of the lit upper windows stay on.
    const r = { mats, tints, lit, glow, upper, nightLit: upper && lit && nightPick() < 0.55 };
    runs.push(r);
    return r;
  }
  function refreshPanes() {
    let u = 0, l = 0, t = 0;
    runs.forEach((r) => {
      const on = night ? r.nightLit : r.lit;
      r.mats.forEach((mx) => { if (on) paneLit.setMatrixAt(l++, mx); else paneUnlit.setMatrixAt(u++, mx); });
      if (on) r.tints.forEach((mx) => tintMesh.setMatrixAt(t++, mx));
      if (r.glow) r.glow.visible = on;
    });
    paneUnlit.count = u; paneLit.count = l; tintMesh.count = t;
    paneUnlit.instanceMatrix.needsUpdate = true; paneLit.instanceMatrix.needsUpdate = true; tintMesh.instanceMatrix.needsUpdate = true;
  }

  function buildBuilding(n) {
    if (building) {
      world.remove(building);
      building.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    }
    building = new THREE.Group();
    runs = [];
    const rand = rng(7 + n);
    potPick = rng(41 + n);
    nightPick = rng(97 + n);

    // contact shadow
    const sh = flatShape(lShape(1.8), shadowMat, TOP + 0.04);
    sh.position.x = 2.5; sh.position.z = 2.5;
    building.add(sh);

    // Ground floor: recessed shop front, thin columns, a canopy, and the entrance
    building.add(extrude(lShape(-3), G, M.white, TOP));
    const S0 = samples(-3);
    windowRuns(S0, rand, 7, 13, 2, 4, nearDoor).forEach((run) => makeRun(S0, run, TOP + 4.6, 7, rand() < 0.45, false));
    const SC = samples(-0.9);
    for (let i = 0; i < SC.length; i += 9) {
      const s = SC[i];
      if (s.blocked || nearDoor(s)) continue;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, G, 10), M.white);
      col.position.set(s.p.x, TOP + G / 2, s.p.y);
      building.add(col);
    }
    building.add(extrude(lShape(0.7), 1, M.white, TOP + G));
    // entrance: lit door, small canopy, step
    building.add(box(4.6, 8.4, 0.3, M.glass, DOOR.x, TOP + 4.2, DOOR.z + 0.15));
    const dg = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMat);
    dg.scale.set(11, 13, 1); dg.position.set(DOOR.x, TOP + 4.6, DOOR.z + 0.4);
    dg.visible = !night; doorGlow = dg;
    building.add(dg);
    building.add(box(7, 0.6, 4.2, M.white, DOOR.x, TOP + 9.2, DOOR.z + 2.1));
    building.add(box(7, 0.5, 2.4, M.white, DOOR.x, TOP + 0.25, DOOR.z + 1.2));

    // Upper floors
    const SU = samples(-1.2);
    const base = TOP + G + 1;
    for (let i = 0; i < n; i++) {
      const yb = base + i * FLOOR;
      building.add(extrude(lShape(-1.2), FLOOR, M.white, yb));
      if (i < n - 1) building.add(extrude(lShape(0.4), 0.8, M.white, yb + FLOOR - 0.4));
      // curved corner balcony
      building.add(extrude(sector(R - 1.6, R + 3.4), 0.9, M.white, yb - 0.45));
      building.add(extrude(sector(R + 3, R + 3.4), 3, M.white, yb + 0.45));
      // small straight balconies, stacked like Tel Aviv
      building.add(box(3, 0.9, 8, M.white, 25 - 1.2 + 1.5, yb, -14));
      building.add(box(0.4, 3, 8, M.white, 25 - 1.2 + 2.8, yb + 1.95, -14));
      building.add(box(7, 0.9, 3, M.white, -14, yb, 30 - 1.2 + 1.5));
      building.add(box(7, 3, 0.4, M.white, -14, yb + 1.95, 30 - 1.2 + 2.8));
      // windows
      windowRuns(SU, rand, 4, 10, 3, 7).forEach((run) => makeRun(SU, run, yb + 4.6, 4.8, rand() < 0.2, true));
      // potted plants on this floor's balconies
      [-75, -45, -15].forEach((deg) => {
        const a = deg * Math.PI / 180, rr0 = R + 1.7;
        pot(CX + rr0 * Math.cos(a), yb + 0.45, CZ - rr0 * Math.sin(a), i * 3 + deg);
      });
      pot(25 - 1.2 + 1.6, yb + 0.45, -16.6, i + 11);
      pot(25 - 1.2 + 1.6, yb + 0.45, -11.4, i + 17);
      pot(-16.4, yb + 0.45, 30 - 1.2 + 1.6, i + 23);
      pot(-11.6, yb + 0.45, 30 - 1.2 + 1.6, i + 29);
    }
    // Roof: slab, inset, small stair room
    const yT = base + n * FLOOR;
    building.add(extrude(lShape(0.5), 1.2, M.white, yT - 0.2));
    building.add(flatShape(lShape(-2.2), roofInset, yT + 1.05));
    building.add(box(9, 4, 7, M.white, -13, yT + 3, 14));

    // Glass panes as two instanced meshes (unlit glass, lit green)
    const total = runs.reduce((a, r) => a + r.mats.length, 0);
    const paneGeo = new THREE.BoxGeometry(1, 1, 0.3);
    paneUnlit = new THREE.InstancedMesh(paneGeo, M.glass, total);
    paneLit = new THREE.InstancedMesh(paneGeo, M.glass, total);
    tintMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), tintMat, total);
    paneUnlit.frustumCulled = false; paneLit.frustumCulled = false; tintMesh.frustumCulled = false;
    building.add(paneUnlit); building.add(paneLit); building.add(tintMesh);
    // Night keeps at least one lit window upstairs, so the building never looks empty.
    if (!runs.some((r) => r.nightLit)) { const f = runs.find((r) => r.upper && r.lit) || runs.find((r) => r.upper); if (f) f.nightLit = true; }
    refreshPanes();

    world.add(building);
    frame(n);
  }

  // Two puffy white clouds above the building. They belong to the scene, so they turn with it, and bob gently.
  function makeCloud(k) {
    const g = new THREE.Group();
    [[0, 0, 0, 3.2], [3.4, -0.6, 0.3, 2.4], [-3.2, -0.7, -0.2, 2.3], [1.2, 1.7, -0.4, 2.1]].forEach(([x, y, z, r]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), M.white);
      m.position.set(x, y, z); m.scale.set(1, 0.8, 1);
      g.add(m);
    });
    g.scale.setScalar(k);
    world.add(g);
    return g;
  }
  const clouds = [
    { g: makeCloud(1.85), x: -18, z: -14, yo: 0, ph: 0 },
    { g: makeCloud(1.4), x: 20, z: 11, yo: -5, ph: 2 }
  ];
  // Clouds drift slowly back and forth over the building (inside the turning scene), bobbing a little.
  let cloudTime = 0;
  function updateClouds(dt) {
    cloudTime += dt;
    const base = TOP + G + 1 + floors * FLOOR + 10;
    // the moon is part of the turning scene, like the clouds: a fixed spot high above the plate that spins with the building (with a tiny bob)
    moon.position.set(-30, base + 26 + Math.sin(cloudTime / 1.7) * 0.6, -22);
    moonGlow.position.copy(moon.position);
    clouds.forEach((c) => c.g.position.set(
      c.x + Math.sin(cloudTime / 9 + c.ph) * 14,
      base + c.yo + Math.sin(cloudTime / 1.7 + c.ph) * 0.6,
      c.z + Math.cos(cloudTime / 13 + c.ph) * 6
    ));
  }

  // Tiny pictogram people: flat sprites that always face the viewer
  function rr(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); g.fill();
  }
  function figureTexture(withPet, light) {
    const c = document.createElement('canvas');
    c.width = withPet ? 112 : 48; c.height = 96;
    const g = c.getContext('2d');
    const FILL = light ? '#E4E2DB' : '#232523', LEASH = light ? '#B9B7B0' : '#4B4E4B';
    g.fillStyle = FILL;
    g.beginPath(); g.arc(24, 13, 11.5, 0, Math.PI * 2); g.fill();
    rr(g, 6, 28, 36, 30, 10);
    rr(g, 10.5, 52, 11, 44, 5.5);
    rr(g, 26.5, 52, 11, 44, 5.5);
    if (withPet) {
      g.strokeStyle = LEASH; g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(41, 46); g.quadraticCurveTo(70, 70, 96, 62); g.stroke();
      rr(g, 66, 68, 34, 13, 6.5);
      g.beginPath(); g.arc(101, 64, 8, 0, Math.PI * 2); g.fill();
      rr(g, 69, 76, 5, 20, 2.5); rr(g, 91, 76, 5, 20, 2.5);
      g.lineWidth = 3; g.strokeStyle = FILL;
      g.beginPath(); g.moveTo(67, 72); g.lineTo(60, 63); g.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearFilter;
    return { tex, aspect: c.width / c.height, feetX: 24 / c.width };
  }
  const texPerson = figureTexture(false), texPet = figureTexture(true), texPersonL = figureTexture(false, true), texPetL = figureTexture(true, true);
  const E = HALF - 1.5;
  const walkers = [
    { a: [-E, 39.6], b: [E, 39.6], speed: 5.0, t: 0.1, pet: false, s: 1 },
    { a: [E, 36], b: [-E, 36], speed: 3.6, t: 0.55, pet: true, s: 1 },
    { a: [-31, E], b: [-31, -E], speed: 4.6, t: 0.3, pet: false, s: 1 },
    { a: [39, -E], b: [39, E], speed: 5.6, t: 0.75, pet: false, s: 0.78 },
    { a: [-E, -38], b: [E, -38], speed: 4.0, t: 0.45, pet: false, s: 1 },
    { a: [DOOR.x, DOOR.z + 1.5], b: [DOOR.x - 4, E], speed: 2.4, t: 0.0, pet: false, s: 1 }
  ].map((w) => {
    const T = w.pet ? texPet : texPerson;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: T.tex, transparent: true, depthWrite: false }));
    const h = 4.6 * w.s;
    sp.scale.set(h * T.aspect, h, 1);
    sp.center.set(T.feetX, 0);
    world.add(sp);
    w.sp = sp;
    w.len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]);
    return w;
  });
  function updateWalkers(dt) {
    walkers.forEach((w) => {
      w.t = (w.t + dt * w.speed / w.len) % 1;
      const x = w.a[0] + (w.b[0] - w.a[0]) * w.t, z = w.a[1] + (w.b[1] - w.a[1]) * w.t;
      w.sp.position.set(x, TOP + Math.abs(Math.sin(w.t * w.len * 0.9)) * 0.25, z);
      w.sp.material.opacity = Math.min(1, Math.min(w.t, 1 - w.t) / 0.08);
    });
  }

  // Camera: fixed flat (orthographic) view from 30 degrees up. Only the world turns.
  const EL = Math.PI / 6;
  let floors = 3;
  function frame(n) {
    const w = host.clientWidth || 358, h = host.clientHeight || 394;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    const Htot = G + 1 + n * FLOOR + 1.2 + 5;
    const vmin = -34, vmax = Math.cos(EL) * (Htot + TOP) + 31 + (night ? 16 : 0);   // night: room for the moon
    const vs = Math.max(130 / aspect, vmax - vmin + 10);
    camera.left = -vs * aspect / 2; camera.right = vs * aspect / 2;
    camera.top = vs / 2; camera.bottom = -vs / 2;
    const target = new THREE.Vector3(0, ((vmin + vmax) / 2) / Math.cos(EL), 0);
    camera.position.set(0, target.y + Math.sin(EL) * 200, Math.cos(EL) * 200);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    if (typeof placeMoon === 'function') placeMoon();
  }

  // Controls
  let period = 60;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let paused = reduce;
  world.rotation.y = 0.55;
  const playBtn = document.getElementById('play');
  const syncPlay = () => { playBtn.textContent = paused ? 'Play' : 'Pause'; };
  syncPlay();
  playBtn.addEventListener('click', () => { paused = !paused; syncPlay(); });
  document.querySelectorAll('[data-sec]').forEach((b) => b.addEventListener('click', () => {
    period = Number(b.dataset.sec);
    document.querySelectorAll('[data-sec]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  }));
  const out = document.getElementById('floorsOut');
  const setFloors = (n) => { floors = Math.max(1, Math.min(8, n)); out.textContent = floors; buildBuilding(floors); };
  window.__setFloors = setFloors;

  // Tap the building (or its plate) to open the building info sheet. Empty sky around it does nothing.
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function onBuilding(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.intersectObject(world, true).some((hit) => hit.object.isMesh);
  }
  renderer.domElement.addEventListener('click', (e) => { if (onBuilding(e) && window.openBuildingInfo) window.openBuildingInfo(); });
  renderer.domElement.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') host.classList.toggle('can-tap', onBuilding(e)); });
  host.setAttribute('role', 'button'); host.tabIndex = 0;
  host.setAttribute('aria-label', 'Herzl 12, a white corner building. Open building info');
  host.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && window.openBuildingInfo) { e.preventDefault(); window.openBuildingInfo(); } });

  // Night: a bright moon high above the building. It belongs to the scene, so it spins with it like the clouds do by day.
  function moonTex() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#F7F4E6'; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#E7E2CF';
    [[44, 48, 13], [80, 76, 9], [70, 40, 6], [46, 86, 7]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); });
    const t = new THREE.CanvasTexture(c); t.minFilter = THREE.LinearFilter; return t;
  }
  const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: moonTex(), transparent: true }));
  const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({ color: 0xF7F4E6, alphaMap: radialTex([[0, 0.35], [0.35, 0.12], [1, 0]]), transparent: true, depthWrite: false }));
  world.add(moonGlow); world.add(moon);
  moon.visible = moonGlow.visible = false;
  moon.scale.set(11, 11, 1); moonGlow.scale.set(36, 36, 1);
  function placeMoon() {}

  // Three looks for the 3D building. Time of day picks day or night; Light / Dark picks the day look:
  //   day   = light mode, daytime (white building on the green)
  //   dim   = dark mode, daytime: between the two, mid-gray building on a darker ground, people out, lamp off, no moon
  //   night = night hours (any theme): dark moonlit building, moon, glowing street lamp, no people, fewer lit windows
  function setPal(mat, p) { mat.uniforms.c0.value.setHex(p[0]); mat.uniforms.c1.value.setHex(p[1]); mat.uniforms.c2.value.setHex(p[2]); }
  const LOOKS = {
    day: { white: PAL.white, plate: PAL.white, gray: PAL.gray, green: PAL.green, glass: PAL.white, tint: 0xC7F7D4, shadow: [PAL.gray[2], 0.12], pshadow: [PAL.green[2], 0.45] },
    dim: {
      white: [0x8A909A, 0x6E747F, 0x565B66],
      plate: [0x373B41, 0x2C2F35, 0x23262A],
      gray:  [0x35383D, 0x282B2F, 0x1D2023],
      green: [0x42905F, 0x317548, 0x235731],
      glass: [0xA3A9B3, 0x868C97, 0x868C97],
      tint: 0x62C482, shadow: [0x000000, 0.28], pshadow: [0x000000, 0.4]
    },
    night: {
      white: [0x3E4552, 0x2A2F38, 0x1C1F25],
      plate: [0x1A1C20, 0x141518, 0x0E0F11],
      gray:  [0x2C2F33, 0x212326, 0x16171A],
      green: [0x3A5E45, 0x2B4734, 0x1D3124],
      glass: [0x1D2024, 0x17191C, 0x17191C],
      tint: 0x3A965A, shadow: [0x000000, 0.45], pshadow: [0x000000, 0.6]
    }
  };
  let mode = 'day';
  function applyMode(m) {
    mode = m; night = m === 'night';
    const L = LOOKS[m], dim = m === 'dim';
    setPal(M.white, L.white); setPal(M.gray, L.gray); setPal(M.green, L.green); setPal(M.leaf, L.green); setPal(M.glass, L.glass); setPal(M.plate, L.plate);
    roofInset.color.setHex(L.white[1]);
    tintMat.color.setHex(L.tint);
    shadowMat.color.setHex(L.shadow[0]); shadowMat.opacity = L.shadow[1];
    plateShadowMat.color.setHex(L.pshadow[0]); plateShadowMat.opacity = L.pshadow[1];
    clouds.forEach((c) => { c.g.visible = !night; });
    moon.visible = moonGlow.visible = night;
    lampHead.material = night ? M.gray : M.white;
    lampBulb.visible = night;
    lampHalo.visible = lampPool.visible = lampCone.visible = night;
    walkers.forEach((w) => {
      const T = dim ? (w.pet ? texPetL : texPersonL) : (w.pet ? texPet : texPerson);
      w.sp.material.map = T.tex; w.sp.material.needsUpdate = true;
      w.sp.visible = !night;
    });
    if (doorGlow) doorGlow.visible = !night;
    if (paneLit) refreshPanes();
    frame(floors);
  }
  const isDark = () => document.documentElement.dataset.theme === 'dark';
  const wantedMode = () => (document.documentElement.dataset.tod === 'night' ? 'night' : isDark() ? 'dim' : 'day');
  applyMode(wantedMode());
  new MutationObserver(() => { if (wantedMode() !== mode) applyMode(wantedMode()); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-tod'] });
  // Settings: Time of day
  const todSeg = document.getElementById('todSeg');
  const markTod = () => todSeg.querySelectorAll('[data-tod]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.tod === window.__todPref)));
  todSeg.addEventListener('click', (e) => { const x = e.target.closest('[data-tod]'); if (!x) return; window.setTodPref(x.dataset.tod); markTod(); });
  markTod();

  if (window.ResizeObserver) new ResizeObserver(() => frame(floors)).observe(host);
  else window.addEventListener('resize', () => frame(floors));

  buildBuilding(floors);
  updateWalkers(0);
  updateClouds(0);
  let last = performance.now();
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!paused) {
      world.rotation.y += (Math.PI * 2) * dt / period;
      updateWalkers(dt);
      updateClouds(dt);
    }
    LIGHT.copy(LIGHT_BASE).applyAxisAngle(Y_AXIS, world.rotation.y);
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();


export {};
