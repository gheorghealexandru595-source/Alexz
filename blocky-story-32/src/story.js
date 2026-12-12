// story.js: every step you take leaves a glowing footprint, forever. Grandpa's prints leave the house every midnight
// and go up into the woods. One night the kid follows them, finds Grandma's prints beside his, and a carved old tree.
import { start, shot as kitShot, frame, WORDS, cap, LIGHTS } from './core.js';
import { makeAvatar } from './avatar.js';
import { SETS, TEX, floor, tree, bush, bench, building, lampPost } from './sets.js';
import { nightSky } from './night.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, grp, at, mat, glow, sign, rng, canvasTex, PRE } from './util.js';
import * as THREE from 'three';

LIGHTS.woods = { amb: 0.6, hemi: 0.45, sun: 0.7, dir: [-6, 16, 8], sunColor: '#7f90d0', bg: '#05080f', exposure: 0.92 };
const LOOK = {
  me: { seed: 381, skin: 'brown', hair: 'curly', hairColor: '#17110f', top: 'hoodie', topColor: '#2f7de1', bottom: 'joggers', bottomColor: '#2b2f38' },
  gpa: { seed: 382, skin: 'light', hair: 'short', hairColor: '#e4e4e8', top: 'cardigan', topColor: '#8a5a34', inner: '#f4efe6', sleeves: 'long', bottom: 'slacks', bottomColor: '#4a4f5a', glasses: true, height: 1.12 },
  lopez: { seed: 383, skin: 'tan', hair: 'bob', hairColor: '#3a2a20', top: 'cardigan', topColor: '#e84b6a', inner: '#fff', sleeves: 'long', bottom: 'skirt', bottomColor: '#5a35a0', height: 1.1 },
  mail: { seed: 384, skin: 'deep', hair: 'short', hairColor: '#17110f', top: 'shirt', topColor: '#6fa8ff', bottom: 'shorts', bottomColor: '#2b3a6b', height: 1.12 },
};
function cast(set, keys) { const o = {}; for (const k of keys) { o[k] = makeAvatar(LOOK[k]); set.group.add(o[k].root); } return o; }
function shot(def) {
  const raw = def.sfx; if (!raw || !raw.some(x => Array.isArray(x[1]))) return kitShot(def);
  delete def.sfx;
  Object.defineProperty(def, 'sfx', { get() { return raw.map(([n, a, g]) => { if (!Array.isArray(a)) return [n, a, g]; let k = a[1]; for (let i = this.w0; i < this.w1; i++) if (WORDS[i].cap === cap(a[0]) && k-- === 0) return [n, WORDS[i].s - this.s, g]; return [n, 0, g]; }); } });
  return kitShot(def);
}
function prop(obj) { obj.visible = false; PRE.push(() => { obj.visible = false; }); obj.show = () => { obj.visible = true; return obj; }; return obj; }
const grow = (lt, t0, from, to, dur = 0.55) => lerp(from, to, E.back(remap(lt, t0, t0 + dur)));

const STAR = canvasTex(128, 128, (g, w) => { const c = w / 2; g.translate(c, c); const gr = g.createRadialGradient(0, 0, 0, 0, 0, c); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#fff3a0'); gr.addColorStop(1, '#ffc93f'); g.fillStyle = gr; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? c * 0.42 : c * 0.96; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); });
const HALO = canvasTex(128, 128, (g, w) => { const c = w / 2, gr = g.createRadialGradient(c, c, 0, c, c, c); gr.addColorStop(0, 'rgba(255,240,190,0.9)'); gr.addColorStop(0.35, 'rgba(255,220,140,0.35)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
function glowLight(parent) { const l = new THREE.PointLight('#ffe2a0', 0, 70, 1); parent.add(l); PRE.push(() => { l.intensity = 0; }); l.at = (av, k) => { const p = av.root.position; l.position.set(p.x, p.y + 6.5 * av.root.scale.x, p.z + 1); l.intensity = k; }; return l; }

// ───────── glowing footprints: one InstancedMesh per trail, revealed step by step ─────────
const FOOT = new THREE.BoxGeometry(0.42, 0.04, 0.78);
const COL = { me: '#5fe8ff', gpa: '#ffc94a', gma: '#ff8fd0', lopez: '#7dff8a', mail: '#7fa8ff' };
function trail(parent, pts, color, o = {}) {
  const stride = o.stride || 1.0, side = o.side ?? 0.3, s = o.size || 1, shift = o.shift || 0, P = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / stride)), a = Math.atan2(x1 - x0, z1 - z0);
    for (let j = 0; j < n; j++) { const t = j / n; P.push([x0 + (x1 - x0) * t + Math.cos(a) * shift, z0 + (z1 - z0) * t - Math.sin(a) * shift, a]); }
  }
  const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(o.bright || 1.5), toneMapped: false, transparent: o.op != null, opacity: o.op ?? 1 });
  const im = new THREE.InstancedMesh(FOOT, m, P.length), d = new THREE.Object3D();
  P.forEach(([x, z, a], i) => { const sd = (i % 2 ? 1 : -1) * side * s; d.position.set(x + Math.cos(a) * sd, o.y ?? 0.06, z - Math.sin(a) * sd); d.rotation.set(0, a + (o.wob ? (i % 2 ? 0.12 : -0.12) : 0), 0); d.scale.setScalar(s); d.updateMatrix(); im.setMatrixAt(i, d.matrix); });
  im.frustumCulled = false; parent.add(im);
  const N = P.length; im.n = N; im.pts = P;
  const def = o.hidden ? 0 : N; PRE.push(() => { im.count = def; im.visible = true; });
  im.reveal = k => { im.count = Math.round(N * clamp(k, 0, 1)); return im; };
  im.at = k => { const i = clamp(Math.floor(k * (N - 1)), 0, N - 1); return P[i]; };
  return im;
}
const circle = (cx, cz, r, loops = 1, n = 18, jit = 0) => { const p = []; for (let i = 0; i <= n * loops; i++) { const a = i / n * Math.PI * 2, rr = r + Math.sin(i * 1.7) * jit; p.push([cx + Math.cos(a) * rr, cz + Math.sin(a) * rr]); } return p; };

// ───────── the street ─────────
const LEFT_PATH = [[0, 2.6], [-2, 5.2], [-30, 5.4], [-60, 5.0], [-90, 5.4], [-104, 6.4], [-122, 4]];
function street() {
  const winMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd98a').multiplyScalar(1.4), toneMapped: false });
  const g = grp(nightSky(), at(floor(300, 160, TEX.grass('#2f6a3a'), 6), 0, -0.03, -20), at(floor(300, 8, TEX.concrete('#8f8c87'), 5), 0, 0.02, 7), at(floor(300, 14, TEX.road(), 6), 0, 0.01, 18));
  for (let i = -14; i <= 14; i++) g.add(at(box(4, 0.04, 0.6, '#ffe45c'), i * 9, 0.04, 18));
  const COLS = [['#f2c7d0', '#b84a5a'], ['#bfe3ff', '#2f5f9a'], ['#fff0b8', '#c9822a'], ['#d6f2c4', '#3f8a4a'], ['#e4d0ff', '#6a4ab0'], ['#ffd9c2', '#b8603a']];
  const house = (c, r) => { const h = grp(at(box(10, 7, 8, c, 0.1), 0, 3.5, 0)); const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 6.6, 3.6, 4, 1), mat(r)); roof.rotation.y = Math.PI / 4; roof.scale.set(1.08, 1, 0.86); roof.position.y = 8.8; h.add(roof); h.add(at(box(2.4, 4.6, 0.3, '#5a3524'), 0, 2.3, 4.05)); for (const x of [-3.2, 3.2]) { const w = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.0, 0.2), winMat); w.position.set(x, 4.0, 4.05); h.add(w, at(box(2.5, 0.2, 0.3, '#f4f4f4'), x, 2.95, 4.1)); } return h; };
  for (let i = -6; i <= 6; i++) { if (i === -2) continue; const [c, r] = COLS[(i + 12) % 6]; g.add(at(house(c, r), i * 14, 0, -2)); if (i % 2 === 0 && i !== 0 && i !== 2) g.add(at(tree(9, '#2f7a3a'), i * 14 + 7, 0, -6)); }
  for (let i = -7; i <= 7; i++) { const [c, r] = COLS[(i + 13) % 6]; g.add(at(house(c, r), i * 14 + 7, 0, 36, Math.PI)); }
  for (let i = -6; i <= 5; i++) g.add(at(lampPost(10), i * 14 + 7, 0, 10.6));
  const bakery = building(14, 12, 8, '#f8c5c7', { sign: 'BAKERY', signFg: '#e84b6a', awning: '#e84b6a', windows: [2, 1], doorColor: '#e84b6a' });
  g.add(at(bakery, -28, 0, -2));
  const r = rng(7); for (let i = 0; i < 26; i++) g.add(at(tree(9 + r() * 6, '#1f4a2a'), -104 - r() * 46, 0, -14 + r() * 26));
  // roses in Mrs. Lopez's yard (house x = 28)
  const roses = grp(at(bush('#2f7a3a'), 0, 0, 0)); for (let i = 0; i < 7; i++) roses.add(at(new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), mat('#e8413c')), Math.cos(i) * 0.9, 1.0 + (i % 3) * 0.25, Math.sin(i * 2.1) * 0.6));
  g.add(at(roses, 28, 0, 6.4));
  // trails
  const T = {};
  T.lopez = trail(g, circle(28, 6.4, 2.4, 3, 20, 0.3), COL.lopez, { stride: 0.9 });
  const mp = []; for (let i = -6; i <= 6; i++) { if (i === -2) continue; mp.push([i * 14 - 4, 8.5], [i * 14, 2.6], [i * 14 + 4, 8.5]); }
  T.mail = trail(g, mp, COL.mail, { stride: 1.1 });
  T.gold = [
    [[0, 2.6], [-6, 7], [-28, 7.6], [-28, 2.4]], [[0, 2.6], [8, 9], [12, 26], [7, 32]], [[0, 2.6], [20, 9.5], [42, 9], [56, 2.6]],
    [[-28, 2.4], [-36, 9.8], [-50, 26], [-49, 32]], [[0, 2.6], [-4, 10], [-14, 24], [-21, 32]], [[28, 2.6], [30, 8], [14, 9.8], [0, 2.6]],
    [[56, 2.6], [64, 10], [80, 14], [84, 2.6]], [[-56, 2.6], [-44, 10], [-28, 9], [-14, 2.6]],
  ].map(p => trail(g, p, COL.gpa, { stride: 1.05, op: 0.85, bright: 1.2 }));
  T.left = trail(g, LEFT_PATH, COL.gpa, { stride: 1.0, bright: 2.0 });
  T.gpaNow = trail(g, LEFT_PATH, COL.gpa, { stride: 1.0, bright: 2.4, hidden: true, shift: -0.05 });
  T.meNow = trail(g, LEFT_PATH, COL.me, { stride: 1.0, hidden: true, shift: 1.2 });
  T.mine = trail(g, [[0, 2.6], [1, 6], [3, 8], [1, 6]], COL.me, { stride: 0.8 });
  // the way home: three trails side by side coming back from the woods
  const HOME = [[-122, 6], [-100, 7.6], [-60, 7.4], [-20, 7.2], [-2, 6], [0, 2.6]];
  T.homeGma = trail(g, HOME, COL.gma, { stride: 1.0, shift: -1.0, op: 0.75, hidden: true });
  T.homeGpa = trail(g, HOME, COL.gpa, { stride: 1.0, bright: 2.2, hidden: true });
  const dance = []; for (let i = 0; i <= 120; i++) { const u = i / 120, x = lerp(-60, -6, u), a = i * 0.55; dance.push([x + Math.cos(a) * 1.6, 9.6 + Math.sin(a) * 1.6]); }
  T.dance = trail(g, dance, COL.me, { stride: 0.55, size: 0.9, hidden: true });
  return { group: g, light: 'night', T };
}

// ───────── living room with a fridge and a couch-to-fridge highway ─────────
function living() {
  const S = SETS.livingRoom(); const g = S.group;
  g.add(at(grp(at(box(3.6, 7.4, 2.6, '#eef2f4', 0.15), 0, 3.7, 0), at(box(0.18, 2.2, 0.2, '#9aa3ad'), -1.4, 5.2, 1.35), at(box(0.18, 2.2, 0.2, '#9aa3ad'), -1.4, 2.2, 1.35), at(box(3.62, 0.08, 2.62, '#c9d0d6'), 0, 4.6, 0)), 7, 0, -4.4));
  const r = rng(3), T = [];
  for (let k = 0; k < 7; k++) { const j = () => (r() - 0.5) * 1.6; T.push(trail(g, [[-4 + j(), -1.2 + j() * 0.5], [1.5 + j(), 0.6 + j()], [6.5 + j() * 0.6, -2.4]], COL.me, { stride: 0.95, op: 0.9 })); }
  return { group: g, light: 'warm', T };
}

// ───────── the woods: a clearing path up to a giant old tree, and a view of the town far below ─────────
const W_PATH = [[8, 18], [-5, 6], [5, -8], [-4, -24], [0, -40.5]];
const W_GMA = [[34, -6], [18, -7], [6.4, -8.6], [-3.4, -24.6], [0.6, -41]];
function woods() {
  const g = grp(nightSky(), at(floor(260, 84, TEX.grass('#1d3a26'), 8), 0, -0.02, -14));
  const r = rng(11);
  for (let i = 0; i < 90; i++) {
    const x = (r() - 0.5) * 140, z = 22 - r() * 74;
    if (Math.abs(x) < 13) continue; if (x > 10 && x < 40 && z > -12 && z < -1) continue;
    g.add(at(tree(10 + r() * 8, r() < 0.5 ? '#1f4a2a' : '#26562f'), x, 0, z));
  }
  // the giant tree
  const big = grp(at(box(4.6, 17, 4.6, '#5e3c22', 0.2), 0, 8.5, 0));
  for (const [x, z, ry] of [[2.6, 1.4, 0.5], [-2.6, 1.2, -0.5], [0, 2.6, 0], [2.4, -1.8, 2.4], [-2.4, -1.8, -2.4]]) big.add(at(box(1.3, 0.9, 3.4, '#5e3c22', 0.15), x, 0.4, z, ry));
  for (const p of [[0, 19, 0, 8], [6, 16, 1, 6], [-6, 16.5, -1, 6.4], [0, 23, -1, 6], [3, 17, -5, 6], [-3, 17, 4, 5.4]]) { const s = new THREE.Mesh(new THREE.SphereGeometry(p[3], 14, 10), mat('#24502c')); s.position.set(p[0], p[1], p[2]); big.add(s); }
  const carve = canvasTex(256, 256, (c, w) => {
    c.fillStyle = '#4a2c16'; c.fillRect(0, 0, w, w); c.strokeStyle = '#d8a86a'; c.lineWidth = 12; c.beginPath(); const x = 128, y = 70;
    c.moveTo(x, y + 150); c.bezierCurveTo(x - 140, y + 60, x - 90, y - 50, x, y + 20); c.bezierCurveTo(x + 90, y - 50, x + 140, y + 60, x, y + 150); c.stroke();
    c.fillStyle = '#ffd99a'; c.font = '900 54px Montserrat'; c.textAlign = 'center'; c.fillText('G + R', 128, 140); c.font = '900 28px Montserrat'; c.fillText('FOREVER', 128, 182);
  });
  const cm = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: carve }));
  cm.position.set(0, 5.2, 2.32); big.add(cm);
  g.add(at(big, 0, 0, -46));
  const SEAT = [2.6, 0.9, -51]; g.add(at(box(7, 0.9, 1.5, '#5e3c22', 0.15), 0, 0.45, -51));
  const tl = new THREE.PointLight('#ffd9a0', 0, 34, 1.2); tl.position.set(0, 7, -38); g.add(tl); PRE.push(() => { tl.intensity = 60; });
  // the town far below (in +z, past the drop at z = 24)
  const town = grp(), tr = rng(5), cols = [COL.gpa, COL.me, COL.gma, COL.lopez, COL.mail];
  for (let i = 0; i < 160; i++) {
    const x = (tr() - 0.5) * 300, z = -(90 + tr() * 220), h = 3 + tr() * 4;
    town.add(at(box(6, h, 6, ['#1c2236', '#232a40', '#1a1f30'][i % 3]), x, h / 2, z));
    if (tr() < 0.7) town.add(at(box(1.6, 1.2, 0.2, glow('#ffd98a', 1.4)), x + (tr() - 0.5) * 3, h * 0.6, z + 3.05));
  }
  for (let i = 0; i < 70; i++) { const x0 = (tr() - 0.5) * 300, z0 = -(90 + tr() * 220), x1 = x0 + (tr() - 0.5) * 60, z1 = z0 + (tr() - 0.5) * 60, L = Math.hypot(x1 - x0, z1 - z0);
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.2, L), new THREE.MeshBasicMaterial({ color: new THREE.Color(cols[i % 5]).multiplyScalar(1.6), toneMapped: false })); m.position.set((x0 + x1) / 2, 0.2, (z0 + z1) / 2); m.rotation.y = Math.atan2(x1 - x0, z1 - z0); town.add(m); }
  town.add(at(floor(400, 280, TEX.grass('#0f1a14'), 10), 0, 0, -200));
  g.add(at(town, 0, -20, 0));
  const T = {
    gpa: trail(g, W_PATH, COL.gpa, { stride: 1.0, bright: 2.2 }),
    gma: trail(g, W_GMA, COL.gma, { stride: 1.0, op: 0.7, bright: 1.4, hidden: true }),
    me: trail(g, W_PATH, COL.me, { stride: 1.0, hidden: true, shift: 1.3 }),
  };
  return { group: g, light: 'woods', T, SEAT };
}
const face = (p, back = false) => p[2] + (back ? Math.PI : 0);

start(() => {
  const ST = street(), LR = living(), WD = woods();
  const SC = cast(ST, ['me', 'gpa', 'lopez', 'mail']), LC = cast(LR, ['me', 'gpa']), WC = cast(WD, ['me', 'gpa']);
  const T = ST.T, WT = WD.T;
  const chips = prop(box(0.9, 1.2, 0.4, '#e8413c', 0.08)); LR.group.add(chips);
  const spW = makeSparkles(WD.group, 6), spS = makeSparkles(ST.group, 6), bangW = makeEmote(WD.group, '!', '#ffd23f'), heartW = makeEmote(WD.group, '♥', '#ff8fd0'), noteS = makeEmote(ST.group, '♪', '#5fe8ff');
  const allGold = k => T.gold.forEach(t => t.reveal(k));

  // ═══════════════ THE RULE ═══════════════
  shot({ line: 'In this town, every step you take leaves a glowing footprint. Forever.', set: ST, sfx: [['sparkle', 'glowing', 0.5], ['whoosh', 'Forever', 0.4]], cam: { pos: [24, 24, 44], look: [0, 0, 6], fov: 50, blur: 0.03, to: { pos: [14, 16, 34] }, ease: 'out' },
    act(lt, c) { SC.lopez.reset().place(28 + Math.cos(c.t) * 2.4, 6.4 + Math.sin(c.t) * 2.4, -c.t).walk(c.t); } });
  shot({ line: 'The sidewalks are covered in them.', set: ST, cam: { pos: [-14, 1.4, 8], look: [6, 0, 6], fov: 52, blur: 0.04, to: { pos: [-10, 1.4, 8] } },
    act(lt, c) { } });
  shot({ line: "Mrs. Lopez's footprints go in circles around her roses.", set: ST, sfx: [['boing', 'circles', 0.4]], cam: { pos: [28, 11, 22], look: [28, 1.5, 5.5], fov: 50, blur: 0.04 },
    act(lt, c) { const a = c.t * 0.9; SC.lopez.reset().place(28 + Math.cos(a) * 2.4, 6.4 + Math.sin(a) * 2.4, -a).walk(c.t).setFace('happy'); } });
  shot({ line: "The mailman's go to every single door.", set: ST, sfx: [['ding', 'door', 0.5]], cam: { pos: [34, 7, 22], look: [10, 2, 5], fov: 54, blur: 0.03 },
    act(lt, c) { const u = lt / c.d, x = 14 + u * 8, z = 8.5 - Math.abs(Math.sin(u * Math.PI)) * 5.6; SC.mail.reset().place(x, z, u < 0.5 ? Math.PI * 0.85 : Math.PI * 0.15).walk(c.t).setFace('grin'); } });
  shot({ line: 'And mine? Couch to fridge. Fridge to couch.', set: LR, sfx: [['pop', 'fridge', 0.4], ['pop', ['fridge', 2], 0.4]], cam: { pos: [0, 8, 17], look: [2, 2.2, -2.5], fov: 56, blur: 0.03 },
    act(lt, c) { const k = remap(lt, c.w('Couch'), c.w('Fridge')), back = lt > c.w('Fridge'); const u = back ? 1 - remap(lt, c.w('Fridge'), c.d) : k;
      LC.me.reset().place(lerp(-3.5, 6.2, u), lerp(-1, -1.6, u) + Math.sin(u * Math.PI) * 1.6, back ? -Math.PI / 2 : Math.PI / 2).walk(c.t).setFace('blank'); } });
  shot({ line: "That's basically it.", set: LR, sfx: [['sad', 'it', 0.3]], cam: frame(-4, -2.4, { size: 'medium', side: 8 }),
    act(lt, c) { LC.me.reset().place(-4, -2.4, 0).sit(1.5).idle(c.t).setFace('sus'); } });

  // ═══════════════ GRANDPA'S TRAIL ═══════════════
  shot({ line: "But Grandpa's footprints are everywhere. He's lived here eighty years.", set: ST, sfx: [['sparkle', 'everywhere', 0.5]], cam: { pos: [6, 30, 40], look: [-6, 0, 10], fov: 54, blur: 0.02, to: { pos: [2, 34, 46] } },
    act(lt, c) { allGold(remap(lt, 0, c.d * 0.6) * 0.999 + 0.001); SC.gpa.reset().place(2, 4.4, 0.3).pose('wave').idle(c.t).setFace('happy'); } });
  shot({ line: "And there's one trail nobody can explain.", set: ST, sfx: [['rise', 'explain', 0.4]], cam: { pos: [-60, 4, 16], look: [-100, 1, 5], fov: 50, blur: 0.04, to: { pos: [-80, 4, 16] } },
    act(lt, c) { } });
  shot({ line: "Every night at midnight, Grandpa's footprints leave the house.", set: ST, sfx: [['tick', 'midnight', 0.6]], cam: { pos: [3, 4.2, 17], look: [-3, 2.6, 4.6], fov: 50, blur: 0.04 },
    act(lt, c) { T.left.visible = false; const k = remap(lt, c.w('footprints'), c.d) * 0.07; T.gpaNow.reveal(k); const p = T.gpaNow.at(k);
      SC.gpa.reset().place(p[0], p[1], p[2]).walk(c.t, 0.5).setFace('smile'); } });
  shot({ line: 'They go up the hill and into the woods.', set: WD, sfx: [['whoosh', 'woods', 0.4]], cam: { pos: [14, 9, 30], look: [-2, 2, -20], fov: 50, blur: 0.03, to: { pos: [10, 7, 24] } },
    act(lt, c) { } });
  shot({ line: 'I asked him where he goes. He just winked.', set: LR, sfx: [['ding', 'winked', 0.5]], cam: frame(-1, 1, { size: 'medium', side: -12, dist: 1.1 }),
    act(lt, c) { const w = lt > c.w('winked'); LC.me.reset().place(-3, 1, 0.9).pose(w ? 'shrug' : 'open').idle(c.t).setFace(w ? 'sus' : 'talk'); LC.gpa.reset().place(1.5, 1, -0.9).idle(c.t).setFace(w ? 'wink' : 'smile'); } });

  // ═══════════════ FOLLOWING ═══════════════
  shot({ line: 'So one night, I followed them.', set: ST, sfx: [['tick', 'night', 0.4]], cam: { pos: [7, 4.4, 16], look: [-3, 2.6, 4.6], fov: 50, blur: 0.04 },
    act(lt, c) { const k = remap(lt, 0.2 * c.d, c.d) * 0.05; T.meNow.reveal(k); const p = T.meNow.at(k); SC.me.reset().place(p[0], p[1], p[2]).walk(c.t, 0.5).setFace('serious'); } });
  shot({ line: 'Past the bakery. Past the last house. Past the last streetlight.', set: ST, sfx: [['whoosh', 'bakery', 0.3], ['whoosh', 'house', 0.3], ['whoosh', 'streetlight', 0.4]], cam: (lt, c) => {
      const k = lerp(0.25, 0.86, lt / c.d), p = T.meNow.at(k); return { pos: [p[0] + 3, 4.2, p[1] + 12], look: [p[0] - 2, 2.6, p[1]], fov: 50, blur: 0.03 }; },
    act(lt, c) { const k = lerp(0.25, 0.86, lt / c.d); T.meNow.reveal(k); const p = T.meNow.at(k); SC.me.reset().place(p[0], p[1], p[2]).walk(c.t, 0.6).setFace(lt > 0.7 * c.d ? 'worried' : 'serious'); } });
  shot({ line: 'In the woods, his footprints were the only light.', set: WD, cam: (lt, c) => { const p = WT.me.at(lerp(0.05, 0.24, lt / c.d)); return { pos: [p[0] + 4, 6, p[1] + 13], look: [p[0] - 1, 2.4, p[1] - 3], fov: 50, blur: 0.03 }; },
    act(lt, c) { const k = lerp(0.05, 0.24, lt / c.d); WT.me.reveal(k); const p = WT.me.at(k); WC.me.reset().place(p[0], p[1], p[2]).walk(c.t, 0.5).setFace('worried'); } });
  shot({ line: 'My heart was pounding.', set: WD, sfx: [['thud', 'heart', 0.5], ['thud', 'pounding', 0.5]], cam: () => { const p = WT.me.at(0.26); return frame(p[0], p[1], { size: 'close', facing: p[2], side: 10 }); },
    act(lt, c) { WT.me.reveal(0.26); const p = WT.me.at(0.26); WC.me.reset().place(p[0], p[1], p[2]).idle(c.t).setFace('scream'); } });
  shot({ line: 'Halfway up, a second set of footprints joined his. Smaller. Lighter.', set: WD, sfx: [['sparkle', 'second', 0.6]], cam: () => { const p = WT.me.at(0.34); return { pos: [p[0] + 7, 6.5, p[1] + 9], look: [p[0], 2, p[1] - 3], fov: 52, blur: 0.03 }; },
    act(lt, c) { WT.me.reveal(0.34); WT.gma.reveal(remap(lt, c.w('second'), c.d) * 0.45); const p = WT.me.at(0.34); WC.me.reset().place(p[0], p[1], p[2] + 1.2).pose({ head: [26, 0, 0] }).idle(c.t).setFace('wow'); } });
  shot({ line: "Grandma's.", set: WD, sfx: [['sad', "Grandma's", 0.4]], cam: () => { const p = WT.me.at(0.34); return frame(p[0], p[1], { size: 'face', facing: p[2] + 1.2, side: 10, push: 0.05 }); },
    act(lt, c) { WT.me.reveal(0.34); WT.gma.reveal(0.45); const p = WT.me.at(0.34); WC.me.reset().place(p[0], p[1], p[2] + 1.2).idle(c.t).setFace('sad'); } });
  shot({ line: 'The trail stopped at a giant old tree.', set: WD, sfx: [['rise', 'giant', 0.5]], cam: { pos: [-9, 5, -12], look: [0, 9, -46], fov: 54, blur: 0.02, to: { pos: [-7, 5, -17] } },
    act(lt, c) { WT.gma.reveal(1); WT.me.reveal(0.9); const p = WT.me.at(0.9); WC.me.reset().place(p[0], p[1], p[2]).pose({ head: [-20, 0, 0] }).idle(c.t).setFace('wow'); } });
  shot({ line: 'Carved in the bark: G plus R. Forever.', set: WD, sfx: [['sparkle', 'Forever', 0.5]], cam: { pos: [0.6, 5.3, -38.6], look: [0, 5.2, -43.6], fov: 44, blur: 0.3, to: { pos: [0.3, 5.25, -39.6] } },
    act(lt, c) { WT.gma.reveal(1); } });
  shot({ line: 'They came here together every night for fifty years.', set: WD, cam: { pos: [7, 16, -10], look: [0, 0, -34], fov: 52, blur: 0.02 },
    act(lt, c) { WT.gma.reveal(1); WT.me.reveal(0.9); const p = WT.me.at(0.9); WC.me.reset().place(p[0], p[1], p[2]).idle(c.t).setFace('sad'); heartW.at(lt - 0.6, { root: { scale: { x: 1 }, position: new THREE.Vector3(0, 9, -44) } }, 1.6); } });
  shot({ line: 'And after she was gone, Grandpa kept coming. Alone.', set: WD, sfx: [['sad', 'Alone', 0.5]], cam: frame(-0.5, -38, { size: 'close', facing: 0.2, side: 14 }),
    act(lt, c) { WT.gma.reveal(1); WT.me.reveal(0.95); WC.me.reset().place(-0.5, -38, 0.2).idle(c.t).setFace('cry'); } });

  // ═══════════════ GRANDPA ═══════════════
  shot({ line: 'Then I heard footsteps behind me.', set: WD, sfx: [['thud', 'footsteps', 0.4], ['thud', 'behind', 0.4]], cam: frame(-0.5, -38, { size: 'medium', facing: 0.2, side: -18 }),
    act(lt, c) { WT.gma.reveal(1); WT.me.reveal(0.95); const tr = remap(lt, c.w('behind'), c.w('behind') + 0.6); WC.me.reset().place(-0.5, -38, 0.2 + E.out(tr) * Math.PI * 0.8).idle(c.t).setFace('shock'); bangW.at(lt - c.w('behind'), WC.me, 1.2); } });
  shot({ line: "It was Grandpa. He wasn't mad.", set: WD, cam: frame(1, -30, { size: 'medium', facing: Math.PI, side: 12 }),
    act(lt, c) { WT.gma.reveal(1); WC.gpa.reset().place(1, -30, Math.PI).idle(c.t).setFace('smile'); WC.me.reset().place(-0.5, -36, 0.1).idle(c.t).setFace('worried'); } });
  shot({ line: 'He just sat down on a root and patted the spot next to him.', set: WD, sfx: [['pop', 'patted', 0.4]], cam: { pos: [-1, 5.5, -64], look: [-1, 2.6, -50], fov: 50, blur: 0.04 },
    act(lt, c) { WT.gma.reveal(1); const pat = lt > c.w('patted') ? Math.abs(Math.sin(c.t * 9)) : 0; WC.gpa.reset().place(1.6, -51, Math.PI).sit(0.9).pose({ aL: [42 + pat * 18, 30] }).idle(c.t).setFace('happy'); WC.me.reset().place(-3.6, -50.4, Math.PI - 0.5).idle(c.t).setFace('smile'); } });
  shot({ line: 'From up there, we could see the whole town glowing.', set: WD, sfx: [['sparkle', 'glowing', 0.6]], cam: { pos: [-9, 7, -42], look: [7, 0.2, -62], fov: 54, blur: 0.02, to: { pos: [-9.4, 7.4, -41] } },
    act(lt, c) { WT.gma.reveal(1); WC.gpa.reset().place(1.6, -51, Math.PI).sit(0.9).idle(c.t).setFace('happy'); WC.me.reset().place(-1.6, -51, Math.PI).sit(0.9).pose({ head: [-6, 0, 0] }).idle(c.t).setFace('wow'); } });
  shot({ line: 'Every glowing line was someone, walking to someone they love.', set: ST, cam: { pos: [-14, 64, 34], look: [-10, 0, 6], fov: 58, blur: 0.02, to: { pos: [-4, 58, 30] } },
    act(lt, c) { } });

  // ═══════════════ HOME ═══════════════
  shot({ line: "On the way home, there were two new sets of footprints, right next to Grandma's.", set: ST, sfx: [['ding', "Grandma's", 0.5]], cam: (lt, c) => { const k = lerp(0.35, 0.55, lt / c.d), p = T.homeGpa.at(k); return { pos: [p[0] + 9, 6, 22], look: [p[0] - 3, 1.4, 6], fov: 50, blur: 0.03 }; },
    act(lt, c) { T.left.visible = false; const k = lerp(0.35, 0.55, lt / c.d); T.homeGma.reveal(1); T.homeGpa.reveal(k); const p = T.homeGpa.at(k);
      SC.gpa.reset().place(p[0], p[1], p[2]).walk(c.t, 0.5).setFace('happy'); SC.me.reset().place(p[0] - 1, p[1] + 2.3, p[2]).walk(c.t, 0.5).setFace('grin'); T.dance.reveal(remap(k, 0.3, 0.6) * 0.5); } });
  shot({ line: 'Well. Mine mostly went in circles. I was dancing.', set: ST, sfx: [['boing', 'circles', 0.5], ['sparkle', 'dancing', 0.5]], cam: { pos: [-22, 7, 24], look: [-30, 1.6, 8], fov: 52, blur: 0.03 },
    act(lt, c) { T.left.visible = false; T.homeGma.reveal(1); T.homeGpa.reveal(0.62); const i = lerp(0.42, 0.62, lt / c.d), a = i * 120 * 0.55, x = lerp(-60, -6, i);
      T.dance.reveal(i); SC.me.reset().place(x + Math.cos(a) * 1.6, 9.6 + Math.sin(a) * 1.6, a + Math.PI).pose('cheer').walk(c.t, 0.6).setFace('laugh');
      const g = T.homeGpa.at(0.5 + lt / c.d * 0.1); SC.gpa.reset().place(g[0] + 6, g[1], g[2]).walk(c.t, 0.4).setFace('laugh'); noteS.at(lt % 1.2, SC.me, 1.2); } });
});
