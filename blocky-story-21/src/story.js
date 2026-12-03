// story.js: every minute you spend on your phone turns into a cat. A kid drowns in cats, spends a day off his phone,
// and the cats pop away one by one, except the minute he spent calling his grandpa.
import { start, shot as kitShot, frame, WORDS, cap, LIGHTS } from './core.js';
import { makeAvatar } from './avatar.js';
import { SETS, TEX, floor, tree, table, chair, bench, building, door, trashCan } from './sets.js';
import { nightSky, court } from './night.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, grp, at, mat, glow, sign, rng, canvasTex, PRE } from './util.js';
import * as THREE from 'three';

LIGHTS.dusk = { amb: 0.85, hemi: 0.7, sun: 1.1, dir: [-14, 7, 10], sunColor: '#ffb070', bg: '#f0a070', exposure: 1.0 };

const LOOK = {
  me: { seed: 241, skin: 'tan', hair: 'spiky', hairColor: '#17110f', top: 'hoodie', topColor: '#19a7a0', bottom: 'jeans', bottomColor: '#3f5f9a' },
  gramps: { seed: 242, skin: 'light', hair: 'bald', top: 'sweater', topColor: '#b9783f', sleeves: 'long', bottom: 'slacks', bottomColor: '#5a5f6a', glasses: true, height: 1.08 },
  mom: { seed: 243, skin: 'tan', hair: 'long', hairColor: '#17110f', top: 'cardigan', topColor: '#e84b6a', inner: '#f4f4f4', sleeves: 'long', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.12 },
  sam: { seed: 244, skin: 'brown', hair: 'buzz', hairColor: '#17110f', top: 'jersey', topColor: '#e8632b', number: '23', bottom: 'shorts', bottomColor: '#2b2f38' },
  nb: { seed: 245, skin: 'fair', hair: 'ponytail', hairColor: '#e8b04a', top: 'tee', topColor: '#8a4fd0', bottom: 'jeans', bottomColor: '#3f5f9a', height: 1.1 },
  nb2: { seed: 246, skin: 'deep', hair: 'short', hairColor: '#17110f', top: 'shirt', topColor: '#2e9e59', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.14 },
  kid: { seed: 247, skin: 'light', hair: 'buns', hairColor: '#6b3a1f', top: 'stripes', topColor: '#ff6fae', stripe: '#fff', bottom: 'skirt', bottomColor: '#2b3a6b' },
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

// ───────── cats ─────────
const CAT_COLS = ['#ff9a3c', '#8a93a3', '#2b2f38', '#f4efe6', '#c9822a', '#5a5f6a', '#e8d2b0', '#ff9a3c'];
function makeCat(col) {
  const g = grp(at(box(1.1, 0.85, 1.8, col, 0.3), 0, 0.88, 0)), head = grp(at(box(1, 0.9, 0.9, col, 0.3), 0, 0, 0)); head.position.set(0, 1.5, 1.0); g.add(head);
  for (const s of [-1, 1]) head.add(at(box(0.28, 0.4, 0.2, col, 0.04), s * 0.3, 0.58, -0.05), at(box(0.15, 0.22, 0.05, '#17120f'), s * 0.22, 0.08, 0.46));
  head.add(at(box(0.14, 0.1, 0.05, '#ff8fa8'), 0, -0.1, 0.47));
  const tail = grp(at(box(0.2, 0.2, 1.1, col, 0.08), 0, 0, -0.5)); tail.position.set(0, 1.15, -0.9); tail.rotation.x = -0.9; g.add(tail);
  for (const [x, z] of [[-0.35, 0.6], [0.35, 0.6], [-0.35, -0.6], [0.35, -0.6]]) g.add(at(box(0.25, 0.5, 0.25, col), x, 0.25, z));
  g.head = head; g.tail = tail; return g;
}
function swarm(parent, n, seed) {
  const r = rng(seed), cats = [];
  for (let i = 0; i < n; i++) { const c = makeCat(CAT_COLS[Math.floor(r() * CAT_COLS.length)]); c.userData = { ph: r() * 6, s: 0.7 + r() * 0.35 }; parent.add(c); prop(c); cats.push(c); }
  // at(spots [[x, z, ry, y]], t, o): o.appear = seconds since cats started appearing (o.stagger s apart), o.vanish likewise
  return { cats, at(spots, t, o = {}) { spots.forEach((p, i) => { if (i >= cats.length) return; const c = cats[i]; let sc = c.userData.s; if (o.appear !== undefined) { const k = E.back(clamp((o.appear - i * (o.stagger || 0.03)) / 0.3)); if (k <= 0) return; sc *= k; } if (o.vanish !== undefined) { const k = 1 - E.in(clamp((o.vanish - i * (o.vstagger || 0.03)) / 0.25)); if (k <= 0.01) return; sc *= k; } c.show(); c.position.set(p[0], (p[3] || 0) + (o.hop ? Math.abs(Math.sin(t * 6 + c.userData.ph)) * 0.4 : 0), p[1]); c.rotation.y = p[2]; c.scale.setScalar(sc * (o.size || 1)); c.tail.rotation.y = Math.sin(t * 3 + c.userData.ph) * 0.5; c.head.rotation.y = Math.sin(t * 0.8 + c.userData.ph) * 0.4; }); } };
}
const scatter = (seed, n, x0, x1, z0, z1, y = 0, face) => { const r = rng(seed); return Array.from({ length: n }, () => [x0 + r() * (x1 - x0), z0 + r() * (z1 - z0), face === undefined ? r() * 6.28 : face + (r() - 0.5) * 1.2, y]); };
const trail = (x, z, dir, n, t, seed) => { const r = rng(seed); return Array.from({ length: n }, (_, i) => { const row = Math.floor(i / 5), col = (i % 5) - 2; return [x - dir * (2.4 + row * 1.6 + r() * 0.6), z + col * 1.3 + r() * 0.5 - 0.3, dir > 0 ? Math.PI / 2 : -Math.PI / 2]; }); };
function phoneProp(av) { const p = prop(grp(at(box(0.62, 0.14, 1.05, '#1b1d22', 0.05), 0, 0, 0), at(box(0.5, 0.02, 0.9, glow('#8fd8ff', 1.5)), 0, 0.08, 0))); av.handR.add(p); p.position.set(0, -0.2, 0.32); return p; }
const PHONE = { aR: [80, -20], head: [22, 0, 0] };
function bike() { const g = grp(); for (const z of [-1.6, 1.6]) { const w = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.12, 8, 20), mat('#17181c')); w.rotation.y = Math.PI / 2; w.position.set(0, 1.1, z); g.add(w); } g.add(at(box(0.15, 0.15, 3.2, '#e8413c'), 0, 1.8, 0), at(box(0.15, 1.2, 0.15, '#e8413c'), 0, 1.6, -0.6), at(box(0.5, 0.15, 0.9, '#17181c'), 0, 2.3, -0.6), at(box(1.4, 0.12, 0.12, '#17181c'), 0, 2.6, 1.3)); return g; }

start(() => {
  const ST = street(), cafe = SETS.cafeteria({ menu: 'TODAY: TACOS' }), home = SETS.livingRoom(), room = SETS.bedroom({ poster: 'GAMER' }), CT = court();
  const bus = prop(grp(at(box(16, 5.6, 5.4, '#f2b01e', 0.3), 0, 3.9, 0), at(box(16.2, 0.6, 5.6, '#17181c'), 0, 1.1, 0), ...[0, 1, 2, 3, 4, 5].map(i => at(box(1.8, 1.5, 5.5, glow('#ffe7a8', 1.2)), -5.5 + i * 2.3, 4.8, 0)), at(sign('SCHOOL BUS', 7, 1, { bg: '#f2b01e', fg: '#17181c' }), 0, 6.3, 2.75))); ST.group.add(bus);
  const fridge = grp(at(box(3.2, 7, 2.6, '#e9eef2', 0.2), 0, 3.5, 0)), fdoor = grp(at(box(3.2, 7, 0.3, '#f4f4f4', 0.2), 1.6, 3.5, 0)); fdoor.position.set(-1.6, 0, 1.45); fridge.add(fdoor, at(box(2.8, 0.15, 1, '#cfe6f2'), 0, 3.2, 1.7), at(box(2.9, 6.6, 0.05, glow('#e6f4ff', 1.0)), 0, 3.5, 1.32)); home.group.add(at(fridge, 4, 0, -4.2, 0));
  const tub = grp(at(box(5, 1.8, 2.8, '#f4f4f4', 0.4), 0, 0.9, 0), at(box(4.4, 0.1, 2.2, glow('#bfe6ff', 0.9)), 0, 1.6, 0)); home.group.add(at(tub, -11, 0, 2.5));
  const bk = prop(bike()); ST.group.add(bk);
  const CC = { st: swarm(ST.group, 64, 1), cafe: swarm(cafe.group, 40, 2), home: swarm(home.group, 36, 3), room: swarm(room.group, 30, 4), ct: swarm(CT.group, 20, 5) };
  const orange = makeCat('#ff9a3c'); ST.group.add(orange); prop(orange);
  const SC = cast(ST, ['me', 'gramps', 'mom', 'nb', 'nb2', 'kid']), FC = cast(cafe, ['me', 'kid', 'nb']), HC = cast(home, ['me', 'mom']), RC = cast(room, ['me']), KC = cast(CT, ['me', 'sam']);
  const ph = { st: phoneProp(SC.me), cafe: phoneProp(FC.me), home: phoneProp(HC.me), room: phoneProp(RC.me), gr: phoneProp(SC.gramps) };
  const ballC = prop(new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 12), mat('#ff6a1c'))); CT.group.add(ballC);
  const spS = makeSparkles(ST.group, 4), puffS = makePuff(ST.group), puffC = makePuff(CT.group), heart = makeEmote(ST.group, '♥', '#ff3b6b'), bangH = makeEmote(home.group, '!', '#ff3b30');
  const pop = (sw, spots, lt, t0, step = 0.04) => sw.at(spots, lt, { vanish: lt - t0, vstagger: step });
  const ROOF = Array.from({ length: 10 }, (_, i) => [-4.2 + i * 0.95, 2.3, (i % 3 - 1) * 0.4, 7.05]);
  const fakeAv = (x, y, z, s = 1) => ({ root: { scale: { x: s }, position: new THREE.Vector3(x, y, z) } });

  // ═══════════════ THE RULE ═══════════════
  shot({ line: 'In this town, every minute you spend on your phone turns into a cat.', set: ST, sfx: [['whoosh', 'town', 0.5], ['pop', 'cat', 0.6]], cam: { pos: [22, 14, 32], look: [-2, 3, 6], fov: 52, blur: 0.04, to: { pos: [12, 8, 22] }, ease: 'out' },
    act(lt, c) { SC.nb.reset().place(-3, 6.5, 0.4).pose(PHONE).idle(c.t).setFace('smile'); CC.st.at([[-1.2, 7.5, 0.4]], c.t, { appear: lt - c.w('cat') }); SC.nb2.reset().place(4, 7, -0.3).idle(c.t).setFace('grin'); CC.st.cats[1].visible = false; } });
  shot({ line: 'One minute, one cat.', set: ST, sfx: [['pop', ['one', 1], 0.6]], cam: frame(-2, 6.8, { size: 'full', side: 10, dist: 0.95 }),
    act(lt, c) { SC.nb.reset().place(-3, 6.5, 0.4).pose(PHONE).idle(c.t).setFace('smile'); CC.st.at([[-1.2, 7.5, 0.4], [-0.4, 6.2, -0.3]], c.t, { appear: lt + 2 - (lt > c.w('one', 1) ? 0 : 2.5), stagger: 2 }); } });
  shot({ line: 'Most people have two or three.', set: ST, cam: frame(0, 6.5, { size: 'wide', side: -6, dist: 0.9 }),
    act(lt, c) { SC.nb.reset().place(-4, 6.5, 0.3).idle(c.t).setFace('smile'); SC.nb2.reset().place(3.5, 7, -0.3).idle(c.t).setFace('happy'); CC.st.at([[-2.5, 7.8, 0.6], [-5.6, 7.4, 0.2], [2, 8, -0.4], [5.2, 8.2, -0.6], [4.4, 5.8, 0.3]], c.t); } });
  shot({ line: 'My grandpa has zero.', set: ST, sfx: [['ding', 'zero', 0.5]], cam: frame(8, 6, { size: 'full', h: 1.08, side: 8 }),
    act(lt, c) { SC.gramps.reset().place(8, 6, 0).pose('hips').idle(c.t).setFace('happy'); } });
  shot({ line: "He doesn't even know where his phone is.", set: ST, cam: frame(8, 6, { size: 'medium', h: 1.08, side: -8 }),
    act(lt, c) { SC.gramps.reset().place(8, 6, 0).pose('shrug').idle(c.t).talk(c.t, 0.5).setFace('neutral'); } });

  // ═══════════════ ME ═══════════════
  shot({ line: 'Then there\'s me.', set: ST, cam: frame(0, 6, { size: 'medium', side: 6 }),
    act(lt, c) { SC.me.reset().place(0, 6, 0).pose(PHONE).idle(c.t).setFace('smile'); ph.st.show(); } });
  shot({ line: 'I scrolled for one hour before school.', set: ST, sfx: [['pop', 'hour', 0.5]], cam: frame(0, 6, { size: 'wide', side: -10, dist: 0.95 }),
    act(lt, c) { SC.me.reset().place(0, 6, 0).pose(PHONE).idle(c.t).setFace('smile'); ph.st.show(); CC.st.at(scatter(11, 30, -9, 9, 3.5, 10.5), c.t, { appear: lt - c.w('hour'), stagger: 0.02 }); } });
  shot({ line: 'Sixty cats followed me to the bus.', set: ST, sfx: [['whoosh', 'followed', 0.5]], cam: { pos: [-26, 10, 26], look: [2, 2, 10], fov: 52, blur: 0.03 },
    act(lt, c) { bus.show().position.set(28, 0, 17); const x = -4 + lt * 3; SC.me.reset().place(x, 9, Math.PI / 2).walk(c.t).pose(PHONE).setFace('smile'); ph.st.show(); CC.st.at(trail(x, 9, 1, 60, c.t, 7), c.t, { hop: true }); } });
  shot({ line: 'The bus driver just sighed.', set: ST, cam: frame(19, 12.5, { size: 'full', h: 1.14, side: -20, dist: 1.1 }),
    act(lt, c) { bus.show().position.set(28, 0, 17); SC.nb2.reset().place(19, 12.5, -0.3).pose('slump').idle(c.t, 0.4).setFace(lt > c.w('sighed') ? 'sleepy' : 'sus'); CC.st.at(scatter(14, 20, 10, 24, 6, 11, 0, Math.PI / 2), c.t, { hop: true }); } });
  shot({ line: 'I watched videos all through lunch.', set: cafe, cam: frame(-2.4, 3.4, { size: 'medium', side: 14, dist: 1.2 }),
    act(lt, c) { FC.me.reset().place(-2.4, 3.4, 0).sit(1.5).pose(PHONE).idle(c.t).setFace('laugh'); ph.cafe.show(); } });
  shot({ line: 'The cafeteria filled with cats.', set: cafe, sfx: [['pop', 'filled', 0.5], ['pop', 'cats', 0.5]], cam: { pos: [0, 11, 27], look: [0, 1, 6], fov: 60, blur: 0.03 },
    act(lt, c) { FC.me.reset().place(-2.4, 3.4, 0).sit(1.5).pose(PHONE).idle(c.t).setFace('laugh'); ph.cafe.show(); const spots = scatter(21, 24, -22, 22, -2, 20).concat([[-15, 6, 0.5, 2.85], [0, 6, 2, 2.85], [15, 6, 4, 2.85], [-15, 16, 1, 2.85], [0, 16, 3, 2.85], [15, 16, 5, 2.85], [-12, 16, 1, 2.85], [12, 6, 2, 2.85]]); CC.cafe.at(spots, c.t, { appear: lt - c.w('filled') + 0.3, stagger: 0.03 }); FC.kid.reset().place(8, 1, -0.4).idle(c.t).setFace('shock'); FC.nb.reset().place(-10, 1, 0.4).pose('shrug').idle(c.t).setFace('sus'); } });
  shot({ line: 'By dinner, there were cats on the roof,', set: ST, sfx: [['pop', 'roof', 0.5]], cam: { pos: [8, 7, 20], look: [0, 8, -2], fov: 52, blur: 0.04 },
    act(lt, c) { CC.st.at(ROOF, c.t, { appear: lt - c.w('roof') + 0.4, stagger: 0.04 }); } });
  shot({ line: 'in the bathtub,', set: home, light: 'night', sfx: [['pop', 'bathtub', 0.5]], cam: frame(-11, 2.5, { size: 'full', side: 10, dist: 0.9 }),
    act(lt, c) { CC.home.at([[-12.5, 2.4, 0.3, 0.6], [-11, 2.7, 2.6, 0.6], [-9.5, 2.3, -0.5, 0.6], [-11.6, 1.5, 0.2, 0.6]], c.t, { appear: lt + 0.2, stagger: 0.12 }); } });
  shot({ line: 'and one in the fridge.', set: home, light: 'night', sfx: [['pop', 'fridge', 0.6]], cam: { pos: [7.5, 5.2, 5], look: [4, 4.2, -4], fov: 50, blur: 0.15 },
    act(lt, c) { fdoor.rotation.y = -E.out(remap(lt, 0, 0.5)) * 1.8; CC.home.at([[4, -2.4, 0, 3.3]], c.t, { size: 0.8 }); bangH.at(lt - c.w('fridge'), fakeAv(4, 1.2, -2.4, 0.7), 1.2); } });
  fdoor.rotation.y = 0;
  shot({ line: 'My mom said, how many hours were you on that thing?', set: home, light: 'night', cam: frame(-1, 1.5, { size: 'wide', side: 8, dist: 0.75 }),
    act(lt, c) { fdoor.rotation.y = 0; HC.mom.reset().place(-3.5, 1.2, 0.6).pose('hips').idle(c.t).talk(c.t).setFace('angry'); HC.me.reset().place(1.5, 1.6, -0.5).pose(PHONE).idle(c.t).setFace('worried'); ph.home.show(); CC.home.at(scatter(41, 30, -12, 12, -4, 8), c.t); } });
  shot({ line: 'I said, define hours.', set: home, light: 'night', cam: frame(1.5, 1.6, { size: 'close', side: -8, push: 0.05 }),
    act(lt, c) { fdoor.rotation.y = 0; HC.me.reset().place(1.5, 1.6, 0).idle(c.t).talk(c.t, 0.5).setFace('smug'); } });
  shot({ line: "That night I couldn't even find my bed.", set: room, light: 'night', cam: { pos: [4, 13, 14], look: [-6, 1, -1], fov: 55, blur: 0.04 },
    act(lt, c) { RC.me.reset().place(4, 4, -1.6).pose('reach').idle(c.t).setFace('worried'); CC.room.at(scatter(51, 22, -10.5, -5.5, -4.6, 2.4, 2.25).concat(scatter(52, 8, -4, 10, -4, 7)), c.t); } });
  shot({ line: 'Just cats. Purring. Everywhere.', set: room, light: 'night', cam: { pos: [-4.5, 4.4, 5], look: [-8, 2.5, -1], fov: 50, blur: 0.3, push: 0.03 },
    act(lt, c) { CC.room.at(scatter(51, 22, -10.5, -5.5, -4.6, 2.4, 2.25).concat(scatter(52, 8, -4, 10, -4, 7)), c.t); } });

  // ═══════════════ THE DEAL ═══════════════
  shot({ line: 'One was asleep on my pillow.', set: room, light: 'night', cam: { pos: [-6, 4.6, 1.5], look: [-8, 2.6, -2.8], fov: 46, blur: 0.4, push: 0.03 },
    act(lt, c) { CC.room.at([[-8, -2.8, 0.2, 2.5]], c.t, { size: 1.1 }); CC.room.cats[0].head.rotation.x = 0.4; } });
  shot({ line: 'So I made a deal.', set: room, light: 'night', cam: frame(4, 4, { size: 'close', side: 8 }),
    act(lt, c) { RC.me.reset().place(4, 4, -0.3).pose({ aR: [80, -20] }).idle(c.t).setFace('serious'); ph.room.show(); } });
  shot({ line: 'No phone for one whole day.', set: room, light: 'night', sfx: [['thud', 'phone', 0.5]], cam: frame(4, 4, { size: 'medium', side: -10 }),
    act(lt, c) { const off = lt > c.w('phone'); RC.me.reset().place(4, 4, -0.3).pose(off ? 'hips' : { aR: [80, -20] }).idle(c.t).setFace(off ? 'smug' : 'serious'); if (!off) ph.room.show(); } });
  shot({ line: 'In the morning, I went outside.', set: ST, light: 'dusk', cam: frame(0, 3.5, { size: 'wide', side: 8, dist: 0.8 }),
    act(lt, c) { SC.me.reset().place(0, 3 + lt * 1.2, 0).walk(c.t).setFace('smile'); CC.st.at(scatter(11, 40, -9, 9, 3.5, 10.5), c.t); } });
  shot({ line: 'I played basketball with Sam.', set: CT, cam: frame(0, 2, { size: 'wide', side: 10, dist: 0.8 }),
    act(lt, c) { KC.me.reset().place(-2.5, 2, 0.5).pose(Math.floor(c.t * 2) % 2 ? 'reach' : 'cheer').idle(c.t).setFace('grin'); KC.sam.reset().place(2.5, 1.5, -0.5).pose('reach').idle(c.t).setFace('laugh'); ballC.show().position.set(Math.sin(c.t * 3) * 2, 2.5 + Math.abs(Math.sin(c.t * 6)) * 2.5, 1.8); CC.ct.at(scatter(61, 14, -14, 14, 3, 9), c.t, { vanish: lt - c.w('basketball'), vstagger: 0.12 }); } });
  shot({ line: 'I helped grandpa fix his bike.', set: ST, light: 'dusk', sfx: [['tick', 'fix', 0.5]], cam: frame(6, 6, { size: 'wide', side: -8, dist: 0.75 }),
    act(lt, c) { bk.show().position.set(6, 0, 6); bk.rotation.y = Math.PI / 2; SC.gramps.reset().place(9.5, 6, -0.9).pose('point').idle(c.t).talk(c.t, 0.4).setFace('happy'); SC.me.reset().place(3.8, 6.4, 1.1).pose({ aL: [70, 0], aR: [70, 0] }).idle(c.t).setFace('grin'); CC.st.at(scatter(12, 14, -6, 18, 3.5, 10.5), c.t, { vanish: lt - 0.2, vstagger: 0.12 }); } });
  shot({ line: 'I actually looked at the sky.', set: CT, sfx: [['sparkle', 'sky', 0.5]], cam: { pos: [-18, 4, 14], look: [-20, 6, 6], fov: 52, blur: 0.1, to: { look: [-20, 18, -10] }, ease: 'inOut' },
    act(lt, c) { KC.me.reset().place(-20, 4, 0, 0.4).setFace('wow'); KC.me.root.rotation.x = -Math.PI / 2; KC.me.pose({ aL: [170, 30], aR: [170, 30] }); } });
  shot({ line: 'It was really pretty. Who knew.', set: CT, cam: frame(-20, 4, { size: 'close', y: -3.6, side: 0, low: -1.2 }),
    act(lt, c) { KC.me.reset().place(-20, 4, 0, 0.4).setFace(lt > c.w('who') ? 'smug' : 'happy'); KC.me.root.rotation.x = -Math.PI / 2; } });
  shot({ line: 'And for every minute I spent off my phone,', set: ST, light: 'dusk', cam: frame(0, 6, { size: 'wide', side: 10, dist: 0.9 }),
    act(lt, c) { SC.me.reset().place(0, 6, 0).pose('hips').idle(c.t).setFace('smile'); CC.st.at(scatter(13, 24, -9, 9, 3.5, 10.5), c.t, { vanish: lt - 0.3, vstagger: 0.15 }); } });
  shot({ line: 'one cat curled up, yawned, and disappeared with a little pop.', set: ST, light: 'dusk', sfx: [['pop', 'pop', 0.7]], cam: { pos: [3, 2.6, 11], look: [1, 1.2, 7], fov: 46, blur: 0.4 },
    act(lt, c) { const t0 = c.w('pop'); CC.st.at([[1, 7, 0.5]], c.t, { vanish: lt - t0 }); const cc = CC.st.cats[0]; cc.head.rotation.x = lt > c.w('yawned') ? -0.3 : 0.2; puffS.at(lt - t0, [1, 0, 7]); } });

  // ═══════════════ ONE MINUTE ═══════════════
  shot({ line: 'By sunset, only one cat was left.', set: ST, light: 'dusk', cam: { pos: [14, 9, 24], look: [0, 1.5, 4], fov: 52, blur: 0.04, push: 0.02 },
    act(lt, c) { SC.me.reset().place(0, 4.6, 0).sit(0.5).idle(c.t).setFace('smile'); orange.show(); orange.position.set(1.6, 0, 5); orange.rotation.y = -0.6; orange.scale.setScalar(0.6); orange.tail.rotation.y = Math.sin(c.t * 3) * 0.5; } });
  shot({ line: "A tiny orange one. She sat in my lap and didn't disappear.", set: ST, light: 'dusk', sfx: [['pop', 'lap', 0.4]], cam: frame(0, 4.6, { size: 'medium', y: -0.6, side: 8 }),
    act(lt, c) { const k = E.inOut(remap(lt, c.w('sat') - 0.3, c.w('lap'))); SC.me.reset().place(0, 4.6, 0).sit(0.5).pose(k > 0.8 ? { aL: [40, -20], aR: [40, -20] } : 'idle').idle(c.t).setFace(k > 0.8 ? 'happy' : 'smile'); orange.show(); orange.position.set(lerp(1.6, 0, k), lerp(0, 1.6, k), lerp(5, 5.2, k)); orange.rotation.y = lerp(-0.6, 0, k); orange.scale.setScalar(0.6); orange.tail.rotation.y = Math.sin(c.t * 3) * 0.5; } });
  shot({ line: 'Mom said, why is that one still here?', set: ST, light: 'dusk', cam: frame(-1, 4.8, { size: 'wide', side: -10, dist: 0.72 }),
    act(lt, c) { SC.me.reset().place(0, 4.6, 0).sit(0.5).pose({ aL: [40, -20], aR: [40, -20] }).idle(c.t).setFace('happy'); orange.show(); orange.position.set(0, 1.6, 5.2); orange.rotation.y = 0; orange.scale.setScalar(0.6); SC.mom.reset().place(-4, 4.2, 0.6).pose('think').idle(c.t).talk(c.t).setFace('sus'); } });
  shot({ line: "Grandpa laughed and said, because that's the minute you spent calling me.", set: ST, light: 'dusk', cam: frame(4, 4.6, { size: 'full', h: 1.08, side: 10, dist: 1.1 }),
    act(lt, c) { SC.gramps.reset().place(4, 4.6, -0.5).pose(lt > c.w('calling') ? 'point' : 'idle').idle(c.t).talk(c.t).setFace(lt < c.w('said') ? 'laugh' : 'happy'); } });
  shot({ line: "I'd forgotten.", set: ST, light: 'dusk', cam: frame(0, 4.6, { size: 'close', y: -0.6, side: -8, push: 0.05 }),
    act(lt, c) { SC.me.reset().place(0, 4.6, 0).sit(0.5).idle(c.t).setFace('wow'); } });
  shot({ line: "I'd called him at midnight just to say goodnight.", set: room, light: 'night', cam: frame(4, 4, { size: 'medium', side: 10 }),
    act(lt, c) { RC.me.reset().place(4, 4, -0.2).pose({ aR: [150, -10] }).idle(c.t).talk(c.t, 0.6).setFace('happy'); ph.room.show(); ph.room.rotation.x = 0; } });
  { const d = shot({ line: 'So I kept her. Her name is One Minute.', set: ST, light: 'dusk', sfx: [['sparkle', 'minute', 0.6]], cam: frame(0, 4.6, { size: 'medium', y: -0.6, side: 0, push: 0.04 }),
    act(lt, c) { SC.me.reset().place(0, 4.6, 0).sit(0.5).pose({ aL: [40, -20], aR: [40, -20] }).idle(c.t).setFace('grin'); orange.show(); orange.position.set(0, 1.6, 5.2); orange.rotation.y = 0; orange.scale.setScalar(0.6); orange.tail.rotation.y = Math.sin(c.t * 3) * 0.5; heart.at(lt - c.w('minute'), fakeAv(0, 0.2, 5.2, 0.6), 2); spS.at(lt - c.w('minute'), [0, 1, 5.2], 0.7); } }); }
});
