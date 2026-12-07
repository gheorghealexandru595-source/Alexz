// story.js: the streetlights run on hugs. Nobody hugs anymore, so the town is dark, until a six-year-old named Rosie moves in
// and hugs everything; when she gets sick, the whole street hugs outside her window so her room is never dark.
import { start, shot as kitShot, frame, WORDS, cap, LIGHTS } from './core.js';
import { makeAvatar } from './avatar.js';
import { SETS, TEX, floor, tree, table, chair, bench, building, door, trashCan, lampPost } from './sets.js';
import { nightSky } from './night.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, grp, at, mat, glow, sign, rng, canvasTex, PRE } from './util.js';
import * as THREE from 'three';

LIGHTS.dim = { amb: 0.32, hemi: 0.22, sun: 0.35, dir: [-6, 16, 8], sunColor: '#7f90c0', bg: '#070a14', exposure: 0.9 };

const LOOK = {
  me: { seed: 321, skin: 'light', hair: 'swoop', hairColor: '#2b1b14', top: 'hoodie', topColor: '#2b2f38', bottom: 'jeans', bottomColor: '#3f5f9a' },
  rosie: { seed: 322, skin: 'tan', hair: 'ponytail', hairColor: '#c9822a', top: 'dress', topColor: '#ffd23f', bottom: 'skirt', bottomColor: '#ffd23f', height: 0.66 },
  rosiePJ: { seed: 322, skin: 'tan', hair: 'ponytail', hairColor: '#c9822a', top: 'tee', topColor: '#ff9ad1', bottom: 'slacks', bottomColor: '#ff9ad1', height: 0.66 },
  mail: { seed: 323, skin: 'brown', hair: 'short', hairColor: '#17110f', top: 'shirt', topColor: '#3d6fe0', bottom: 'shorts', bottomColor: '#2b3a6b', cap: '#3d6fe0', height: 1.1 },
  grump: { seed: 324, skin: 'fair', hair: 'bald', top: 'sweater', topColor: '#5a5f6a', sleeves: 'long', bottom: 'slacks', bottomColor: '#2b2f38', glasses: true, height: 1.12 },
  baker: { seed: 325, skin: 'tan', hair: 'bald', top: 'shirt', topColor: '#f4f4f4', bottom: 'slacks', bottomColor: '#2b2f38', cap: '#ffffff', height: 1.12 },
  driver: { seed: 326, skin: 'deep', hair: 'dreads', hairColor: '#17110f', top: 'vest', topColor: '#f2b01e', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.12 },
  teach: { seed: 327, skin: 'light', hair: 'buns', hairColor: '#6b3a1f', top: 'cardigan', topColor: '#7b3fc4', inner: '#f4f4f4', sleeves: 'long', bottom: 'skirt', bottomColor: '#2b2f38', glasses: true, height: 1.1 },
  kid: { seed: 328, skin: 'brown', hair: 'spiky', hairColor: '#17110f', top: 'tee', topColor: '#2e9e59', bottom: 'shorts', bottomColor: '#2b3a6b' },
  old1: { seed: 329, skin: 'light', hair: 'swoop', hairColor: '#d9d9d9', top: 'vest', topColor: '#8a5a34', sleeves: 'long', bottom: 'slacks', bottomColor: '#5a5f6a', height: 1.08 },
  old2: { seed: 330, skin: 'tan', hair: 'buzz', hairColor: '#d9d9d9', top: 'sweater', topColor: '#2f5f9a', sleeves: 'long', bottom: 'slacks', bottomColor: '#5a5f6a', glasses: true, height: 1.1 },
  nb: { seed: 331, skin: 'deep', hair: 'long', hairColor: '#17110f', top: 'shirt', topColor: '#e84b6a', bottom: 'jeans', bottomColor: '#3f5f9a', height: 1.1 },
  cool: { seed: 332, skin: 'tan', hair: 'messy', hairColor: '#17110f', top: 'zip', topColor: '#17181c', bottom: 'jeans', bottomColor: '#2b2f38', glasses: '#17181c' },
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
function makeDog(parent, o = {}) {
  const C = o.color || '#d9a55a', M = o.muzzle || '#e2d8c8', DK = o.ear || '#a8763a';
  const D = grp(), body = grp(); body.position.y = 1.7; D.add(body);
  body.add(at(box(1.9, 1.5, 3.4, C, 0.4), 0, 0, 0));
  const head = grp(); head.position.set(0, 0.9, 1.9); body.add(head);
  head.add(at(box(1.5, 1.4, 1.4, C, 0.35), 0, 0.2, 0.2), at(box(0.95, 0.55, 0.9, M, 0.2), 0, -0.05, 1.2), at(box(0.36, 0.26, 0.2, '#17120f', 0.08), 0, 0.17, 1.68));
  const jaw = grp(); jaw.position.set(0, -0.3, 0.8); head.add(jaw); jaw.add(at(box(0.85, 0.24, 0.85, M, 0.1), 0, -0.1, 0.45), at(box(0.5, 0.05, 0.5, '#c94a5a'), 0, 0.04, 0.5));
  const eyes = [-1, 1].map(s => { const e = box(0.22, 0.28, 0.06, '#17120f'); e.position.set(s * 0.38, 0.5, 0.93); head.add(e); head.add(at(box(0.34, 0.1, 0.06, o.brow || '#e8e2d6'), s * 0.38, 0.76, 0.93)); return e; });
  const ears = [-1, 1].map(s => { const e = o.cat ? box(0.4, 0.55, 0.25, DK, 0.05) : box(0.32, 0.95, 0.65, DK, 0.15); e.position.set(s * (o.cat ? 0.5 : 0.86), o.cat ? 1.05 : 0.2, 0.1); e.rotation.z = o.cat ? s * -0.25 : s * 0.18; head.add(e); return e; });
  const legs = [[-0.6, 1.2], [0.6, 1.2], [-0.6, -1.2], [0.6, -1.2]].map(([x, z]) => { const l = box(0.45, 1.5, 0.45, C, 0.1); l.position.set(x, -0.95, z); body.add(l); return l; });
  const tail = grp(at(box(0.3, 0.3, 1.3, C, 0.1), 0, 0, -0.6)); tail.position.set(0, 0.45, -1.7); tail.rotation.x = o.cat ? -0.9 : -0.5; body.add(tail);
  parent.add(D); prop(D);
  D.at = (x, z, ry, t, q = {}) => {
    D.show(); D.position.set(x, q.y || 0, z); D.rotation.y = ry; D.scale.setScalar(o.size || 1);
    const lie = q.lie || 0; body.position.y = lerp(1.7, 0.75, lie); legs.forEach(l => { l.scale.y = lerp(1, 0.35, lie); l.position.y = lerp(-0.95, -0.45, lie); l.rotation.x = q.walk ? Math.sin(t * 9 + l.position.x * 3 + l.position.z) * 0.5 : 0; });
    body.position.y += q.walk ? Math.abs(Math.sin(t * 9)) * 0.08 : Math.sin(t * 1.5) * 0.03;
    head.rotation.set((q.look ? q.look[1] : 0) + (q.sleep ? 0.35 : 0) - (q.bark ? 0.25 : 0), q.look ? q.look[0] : 0, q.tilt || 0);
    jaw.rotation.x = q.bark ? 0.45 + Math.abs(Math.sin(t * 14)) * 0.2 : q.talk ? Math.abs(Math.sin(t * 11)) * 0.35 : 0;
    eyes.forEach(e => { e.scale.y = q.sleep ? 0.15 : (Math.sin(t * 0.9) > 0.97 ? 0.2 : 1); e.scale.x = q.happy ? 1.3 : 1; });
    tail.rotation.y = q.wag ? Math.sin(t * 16) * 0.6 : Math.sin(t * 1.2) * 0.1;
    return D;
  };
  D.headWorld = () => head.getWorldPosition(new THREE.Vector3());
  return D;
}

const HUG = { aL: [85, -32], aR: [85, -32] };
// two avatars hugging: a at x, b facing it
function hugPair(a, b, x, z, c, ra = Math.PI / 2, gap = 1.6, faces = ['happy', 'happy']) { a.reset().place(x - gap / 2, z, ra).pose(HUG).idle(c.t, 0.4).setFace(faces[0]); b.reset().place(x + gap / 2, z, ra + Math.PI).pose(HUG).idle(c.t, 0.4).setFace(faces[1]); }

start(() => {
  const ST = street(), cls = SETS.classroom({ board: ['HUG DAY', 'everyone!'] });
  const LX = i => -35 + i * 10, LZ = 3.4;
  const lamps = [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const l = at(lamp(11), LX(i), 0, LZ); ST.group.add(l); return l; });
  const lampLight = lamps.map(l => { const p = new THREE.PointLight('#ffe2a0', 0, 22, 1.2); p.position.set(l.position.x, 10, l.position.z); ST.group.add(p); return p; });
  const tree0 = at(tree(9, '#2f7a3a'), -20, 0, 6); ST.group.add(tree0);
  const hydrant = grp((() => { const h = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.6, 1.8, 12), mat('#e8413c')); h.position.y = 0.9; return h; })(), at(box(1.4, 0.3, 0.3, '#e8413c'), 0, 1.2, 0)); ST.group.add(at(hydrant, 10, 0, 6.6));
  const SC = cast(ST, ['me', 'rosie', 'rosiePJ', 'mail', 'grump', 'baker', 'driver', 'teach', 'kid', 'old1', 'old2', 'nb', 'cool']), CC = cast(cls, ['teach', 'kid', 'me']);
  const dog = makeDog(ST.group, { color: '#c9822a', size: 0.8 });
  const box0 = prop(box(1.6, 1.2, 1.4, '#b9783f', 0.05)); SC.rosie.handR.add(box0); box0.position.set(-0.6, -0.4, 0.7);
  const phone = prop(grp(at(box(0.62, 0.14, 1.05, '#1b1d22', 0.05), 0, 0, 0), at(box(0.5, 0.02, 0.9, glow('#8fd8ff', 1.5)), 0, 0.08, 0))); SC.nb.handR.add(phone); phone.position.set(0, -0.2, 0.32);
  const spS = makeSparkles(ST.group, 4), heart = makeEmote(ST.group, '♥', '#ff3b6b'), heart2 = makeEmote(ST.group, '♥', '#ff3b6b'), bang = makeEmote(ST.group, '!', '#ff3b30');
  // light the lamps: on = list of lamp indices with the local time each one switched on (or -9 = already on)
  const LIGHT = (lt, on = [], street = 0) => { lamps.forEach((l, i) => { const e = on.find(o => o[0] === i); const k = e ? E.out(remap(lt, e[1], e[1] + 0.25)) : 0; l.level(lerp(0.03, 1, k)); lampLight[i].intensity = 30 * k; }); ST.level(street); };
  const ALL = (t0 = -9) => lamps.map((_, i) => [i, t0 + i * 0.12]);
  const SOFAR = { intro: [[2, -9]], grump: [[2, -9], [4, -9]], baker: [[2, -9], [4, -9], [3, -9]], driver: [[2, -9], [4, -9], [3, -9], [5, -9]], dog: [[2, -9], [4, -9], [3, -9], [5, -9], [6, -9]], me: [[2, -9], [4, -9], [3, -9], [5, -9], [6, -9], [1, -9]] };
  const ding = (sp, lt, t0, x) => sp.at(lt - t0, [x, 9, LZ], 1.2);

  // ═══════════════ THE RULE ═══════════════
  shot({ line: "In this town, the streetlights don't run on electricity.", set: ST, light: 'dim', sfx: [['whoosh', 'town', 0.5]], cam: { pos: [26, 14, 34], look: [-4, 4, 8], fov: 52, blur: 0.03, to: { pos: [14, 8, 24] }, ease: 'out' },
    act(lt, c) { LIGHT(lt); } });
  shot({ line: 'They run on hugs.', set: ST, light: 'dim', sfx: [['ding', 'hugs', 0.7]], cam: frame(LX(2), 8.5, { size: 'wide', side: 8, dist: 0.8 }),
    act(lt, c) { LIGHT(lt, [[2, c.w('hugs')]]); hugPair(SC.nb, SC.teach, LX(2), 8.5, c, Math.PI / 2, lt > c.w('hugs') - 0.3 ? 1.6 : 3); ding(spS, lt, c.w('hugs'), LX(2)); } });
  shot({ line: 'Every hug lights one lamp. For a whole night.', set: ST, light: 'dim', cam: { pos: [LX(2) + 4, 3, 16], look: [LX(2), 9, LZ], fov: 50, blur: 0.06, push: 0.03 },
    act(lt, c) { LIGHT(lt, SOFAR.intro); } });
  shot({ line: 'But people here stopped hugging a long time ago.', set: ST, light: 'dim', cam: frame(0, 7, { size: 'wide', side: -8, dist: 1.0 }),
    act(lt, c) { LIGHT(lt, SOFAR.intro); [[SC.nb, -6, 1], [SC.grump, 0, -1], [SC.driver, 6, 1]].forEach(([a, x, d], i) => a.reset().place(x + d * lt * 2, 7 + i, d * Math.PI / 2).walk(c.t + i, 0.7).setFace('neutral')); } });
  shot({ line: 'Too busy. Too grumpy. Too cool.', set: ST, light: 'dim', sfx: [['pop', 'busy', 0.4], ['pop', 'grumpy', 0.4], ['pop', 'cool', 0.4]], cam: frame(0, 7, { size: 'wide', side: 6, dist: 0.85 }),
    act(lt, c) { LIGHT(lt, SOFAR.intro); SC.nb.reset().place(-4.5, 7, 0.3).pose({ aR: [80, -20], head: [22, 0, 0] }).idle(c.t).setFace('neutral'); phone.show(); if (lt > c.w('grumpy') - 0.1) SC.grump.reset().place(0, 7.4, 0).pose({ aL: [80, -60], aR: [80, -60] }).idle(c.t).setFace('angry'); if (lt > c.w('cool') - 0.1) SC.cool.reset().place(4.5, 7, -0.3).pose('hips').idle(c.t).setFace('smug'); } });
  shot({ line: 'So every night, the town was dark.', set: ST, light: 'dim', sfx: [['sad', 'dark', 0.5]], cam: { pos: [30, 40, 50], look: [0, 0, 8], fov: 50, blur: 0.02, push: 0.02 },
    act(lt, c) { LIGHT(lt, SOFAR.intro); } });

  // ═══════════════ ROSIE ═══════════════
  shot({ line: 'People tripped over cats. Cars bumped into mailboxes.', set: ST, light: 'dim', sfx: [['thud', 'tripped', 0.5], ['thud', 'bumped', 0.6]], cam: frame(-2, 7, { size: 'wide', side: 8, dist: 0.8 }),
    act(lt, c) { LIGHT(lt, SOFAR.intro); const f = E.in(remap(lt, c.w('tripped') - 0.1, c.w('tripped') + 0.4)); SC.driver.reset().place(-4 + Math.min(lt, c.w('tripped')) * 2, 7, Math.PI / 2).walk(c.t).pose(f > 0 ? { aL: [150, 20], aR: [150, 20] } : 'idle').setFace(f > 0 ? 'scream' : 'neutral'); SC.driver.root.rotation.z = -f * 1.3; } });
  shot({ line: 'Then a new kid moved in.', set: ST, light: 'dim', sfx: [['whoosh', 'moved', 0.5]], cam: frame(0, 5, { size: 'wide', h: 0.66, side: 10, dist: 0.9 }),
    act(lt, c) { LIGHT(lt, SOFAR.intro); SC.rosie.reset().place(-4 + lt * 2.4, 6, Math.PI / 2).walk(c.t).pose({ aL: [60, -10], aR: [60, -10] }).setFace('grin'); box0.show(); } });
  shot({ line: 'Her name was Rosie. She was six.', set: ST, light: 'dim', cam: frame(0, 6, { size: 'medium', h: 0.66, side: -8 }),
    act(lt, c) { LIGHT(lt, SOFAR.intro); SC.rosie.reset().place(0, 6, 0).pose(lt > c.w('six') ? { aR: [150, 10] } : 'wave').idle(c.t).setFace('grin'); } });
  shot({ line: 'And she hugged everything.', set: ST, light: 'dim', cam: frame(0, 6, { size: 'full', h: 0.66, side: 8 }),
    act(lt, c) { LIGHT(lt, SOFAR.intro); SC.rosie.reset().place(0, 6, 0).pose(HUG).idle(c.t).setFace('happy'); } });
  shot({ line: 'The mailman.', set: ST, light: 'dim', cam: frame(-8, 7, { size: 'wide', side: 10, dist: 0.85 }),
    act(lt, c) { LIGHT(lt, SOFAR.intro); SC.mail.reset().place(-7.2, 7, -Math.PI / 2).pose({ aL: [40, 20], aR: [40, 20] }).idle(c.t).setFace('shock'); SC.rosie.reset().place(-8.4, 7, Math.PI / 2).pose(HUG).idle(c.t, 0.4).setFace('happy'); } });
  shot({ line: 'A tree.', set: ST, light: 'dim', cam: frame(-20, 7.2, { size: 'wide', h: 0.66, side: 14, dist: 0.6 }),
    act(lt, c) { LIGHT(lt, SOFAR.intro); SC.rosie.reset().place(-20, 7.4, Math.PI).pose(HUG).idle(c.t, 0.3).setFace('happy'); } });
  shot({ line: 'A fire hydrant. Twice.', set: ST, light: 'dim', cam: frame(10, 7, { size: 'full', h: 0.66, side: 12, dist: 0.8 }),
    act(lt, c) { LIGHT(lt, SOFAR.intro); SC.rosie.reset().place(10, 7.6, Math.PI).pose(HUG).idle(c.t, 0.3).setFace(lt > c.w('twice') ? 'laugh' : 'happy'); } });
  shot({ line: 'The grumpiest man on Elm Street.', set: ST, light: 'dim', cam: frame(LX(4), 8.5, { size: 'wide', side: -10, dist: 0.6 }),
    act(lt, c) { LIGHT(lt, SOFAR.intro); hugPair(SC.rosie, SC.grump, LX(4), 8.5, c, Math.PI / 2, 1.3, ['happy', 'angry']); SC.grump.pose({ aL: [30, 30], aR: [30, 30] }); } });
  shot({ line: 'Ding. A lamp turned on above him.', set: ST, light: 'dim', sfx: [['ding', 'ding', 0.8]], cam: { pos: [LX(4) + 4, 3, 18], look: [LX(4), 8, LZ], fov: 52, blur: 0.05 },
    act(lt, c) { LIGHT(lt, [[2, -9], [4, c.w('ding')]]); hugPair(SC.rosie, SC.grump, LX(4), 8.5, c, Math.PI / 2, 1.3, ['happy', 'wow']); ding(spS, lt, c.w('ding'), LX(4)); } });
  shot({ line: 'He looked up and almost smiled.', set: ST, light: 'dim', cam: frame(LX(4) + 0.65, 8.5, { size: 'close', h: 1.12, side: -40 }),
    act(lt, c) { LIGHT(lt, SOFAR.grump); hugPair(SC.rosie, SC.grump, LX(4), 8.5, c, Math.PI / 2, 1.3, ['happy', lt > c.w('almost') ? 'smirk' : 'wow']); SC.grump.pose({ head: [-22, 0, 0] }); } });

  // ═══════════════ DING, DING, DING ═══════════════
  shot({ line: 'The next night, Rosie hugged the baker. Ding.', set: ST, light: 'dim', sfx: [['ding', 'ding', 0.8]], cam: frame(LX(3), 8.5, { size: 'wide', side: 8, dist: 0.65 }),
    act(lt, c) { LIGHT(lt, [...SOFAR.grump, [3, c.w('ding')]]); hugPair(SC.rosie, SC.baker, LX(3), 8.5, c, Math.PI / 2, 1.3, ['happy', 'grin']); ding(spS, lt, c.w('ding'), LX(3)); } });
  shot({ line: 'The bus driver. Ding.', set: ST, light: 'dim', sfx: [['ding', 'ding', 0.8]], cam: frame(LX(5), 8.5, { size: 'wide', side: -8, dist: 0.65 }),
    act(lt, c) { LIGHT(lt, [...SOFAR.baker, [5, c.w('ding')]]); hugPair(SC.rosie, SC.driver, LX(5), 8.5, c, Math.PI / 2, 1.3, ['happy', 'laugh']); ding(spS, lt, c.w('ding'), LX(5)); } });
  shot({ line: 'A dog. Ding.', set: ST, light: 'dim', sfx: [['ding', 'ding', 0.8]], cam: frame(LX(6), 8.5, { size: 'wide', h: 0.7, side: 10, dist: 0.6 }),
    act(lt, c) { LIGHT(lt, [...SOFAR.driver, [6, c.w('ding')]]); SC.rosie.reset().place(LX(6) - 0.9, 8.5, Math.PI / 2).pose(HUG).idle(c.t, 0.4).setFace('happy'); dog.at(LX(6) + 0.8, 8.5, -Math.PI / 2, c.t, { wag: true, happy: true }); ding(spS, lt, c.w('ding'), LX(6)); } });
  shot({ line: 'Even me. I pretended to hate it. Ding.', set: ST, light: 'dim', sfx: [['ding', 'ding', 0.8]], cam: frame(LX(1), 8.5, { size: 'wide', side: 10, dist: 0.62 }),
    act(lt, c) { LIGHT(lt, [...SOFAR.dog, [1, c.w('ding')]]); hugPair(SC.rosie, SC.me, LX(1), 8.5, c, Math.PI / 2, 1.3, ['happy', lt > c.w('ding') ? 'cute' : 'mad']); if (lt < c.w('ding')) SC.me.pose({ aL: [0, 10], aR: [0, 10] }); ding(spS, lt, c.w('ding'), LX(1)); } });

  // ═══════════════ EVERYBODY ═══════════════
  shot({ line: 'They watched Rosie walk home, lamps blinking on behind her.', set: ST, light: 'dim', sfx: [['ding', 'blinking', 0.5]], cam: { pos: [-40, 8, 22], look: [0, 4, 9], fov: 52, blur: 0.03 },
    act(lt, c) { const x = -30 + lt * 7; LIGHT(lt, [...SOFAR.me, [0, 0.3], [7, 99]]); SC.rosie.reset().place(x, 8, Math.PI / 2).walk(c.t).setFace('happy'); } });
  shot({ line: 'People started noticing.', set: ST, light: 'dim', cam: frame(0, 6, { size: 'wide', side: -8, dist: 1.0 }),
    act(lt, c) { LIGHT(lt, SOFAR.me); [[SC.nb, -5], [SC.cool, 0], [SC.teach, 5]].forEach(([a, x], i) => a.reset().place(x, 6 + (i % 2), 0).pose({ head: [-18, 0, 0] }).idle(c.t + i).setFace('wow')); } });
  shot({ line: 'The street got brighter every night.', set: ST, light: 'dim', cam: { pos: [-40, 10, 24], look: [0, 6, 10], fov: 52, blur: 0.03, push: 0.02 },
    act(lt, c) { LIGHT(lt, [...SOFAR.me, [0, 0.6], [7, 1.2]], 0.4); } });
  shot({ line: 'Then everybody started doing it.', set: ST, light: 'night', cam: frame(0, 7, { size: 'wide', side: 8, dist: 1.0 }),
    act(lt, c) { LIGHT(lt, ALL(), 0.6); hugPair(SC.nb, SC.cool, -4, 7, c); hugPair(SC.mail, SC.baker, 4, 7.5, c); } });
  shot({ line: 'Teachers hugged students. Neighbors hugged neighbors.', set: cls, sfx: [['ding', 'students', 0.6], ['ding', ['neighbors', 1], 0.6]], cam: frame(0, 1, { size: 'wide', side: -6, dist: 0.72 }),
    act(lt, c) { cls.desks.visible = false; hugPair(CC.teach, CC.kid, -1.5, 1, c, Math.PI / 2, 1.5, ['happy', 'laugh']); CC.me.reset().place(4, 1.5, -0.5).pose('cheer').idle(c.t).setFace('grin'); } });
  shot({ line: "Two old men who hadn't talked in years hugged in the middle of the road. Ding. Ding. Ding.", set: ST, light: 'night', sfx: [['ding', 'ding', 0.7], ['ding', ['ding', 1], 0.7], ['ding', ['ding', 2], 0.7]], cam: frame(0, 18, { size: 'wide', side: 10, dist: 0.7 }),
    act(lt, c) { const k = remap(lt, 0, c.w('hugged')); LIGHT(lt, ALL(), 0.8); if (k < 1) { SC.old1.reset().place(lerp(-5, -0.8, k), 18, Math.PI / 2).walk(c.t, 0.5).setFace('sus'); SC.old2.reset().place(lerp(5, 0.8, k), 18, -Math.PI / 2).walk(c.t, 0.5).setFace('sus'); } else hugPair(SC.old1, SC.old2, 0, 18, c, Math.PI / 2, 1.6, ['cry', 'cry']); heart.at(lt - c.w('ding'), SC.old1, 2); } });
  shot({ line: 'By Friday, the whole town was glowing so bright you could see it from space.', set: ST, light: 'night', sfx: [['sparkle', 'space', 0.6], ['whoosh', 'glowing', 0.6]], cam: { pos: [0, 30, 40], look: [0, 0, 8], fov: 52, blur: 0.02, to: { pos: [0, 220, 120] }, ease: 'in' },
    act(lt, c) { LIGHT(lt, ALL(), 1); } });

  // ═══════════════ ROSIE'S WINDOW ═══════════════
  shot({ line: 'An astronaut sent a postcard.', set: ST, light: 'night', sfx: [['pop', 'postcard', 0.5]], cam: { pos: [0, 5, 18], look: [0, 4, 8], fov: 50, blur: 0.2 },
    act(lt, c) { LIGHT(lt, ALL(), 1); SC.rosie.reset().place(0, 8, 0).pose({ aR: [100, -10] }).idle(c.t).setFace('wow'); } });
  shot({ line: 'Then Rosie got sick and stayed home for a week.', set: ST, light: 'night', sfx: [['sad', 'sick', 0.5]], cam: frame(3.2, 2.6, { size: 'full', h: 0.66, y: 0.3, side: 8, dist: 1.2 }),
    act(lt, c) { LIGHT(lt, ALL(), 1); SC.rosiePJ.reset().place(3.2, 2.6, 0, 0.3).pose({ aL: [40, -10], aR: [40, -10], head: [10, 0, 0] }).idle(c.t, 0.3).setFace('sad'); } });
  shot({ line: 'And nobody told anyone, but every single night,', set: ST, light: 'night', cam: frame(0, 7, { size: 'wide', side: -8, dist: 1.0 }),
    act(lt, c) { LIGHT(lt, ALL(), 1); [SC.nb, SC.mail, SC.baker, SC.grump, SC.me].forEach((a, i) => a.reset().place(-12 + i * 5 + lt * 0.8, 8 + (i % 2), -0.9).walk(c.t + i, 0.6).setFace('serious')); } });
  shot({ line: 'the whole street stood outside her window.', set: ST, light: 'night', cam: { pos: [6, 9, 22], look: [0, 3, 4], fov: 54, blur: 0.04 },
    act(lt, c) { LIGHT(lt, ALL(), 1); SC.rosiePJ.reset().place(3.2, 2.6, 0, 0.3).idle(c.t, 0.3).setFace('wow'); [SC.nb, SC.mail, SC.baker, SC.grump, SC.me, SC.teach, SC.driver, SC.cool].forEach((a, i) => a.reset().place(-8 + i * 2.3, 6 + (i % 2) * 1.6, Math.PI).idle(c.t + i).setFace('smile')); } });
  shot({ line: 'Hugging.', set: ST, light: 'night', sfx: [['sparkle', 'hugging', 0.5]], cam: { pos: [2, 6, 20], look: [1, 3, 5], fov: 54, blur: 0.04 },
    act(lt, c) { LIGHT(lt, ALL(), 1); hugPair(SC.nb, SC.mail, -5, 6.8, c, Math.PI / 2, 1.5); hugPair(SC.baker, SC.grump, 0, 7.4, c, Math.PI / 2, 1.5); hugPair(SC.me, SC.teach, 5, 6.8, c, Math.PI / 2, 1.5); SC.rosiePJ.reset().place(3.2, 2.6, 0, 0.3).idle(c.t, 0.3).setFace('happy'); } });
  { const d = shot({ line: 'So her room would never be dark.', set: ST, light: 'night', sfx: [['sparkle', 'dark', 0.6]], cam: { pos: [-8, 7, 24], look: [1.5, 3, 4], fov: 52, blur: 0.04, push: 0.02 },
    act(lt, c) { LIGHT(lt, ALL(), 1); SC.rosiePJ.reset().place(3.2, 2.6, 0, 0.3).pose({ aR: [150, 10] }).idle(c.t).setFace('grin'); hugPair(SC.nb, SC.mail, -5, 6.8, c); hugPair(SC.baker, SC.grump, 0, 7.4, c); hugPair(SC.me, SC.teach, 5, 6.8, c); heart2.at(lt - c.w('dark'), SC.rosiePJ, 2); } }); }
});
