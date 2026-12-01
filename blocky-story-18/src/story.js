// story.js: rain only falls on people who are sad. The happiest kid in town has been hiding the biggest cloud,
// and his friends step under it with him until it is small enough to carry.
import { start, shot as kitShot, frame, WORDS, cap, LIGHTS } from './core.js';
import { makeAvatar } from './avatar.js';
import { SETS, TEX, floor, tree, table, chair, bench, building, door, trashCan } from './sets.js';
import { nightSky } from './night.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, grp, at, mat, glow, sign, rng, canvasTex, PRE } from './util.js';
import * as THREE from 'three';

const LOOK = {
  me: { seed: 191, skin: 'tan', hair: 'short', hairColor: '#2b1b14', top: 'hoodie', topColor: '#f2b01e', bottom: 'jeans', bottomColor: '#3f5f9a' },
  theo: { seed: 192, skin: 'fair', hair: 'messy', hairColor: '#c9822a', top: 'stripes', topColor: '#e84b6a', stripe: '#ffffff', bottom: 'shorts', bottomColor: '#2b3a6b', cap: '#2f7de1' },
  ava: { seed: 193, skin: 'deep', hair: 'curly', hairColor: '#17110f', top: 'tee', topColor: '#19a7a0', bottom: 'jeans', bottomColor: '#2b3a6b' },
  lee: { seed: 194, skin: 'light', hair: 'bob', hairColor: '#e8e8ee', top: 'cardigan', topColor: '#ff8fbd', inner: '#f4f4f4', sleeves: 'long', bottom: 'skirt', bottomColor: '#5a3524', glasses: true, height: 1.02 },
  ross: { seed: 195, skin: 'brown', hair: 'short', hairColor: '#17110f', top: 'shirt', topColor: '#2e9e59', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.15 },
  teach: { seed: 196, skin: 'light', hair: 'buns', hairColor: '#6b3a1f', top: 'cardigan', topColor: '#7b3fc4', inner: '#f4f4f4', sleeves: 'long', bottom: 'slacks', bottomColor: '#2b2f38', glasses: true, height: 1.1 },
  kid: { seed: 197, skin: 'tan', hair: 'ponytail', hairColor: '#17110f', top: 'tee', topColor: '#2f7de1', bottom: 'skirt', bottomColor: '#e84b6a' },
};
const CROWD = ['#e8632b', '#8a4fd0', '#2e9e59', '#ff6fae', '#2f7de1', '#f2b01e'].map((c, i) => ({ seed: 200 + i, skin: ['fair', 'tan', 'brown', 'light', 'deep', 'dark'][i], hair: ['short', 'buns', 'curly', 'ponytail', 'spiky', 'bob'][i], hairColor: ['#2b1b14', '#17110f', '#17110f', '#e8b04a', '#6b3a1f', '#c9822a'][i], top: ['tee', 'hoodie', 'vest', 'stripes', 'hoodie', 'tee'][i], topColor: c, stripe: '#fff', bottom: ['jeans', 'slacks', 'joggers', 'jeans', 'shorts', 'jeans'][i], bottomColor: '#2b3a6b', height: [1.1, 1.12, 1.0, 0.95, 1.08, 1.14][i] }));
function cast(set, keys) { const o = {}; for (const k of keys) { o[k] = makeAvatar(LOOK[k]); set.group.add(o[k].root); } return o; }
function shot(def) {
  const raw = def.sfx; if (!raw || !raw.some(x => Array.isArray(x[1]))) return kitShot(def);
  delete def.sfx;
  Object.defineProperty(def, 'sfx', { get() { return raw.map(([n, a, g]) => { if (!Array.isArray(a)) return [n, a, g]; let k = a[1]; for (let i = this.w0; i < this.w1; i++) if (WORDS[i].cap === cap(a[0]) && k-- === 0) return [n, WORDS[i].s - this.s, g]; return [n, 0, g]; }); } });
  return kitShot(def);
}
function prop(obj) { obj.visible = false; PRE.push(() => { obj.visible = false; }); obj.show = () => { obj.visible = true; return obj; }; return obj; }
const grow = (lt, t0, from, to, dur = 0.55) => lerp(from, to, E.back(remap(lt, t0, t0 + dur)));

// ───────── dimmable light rows (string lights and lamps), so the town can go dark and come back street by street ─────────
function lightRow(w, y, cols = ['#ffcf5a', '#ff6fae', '#7fd0ff', '#9be37a']) {
  const ms = cols.map(c => { const m = new THREE.MeshBasicMaterial({ toneMapped: false }); m.userData.base = new THREE.Color(c); return m; });
  const g = grp(), n = Math.floor(w / 1.4);
  for (let i = 0; i < n; i++) { const k = i / (n - 1), b = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), ms[i % ms.length]); b.position.set(-w / 2 + k * w, y - Math.sin(k * Math.PI) * 1.3, 0); g.add(b); }
  g.add(at(box(w, 0.05, 0.05, '#1b1d22'), 0, y, 0));
  g.level = k => { for (const m of ms) m.color.copy(m.userData.base).multiplyScalar(lerp(0.06, 1.7, k)); }; g.level(1);
  return g;
}
function lamp(h = 11) {
  const m = new THREE.MeshBasicMaterial({ toneMapped: false });
  const g = grp(at(box(0.32, h, 0.32, '#17181c'), 0, h / 2, 0), at(box(1, 0.3, 1, '#17181c'), 0, 0.15, 0), at(box(1.1, 1.3, 1.1, m), 0, h + 0.5, 0), at(box(1.4, 0.25, 1.4, '#17181c'), 0, h + 1.25, 0));
  const pool = new THREE.Mesh(new THREE.CircleGeometry(4.2, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffe7a8', transparent: true, opacity: 0.22, depthWrite: false })); pool.position.y = 0.06; pool.renderOrder = 1; g.add(pool);
  g.level = k => { m.color.set('#fff3c4').multiplyScalar(lerp(0.08, 1.5, k)); pool.material.opacity = 0.22 * k; }; g.level(1);
  return g;
}

// ───────── the street (night): warm windows, string lights, the bakery ─────────
function street() {
  const winMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd98a').multiplyScalar(1.4), toneMapped: false });
  const g = grp(nightSky(), at(floor(300, 160, TEX.grass('#3f8a4a'), 6), 0, -0.03, -20), at(floor(300, 8, TEX.concrete('#b8b4ad'), 5), 0, 0.02, 7), at(floor(300, 14, TEX.road(), 6), 0, 0.01, 18));
  for (let i = -14; i <= 14; i++) g.add(at(box(4, 0.04, 0.6, '#ffe45c'), i * 9, 0.04, 18));
  const COLS = [['#f2c7d0', '#b84a5a'], ['#bfe3ff', '#2f5f9a'], ['#fff0b8', '#c9822a'], ['#d6f2c4', '#3f8a4a'], ['#e4d0ff', '#6a4ab0'], ['#ffd9c2', '#b8603a']];
  const house = (c, r) => { const h = grp(at(box(10, 7, 8, c, 0.1), 0, 3.5, 0)); const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 6.6, 3.6, 4, 1), mat(r)); roof.rotation.y = Math.PI / 4; roof.scale.set(1.08, 1, 0.86); roof.position.y = 8.8; h.add(roof); h.add(at(box(2.4, 4.6, 0.3, '#5a3524'), 0, 2.3, 4.05)); for (const x of [-3.2, 3.2]) { const w = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.0, 0.2), winMat); w.position.set(x, 4.0, 4.05); h.add(w, at(box(2.5, 0.2, 0.3, '#f4f4f4'), x, 2.95, 4.1)); } return h; };
  const rows = [];
  for (let i = -6; i <= 6; i++) {
    if (i === -2) continue; const [c, r] = COLS[(i + 12) % 6];
    g.add(at(house(c, r), i * 14, 0, -2)); if (i % 2 === 0) g.add(at(tree(9 + (i % 4 ? 2 : 0), '#2f7a3a'), i * 14 + 7, 0, -6));
    const row = at(lightRow(9, 0), i * 14, 7.4, 2.2); g.add(row); rows.push(row);
  }
  for (let i = -7; i <= 7; i++) { const [c, r] = COLS[(i + 13) % 6]; g.add(at(house(c, r), i * 14 + 7, 0, 36, Math.PI)); }
  // bakery at x = -28: door at (-28, z = 2.1)
  const bakery = building(14, 12, 8, '#f8c5c7', { sign: 'BAKERY', signFg: '#e84b6a', awning: '#e84b6a', windows: [2, 1], doorColor: '#e84b6a' });
  g.add(at(bakery, -28, 0, -2), at(box(3, 4.4, 0.2, glow('#ffe7b0', 1.3)), -33.5, 3.4, 2.1), at(box(3, 4.4, 0.2, glow('#ffe7b0', 1.3)), -22.5, 3.4, 2.1));
  return { group: g, light: 'night', rows, level(k) { rows.forEach(r => r.level(k)); }, reset() { rows.forEach(r => r.level(1)); } };
}

const STAR = canvasTex(128, 128, (g, w) => { const c = w / 2; g.translate(c, c); const gr = g.createRadialGradient(0, 0, 0, 0, 0, c); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#fff3a0'); gr.addColorStop(1, '#ffc93f'); g.fillStyle = gr; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? c * 0.42 : c * 0.96; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); });
const HALO = canvasTex(128, 128, (g, w) => { const c = w / 2, gr = g.createRadialGradient(c, c, 0, c, c, c); gr.addColorStop(0, 'rgba(255,240,190,0.9)'); gr.addColorStop(0.35, 'rgba(255,220,140,0.35)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
function glowLight(parent) { const l = new THREE.PointLight('#ffe2a0', 0, 70, 1); parent.add(l); PRE.push(() => { l.intensity = 0; }); l.at = (av, k) => { const p = av.root.position; l.position.set(p.x, p.y + 6.5 * av.root.scale.x, p.z + 1); l.intensity = k; }; return l; }
// ───────── the night market square ─────────
function square() {
  const g = grp(nightSky(), at(floor(260, 200, TEX.concrete('#a9a39a'), 6), 0, -0.03, -20));
  for (const [x, z, c, s] of [[-36, -26, '#f2c7d0', 'BOOKS'], [-12, -30, '#bfe3ff', 'CAFE'], [12, -30, '#fff0b8', 'TOYS'], [36, -26, '#d6f2c4', 'FLOWERS']]) g.add(at(building(20, 14, 8, c, { sign: s, signFg: '#7b3fc4', windows: [3, 2] }), x, 0, z));
  // fountain behind the middle
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.4, 1.4, 32), mat('#cfcbc4')); basin.position.set(0, 0.7, -12);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 0.2, 32), glow('#6fb8ff', 0.9)); water.position.set(0, 1.35, -12);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 4, 16), mat('#cfcbc4')); spout.position.set(0, 2.6, -12); g.add(basin, water, spout);
  // market stalls: striped roofs on four posts
  const stall = (c, label, food) => { const s = grp(at(box(7, 3, 3, '#b9783f'), 0, 1.5, 0), at(box(7.4, 0.3, 3.4, '#f4f4f4'), 0, 3.15, 0)); for (const x of [-3.4, 3.4]) s.add(at(box(0.3, 7, 0.3, '#5a3524'), x, 3.5, -1.4), at(box(0.3, 7, 0.3, '#5a3524'), x, 3.5, 1.4)); for (let i = 0; i < 7; i++) s.add(at(box(1.1, 0.4, 4.2, i % 2 ? '#f4f4f4' : c), -3.3 + i * 1.1, 7.2, 0)); s.add(at(sign(label, 5, 1.1, { bg: c, fg: '#fff' }), 0, 6, 1.6)); for (let i = 0; i < 4; i++) s.add(at(box(0.9, 0.7, 0.9, food[i % food.length], 0.15), -2.4 + i * 1.6, 3.65, 0.3)); return s; };
  g.add(at(stall('#e84b6a', 'SWEETS', ['#ff9ad1', '#ffe07a']), -17, 0, -6, 0.35), at(stall('#2f7de1', 'CORN', ['#ffd23f']), 17, 0, -7, -0.35), at(stall('#2e9e59', 'TACOS', ['#f2b01e', '#e84b6a']), -24, 0, 6, 0.9), at(stall('#7b3fc4', 'LEMONADE', ['#ffe45c', '#f4f4f4']), 26, 0, 8, -0.9));
  // light rows (z) and lamps
  const rows = [-14, -6, 2, 10].map((z, i) => { const r = at(lightRow(56, 0, i % 2 ? ['#ffcf5a', '#7fd0ff', '#ff6fae'] : ['#9be37a', '#ffcf5a', '#ff6fae', '#7fd0ff']), 0, 12, z); g.add(r); return r; });
  const lamps = [[-9, 3], [13, -1.5], [-30, -8], [32, -6]].map(([x, z]) => { const l = at(lamp(11), x, 0, z); g.add(l); return l; });
  g.add(at(bench('#b9783f'), 10.5, 0, -1.2));
  // every glowing window / water surface, so a blackout can kill them too
  const glows = []; g.traverse(o => { if (o.isMesh && o.material.isMeshBasicMaterial && o.material.toneMapped === false && !o.material.userData.base) { o.material.userData.base = o.material.color.clone(); glows.push(o.material); } });
  const S = { group: g, light: 'night', rows, lamps, glows,
    level(k) { rows.forEach(r => r.level(k)); lamps.forEach(l => l.level(k)); glows.forEach(m => { if (m.userData.base) m.color.copy(m.userData.base).multiplyScalar(lerp(0.05, 1, k)); }); },
    reset() { S.level(1); } };
  return S;
}


// ───────── personal rain clouds ─────────
const PUFFS = [[0, 0, 0, 1], [0.95, -0.12, 0.1, 0.75], [-0.95, -0.1, 0, 0.8], [0.45, 0.45, 0, 0.7], [-0.4, 0.42, 0.2, 0.66], [0, -0.15, 0.62, 0.72], [0, -0.1, -0.62, 0.72], [1.5, -0.25, -0.2, 0.5], [-1.5, -0.2, 0.2, 0.52]];
function makeCloud(parent, max = 260) {
  const g = grp(), cm = new THREE.MeshLambertMaterial({ color: '#9aa3b2', emissive: '#3a4150' }), puffs = PUFFS.map(([x, y, z, r]) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), cm); s.position.set(x, y, z); g.add(s); return s; });
  const rm = new THREE.MeshBasicMaterial({ color: new THREE.Color('#bfe0ff').multiplyScalar(1.15), toneMapped: false, transparent: true, opacity: 0.5 });
  const rain = grp(), drops = []; const r = rng(77); for (let i = 0; i < max; i++) { const d = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.6, 0.045), rm); d.userData = { a: r() * 6.283, rr: Math.sqrt(r()), ph: r() }; rain.add(d); drops.push(d); }
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#4a6a9a', transparent: true, opacity: 0.45, depthWrite: false })); puddle.renderOrder = 1;
  const boltM = new THREE.MeshBasicMaterial({ color: new THREE.Color('#fff6a0').multiplyScalar(2.4), toneMapped: false }), bolt = grp(); [[0, 0, -0.5, 0.3], [0.35, -1.1, 0.5, -0.35], [0.1, -2.2, -0.4, 0.3], [0.45, -3.3, 0.4, -0.3]].forEach(([x, y]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.3, 0.22), boltM); b.position.set(x, y, 0); b.rotation.z = (y % 2 ? 0.4 : -0.4); bolt.add(b); });
  parent.add(g, rain, puddle, bolt); prop(g); prop(rain); prop(puddle); prop(bolt);
  // at([x,y,z] bottom-centre of the cloud, R size, t, o): o.dark (storm), o.rain 0..1, o.bolt (bool), o.ground y
  g.at = (p, R, t, o = {}) => {
    g.show(); g.position.set(p[0], p[1] + 0.9 * R, p[2]); g.scale.setScalar(R); g.rotation.y = Math.sin(t * 0.4) * 0.2;
    cm.color.set(o.dark ? '#4a505e' : '#9aa3b2'); cm.emissive.set(o.dark ? '#14171f' : '#3a4150');
    puffs.forEach((s, i) => { s.scale.setScalar(1 + Math.sin(t * 1.7 + i) * 0.05); });
    const amt = o.rain === undefined ? 1 : o.rain, n = Math.floor(Math.min(max, 10 + R * R * 9) * amt), top = p[1], gy = o.ground || 0, H = top - gy;
    if (n > 0) { rain.show(); puddle.show(); puddle.position.set(p[0], gy + 0.05, p[2]); puddle.scale.setScalar(R * 1.6 * Math.min(1, amt * 1.5)); }
    drops.forEach((d, i) => { d.visible = i < n; if (!d.visible) return; const u = d.userData, f = (t * (1.6 + (o.dark ? 0.8 : 0)) + u.ph) % 1; d.position.set(p[0] + Math.cos(u.a) * u.rr * 1.5 * R, top - f * H, p[2] + Math.sin(u.a) * u.rr * 1.2 * R); d.scale.y = o.dark ? 1.5 : 1; });
    if (o.bolt) { bolt.show(); bolt.position.set(p[0] + 0.4 * R, top - 0.1, p[2] + 0.3); bolt.scale.setScalar(R * 0.6); }
    return g;
  };
  return g;
}
// lightning flash helper: true for a few frames after each listed time
const flashAt = (lt, ts) => ts.some(t0 => lt > t0 && lt < t0 + 0.12);
function ferris(parent) {
  const g = grp(), wheel = grp(); wheel.position.y = 12;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(9, 0.3, 8, 48), mat('#f4f4f4')); wheel.add(ring);
  const cols = ['#e84b6a', '#f2b01e', '#2f7de1', '#2e9e59', '#8a4fd0', '#ff6fae', '#19a7a0', '#e8632b'], cabins = [];
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; const sp = box(0.2, 9, 0.2, '#d9d9d9'); sp.position.set(Math.cos(a) * 4.5, Math.sin(a) * 4.5, 0); sp.rotation.z = a - Math.PI / 2; wheel.add(sp); const cb = grp(at(box(1.8, 1.6, 1.8, cols[i], 0.2), 0, -1, 0), at(box(0.15, 0.8, 0.15, '#d9d9d9'), 0, 0, 0)); wheel.add(cb); cabins.push([cb, a]); }
  for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2, b = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), glow(cols[i % 8], 1.8)); b.position.set(Math.cos(a) * 9.3, Math.sin(a) * 9.3, 0.3); wheel.add(b); }
  for (const s of [-1, 1]) { const l1 = box(0.5, 14, 0.5, '#5a5f6a'); l1.position.set(s * 3.5, 6, 1.6); l1.rotation.z = s * 0.26; const l2 = l1.clone(); l2.position.z = -1.6; g.add(l1, l2); }
  g.add(wheel); parent.add(g);
  g.spin = t => { wheel.rotation.z = t * 0.25; cabins.forEach(([cb, a]) => { const aa = a + t * 0.25; cb.position.set(Math.cos(a) * 9, Math.sin(a) * 9, 0); cb.rotation.z = -t * 0.25; }); };
  return g;
}
function umbrella() { const c = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.5, 16, 1, true), new THREE.MeshLambertMaterial({ color: '#e84b6a', side: THREE.DoubleSide })); c.position.y = 3.2; const g = grp(c, at(box(0.15, 3.2, 0.15, '#2b2f38'), 0, 1.6, 0)); return prop(g); }

start(() => {
  const SQ = square(), ST = street(), cls = SETS.classroom({ board: ['SPELLING BEE', 'round 3'] });
  SQ.group.children.forEach(o => { const p = o.position; if ((p.x === 17 && p.z === -7) || (p.x === 13 && p.z === -1.5) || (p.x === 10.5 && p.z === -1.2)) o.visible = false; });
  SQ.lamps.splice(1, 1);
  const FW = ferris(SQ.group); FW.position.set(30, 0, -20);
  SQ.update = (t) => FW.spin(t);
  const QC = cast(SQ, ['me', 'theo', 'ava', 'lee', 'ross', 'kid']), TC = cast(ST, ['me', 'theo', 'lee', 'ross', 'ava', 'kid']), CC = cast(cls, ['me', 'teach']);
  const crowd = CROWD.map(k => { const a = makeAvatar(k); SQ.group.add(a.root); return a; });
  const cl = { q: [0, 1, 2, 3].map(() => makeCloud(SQ.group)), s: [0, 1, 2].map(() => makeCloud(ST.group)), c: makeCloud(cls.group) };
  const umb = umbrella(); SQ.group.add(umb); const umbS = umbrella(); ST.group.add(umbS);
  const catSign = prop(sign(['LOST', 'CAT'], 1.8, 1.4, { bg: '#ffffff', fg: '#e84b6a' })); TC.lee.handR.add(catSign); catSign.position.set(0, -0.4, 0.5); catSign.rotation.x = -1.2;
  const fSheet = prop(sign('F', 1.2, 1.4, { bg: '#ffffff', fg: '#e8413c' })); TC.ross.handR.add(fSheet); fSheet.position.set(0, -0.4, 0.5); fSheet.rotation.x = -1.2;
  const spQ = makeSparkles(SQ.group, 5), spS = makeSparkles(ST.group, 6), bang = makeEmote(SQ.group, '!', '#ff3b30'), heart = makeEmote(SQ.group, '♥', '#ff3b6b');
  const head = av => { const p = av.root.position, s = av.root.scale.x; return [p.x, p.y + (av.hip.position.y - 2 + 7.3) * s, p.z]; };
  const T = [16, -5];   // where Theo hides, behind the ferris wheel
  const wet = (lt) => ({ dark: true, bolt: false });

  // ═══════════════ THE RULE ═══════════════
  shot({ line: 'In this town, rain only falls on people who are sad.', set: ST, sfx: [['whoosh', 'town', 0.5]], cam: { pos: [24, 14, 32], look: [0, 4, 5], fov: 52, blur: 0.04, to: { pos: [14, 8, 22] }, ease: 'out' },
    act(lt, c) { TC.lee.reset().place(-4, 6.5, 0.3).idle(c.t).pose('slump').setFace('sad'); cl.s[0].at(head(TC.lee), 0.9, c.t); TC.kid.reset().place(4 + lt * 2, 7, Math.PI / 2).walk(c.t).setFace('grin'); TC.ava.reset().place(9 - lt * 2, 8, -Math.PI / 2).walk(c.t + 1).setFace('smile'); } });
  shot({ line: 'Everyone else stays dry.', set: SQ, cam: frame(0, 4, { size: 'wide', side: 6, dist: 0.85 }),
    act(lt, c) { [QC.ava, QC.kid, crowd[0], crowd[1], crowd[3]].forEach((a, i) => a.reset().place(-6 + i * 3, 3 + (i % 2) * 2, 0.2 - i * 0.1).pose(i % 2 ? 'cheer' : 'idle').idle(c.t + i).setFace(i % 2 ? 'laugh' : 'grin')); } });
  shot({ line: 'You can tell how someone feels just by looking up.', set: ST, cam: frame(-4, 6.5, { size: 'full', side: 10, low: 0.6, dist: 0.9 }),
    act(lt, c) { TC.lee.reset().place(-4, 6.5, 0).pose('slump').idle(c.t).setFace('sad'); cl.s[0].at(head(TC.lee), 0.9, c.t); } });
  shot({ line: "My name's Nico.", set: ST, cam: frame(0, 6, { size: 'medium', side: -8 }),
    act(lt, c) { TC.me.reset().place(0, 6, 0).pose('wave').idle(c.t).setFace('grin'); } });
  shot({ line: 'Mrs. Lee lost her cat, and she got a drizzle.', set: ST, sfx: [['sad', 'cat', 0.5]], cam: frame(-4, 6.5, { size: 'full', h: 1.02, side: -10 }),
    act(lt, c) { TC.lee.reset().place(-4, 6.5, 0.2).pose({ aR: [60, -10] }).idle(c.t).setFace('cry'); catSign.show(); cl.s[0].at(head(TC.lee), 0.9, c.t, { rain: lt > c.w('drizzle') ? 0.6 : 0.15 }); } });
  shot({ line: 'Mr. Ross failed his driving test, and got a thunderstorm.', set: ST, sfx: [['thud', 'thunderstorm', 1.0]], cam: frame(6, 6.5, { size: 'full', h: 1.15, side: 10 }), flash(lt) { return flashAt(lt, [this.tb || 99]) ? 0.6 : 0; },
    act(lt, c) { c.shot.tb = c.w('thunderstorm'); const st = lt > c.w('thunderstorm'); TC.ross.reset().place(6, 6.5, -0.2).pose({ aR: [60, -10] }).idle(c.t).setFace(st ? 'cry' : 'sad'); fSheet.show(); cl.s[1].at(head(TC.ross), st ? 1.6 : 1.0, c.t, { dark: st, bolt: st && flashAt(lt, [c.w('thunderstorm'), c.w('thunderstorm') + 0.5]) }); } });
  shot({ line: 'And when I lost the spelling bee, I got a tiny, angry cloud for a whole afternoon.', set: cls, sfx: [['pop', 'tiny', 0.5]], cam: frame(-2, 1, { size: 'full', side: 8 }),
    act(lt, c) { cls.desks.visible = false; CC.teach.reset().place(-8, 0, 0.6).idle(c.t).setFace('sad'); CC.me.reset().place(-2, 1, -0.2).pose(lt > c.w('angry') ? { aL: [-10, 30], aR: [-10, 30] } : 'slump').idle(c.t).setFace(lt > c.w('angry') ? 'mad' : 'sad'); if (lt > c.w('tiny')) cl.c.at(head(CC.me), 0.45 * E.back(remap(lt, c.w('tiny'), c.w('tiny') + 0.4)), c.t, { dark: lt > c.w('angry'), ground: 0 }); } });

  // ═══════════════ THEO ═══════════════
  shot({ line: 'But my best friend Theo never got a single drop.', set: ST, cam: frame(2, 6, { size: 'medium', side: 10, dist: 1.4 }),
    act(lt, c) { TC.theo.reset().place(2, 6, -0.2).pose('hips').idle(c.t).setFace('grin'); TC.me.reset().place(-2.5, 6.4, 0.5).idle(c.t).setFace('smile'); } });
  shot({ line: 'He was always laughing.', set: ST, cam: frame(2, 6, { size: 'close', side: 6 }),
    act(lt, c) { TC.theo.reset().place(2, 6, 0).idle(c.t).talk(c.t, 1.4).setFace('laugh'); } });
  shot({ line: 'Always joking.', set: ST, sfx: [['boing', 'joking', 0.5]], cam: frame(0, 6.2, { size: 'wide', side: -6, dist: 0.7 }),
    act(lt, c) { TC.theo.reset().place(2, 6, -0.6).pose(Math.floor(c.t * 3) % 2 ? 'shrug' : 'open').idle(c.t).talk(c.t).setFace('smug'); TC.me.reset().place(-2.5, 6.4, 0.6).idle(c.t).setFace('laugh'); TC.ava.reset().place(-6, 7, 0.6).pose('think').idle(c.t).setFace('laugh'); } });
  shot({ line: 'The happiest kid in town.', set: ST, sfx: [['sparkle', 'happiest', 0.5]], cam: frame(2, 6, { size: 'full', side: 4, low: 0.4 }),
    act(lt, c) { TC.theo.reset().place(2, 6, 0).pose('cheer').idle(c.t).setFace('grin'); spS.at(lt - c.w('happiest'), [2, 0, 6], 1); } });

  // ═══════════════ THE STREET FAIR ═══════════════
  shot({ line: 'Then one night, at the street fair,', set: SQ, sfx: [['whoosh', 'fair', 0.5]], cam: { pos: [-12, 12, 40], look: [12, 8, -12], fov: 54, blur: 0.03, to: { pos: [-4, 9, 32] }, ease: 'out' },
    act(lt, c) { crowd.forEach((a, i) => a.reset().place(-10 + i * 4, 6 + (i % 3) * 2, Math.sin(i) * 0.6).idle(c.t + i).setFace(i % 2 ? 'laugh' : 'grin')); QC.me.reset().place(2, 10, Math.PI * 0.8).walk(c.t).setFace('smile'); } });
  shot({ line: 'I saw him behind the ferris wheel.', set: SQ, cam: { pos: [2, 6, 14], look: [16, 4, -5], fov: 50, blur: 0.08 },
    act(lt, c) { QC.me.reset().place(4, 8, 2.3).idle(c.t).setFace('sus'); QC.theo.reset().place(T[0], T[1], -0.6).pose('slump').idle(c.t).setFace('sad'); } });
  shot({ line: 'And above his head was the biggest cloud I had ever seen.', set: SQ, sfx: [['rise', 'biggest', 0.6]], cam: { pos: [8, 3, 10], look: [T[0], 6, T[1]], fov: 54, blur: 0.04, to: { look: [T[0], 13, T[1]] }, ease: 'inOut' },
    act(lt, c) { QC.theo.reset().place(T[0], T[1], -0.6).pose('slump').idle(c.t).setFace('sad'); cl.q[0].at(head(QC.theo), 3.6, c.t, { dark: true }); } });
  shot({ line: 'Black. Huge. Pouring.', set: SQ, sfx: [['thud', 'black', 0.7], ['thud', 'huge', 0.7], ['thud', 'pouring', 0.8]], cam: frame(T[0], T[1], { size: 'medium', side: -14, dist: 1.2 }), flash(lt) { return flashAt(lt, this.fl || []) ? 0.5 : 0; },
    act(lt, c) { c.shot.fl = [c.w('black'), c.w('pouring')]; QC.theo.reset().place(T[0], T[1], 0).pose('slump').idle(c.t).setFace('cry'); cl.q[0].at(head(QC.theo), 3.6, c.t, { dark: true, bolt: flashAt(lt, c.shot.fl) }); } });
  shot({ line: "He'd been hiding it for weeks.", set: ST, cam: frame(2, 6, { size: 'medium', side: -8 }),
    act(lt, c) { TC.theo.reset().place(2, 6, 0).idle(c.t).setFace(lt < c.w('hiding') ? 'grin' : 'sus'); } });
  shot({ line: 'Under a hat.', set: ST, cam: frame(2, 6, { size: 'face', side: 8, push: 0.05 }),
    act(lt, c) { TC.theo.reset().place(2, 6, 0).pose({ aR: [160, -30], head: [14, 0, 0] }).idle(c.t, 0.3).setFace('smile'); } });
  shot({ line: 'Under jokes.', set: ST, sfx: [['boing', 'jokes', 0.5]], cam: frame(0, 6.2, { size: 'wide', side: 8, dist: 0.7 }),
    act(lt, c) { TC.theo.reset().place(2, 6, -0.6).pose('open').idle(c.t).talk(c.t).setFace('laugh'); TC.me.reset().place(-2.5, 6.4, 0.6).idle(c.t).setFace('laugh'); TC.kid.reset().place(-5.5, 7, 0.6).pose('cheer').idle(c.t).setFace('laugh'); } });
  shot({ line: 'Under a giant umbrella he said was for fashion.', set: ST, sfx: [['pop', 'umbrella', 0.5]], cam: frame(2, 6, { size: 'full', side: -10, dist: 1.15 }),
    act(lt, c) { TC.theo.reset().place(2, 6, 0).pose(lt > c.w('fashion') ? { aR: [150, 10], aL: [-15, 35] } : { aR: [150, 10] }).idle(c.t).setFace(lt > c.w('fashion') ? 'smug' : 'grin'); umbS.show().position.set(2.9, 4.6, 6.3); umbS.rotation.z = -0.15; } });

  // ═══════════════ THE TRUTH ═══════════════
  const STORM = (lt, c, R = 3.6, o = {}) => cl.q[0].at(head(QC.theo), R, c.t, { dark: true, ...o });
  shot({ line: 'I asked him what was wrong.', set: SQ, cam: frame(T[0] - 2, T[1] + 1, { size: 'wide', side: -10, dist: 0.85 }),
    act(lt, c) { QC.theo.reset().place(T[0], T[1], -0.5).pose('slump').idle(c.t).setFace('sad'); STORM(lt, c); QC.me.reset().place(T[0] - 7, T[1] + 1.5, 1.0).idle(c.t).talk(c.t, 0.5).setFace('worried'); } });
  shot({ line: 'He said his parents were moving.', set: SQ, sfx: [['sad', 'moving', 0.5]], cam: frame(T[0], T[1], { size: 'close', side: -10, push: 0.05 }),
    act(lt, c) { QC.theo.reset().place(T[0], T[1], 0).idle(c.t).talk(c.t, 0.6).setFace(lt < c.w('moving') ? 'sad' : 'cry'); STORM(lt, c); } });
  shot({ line: 'Across the country. In two weeks.', set: SQ, cam: frame(T[0], T[1], { size: 'medium', side: 12, dist: 1.2 }),
    act(lt, c) { QC.theo.reset().place(T[0], T[1], -0.3).pose('slump').idle(c.t).setFace('cry'); STORM(lt, c, 3.6 + lt * 0.3); } });
  shot({ line: "I didn't know what to say.", set: SQ, cam: frame(T[0] - 7, T[1] + 1.5, { size: 'close', side: -14 }),
    act(lt, c) { QC.me.reset().place(T[0] - 7, T[1] + 1.5, 0.6).idle(c.t).setFace('worried'); } });
  shot({ line: "So I didn't say anything.", set: SQ, cam: frame(T[0] - 4, T[1] + 1, { size: 'wide', side: 8, dist: 0.8 }),
    act(lt, c) { QC.theo.reset().place(T[0], T[1], -0.5).pose('slump').idle(c.t).setFace('cry'); STORM(lt, c); QC.me.reset().place(T[0] - 7, T[1] + 1.5, 0.9).idle(c.t).setFace('serious'); } });
  shot({ line: 'I just stepped under his cloud.', set: SQ, sfx: [['whoosh', 'stepped', 0.5]], cam: frame(T[0] - 2, T[1] + 1, { size: 'wide', side: 10, dist: 0.8 }),
    act(lt, c) { const k = E.inOut(remap(lt, c.w('stepped') - 0.2, c.w('cloud') + 0.2)); QC.theo.reset().place(T[0], T[1], -0.4).pose('slump').idle(c.t).setFace('cry'); STORM(lt, c); QC.me.reset().place(lerp(T[0] - 7, T[0] - 2.4, k), lerp(T[1] + 1.5, T[1] + 0.6, k), Math.PI / 2 - 0.3); if (k > 0 && k < 1) QC.me.walk(c.t); QC.me.idle(c.t).setFace(k > 0.8 ? 'serious' : 'neutral'); } });
  shot({ line: 'And I got soaked.', set: SQ, sfx: [['thud', 'soaked', 0.5]], cam: frame(T[0] - 2.4, T[1] + 0.6, { size: 'close', side: -10, push: 0.05 }),
    act(lt, c) { QC.me.reset().place(T[0] - 2.4, T[1] + 0.6, 0.3).idle(c.t).setFace(lt < c.w('soaked') ? 'serious' : 'sleepy'); STORM(lt, c); } });
  shot({ line: 'He said, what are you doing?', set: SQ, cam: frame(T[0], T[1], { size: 'medium', side: -24, dist: 1.2 }),
    act(lt, c) { QC.theo.reset().place(T[0], T[1], -0.8).idle(c.t).talk(c.t).setFace('shock'); STORM(lt, c); QC.me.reset().place(T[0] - 2.4, T[1] + 0.6, 0.9).idle(c.t).setFace('serious'); } });
  shot({ line: "I said, if it's raining on you, it's raining on me.", set: SQ, sfx: [['sparkle', ['raining', 1], 0.5]], cam: frame(T[0] - 2.4, T[1] + 0.6, { size: 'medium', side: 16, dist: 1.15 }),
    act(lt, c) { QC.me.reset().place(T[0] - 2.4, T[1] + 0.6, 0.8).idle(c.t).talk(c.t, 0.6).setFace(lt < c.w('raining', 1) ? 'serious' : 'grin'); STORM(lt, c); QC.theo.reset().place(T[0], T[1], -0.8).idle(c.t).setFace('cute'); } });

  // ═══════════════ EVERYONE ═══════════════
  const GATHER = [[QC.ava, -1.5, 3], [QC.ross, 3, 2.6], [QC.lee, -4, 1.8], [QC.kid, 5.5, 1.2], ...crowd.map((a, i) => [a, -6 + i * 2.4, 4.4 + (i % 2) * 1.2])];
  const gather = (lt, c, upto, face = 'serious', R = 3.6, walkT = []) => { GATHER.forEach(([a, dx, dz], i) => { if (i >= upto) return; const t0 = walkT[i] === undefined ? -9 : walkT[i], k = E.out(remap(lt, t0, t0 + 0.8)); a.reset().place(T[0] + dx + (1 - k) * (dx < 0 ? -6 : 6), T[1] + dz + (1 - k) * 4, 0); if (k < 1) a.walk(c.t + i); a.idle(c.t + i).setFace(face); }); };
  shot({ line: 'Then our friend Ava stepped under too.', set: SQ, sfx: [['pop', 'ava', 0.4]], cam: frame(T[0] - 1, T[1] + 1.5, { size: 'wide', side: -8, dist: 0.85 }),
    act(lt, c) { QC.theo.reset().place(T[0], T[1], -0.3).idle(c.t).setFace('wow'); QC.me.reset().place(T[0] - 2.4, T[1] + 0.6, 0.6).idle(c.t).setFace('smile'); gather(lt, c, 1, 'serious', 3.6, [c.w('stepped') - 0.3]); STORM(lt, c, 3.9); } });
  shot({ line: 'Then Mr. Ross. Then Mrs. Lee.', set: SQ, sfx: [['pop', 'ross', 0.4], ['pop', 'lee', 0.4]], cam: frame(T[0] - 1, T[1] + 2, { size: 'wide', side: 8, dist: 0.95 }),
    act(lt, c) { QC.theo.reset().place(T[0], T[1], 0).idle(c.t).setFace('cute'); QC.me.reset().place(T[0] - 2.4, T[1] + 0.6, 0.4).idle(c.t).setFace('smile'); gather(lt, c, 3, 'smile', 4.2, [-9, c.w('ross') - 0.3, c.w('lee') - 0.3]); STORM(lt, c, 4.3); } });
  shot({ line: 'Then half the street fair.', set: SQ, sfx: [['whoosh', 'half', 0.6]], cam: { pos: [T[0] - 4, 14, T[1] + 30], look: [T[0], 5, T[1]], fov: 54, blur: 0.03 },
    act(lt, c) { QC.theo.reset().place(T[0], T[1], 0).idle(c.t).setFace('wow'); QC.me.reset().place(T[0] - 2.4, T[1] + 0.6, 0.4).idle(c.t).setFace('grin'); gather(lt, c, GATHER.length, 'grin', 5, GATHER.map((_, i) => i < 3 ? -9 : c.w('half') + (i - 3) * 0.12)); STORM(lt, c, lerp(4.3, 6.4, E.out(remap(lt, c.w('half'), c.w('fair') + 0.6)))); } });
  shot({ line: 'All of us, soaking wet, laughing in the rain.', set: SQ, sfx: [['sparkle', 'laughing', 0.5]], cam: frame(T[0], T[1] + 2, { size: 'wide', side: -10, dist: 1.05 }),
    act(lt, c) { QC.theo.reset().place(T[0], T[1], 0).pose('cheer').idle(c.t).setFace(lt > c.w('laughing') ? 'laugh' : 'cute'); QC.me.reset().place(T[0] - 2.4, T[1] + 0.6, 0.4).pose('cheer').idle(c.t).setFace('laugh'); gather(lt, c, GATHER.length, 'laugh'); GATHER.forEach(([a], i) => { if (i % 2) a.pose('cheer'); }); STORM(lt, c, 6.4, { dark: false }); } });
  shot({ line: 'And slowly, the cloud got smaller.', set: SQ, sfx: [['fall', 'smaller', 0.6]], cam: { pos: [T[0] - 6, 6, T[1] + 22], look: [T[0], 9, T[1]], fov: 56, blur: 0.04 },
    act(lt, c) { QC.theo.reset().place(T[0], T[1], 0).idle(c.t).pose({ head: [-20, 0, 0] }).setFace('wow'); QC.me.reset().place(T[0] - 2.4, T[1] + 0.6, 0.4).idle(c.t).setFace('smile'); gather(lt, c, GATHER.length, 'happy'); STORM(lt, c, lerp(6.4, 2.2, E.inOut(remap(lt, c.w('slowly'), c.w('smaller') + 0.5))), { dark: false }); } });
  shot({ line: 'Not gone. Just smaller.', set: SQ, cam: frame(T[0], T[1], { size: 'medium', side: 8, dist: 1.3 }),
    act(lt, c) { QC.theo.reset().place(T[0], T[1], 0).idle(c.t).setFace('smile'); STORM(lt, c, lerp(2.2, 1.2, E.inOut(remap(lt, 0, c.w('smaller') + 0.3))), { dark: false, rain: 0.5 }); } });
  shot({ line: 'Small enough to carry.', set: SQ, sfx: [['sparkle', 'carry', 0.5]], cam: frame(T[0], T[1], { size: 'close', side: -8, low: 0.1, push: 0.04 }),
    act(lt, c) { QC.theo.reset().place(T[0], T[1], 0).pose({ aL: [70, -20], aR: [70, -20], head: [16, 0, 0] }).idle(c.t, 0.3).setFace('happy'); cl.q[0].at([T[0], 3.0, T[1] + 1.8], 0.3, c.t, { rain: 0.3, ground: 2.6 }); } });
  { const d = shot({ line: "That's what friends are for.", set: SQ, sfx: [['sparkle', 'friends', 0.6]], cam: frame(T[0] - 1, T[1] + 1.5, { size: 'wide', side: 6, dist: 0.8 }),
    act(lt, c) { QC.theo.reset().place(T[0], T[1], 0).pose('hug').idle(c.t).setFace('grin'); QC.me.reset().place(T[0] - 2.4, T[1] + 0.6, 0.6).pose('hug').idle(c.t).setFace('happy'); gather(lt, c, 4, 'happy'); cl.q[0].at([T[0], 9.2, T[1]], 0.5, c.t, { rain: 0.15 }); heart.at(lt - c.w('friends'), QC.theo, 2); } }); }
});
