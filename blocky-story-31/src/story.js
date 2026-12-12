// story.js: your pet grows as big as your love for it. A forgotten hamster shrinks to the size of a crumb,
// then grows until he gets stuck in the front door and starts giving rides to school.
import { start, shot as kitShot, frame, WORDS, cap, LIGHTS } from './core.js';
import { makeAvatar } from './avatar.js';
import { SETS, TEX, floor, tree, table, chair, bench, building, door, trashCan, lampPost } from './sets.js';
import { nightSky } from './night.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, grp, at, mat, glow, sign, rng, canvasTex, PRE } from './util.js';
import * as THREE from 'three';

const LOOK = {
  me: { seed: 371, skin: 'light', hair: 'spiky', hairColor: '#c9822a', top: 'hoodie', topColor: '#e84b6a', bottom: 'jeans', bottomColor: '#3f5f9a' },
  nb: { seed: 372, skin: 'deep', hair: 'buns', hairColor: '#17110f', top: 'dress', topColor: '#ff8fbd', bottom: 'skirt', bottomColor: '#ff8fbd', height: 1.08 },
  grant: { seed: 373, skin: 'tan', hair: 'bald', top: 'vest', topColor: '#2f5f9a', sleeves: 'long', bottom: 'slacks', bottomColor: '#5a5f6a', glasses: true, height: 1.14 },
  mom: { seed: 374, skin: 'light', hair: 'long', hairColor: '#c9822a', top: 'cardigan', topColor: '#2e9e59', inner: '#f4f4f4', sleeves: 'long', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.12 },
  k1: { seed: 375, skin: 'brown', hair: 'curly', hairColor: '#17110f', top: 'tee', topColor: '#2f7de1', bottom: 'shorts', bottomColor: '#2b3a6b' },
  k2: { seed: 376, skin: 'fair', hair: 'ponytail', hairColor: '#e8b04a', top: 'stripes', topColor: '#9be37a', stripe: '#fff', bottom: 'jeans', bottomColor: '#3f5f9a' },
  driver: { seed: 377, skin: 'tan', hair: 'short', hairColor: '#2b1b14', top: 'shirt', topColor: '#f2b01e', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.14 },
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

// ───────── Nugget the hamster (front +z). At size 1 he is about as tall as a kid's knee. ─────────
function makeHamster(parent) {
  const C = '#e8a04a', W = '#fff4e0', H = grp(), b = grp(); H.add(b);
  b.add(at(box(2.2, 1.7, 2.6, C, 0.8), 0, 1.15, 0), at(box(1.7, 1.2, 1.4, W, 0.6), 0, 0.95, 0.75));
  const head = grp(at(box(1.8, 1.5, 1.4, C, 0.7), 0, 0, 0), at(box(1.2, 0.7, 0.4, W, 0.3), 0, -0.3, 0.6), at(box(0.3, 0.22, 0.2, '#ff8fa8', 0.1), 0, -0.05, 0.75)); head.position.set(0, 1.9, 1.5); b.add(head);
  for (const s of [-1, 1]) head.add(at(box(0.5, 0.5, 0.25, C, 0.2), s * 0.6, 0.8, -0.2), at(box(0.3, 0.3, 0.27, '#ff9ab0', 0.1), s * 0.6, 0.8, -0.1), at(box(0.2, 0.28, 0.06, '#17120f'), s * 0.42, 0.25, 0.72), at(box(0.35, 0.22, 0.1, '#ffb0b8', 0.1), s * 0.7, -0.2, 0.62));
  const legs = [[-0.7, 0.9], [0.7, 0.9], [-0.7, -0.9], [0.7, -0.9]].map(([x, z]) => { const l = box(0.45, 0.5, 0.5, '#f0c090', 0.15); l.position.set(x, 0.25, z); b.add(l); return l; });
  parent.add(H); prop(H);
  H.at = (x, y, z, ry, t, o = {}) => { H.show(); H.position.set(x, y, z); H.rotation.y = ry; H.scale.setScalar(o.size || 1); b.position.y = o.walk ? Math.abs(Math.sin(t * 9)) * 0.15 : Math.sin(t * 3) * 0.03; legs.forEach((l, i) => { l.position.y = 0.25 + (o.walk ? Math.max(0, Math.sin(t * 9 + i * 1.6)) * 0.25 : 0); }); head.rotation.x = o.look ? o.look : Math.sin(t * 2) * 0.05; head.rotation.y = o.turn || 0; head.position.y = 1.9 + (o.squeak ? Math.abs(Math.sin(t * 14)) * 0.12 : 0); return H; };
  return H;
}
function cage() { const g = grp(at(box(3.4, 0.2, 2.4, '#2f7de1', 0.05), 0, 0.1, 0)); const w = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 2.4, 6, 4, 4), new THREE.MeshBasicMaterial({ color: '#d9d9d9', wireframe: true })); w.position.y = 1.2; g.add(w); return g; }

start(() => {
  const ST = street(), room = SETS.bedroom({ poster: 'NUGGET' }), cls = SETS.classroom({ board: ['SHOW AND', 'TELL'] }), park = SETS.park();
  park.group.children[0].visible = false; park.group.add(nightSky());
  room.group.add(at(cage(), 9, 2.7, 3));
  const crumb = prop(box(0.25, 0.18, 0.22, '#c9822a', 0.05)); room.group.add(crumb);
  const castle = prop(grp(...[[-1.5, 0], [1.5, 0], [0, 0], [-1.5, 2.5], [0, 2.5], [-0.75, 1.25]].map(([x, y], i) => at(box(1.4, 2.4, 0.6, ['#e8413c', '#f2b01e', '#2f7de1', '#2e9e59', '#ff6fae', '#8a4fd0'][i], 0.05), x, 1.2 + y, 0)), at(box(0.8, 1, 0.65, '#5a3524'), 0, 0.5, 0.02))); room.group.add(at(castle, 2, 0, 2));
  const goal = grp(at(box(0.3, 5, 0.3, '#f4f4f4'), -5, 2.5, -6), at(box(0.3, 5, 0.3, '#f4f4f4'), 5, 2.5, -6), at(box(10.3, 0.3, 0.3, '#f4f4f4'), 0, 5, -6)); park.group.add(goal);
  const ball = prop(new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10), mat('#f4f4f4'))); park.group.add(ball);
  const bus = prop(grp(at(box(16, 5.6, 5.4, '#f2b01e', 0.3), 0, 3.9, 0), at(box(16.2, 0.6, 5.6, '#17181c'), 0, 1.1, 0), ...[0, 1, 2, 3, 4, 5].map(i => at(box(1.8, 1.5, 5.5, glow('#ffe7a8', 1.2)), -5.5 + i * 2.3, 4.8, 0)))); ST.group.add(bus);
  const comic = prop(grp(at(box(1.4, 0.08, 1.9, '#e84b6a'), -0.72, 0, 0, 0.1), at(box(1.4, 0.08, 1.9, '#2f7de1'), 0.72, 0, 0, -0.1))); room.group.add(comic);
  const ham = { st: makeHamster(ST.group), room: makeHamster(room.group), cls: makeHamster(cls.group), park: makeHamster(park.group) };
  const poodle = makeDog(ST.group, { color: '#f4f0ea', muzzle: '#fff', ear: '#e8e0d8', size: 2.0, brow: '#fff' });
  const bigcat = makeDog(ST.group, { color: '#8a93a3', muzzle: '#eceae6', ear: '#6a7080', cat: true, size: 3.4, brow: '#8a93a3' });
  const SC = cast(ST, ['me', 'nb', 'grant', 'mom', 'k1', 'k2', 'driver']), RC = cast(room, ['me']), CC = cast(cls, ['me', 'k1', 'k2']), PC = cast(park, ['me', 'k1']);
  const spS = makeSparkles(ST.group, 4), spR = makeSparkles(room.group, 5), sq = makeEmote(room.group, 'squeak', '#ffd23f'), heart = makeEmote(ST.group, '♥', '#ff3b6b'), heartR = makeEmote(room.group, '♥', '#ff3b6b'), bang = makeEmote(ST.group, '!!', '#ff3b30');
  const fakeAv = (x, y, z, s = 1) => ({ root: { scale: { x: s }, position: new THREE.Vector3(x, y, z) } });
  const CAGE = [9, 2.9, 3];

  // ═══════════════ THE RULE ═══════════════
  shot({ line: 'In this town, your pet grows as big as your love for it.', set: ST, sfx: [['whoosh', 'town', 0.5], ['rise', 'big', 0.6]], cam: { pos: [26, 12, 34], look: [-2, 4, 6], fov: 52, blur: 0.04, to: { pos: [16, 8, 26] }, ease: 'out' },
    act(lt, c) { SC.nb.reset().place(-6 + lt * 2.4, 6.5, Math.PI / 2).walk(c.t).setFace('happy'); poodle.at(-1.5 + lt * 2.4, 8, Math.PI / 2, c.t, { walk: true, wag: true }); } });
  shot({ line: "My neighbor loves her poodle so much it's the size of a pony.", set: ST, sfx: [['boing', 'pony', 0.5]], cam: frame(-1, 7, { size: 'wide', side: 10, dist: 0.9 }),
    act(lt, c) { SC.nb.reset().place(-4, 6.5, 0.4).pose('hug').idle(c.t).setFace('love'); poodle.at(1.5, 7.5, -0.5, c.t, { wag: true, happy: true }); } });
  shot({ line: "Mr. Grant's cat is as big as a car.", set: ST, sfx: [['thud', 'car', 0.6]], cam: { pos: [-22, 6, 20], look: [6, 6, 13], fov: 56, blur: 0.03 },
    act(lt, c) { bigcat.at(8, 14, -0.6, c.t, { look: [0.3, -0.1] }); SC.grant.reset().place(2, 8, 0.6).idle(c.t).setFace('smug'); } });
  shot({ line: 'He has to walk it with a leash made of rope.', set: ST, cam: { pos: [46, 8, 20], look: [8, 5, 12], fov: 56, blur: 0.03 },
    act(lt, c) { const x = -6 + lt * 3; SC.grant.reset().place(x, 8, Math.PI / 2, 0).pose({ aR: [70, -10], lean: [-14, 0] }).walk(c.t, 0.6).setFace('worried'); bigcat.at(x + 10, 14, Math.PI / 2, c.t, { walk: true }); } });
  shot({ line: 'Sometimes the cat walks him.', set: ST, sfx: [['whoosh', 'walks', 0.5]], cam: { pos: [52, 8, 20], look: [14, 5, 12], fov: 56, blur: 0.03 },
    act(lt, c) { const x = -2 + lt * 9; bigcat.at(x + 10, 14, Math.PI / 2, c.t, { walk: true }); SC.grant.reset().place(x, 8, Math.PI / 2, Math.abs(Math.sin(c.t * 6)) * 0.6).pose({ aR: [100, -10], aL: [150, 30] }).setFace('scream'); } });
  shot({ line: 'And my hamster, Nugget?', set: room, light: 'night', cam: { pos: [7, 4.5, 8], look: [9, 3.3, 3], fov: 48, blur: 0.3 },
    act(lt, c) { ham.room.at(CAGE[0], CAGE[1], CAGE[2], 0.3, c.t, { size: 0.12 }); } });
  shot({ line: 'Nugget was the size of a peanut.', set: room, light: 'night', sfx: [['pop', 'peanut', 0.4]], cam: { pos: [9.3, 3.5, 4.6], look: [9, 3.05, 3], fov: 40, blur: 0.6 },
    act(lt, c) { ham.room.at(CAGE[0], CAGE[1], CAGE[2], 0.3, c.t, { size: 0.12, squeak: true }); } });
  shot({ line: 'Because I kind of forgot about him.', set: room, light: 'night', cam: frame(4, 3, { size: 'close', side: -10 }),
    act(lt, c) { RC.me.reset().place(4, 3, -0.5).idle(c.t).setFace('worried'); } });
  shot({ line: 'I got a new game, and new friends, and Nugget just sat in his cage.', set: ST, cam: frame(0, 7, { size: 'wide', side: 8, dist: 0.8 }),
    act(lt, c) { SC.me.reset().place(0, 7, 0.2).pose('cheer').idle(c.t).setFace('laugh'); SC.k1.reset().place(-4, 7.4, 0.5).pose('cheer').idle(c.t).setFace('laugh'); SC.k2.reset().place(4, 7.4, -0.5).idle(c.t).setFace('grin'); } });
  shot({ line: 'Getting smaller. Every day.', set: room, light: 'night', sfx: [['fall', 'smaller', 0.5]], cam: { pos: [9.3, 3.5, 4.6], look: [9, 3.05, 3], fov: 40, blur: 0.6 },
    act(lt, c) { ham.room.at(CAGE[0], CAGE[1], CAGE[2], 0.3, c.t, { size: lerp(0.12, 0.06, remap(lt, 0, c.w('day'))) }); } });
  shot({ line: "One morning, I couldn't find him at all.", set: room, light: 'night', cam: frame(5.6, 3, { size: 'medium', facing: Math.PI / 2, side: -20 }),
    act(lt, c) { RC.me.reset().place(5.6, 3, Math.PI / 2).pose({ head: [24, 0, 0] }).idle(c.t).setFace('shock'); } });
  shot({ line: 'Was he gone?', set: room, light: 'night', cam: frame(5.6, 3, { size: 'face', facing: Math.PI / 2, side: 10, push: 0.05 }),
    act(lt, c) { RC.me.reset().place(5.6, 3, Math.PI / 2).idle(c.t).setFace('worried'); } });
  shot({ line: 'Then I heard the tiniest squeak.', set: room, light: 'night', sfx: [['pop', 'squeak', 0.6]], cam: { pos: [9.6, 3.4, 4.3], look: [8.6, 3.0, 3], fov: 40, blur: 0.6 },
    act(lt, c) { crumb.show().position.set(8.6, 2.98, 3); sq.at(lt - c.w('squeak'), fakeAv(8.7, 0.3, 3, 0.25), 1.2); } });
  shot({ line: 'He was hiding in a crumb. A crumb!', set: room, light: 'night', sfx: [['boing', ['crumb', 1], 0.5]], cam: { pos: [9.1, 3.3, 4.1], look: [8.7, 3.0, 3], fov: 40, blur: 0.7 },
    act(lt, c) { crumb.show().position.set(8.6, 2.98, 3); ham.room.at(8.8, 2.9, 3.05, 0.6, c.t, { size: 0.05, squeak: true }); } });
  shot({ line: 'I felt terrible.', set: room, light: 'night', sfx: [['sad', 'terrible', 0.5]], cam: frame(5.6, 3, { size: 'close', facing: Math.PI / 2, side: -10 }),
    act(lt, c) { RC.me.reset().place(5.6, 3, Math.PI / 2).idle(c.t).setFace('cry'); } });

  // ═══════════════ LOVE ═══════════════
  shot({ line: 'He looked up at me with his tiny eyes, like he was still waiting.', set: room, light: 'night', cam: { pos: [8.8, 3.15, 3.55], look: [8.5, 2.97, 3], fov: 30, blur: 0.9 },
    act(lt, c) { crumb.show().position.set(8.6, 2.98, 3); ham.room.at(8.8, 2.9, 3.05, 0.6, c.t, { size: 0.05, look: -0.4 }); } });
  shot({ line: 'So I took him everywhere. In my pocket.', set: ST, sfx: [['pop', 'pocket', 0.5]], cam: frame(0, 7, { size: 'close', side: 10 }),
    act(lt, c) { SC.me.reset().place(0, 7, 0).idle(c.t).setFace('happy'); ham.st.at(0.2, 2.6, 7.65, 0, c.t, { size: 0.2, squeak: lt > c.w('pocket') }); } });
  shot({ line: 'To school.', set: cls, cam: frame(0, 0.5, { size: 'medium', side: 8 }),
    act(lt, c) { cls.desks.visible = false; CC.me.reset().place(0, 0.5, 0).pose({ aR: [80, -10] }).idle(c.t).setFace('grin'); ham.cls.at(0.55, 3.2, 1.6, 0, c.t, { size: 0.25 }); CC.k1.reset().place(-4, 1, 0.5).idle(c.t).setFace('wow'); } });
  shot({ line: 'To soccer.', set: park, light: 'night', sfx: [['boing', 'soccer', 0.4]], cam: frame(0, 2, { size: 'wide', side: 10, dist: 0.8 }),
    act(lt, c) { PC.me.reset().place(-1, 2, 0.4).run(c.t, 0.6).setFace('laugh'); ham.park.at(1.2, 0, 3, 0.3, c.t, { size: 0.35, walk: true }); ball.show().position.set(1.8 + Math.sin(c.t * 3), 0.55, 3.8); } });
  shot({ line: 'I built him a castle out of cereal boxes.', set: room, light: 'night', sfx: [['pop', 'castle', 0.4]], cam: frame(2, 2.5, { size: 'wide', side: 10, dist: 0.7 }),
    act(lt, c) { castle.show(); RC.me.reset().place(-2, 2.6, 0.6).pose('cheer').idle(c.t).setFace('grin'); ham.room.at(2, 0, 3.2, 0.2, c.t, { size: 0.35 }); } });
  shot({ line: 'I read him comics at night.', set: room, light: 'night', cam: { pos: [-3, 9, 7], look: [-8, 2.4, -1], fov: 52, blur: 0.08 },
    act(lt, c) { RC.me.reset().place(-8.8, 1.8, 0, 2.3).setFace('happy'); RC.me.root.rotation.x = -Math.PI / 2; RC.me.pose({ aL: [150, -10], aR: [150, 10] }); comic.show().position.set(-8.8, 3.9, -1.4); comic.rotation.x = -0.6; ham.room.at(-6.9, 2.3, -1.6, -0.6, c.t, { size: 0.4 }); } });
  shot({ line: 'By Saturday, he was the size of a cat.', set: ST, sfx: [['rise', 'cat', 0.6]], cam: frame(0, 7, { size: 'wide', side: 8, dist: 0.7 }),
    act(lt, c) { SC.me.reset().place(-1.6, 7, 0.4).idle(c.t).setFace('wow'); ham.st.at(1.6, 0, 7, -0.4, c.t, { size: lerp(0.35, 0.55, E.back(remap(lt, c.w('cat') - 0.2, c.w('cat') + 0.3))) }); spS.at(lt - c.w('cat'), [1.6, 0, 7], 0.7); } });
  shot({ line: 'By Sunday, the size of a dog.', set: ST, sfx: [['rise', 'dog', 0.6]], cam: frame(0, 7, { size: 'wide', side: -8, dist: 0.75 }),
    act(lt, c) { SC.me.reset().place(-2, 7, 0.4).idle(c.t).setFace('laugh'); ham.st.at(2, 0, 7, -0.4, c.t, { size: lerp(0.55, 1.0, E.back(remap(lt, c.w('dog') - 0.2, c.w('dog') + 0.3))) }); spS.at(lt - c.w('dog'), [2, 0, 7], 1); } });
  shot({ line: 'On Monday, he was so big he got stuck in the front door.', set: ST, sfx: [['thud', 'stuck', 0.8]], cam: { pos: [6, 7, 18], look: [0, 4, 2], fov: 54, blur: 0.04 },
    act(lt, c) { ham.st.at(0, 0, -0.5, 0, c.t, { size: 2.8, squeak: lt > c.w('stuck') }); bang.at(lt - c.w('stuck'), fakeAv(0, 3, 4, 1), 1.4); } });
  shot({ line: 'The whole neighborhood came to see.', set: ST, cam: frame(0, 7.5, { size: 'wide', side: 6, dist: 1.1 }),
    act(lt, c) { ham.st.at(0, 0, -0.5, 0, c.t, { size: 2.8 }); [[SC.nb, -7], [SC.grant, -3.5], [SC.k1, 3.5], [SC.k2, 7]].forEach(([a, x], i) => a.reset().place(x, 9 + (i % 2), Math.PI).idle(c.t + i).setFace('wow')); SC.me.reset().place(0, 7, Math.PI).pose('shrug').idle(c.t).setFace('grin'); } });

  // ═══════════════ BEST PET ═══════════════
  shot({ line: 'Mom had to take the back door off.', set: ST, sfx: [['thud', 'off', 0.5]], cam: frame(0, 6, { size: 'full', h: 1.12, side: 12, dist: 1.1 }),
    act(lt, c) { ham.st.at(0, 0, -0.5, 0, c.t, { size: 2.8 }); SC.mom.reset().place(3.5, 5, -0.5).pose('shrug').idle(c.t).setFace('sus'); } });
  shot({ line: 'Now Nugget gives me rides to school.', set: ST, sfx: [['whoosh', 'rides', 0.5]], cam: { pos: [26, 7, 24], look: [2, 4, 9], fov: 54, blur: 0.04 },
    act(lt, c) { const x = -10 + lt * 5; ham.st.at(x, 0, 9, Math.PI / 2, c.t, { size: 2.2, walk: true }); SC.me.reset().place(x - 0.8, 9, Math.PI / 2, 4.3).sit(0.5).pose('cheer').setFace('laugh'); } });
  shot({ line: 'The bus driver hates it.', set: ST, cam: { pos: [4, 5, 3.5], look: [11, 4, 12.6], fov: 50, blur: 0.08 },
    act(lt, c) { bus.show().position.set(20, 0, 17); SC.driver.reset().place(11, 12.6, -2.5).pose({ aL: [80, -60], aR: [80, -60] }).idle(c.t).setFace('mad'); } });
  shot({ line: 'And every night, I fall asleep on his fur.', set: room, light: 'night', cam: { pos: [6, 7, 12], look: [1, 2, 2], fov: 54, blur: 0.06 },
    act(lt, c) { ham.room.at(1, 0, 1, 0.4, c.t, { size: 1.6, look: 0.25 }); RC.me.reset().place(0.6, 0.6, 0.4, 3.2).setFace('sleepy'); RC.me.root.rotation.x = -Math.PI / 2; RC.me.pose({ aL: [10, 40], aR: [10, 40] }); } });
  { const d = shot({ line: "He's the best pet in town.", set: ST, sfx: [['sparkle', 'best', 0.6]], cam: frame(0, 8, { size: 'wide', side: 8, dist: 1.0 }),
    act(lt, c) { ham.st.at(2.5, 0, 7.5, -0.5, c.t, { size: 1.8 }); SC.me.reset().place(-1.8, 8, 0.5).pose('hug').idle(c.t).setFace('love'); heart.at(lt - c.w('best'), SC.me, 2); spS.at(lt - c.w('best'), [2.5, 0, 7.5], 1.6); } }); }
});
