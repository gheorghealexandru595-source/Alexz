// story.js: animals can talk for one night a year. A kid waits all year to hear what his old dog Biscuit has to say.
import { start, shot as kitShot, frame, WORDS, cap, LIGHTS } from './core.js';
import { makeAvatar } from './avatar.js';
import { SETS, TEX, floor, tree, table, chair, bench, building, door, trashCan } from './sets.js';
import { nightSky } from './night.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, grp, at, mat, glow, sign, rng, canvasTex, PRE } from './util.js';
import * as THREE from 'three';

const LOOK = {
  me: { seed: 231, skin: 'fair', hair: 'messy', hairColor: '#c9822a', top: 'hoodie', topColor: '#e84b6a', bottom: 'joggers', bottomColor: '#2b2f38' },
  kim: { seed: 232, skin: 'fair', hair: 'bob', hairColor: '#17110f', top: 'cardigan', topColor: '#9be37a', inner: '#f4f4f4', sleeves: 'long', bottom: 'skirt', bottomColor: '#5a3524', glasses: true, height: 1.04 },
  john: { seed: 233, skin: 'brown', hair: 'short', hairColor: '#17110f', top: 'sweater', topColor: '#2f5f9a', sleeves: 'long', bottom: 'slacks', bottomColor: '#5a5f6a', height: 1.14 },
  mail: { seed: 234, skin: 'tan', hair: 'short', hairColor: '#2b1b14', top: 'shirt', topColor: '#3d6fe0', bottom: 'shorts', bottomColor: '#2b3a6b', cap: '#3d6fe0', height: 1.1 },
  mom: { seed: 235, skin: 'fair', hair: 'long', hairColor: '#c9822a', top: 'shirt', topColor: '#2e9e59', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.12 },
  nb: { seed: 236, skin: 'deep', hair: 'buns', hairColor: '#17110f', top: 'dress', topColor: '#8a4fd0', bottom: 'skirt', bottomColor: '#8a4fd0', height: 1.1 },
  nb2: { seed: 237, skin: 'light', hair: 'bald', top: 'vest', topColor: '#e8632b', bottom: 'jeans', bottomColor: '#3f5f9a', height: 1.14 },
  kid: { seed: 238, skin: 'tan', hair: 'ponytail', hairColor: '#17110f', top: 'tee', topColor: '#f2b01e', bottom: 'shorts', bottomColor: '#2b3a6b' },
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

// ───────── animals (front is +z) ─────────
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
function makeBird(parent, o = {}) {
  const B = grp(), b = grp(); B.add(b);
  b.add(at(box(1, 1.3, 1, o.body, 0.35), 0, 0.9, 0), at(box(0.7, 0.9, 0.2, o.belly, 0.2), 0, 0.85, 0.45), at(box(0.6, 0.25, 1.1, o.tail || o.body, 0.1), 0, 0.4, -0.75));
  const head = grp(); head.position.set(0, 1.8, 0.1); b.add(head); head.add(at(box(0.8, 0.8, 0.8, o.head, 0.3), 0, 0, 0), at(box(0.3, 0.22, 0.42, o.beak, 0.06), 0, 0.02, 0.55));
  for (const s of [-1, 1]) head.add(at(box(0.14, 0.18, 0.06, '#17120f'), s * 0.22, 0.12, 0.41));
  const jaw = at(box(0.26, 0.12, 0.36, o.beak, 0.04), 0, -0.14, 0.5); head.add(jaw);
  const wings = [-1, 1].map(s => { const w = grp(at(box(0.18, 1.0, 0.8, o.wing || o.body, 0.1), 0, -0.45, 0)); w.position.set(s * 0.55, 1.35, 0); b.add(w); return w; });
  for (const s of [-1, 1]) b.add(at(box(0.1, 0.3, 0.1, '#e8a030'), s * 0.2, 0.15, 0));
  parent.add(B); prop(B);
  B.at = (x, y, z, ry, t, q = {}) => { B.show(); B.position.set(x, y, z); B.rotation.y = ry; B.scale.setScalar(o.size || 1); jaw.rotation.x = q.talk ? Math.abs(Math.sin(t * 13)) * 0.6 : 0; jaw.position.y = -0.14 - (q.talk ? Math.abs(Math.sin(t * 13)) * 0.06 : 0); head.rotation.z = q.talk ? Math.sin(t * 5) * 0.12 : 0; wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (q.flap ? 0.4 + Math.abs(Math.sin(t * 14)) * 1.1 : 0); }); b.position.y = q.talk ? Math.abs(Math.sin(t * 6)) * 0.08 : 0; return B; };
  return B;
}
function clockFace() { const g = grp(); const f = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.2, 28), mat('#f4f4f4')); f.rotation.x = Math.PI / 2; g.add(f, at(box(0.12, 0.7, 0.05, '#17181c'), 0, 0.32, 0.12)); const m = at(box(0.1, 0.9, 0.05, '#e8413c'), 0, 0, 0.14); g.add(m); g.hand = m; return g; }

start(() => {
  const ST = street(), room = SETS.bedroom({ poster: 'GOOD\nBOY' }), kitchen = SETS.livingRoom({ wall: '#fff0d8' });
  room.group.add(at(grp(at(box(3, 0.4, 2.4, '#8a5a34', 0.1), 0, 0.2, 0), at(box(2.6, 0.25, 2, '#c94a5a', 0.15), 0, 0.45, 0)), 4, 0, 3));   // dog bed (unused)
  const clk = clockFace(); clk.position.set(9, 9, -5.8); room.group.add(clk);
  kitchen.group.add(at(table(6, 3.4, '#b9783f', 2.7), 2, 0, 2), at(chair('#2f7de1'), 2, 0, 4.3, Math.PI));
  const plate = grp(at(box(1.8, 0.1, 1.8, '#f4f4f4', 0.05), 0, 0, 0), ...[0, 1, 2, 3, 4].map(i => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mat('#3f9b3f')); b.position.set(Math.cos(i * 1.3) * 0.45, 0.25, Math.sin(i * 1.3) * 0.45); return b; })); plate.position.set(2, 2.9, 2.6); kitchen.group.add(plate);
  const perch = grp(at(box(0.2, 5, 0.2, '#8a5a34'), 0, 2.5, 0), at(box(1.8, 0.2, 0.2, '#8a5a34'), 0, 5, 0)); perch.position.set(-15, 0, 4.5); ST.group.add(perch);
  const crate = at(box(2.2, 1.6, 2, '#b9783f', 0.05), -28, 0.8, 5.5); ST.group.add(crate);
  // animals
  const dogR = makeDog(room.group), dogS = makeDog(ST.group), dogK = makeDog(kitchen.group);
  const cat = makeDog(ST.group, { color: '#8a93a3', muzzle: '#eceae6', ear: '#6a7080', cat: true, size: 0.55, brow: '#8a93a3' });
  const parrot = makeBird(ST.group, { body: '#2e9e59', belly: '#9be37a', head: '#e8413c', beak: '#f2d39a', wing: '#2f7de1', tail: '#2f7de1', size: 0.9 });
  const pigeon = makeBird(ST.group, { body: '#8a93a3', belly: '#a9b0bc', head: '#5a6070', beak: '#3a3f4a', wing: '#6f7685', size: 0.8 });
  const brocc = prop(new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 8), mat('#3f9b3f'))); kitchen.group.add(brocc);
  const SC = cast(ST, ['me', 'kim', 'john', 'mail', 'nb', 'nb2', 'kid']), RC = cast(room, ['me']), KC = cast(kitchen, ['me', 'mom']);
  const spS = makeSparkles(ST.group, 4), spR = makeSparkles(room.group, 5);
  const note = makeEmote(ST.group, '♪', '#ff6fae'), money = makeEmote(ST.group, '$', '#2e9e59'), zzzS = makeEmote(room.group, 'zzz', '#7fb8ff'), heart = makeEmote(room.group, '♥', '#ff3b6b'), heartK = makeEmote(kitchen.group, '♥', '#ff3b6b');
  const qm = [makeEmote(room.group, '?', '#ffd23f'), makeEmote(room.group, '?', '#ffd23f'), makeEmote(room.group, '?', '#ffd23f')];
  const bang = makeEmote(ST.group, '!!', '#ff3b30');
  const BX = -8, BZ = 0.2, BY = 2.25;          // Biscuit lies on the bed
  const KX = -5, KZ = 1.4;                       // the kid sits on the bed edge
  const DOG = (lt, c, q = {}) => dogR.at(BX, BZ, 0.25, c.t, { y: BY, lie: 1, ...q });
  const KID = (c, face, pose) => { RC.me.reset().place(KX, KZ, -0.5).sit(1.8).idle(c.t, 0.4).setFace(face); if (pose) RC.me.pose(pose); return RC.me; };
  const fakeAv = (x, y, z, s = 1) => ({ root: { scale: { x: s }, position: new THREE.Vector3(x, y, z) } });

  // ═══════════════ ONE NIGHT A YEAR ═══════════════
  shot({ line: 'In this town, animals can talk for one night a year.', set: ST, sfx: [['whoosh', 'town', 0.5]], cam: { pos: [26, 16, 34], look: [-4, 3, 5], fov: 52, blur: 0.04, to: { pos: [14, 9, 24] }, ease: 'out' },
    act(lt, c) { dogS.at(-4 + lt * 2.6, 7, Math.PI / 2, c.t, { walk: true, wag: true }); SC.kid.reset().place(-1 + lt * 2.6, 7.6, Math.PI / 2).walk(c.t).setFace('grin'); cat.at(6, 5, -0.4, c.t, { lie: 1 }); } });
  shot({ line: 'Just one.', set: ST, cam: frame(0, 6, { size: 'face', side: 6, push: 0.06 }),
    act(lt, c) { SC.me.reset().place(0, 6, 0).pose({ aR: [150, -10] }).idle(c.t).setFace('serious'); } });
  shot({ line: 'And everybody waits for it.', set: ST, cam: frame(0, 6, { size: 'wide', side: -6, dist: 1.0 }),
    act(lt, c) { [[SC.nb, -7], [SC.nb2, -3.5], [SC.kim, 3.5], [SC.john, 7]].forEach(([a, x], i) => a.reset().place(x, 5.5 + (i % 2), -x * 0.05).idle(c.t + i).pose({ head: [-10, 0, 0] }).setFace('wow')); } });
  shot({ line: 'Kids make lists. Grandmas bake treats. Nobody sleeps.', set: ST, sfx: [['pop', 'lists', 0.4], ['pop', 'treats', 0.4]], cam: frame(-2, 6, { size: 'wide', side: 10, dist: 0.8 }),
    act(lt, c) { SC.kid.reset().place(-5, 6, 0.4).pose({ aL: [70, -10], aR: [70, -10] }).idle(c.t).setFace('cute'); SC.kim.reset().place(0.5, 6.4, -0.2).pose('carry').idle(c.t).setFace('happy'); SC.me.reset().place(4.5, 6, -0.4).idle(c.t).setFace(lt > c.w('nobody') ? 'wow' : 'smile'); dogS.at(7.5, 6.5, -0.6, c.t, { wag: true, look: [0, -0.2] }); } });
  shot({ line: "Mrs. Kim's parrot finally told her she sings off-key.", set: ST, sfx: [['pop', 'off-key', 0.5]], cam: frame(-14.5, 5, { size: 'full', side: 10, dist: 0.95 }),
    act(lt, c) { parrot.at(-15, 5.15, 4.5, 0.6, c.t, { talk: lt > c.w('told') - 0.2 && lt < c.w('off-key') + 0.6 }); SC.kim.reset().place(-12.4, 5.2, -0.9).idle(c.t).pose(lt > c.w('off-key') ? { aL: [140, -20], aR: [140, -20] } : 'idle').setFace(lt > c.w('off-key') ? 'shock' : 'smile'); note.at(lt - c.w('sings'), fakeAv(-15, 2.4, 4.5, 0.5), 1.2); } });
  shot({ line: "The Johnsons' cat demanded a raise.", set: ST, sfx: [['pop', 'raise', 0.5]], cam: frame(8, 6, { size: 'full', side: -12, dist: 0.95 }),
    act(lt, c) { cat.at(9.5, 6, -0.5, c.t, { talk: lt > c.w('cat'), look: [0, -0.3] }); SC.john.reset().place(6.5, 5.6, 0.7).idle(c.t).setFace(lt > c.w('raise') ? 'shock' : 'neutral'); money.at(lt - c.w('raise'), fakeAv(9.5, 0, 6, 0.4), 1.4); } });
  shot({ line: 'And a pigeon on Main Street gave a two-hour speech about bread.', set: ST, sfx: [['pop', 'bread', 0.5]], cam: frame(-28, 7, { size: 'wide', side: 8, dist: 0.85 }),
    act(lt, c) { pigeon.at(-28, 1.6, 5.5, 0, c.t, { talk: true, flap: Math.sin(c.t * 2) > 0.6 }); [[SC.nb, -32, 'sleepy'], [SC.nb2, -24.5, 'blank'], [SC.kid, -29, 'sleepy']].forEach(([a, x, f], i) => a.reset().place(x, 9.5 + (i % 2), Math.PI - (x + 28) * 0.1).idle(c.t + i, 0.4).setFace(f)); } });

  // ═══════════════ BISCUIT ═══════════════
  shot({ line: 'But I only cared about one animal.', set: room, light: 'night', cam: frame(KX, KZ, { size: 'close', y: 1.0, side: 22 }),
    act(lt, c) { KID(c, 'serious'); DOG(lt, c, { sleep: true }); } });
  shot({ line: 'My old dog, Biscuit.', set: room, light: 'night', sfx: [['pop', 'biscuit', 0.4]], cam: { pos: [BX + 3, 4.6, BZ + 7], look: [BX, 2.9, BZ], fov: 50, blur: 0.3, push: 0.03 },
    act(lt, c) { DOG(lt, c, { sleep: true }); } });
  shot({ line: "He's fourteen.", set: room, light: 'night', cam: { pos: [BX + 2.2, 4.0, BZ + 8], look: [BX + 0.7, 3.2, BZ + 2.8], fov: 44, blur: 0.5 },
    act(lt, c) { DOG(lt, c, { sleep: true }); } });
  shot({ line: 'He sleeps most of the day.', set: room, light: 'night', cam: { pos: [BX + 6, 9, BZ + 8], look: [BX, 2, BZ], fov: 52, blur: 0.1, push: 0.02 },
    act(lt, c) { DOG(lt, c, { sleep: true }); zzzS.at(lt - 0.2, fakeAv(BX, BY - 2.6, BZ + 1.5, 0.6), 9); } });
  shot({ line: 'His muzzle went gray last winter.', set: room, light: 'night', cam: { pos: [BX + 2.2, 4.0, BZ + 8], look: [BX + 0.7, 3.2, BZ + 2.8], fov: 40, blur: 0.5, push: 0.03 },
    act(lt, c) { DOG(lt, c, { sleep: true }); } });
  shot({ line: 'I had so many questions.', set: room, light: 'night', sfx: [['pop', 'many', 0.4], ['pop', 'questions', 0.4]], cam: frame(KX, KZ, { size: 'medium', y: 1.0, side: -22 }),
    act(lt, c) { KID(c, 'worried', 'think'); qm.forEach((q, i) => q.at(lt - c.w('many') - i * 0.2, { root: { scale: { x: 0.9 }, position: new THREE.Vector3(KX + (i - 1) * 1.4, -1, KZ) } }, 9)); } });
  shot({ line: 'Did he know he was a good boy?', set: room, light: 'night', cam: { pos: [BX + 3, 4.6, BZ + 7], look: [BX, 2.9, BZ], fov: 50, blur: 0.3, push: 0.02 },
    act(lt, c) { DOG(lt, c, { sleep: true }); } });
  shot({ line: 'Did he like his name?', set: room, light: 'night', cam: frame(KX, KZ, { size: 'face', y: 1.0, side: 22, push: 0.05 }),
    act(lt, c) { KID(c, 'cute'); } });
  shot({ line: 'Was he ever mad when I forgot to walk him?', set: room, light: 'night', cam: frame(KX - 1.5, KZ, { size: 'wide', y: -0.6, side: 8, dist: 0.6 }),
    act(lt, c) { KID(c, 'sad', { aR: [60, -20], head: [16, 0, 0] }); DOG(lt, c, { sleep: true }); } });

  // ═══════════════ MIDNIGHT ═══════════════
  shot({ line: 'At midnight, the whole street went quiet.', set: ST, sfx: [['tick', 'midnight', 0.6]], cam: { pos: [30, 26, 44], look: [0, 2, 4], fov: 50, blur: 0.02, push: 0.02 },
    act(lt, c) { } });
  shot({ line: 'Then Biscuit cleared his throat.', set: room, light: 'night', sfx: [['pop', 'cleared', 0.5]], cam: { pos: [BX + 3, 4.6, BZ + 10], look: [BX + 0.5, 3, BZ + 2], fov: 48, blur: 0.25 },
    act(lt, c) { const up = lt > c.w('cleared'); DOG(lt, c, { sleep: !up, look: [0, up ? -0.25 : 0], talk: up && lt < c.w('cleared') + 0.4 }); } });
  shot({ line: 'And he said, hey, kid.', set: room, light: 'night', sfx: [['sparkle', 'hey', 0.4]], cam: { pos: [BX + 2.6, 4.3, BZ + 9], look: [BX + 0.7, 3.3, BZ + 2.8], fov: 46, blur: 0.4, push: 0.03 },
    act(lt, c) { DOG(lt, c, { look: [0.25, -0.2], talk: lt > c.w('hey') - 0.1, wag: true }); } });
  shot({ line: 'My eyes filled up so fast.', set: room, light: 'night', cam: frame(KX, KZ, { size: 'face', y: 1.0, side: -22, push: 0.06 }),
    act(lt, c) { KID(c, 'cry'); } });
  shot({ line: "I'd waited my whole life for that voice.", set: room, light: 'night', cam: frame(KX - 1.8, KZ, { size: 'wide', y: -0.6, side: 12, dist: 0.55 }),
    act(lt, c) { KID(c, 'cry', 'hug'); DOG(lt, c, { look: [0.4, -0.2], wag: true }); } });
  shot({ line: "He said, I know you're scared I'm getting old.", set: room, light: 'night', cam: frame(KX - 1.8, KZ, { size: 'wide', y: -0.6, side: -8, dist: 0.55 }),
    act(lt, c) { KID(c, 'worried'); DOG(lt, c, { look: [0.4, -0.2], talk: true }); } });
  shot({ line: 'I said, how do you know that?', set: room, light: 'night', cam: frame(KX, KZ, { size: 'close', y: 1.0, side: 22 }),
    act(lt, c) { KID(c, 'shock').talk(c.t, 0.6); } });
  shot({ line: 'He said, I sleep on your bed. I hear you at night.', set: room, light: 'night', cam: { pos: [BX + 2.6, 4.3, BZ + 9], look: [BX + 0.7, 3.3, BZ + 2.8], fov: 46, blur: 0.4, push: 0.02 },
    act(lt, c) { DOG(lt, c, { look: [0.3, -0.15], talk: true, tilt: 0.15 }); } });
  shot({ line: "Then he said, I've got three things to tell you.", set: room, light: 'night', cam: frame(KX - 1.8, KZ, { size: 'wide', y: -0.6, side: 10, dist: 0.55 }),
    act(lt, c) { KID(c, 'wow'); DOG(lt, c, { look: [0.4, -0.25], talk: true }); } });

  // ═══════════════ THREE THINGS ═══════════════
  shot({ line: 'One. Stop giving me your broccoli. I know what you\'re doing.', set: kitchen, light: 'night', sfx: [['pop', 'one', 0.5]], cam: frame(2.5, 4.3, { size: 'wide', facing: Math.PI, side: -18, dist: 0.75 }),
    act(lt, c) { KC.me.reset().place(2, 4.3, Math.PI).sit(1.5).pose({ aR: [40, 30] }).idle(c.t).setFace('smug'); KC.mom.reset().place(-3, 1, 0.6).idle(c.t).setFace('neutral'); const k = remap(lt, c.w('giving'), c.w('broccoli') + 0.4); brocc.show().position.set(lerp(2.6, 3.6, k), lerp(2.9, 0.3, k), lerp(3.2, 5.3, k)); dogK.at(3.8, 6, Math.PI, c.t, { look: [0, -0.2], wag: true, talk: lt > c.w('know') }); } });
  shot({ line: 'Two. The mailman is fine. I just like yelling at him.', set: ST, sfx: [['pop', 'two', 0.5], ['boing', 'yelling', 0.5]], cam: frame(2, 6, { size: 'wide', side: 10, dist: 0.8 }),
    act(lt, c) { SC.mail.reset().place(5 - lt * 1.2, 6.5, -Math.PI / 2).walk(c.t).pose('wave').setFace('smile'); const y = lt > c.w('yelling'); dogS.at(-1, 6, Math.PI / 2, c.t, { bark: y || Math.sin(c.t * 3) > 0.3, wag: true }); bang.at(y ? lt - c.w('yelling') : -1, fakeAv(-0.5, -2, 6, 0.6), 1.4); } });
  shot({ line: 'And three.', set: room, light: 'night', sfx: [['pop', 'three', 0.5]], cam: { pos: [BX + 2.2, 4.0, BZ + 8], look: [BX + 0.7, 3.3, BZ + 2.8], fov: 40, blur: 0.5, push: 0.03 },
    act(lt, c) { DOG(lt, c, { look: [0.3, -0.2], talk: true }); } });
  shot({ line: 'He looked at me for a really long time.', set: room, light: 'night', cam: frame(KX, KZ, { size: 'close', y: 1.0, side: -22, push: 0.04 }),
    act(lt, c) { KID(c, 'cute'); } });
  shot({ line: 'Every single day with you has been the best day.', set: room, light: 'night', sfx: [['sparkle', 'best', 0.5]], cam: frame(KX - 1.6, KZ, { size: 'wide', y: -0.6, side: 6, dist: 0.6 }),
    act(lt, c) { const hug = lt > c.w('with'); KID(c, hug ? 'happy' : 'cry', hug ? 'hug' : null); DOG(lt, c, { look: [0.4, -0.2], talk: lt < c.w('day', 1) + 0.2, wag: true, happy: true }); heart.at(lt - c.w('best'), fakeAv(BX + 1.5, BY - 2.6, BZ + 1, 0.7), 2); } });
  shot({ line: 'Then the clock hit one,', set: room, light: 'night', sfx: [['ding', 'one', 0.7]], cam: { pos: [8, 8.5, 2], look: [9, 9, -5.8], fov: 44, blur: 0.4 },
    act(lt, c) { clk.hand.rotation.z = lt > c.w('one') ? -Math.PI / 6 : 0.05; clk.hand.position.set(Math.sin(-clk.hand.rotation.z) * 0.35, Math.cos(clk.hand.rotation.z) * 0.35, 0.14); } });
  shot({ line: 'and he just said, woof.', set: room, light: 'night', sfx: [['pop', 'woof', 0.6]], cam: { pos: [BX + 2.6, 4.3, BZ + 9], look: [BX + 0.7, 3.3, BZ + 2.8], fov: 46, blur: 0.4 },
    act(lt, c) { DOG(lt, c, { look: [0.3, -0.25], bark: lt > c.w('woof') && lt < c.w('woof') + 0.4, wag: true }); } });
  shot({ line: 'But I knew exactly what it meant.', set: room, light: 'night', cam: frame(KX - 1.6, KZ, { size: 'wide', y: -0.6, side: -6, dist: 0.6 }),
    act(lt, c) { KID(c, 'happy', 'hug'); DOG(lt, c, { sleep: lt > c.w('meant'), wag: true }); } });
  { const d = shot({ line: 'So now, I eat my own broccoli. Mostly.', set: kitchen, light: 'night', sfx: [['boing', 'mostly', 0.6]], cam: frame(2.5, 4.3, { size: 'wide', facing: Math.PI, side: -22, dist: 0.8 }),
    act(lt, c) { const m = lt > c.w('mostly'); KC.me.reset().place(2, 4.3, Math.PI).sit(1.5).pose(m ? { aR: [40, 30] } : { aR: [120, -10] }).idle(c.t).setFace(m ? 'wink' : 'grin'); if (m) { const k = remap(lt, c.w('mostly'), c.w('mostly') + 0.5); brocc.show().position.set(lerp(2.6, 3.6, k), lerp(2.9, 0.3, k), lerp(3.2, 5.3, k)); } dogK.at(3.8, 6, Math.PI, c.t, { look: [0, -0.2], wag: true, happy: m }); heartK.at(lt - c.w('mostly') - 0.4, fakeAv(3.8, -1.5, 6, 0.6), 2); } }); }
});
