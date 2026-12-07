// story.js: in this town you look as old as you feel. Grandpa is eighty and looks twelve; a stressed kid grows a gray beard,
// until one night of shopping-cart races and ice cream with grandpa laughs him young again.
import { start, shot as kitShot, frame, WORDS, cap, LIGHTS } from './core.js';
import { makeAvatar } from './avatar.js';
import { SETS, TEX, floor, tree, table, chair, bench, building, door, trashCan, lampPost } from './sets.js';
import { nightSky } from './night.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, grp, at, mat, glow, sign, rng, canvasTex, PRE } from './util.js';
import * as THREE from 'three';

LIGHTS.morning = { amb: 1.05, hemi: 0.9, sun: 1.4, dir: [-12, 12, 10], sunColor: '#ffe2b8', bg: '#9fd0f0', exposure: 1.0 };

const LOOK = {
  me: { seed: 301, skin: 'tan', hair: 'curly', hairColor: '#2b1b14', top: 'hoodie', topColor: '#e8632b', bottom: 'jeans', bottomColor: '#3f5f9a' },
  gramps: { seed: 302, skin: 'light', hair: 'spiky', hairColor: '#d9d9d9', top: 'tee', topColor: '#19a7a0', bottom: 'shorts', bottomColor: '#2b3a6b', glasses: true, cap: '#e84b6a', height: 0.95 },
  grampsOld: { seed: 302, skin: 'light', hair: 'bald', top: 'cardigan', topColor: '#b9783f', inner: '#f4f4f4', sleeves: 'long', bottom: 'slacks', bottomColor: '#5a5f6a', glasses: true, height: 1.04 },
  teach: { seed: 303, skin: 'brown', hair: 'buns', hairColor: '#e8e8ee', top: 'cardigan', topColor: '#8a4fd0', inner: '#f4f4f4', sleeves: 'long', bottom: 'skirt', bottomColor: '#2b2f38', glasses: true, height: 1.0 },
  mom: { seed: 304, skin: 'tan', hair: 'long', hairColor: '#2b1b14', top: 'shirt', topColor: '#2e9e59', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.12 },
  k1: { seed: 305, skin: 'fair', hair: 'ponytail', hairColor: '#e8b04a', top: 'tee', topColor: '#ff6fae', bottom: 'jeans', bottomColor: '#3f5f9a' },
  k2: { seed: 306, skin: 'deep', hair: 'buzz', hairColor: '#17110f', top: 'hoodie', topColor: '#2f7de1', bottom: 'joggers', bottomColor: '#2b2f38' },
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

// ───────── age helpers ─────────
// age(av, beard, k): k = 0 a normal kid, 1 an old man (gray hair, long beard, hunched)
function makeBeard(av) { const g = grp(at(box(1.15, 1, 0.35, '#e8e8ee', 0.15), 0, 0, 0), at(box(0.9, 0.2, 0.2, '#e8e8ee'), 0, 0.45, 0.12)); g.position.set(0, 0.2, 0.66); av.head.add(g); return prop(g); }
const C0 = new THREE.Color('#2b1b14'), C1 = new THREE.Color('#e8e8ee');
function age(av, beard, k) { const col = C0.clone().lerp(C1, clamp(k * 1.3)); av.hair.traverse(o => { if (o.isMesh) o.material.color.copy(col); }); if (k > 0.05) { beard.show(); beard.scale.set(1, Math.max(0.05, k), 1); beard.position.y = 0.2 - (k - 1) * 0.25 + 0.3 * (k - 1); } if (k > 0.5) av.pose({ lean: [lerp(0, 22, (k - 0.5) * 2), 0], head: [-10 * k, 0, 0] }, 1); return av; }
function skateboard() { const g = grp(at(box(1.4, 0.15, 3.6, '#e8413c', 0.06), 0, 0.45, 0)); for (const z of [-1.2, 1.2]) for (const x of [-0.5, 0.5]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.2, 10), mat('#ffd23f')); w.rotation.z = Math.PI / 2; w.position.set(x, 0.22, z); g.add(w); } return g; }
function cart() { const g = grp(at(box(2.6, 1.6, 3.6, '#c0c6d0', 0.05), 0, 2.2, 0), at(box(2.3, 0.08, 3.3, '#5a5f6a'), 0, 1.5, 0), at(box(2.6, 0.15, 0.15, '#e8413c'), 0, 3.3, -2.1)); for (const z of [-1.4, 1.4]) for (const x of [-1, 1]) { g.add(at(box(0.12, 1.4, 0.12, '#9aa0a8'), x, 0.8, z)); const w = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.2, 10), mat('#17181c')); w.rotation.z = Math.PI / 2; w.position.set(x, 0.25, z); g.add(w); } return g; }
function cone(col) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.9, 10), mat('#d9a55a')); c.rotation.x = Math.PI; const s = new THREE.Mesh(new THREE.SphereGeometry(0.38, 12, 9), mat(col)); s.position.y = 0.6; return grp(c, s); }

start(() => {
  const ST = street(), cls = SETS.classroom({ board: ['x² + 7x = ?', 'quiz friday'] }), room = SETS.bedroom({ poster: 'TO DO' }), hall = SETS.hallway({ banner: 'PICTURE\nDAY', bannerBg: '#2e9e59' });
  const mirror = grp(at(box(0.3, 7.4, 4.4, '#b9783f'), 0, 3.7, 0), at(box(0.32, 0.4, 5, '#b9783f'), 0, 0.2, 0)); const glass = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 6.6), new THREE.MeshBasicMaterial({ color: '#cfeaff', transparent: true, opacity: 0.18, depthWrite: false })); glass.rotation.y = Math.PI / 2; glass.position.set(0.17, 3.9, 0); mirror.children[0].visible = false; mirror.add(at(box(0.3, 0.3, 4.4, '#b9783f'), 0, 7.3, 0), at(box(0.3, 7.4, 0.3, '#b9783f'), 0, 3.7, -2.1), at(box(0.3, 7.4, 0.3, '#b9783f'), 0, 3.7, 2.1), glass); room.group.add(at(mirror, 2, 0, 6));
  room.group.add(at(grp(at(box(0.6, 2.4, 0.6, '#e8e8ee'), 0, 0, 0)), -30, 0, 0));
  const SC = cast(ST, ['me', 'gramps', 'grampsOld', 'teach', 'mom']), CC = cast(cls, ['teach']), RC = cast(room, ['me', 'mom']), HC = cast(hall, ['me', 'k1', 'k2']);
  const RM = makeAvatar(LOOK.me); room.group.add(RM.root);   // the reflection
  const beard = { st: makeBeard(SC.me), room: makeBeard(RC.me), rm: makeBeard(RM), hall: makeBeard(HC.me) };
  const dog = makeDog(room.group, { color: '#d9a55a', size: 0.9 });
  const board = prop(skateboard()); ST.group.add(board);
  const carts = [prop(cart()), prop(cart())]; ST.group.add(...carts);
  const cones = [prop(cone('#ff9ad1')), prop(cone('#7fd0ff'))]; SC.me.handR.add(cones[0]); SC.gramps.handR.add(cones[1]); cones.forEach(c => { c.position.set(0, -0.3, 0.4); c.rotation.x = -Math.PI / 2; });
  const phone = prop(grp(at(box(0.62, 0.14, 1.05, '#1b1d22', 0.05), 0, 0, 0), at(box(0.5, 0.02, 0.9, glow('#8fd8ff', 1.5)), 0, 0.08, 0))); RC.me.handR.add(phone); phone.position.set(0, -0.2, 0.32);
  const books = grp(...[0, 1, 2, 3, 4, 5, 6].map(i => at(box(1.9, 0.34, 1.4, ['#e84b6a', '#2f7de1', '#f2b01e', '#2e9e59', '#8a4fd0', '#e8632b', '#19a7a0'][i], 0.05), (i % 2) * 0.2, 2.9 + i * 0.34, 0, i * 0.15))); room.group.add(at(books, 9, 0, -2.5));
  const spS = makeSparkles(ST.group, 4), spR = makeSparkles(room.group, 5), puffS = makePuff(ST.group), laughE = makeEmote(ST.group, 'HA!', '#ffd23f'), burp = makeEmote(ST.group, 'BURP', '#9be37a'), bangR = makeEmote(room.group, '!!', '#ff3b30'), qm = [makeEmote(hall.group, '?', '#ffd23f'), makeEmote(hall.group, '?', '#ffd23f')];
  const KID = av => age(av, beard.st, 0);
  const AGE_ST = (k) => age(SC.me, beard.st, k);
  const curbY = 0.02;

  // ═══════════════ THE RULE ═══════════════
  shot({ line: 'In this town, you look exactly as old as you feel.', set: ST, light: 'morning', sfx: [['whoosh', 'town', 0.5]], cam: { pos: [22, 10, 30], look: [-4, 3, 6], fov: 52, blur: 0.04, to: { pos: [12, 6, 20] }, ease: 'out' },
    act(lt, c) { const x = -10 + lt * 7; board.show().position.set(x, 0, 7); board.rotation.y = Math.PI / 2; SC.gramps.reset().place(x, 7, Math.PI / 2, 0.55).pose({ aL: [60, 40], aR: [60, 40], lL: 10, lR: -10 }).idle(c.t).setFace('laugh'); SC.teach.reset().place(6 - lt * 0.6, 8.5, -Math.PI / 2).walk(c.t, 0.3).pose({ lean: [22, 0] }).setFace('sleepy'); } });
  shot({ line: 'My grandpa is eighty, but he looks twelve.', set: ST, light: 'morning', cam: frame(0, 6, { size: 'medium', h: 0.95, side: 8 }),
    act(lt, c) { SC.gramps.reset().place(0, 6, 0).pose(lt > c.w('twelve') ? 'flex' : 'hips').idle(c.t).setFace('grin'); } });
  shot({ line: 'Because every morning he skateboards to the bakery.', set: ST, light: 'morning', sfx: [['whoosh', 'skateboards', 0.5]], cam: { pos: [-12, 4, 18], look: [-24, 3, 5], fov: 52, blur: 0.06 },
    act(lt, c) { const x = -10 - lt * 5; board.show().position.set(x, 0, 6); board.rotation.y = -Math.PI / 2; SC.gramps.reset().place(x, 6, -Math.PI / 2, 0.55).pose({ aL: [60, 40], aR: [60, 40], lL: 10, lR: -10 }).idle(c.t).setFace('laugh'); } });
  shot({ line: 'He also does kickflips. Badly.', set: ST, light: 'morning', sfx: [['thud', 'badly', 0.6]], cam: frame(-2, 6, { size: 'full', h: 0.95, side: 10 }),
    act(lt, c) { const f = remap(lt, 0.1, c.w('badly')); board.show().position.set(-2, Math.sin(f * Math.PI) * 1.5, 6); board.rotation.set(0, Math.PI / 2, f * Math.PI * 2); SC.gramps.reset().place(-2, 6, Math.PI / 2, Math.sin(f * Math.PI) * 2 + 0.5).pose(lt > c.w('badly') ? { aL: [160, 40], aR: [160, 40] } : 'cheer').setFace(lt > c.w('badly') ? 'scream' : 'grin'); if (lt > c.w('badly')) { SC.gramps.root.rotation.z = -1.2; SC.gramps.root.position.y = 0.3; } board.rotation.order = 'YXZ'; } });
  shot({ line: 'My math teacher is thirty, but she looks ninety.', set: cls, cam: frame(-3, 0, { size: 'full', side: 8 }),
    act(lt, c) { cls.desks.visible = false; CC.teach.reset().place(-3, 0, 0.3).pose({ lean: [24, 0], aL: [30, -20], aR: [30, -20] }).idle(c.t, 0.3).setFace('sleepy'); } });
  shot({ line: 'Because, well, she teaches math.', set: cls, sfx: [['sad', 'math', 0.5]], cam: frame(-3, 0, { size: 'medium', side: -10 }),
    act(lt, c) { cls.desks.visible = false; CC.teach.reset().place(-3, 0, -0.4).pose({ lean: [20, 0], aR: [90, 10] }).idle(c.t, 0.3).setFace('sad'); } });
  shot({ line: "And me? I'm eleven.", set: ST, cam: frame(0, 6, { size: 'medium', side: 8 }),
    act(lt, c) { KID(SC.me.reset().place(0, 6, 0).pose('wave').idle(c.t).setFace('grin')); } });

  // ═══════════════ GETTING OLD ═══════════════
  shot({ line: 'Then I got a phone, and a group chat, and a lot of homework.', set: room, light: 'night', sfx: [['pop', 'phone', 0.4], ['pop', 'chat', 0.4], ['pop', 'homework', 0.4]], cam: frame(6, 3, { size: 'wide', side: -8, dist: 0.7 }),
    act(lt, c) { const k = remap(lt, c.w('chat'), c.w('homework') + 0.6) * 0.45; age(RC.me.reset().place(5, 3, 0.4).pose({ aR: [80, -20], head: [20, 0, 0] }).idle(c.t), beard.room, k).setFace(k > 0.2 ? 'worried' : 'smile'); phone.show(); } });
  shot({ line: 'And one morning I woke up, looked in the mirror, and I had a gray beard.', set: room, light: 'morning', sfx: [['boing', 'beard', 0.6]], cam: { pos: [1, 5.5, 18], look: [2, 3.8, 6], fov: 62, blur: 0.06 },
    act(lt, c) { const k = lt > c.w('mirror') ? 1 : 0.5; age(RC.me.reset().place(-1.2, 6, Math.PI / 2).idle(c.t), beard.room, k).setFace(lt > c.w('beard') ? 'scream' : 'sleepy'); age(RM.reset().place(5.2, 6, -Math.PI / 2).idle(c.t), beard.rm, k).setFace(lt > c.w('beard') ? 'scream' : 'sleepy'); bangR.at(lt - c.w('beard'), RC.me, 1.4); } });
  shot({ line: 'My mom screamed.', set: room, light: 'morning', sfx: [['boing', 'screamed', 0.5]], cam: frame(2, 3, { size: 'wide', side: 10, dist: 0.7 }),
    act(lt, c) { RC.mom.reset().place(-1, 3, 0.8).pose({ aL: [150, -30], aR: [150, -30] }).idle(c.t).setFace('scream'); age(RC.me.reset().place(5, 3, -0.8).idle(c.t), beard.room, 1).setFace('worried'); } });
  shot({ line: "My dog didn't recognize me.", set: room, light: 'morning', sfx: [['boing', 'recognize', 0.5]], cam: frame(3, 3, { size: 'wide', side: -10, dist: 0.65 }),
    act(lt, c) { dog.at(0.5, 3, Math.PI / 2, c.t, { bark: true }); age(RC.me.reset().place(5, 3, -Math.PI / 2).idle(c.t), beard.room, 1).setFace('sad'); } });
  shot({ line: 'He barked at me for an hour.', set: room, light: 'morning', sfx: [['boing', 'barked', 0.5]], cam: { pos: [6, 3.6, 7.5], look: [1.8, 2.6, 3], fov: 50, blur: 0.25 },
    act(lt, c) { dog.at(0.5, 3, Math.PI / 2, c.t, { bark: true }); } });
  shot({ line: 'At school, kids asked if I was the new principal.', set: hall, sfx: [['pop', 'principal', 0.5]], cam: frame(0, 1.5, { size: 'wide', side: 6, dist: 0.75 }),
    act(lt, c) { age(HC.me.reset().place(0, 1.5, 0).idle(c.t), beard.hall, 1).setFace('neutral'); HC.k1.reset().place(-4.5, 1.5, 0.6).pose('think').idle(c.t).setFace('sus'); HC.k2.reset().place(4.5, 1.2, -0.6).pose('point').idle(c.t).talk(c.t).setFace('wow'); qm.forEach((q, i) => q.at(lt - 0.4 - i * 0.2, i ? HC.k2 : HC.k1, 9)); } });
  shot({ line: 'I walked slowly. My back hurt.', set: hall, sfx: [['thud', 'back', 0.4]], cam: frame(0, 1.5, { size: 'full', side: -18, dist: 1.1 }),
    act(lt, c) { age(HC.me.reset().place(-3 + lt * 1.2, 1.5, Math.PI / 2).walk(c.t, 0.35), beard.hall, 1).pose({ aR: [-30, 40] }).setFace(lt > c.w('back') ? 'mad' : 'sleepy'); } });
  shot({ line: 'I said things like, back in my day.', set: hall, cam: frame(0, 1.5, { size: 'close', side: 8 }),
    act(lt, c) { age(HC.me.reset().place(0, 1.5, 0).pose('point').idle(c.t).talk(c.t), beard.hall, 1).setFace('sus'); } });

  // ═══════════════ GRANDPA'S CURE ═══════════════
  shot({ line: 'I even started liking prune juice.', set: hall, sfx: [['sad', 'juice', 0.4]], cam: frame(0, 1.5, { size: 'medium', side: -10 }),
    act(lt, c) { age(HC.me.reset().place(0, 1.5, 0).pose({ aR: [100, -10] }).idle(c.t), beard.hall, 1).setFace(lt > c.w('juice') ? 'happy' : 'sus'); } });
  shot({ line: 'Grandpa looked at me and laughed.', set: ST, sfx: [['boing', 'laughed', 0.4]], cam: frame(1.5, 6, { size: 'wide', side: 8, dist: 0.65 }),
    act(lt, c) { AGE_ST(1); SC.me.reset().place(-1, 6, 0.5).idle(c.t).setFace('sad'); AGE_ST(1); SC.gramps.reset().place(3.5, 6, -0.6).pose(lt > c.w('laughed') ? 'cheer' : 'idle').idle(c.t).setFace(lt > c.w('laughed') ? 'laugh' : 'wow'); laughE.at(lt - c.w('laughed'), SC.gramps, 1.2); } });
  shot({ line: "He said, kid, you're doing it wrong.", set: ST, cam: frame(3.5, 6, { size: 'close', h: 0.95, side: -10 }),
    act(lt, c) { SC.gramps.reset().place(3.5, 6, -0.4).pose('point').idle(c.t).talk(c.t).setFace('smug'); } });
  shot({ line: 'So that night, he took me out.', set: ST, sfx: [['whoosh', 'out', 0.5]], cam: { pos: [14, 8, 24], look: [2, 3, 8], fov: 52, blur: 0.04 },
    act(lt, c) { SC.me.reset().place(lt * 2.4, 8, Math.PI / 2).walk(c.t, 0.5); AGE_ST(1); SC.me.setFace('worried'); SC.gramps.reset().place(3 + lt * 2.4, 8.6, Math.PI / 2).walk(c.t + 0.4).setFace('grin'); } });
  shot({ line: 'We raced shopping carts in the parking lot.', set: ST, sfx: [['whoosh', 'raced', 0.6], ['whoosh', 'parking', 0.6]], cam: { pos: [40, 6, 30], look: [24, 2, 18], fov: 54, blur: 0.04 },
    act(lt, c) { const x = 12 + lt * 9; carts[0].show().position.set(x, 0, 15); carts[0].rotation.y = Math.PI / 2; carts[1].show().position.set(x - 1.5, 0, 20.5); carts[1].rotation.y = Math.PI / 2; SC.me.reset().place(x, 15, Math.PI / 2, 1.55).sit(0).pose({ aL: [150, 20], aR: [150, 20] }); AGE_ST(0.85); SC.me.setFace('laugh'); SC.gramps.reset().place(x - 1.5, 20.5, Math.PI / 2, 1.55).sit(0).pose('cheer').setFace('laugh'); } });
  shot({ line: 'We had a burping contest.', set: ST, sfx: [['boing', 'burping', 0.7]], cam: frame(1.5, 8, { size: 'wide', side: -8, dist: 0.65 }),
    act(lt, c) { SC.me.reset().place(-1, 8, 0.5).idle(c.t).setFace(lt > c.w('burping') ? 'laugh' : 'smile'); AGE_ST(0.7); SC.gramps.reset().place(3.5, 8, -0.6).pose({ head: [-20, 0, 0] }).idle(c.t).setFace('wow'); burp.at(lt - c.w('burping') + 0.2, SC.gramps, 1.4); } });
  shot({ line: 'Grandpa won. Obviously.', set: ST, cam: frame(3.5, 8, { size: 'medium', h: 0.95, side: -10 }),
    act(lt, c) { SC.gramps.reset().place(3.5, 8, -0.3).pose('flex').idle(c.t).setFace('smug'); } });
  shot({ line: 'We ate ice cream for dinner.', set: ST, sfx: [['pop', 'ice', 0.4]], cam: frame(1.5, 8, { size: 'wide', side: 10, dist: 0.65 }),
    act(lt, c) { cones.forEach(cn => cn.show()); SC.me.reset().place(-1, 8, 0.5).pose({ aR: [100, -10] }).idle(c.t).setFace('happy'); AGE_ST(0.55); SC.gramps.reset().place(3.5, 8, -0.6).pose({ aR: [100, -10] }).idle(c.t).setFace('grin'); } });
  shot({ line: 'Three scoops. Each.', set: ST, sfx: [['pop', 'three', 0.4], ['pop', 'each', 0.4]], cam: { pos: [1.2, 7.5, 19], look: [1.2, 4.6, 8], fov: 44, blur: 0.2 },
    act(lt, c) { cones.forEach(cn => cn.show()); SC.me.reset().place(-1, 8, 0.5).pose({ aR: [100, -10] }).idle(c.t).setFace('happy'); AGE_ST(0.5); SC.gramps.reset().place(3.5, 8, -0.6).pose({ aR: [100, -10] }).idle(c.t).setFace('grin'); } });
  shot({ line: 'We laughed so hard I snorted.', set: ST, sfx: [['boing', 'snorted', 0.6]], cam: frame(-1, 8, { size: 'close', side: 10 }),
    act(lt, c) { SC.me.reset().place(-1, 8, 0.3).idle(c.t).talk(c.t, 1.5).setFace('laugh'); AGE_ST(0.45); laughE.at(lt - c.w('snorted'), SC.me, 1.2); } });
  shot({ line: 'And with every laugh, my beard got a little shorter.', set: ST, sfx: [['sparkle', 'shorter', 0.5]], cam: frame(-1, 8, { size: 'face', side: -8, push: 0.04 }),
    act(lt, c) { SC.me.reset().place(-1, 8, 0).idle(c.t).setFace('grin'); AGE_ST(lerp(0.45, 0.15, E.inOut(remap(lt, c.w('laugh') - 0.2, c.w('shorter') + 0.4)))); } });
  shot({ line: 'By midnight, I was eleven again. Maybe even ten.', set: ST, sfx: [['sparkle', 'eleven', 0.6]], cam: frame(0, 8, { size: 'full', side: 8 }),
    act(lt, c) { SC.me.reset().place(0, 8, 0).pose(lt > c.w('maybe') ? 'flex' : 'cheer').idle(c.t).setFace('grin'); AGE_ST(lt > c.w('eleven') ? 0 : 0.15); spS.at(lt - c.w('eleven'), [0, 0, 8], 1); } });
  shot({ line: 'Grandpa high-fived me.', set: ST, sfx: [['pop', 'high-fived', 0.6]], cam: frame(1.5, 8, { size: 'wide', side: 10, dist: 0.6 }),
    act(lt, c) { const hi = lt > c.w('high-fived') - 0.1; SC.me.reset().place(0, 8, Math.PI / 2 - 0.4).pose(hi ? { aR: [170, 0] } : 'idle').idle(c.t).setFace('laugh'); KID(SC.me); SC.gramps.reset().place(3, 8, -Math.PI / 2 + 0.4).pose(hi ? { aR: [170, 0] } : 'idle').idle(c.t).setFace('laugh'); } });

  // ═══════════════ ONE SECOND ═══════════════
  shot({ line: 'Then he sat down on the curb, and for one second, he looked eighty.', set: ST, sfx: [['sad', 'eighty', 0.4]], cam: frame(2, 10.5, { size: 'full', side: 10, low: 0.2 }),
    act(lt, c) { const old = lt > c.w('eighty') - 0.2 && lt < c.w('eighty') + 0.9; (old ? SC.grampsOld : SC.gramps).reset().place(2, 10.5, 0, curbY).sit(0.7).idle(c.t, 0.3).setFace(old ? 'sad' : 'smile'); SC.me.reset().place(-1, 10, 0.3).idle(c.t).setFace('wow'); KID(SC.me); } });
  shot({ line: "He said, don't tell your mom.", set: ST, cam: frame(2, 10.5, { size: 'close', h: 0.95, y: -0.6, side: -8 }),
    act(lt, c) { SC.gramps.reset().place(2, 10.5, -0.2, curbY).sit(0.7).idle(c.t).talk(c.t).setFace('wink'); } });
  shot({ line: "I won't.", set: ST, cam: frame(-1, 10, { size: 'face', side: 10 }),
    act(lt, c) { SC.me.reset().place(-1, 10, 0.2).idle(c.t).setFace('happy'); KID(SC.me); } });
  { const d = shot({ line: "But tomorrow, I'm taking him skateboarding.", set: ST, sfx: [['sparkle', 'skateboarding', 0.5]], cam: frame(0.5, 10.3, { size: 'wide', side: 6, dist: 0.65 }),
    act(lt, c) { SC.gramps.reset().place(2, 10.5, -0.2, curbY).sit(0.7).idle(c.t).setFace('laugh'); SC.me.reset().place(-1.2, 10.3, 0.3, curbY).sit(0.7).pose(lt > c.w('skateboarding') ? { aR: [150, 0] } : 'idle').idle(c.t).setFace('grin'); KID(SC.me); board.show().position.set(-3.5, 0, 11.5); board.rotation.y = 0.4; } }); }
});
