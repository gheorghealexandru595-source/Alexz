// story.js: whatever you dream about shows up in the street the next night. A kid dreams a T-rex onto Maple Street,
// the whole town hides, and it turns out the dinosaur just wanted someone to play with.
import { start, shot as kitShot, frame, WORDS, cap, LIGHTS } from './core.js';
import { makeAvatar } from './avatar.js';
import { SETS, TEX, floor, tree, table, chair, bench, building, door, trashCan } from './sets.js';
import { nightSky } from './night.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, grp, at, mat, glow, sign, rng, canvasTex, PRE } from './util.js';
import * as THREE from 'three';

LIGHTS.dawn = { amb: 0.9, hemi: 0.75, sun: 1.2, dir: [-14, 8, 10], sunColor: '#ffc08a', bg: '#f0a37a', exposure: 1.0 };

const LOOK = {
  me: { seed: 181, skin: 'brown', hair: 'curly', hairColor: '#17110f', top: 'hoodie', topColor: '#8a4fd0', bottom: 'shorts', bottomColor: '#2b3a6b' },
  mom: { seed: 182, skin: 'brown', hair: 'buns', hairColor: '#17110f', top: 'cardigan', topColor: '#2e9e59', inner: '#f4f4f4', sleeves: 'long', bottom: 'slacks', bottomColor: '#3a3f4a', height: 1.12 },
  patel: { seed: 183, skin: 'tan', hair: 'long', hairColor: '#17110f', top: 'dress', topColor: '#f2b01e', bottom: 'skirt', bottomColor: '#f2b01e', height: 1.08 },
  bo: { seed: 184, skin: 'fair', hair: 'bald', top: 'sweater', topColor: '#b84a5a', sleeves: 'long', bottom: 'slacks', bottomColor: '#5a5f6a', glasses: true, height: 1.05 },
  mayor: { seed: 185, skin: 'light', hair: 'swoop', hairColor: '#d9d9d9', top: 'suit', topColor: '#2b2f38', tie: '#e8413c', sleeves: 'long', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.15 },
  nb: { seed: 186, skin: 'deep', hair: 'dreads', hairColor: '#17110f', top: 'vest', topColor: '#2f7de1', bottom: 'jeans', bottomColor: '#3f5f9a', height: 1.1 },
  nb2: { seed: 187, skin: 'light', hair: 'ponytail', hairColor: '#e8b04a', top: 'stripes', topColor: '#ff6fae', stripe: '#fff', bottom: 'jeans', bottomColor: '#3f5f9a', height: 1.05 },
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

// ───────── the T-rex: blocky, about three kids tall. Front is +z. ─────────
function makeDino(parent) {
  const G = '#5cb85c', B = '#c9e6a0', D = grp(), hip = grp(); hip.position.y = 9; D.add(hip);
  const body = grp(at(box(6, 6.5, 11, G, 0.6), 0, 1.6, 0), at(box(4.6, 4.6, 8, B, 0.5), 0, 0.8, 1.6)); hip.add(body);
  for (let i = 0; i < 5; i++) body.add(at(box(0.6, 1, 1.2, '#3f8a4a', 0.1), 0, 5.2, -3 + i * 1.6));
  const head = grp(); head.position.set(0, 5.6, 5.6); body.add(head);
  head.add(at(box(4.4, 3.6, 6.4, G, 0.5), 0, 0.4, 2.4));
  for (const s of [-1, 1]) { head.add(at(box(1.3, 1.4, 0.3, '#ffffff'), s * 1.5, 1.4, 5.6), at(box(0.6, 0.8, 0.32, '#17120f'), s * 1.5, 1.3, 5.62)); }
  for (let i = 0; i < 7; i++) head.add(at(box(0.36, 0.5, 0.36, '#ffffff'), -1.8 + i * 0.6, -1.5, 5.4));
  const jaw = grp(); jaw.position.set(0, -1.4, 0); head.add(jaw);
  jaw.add(at(box(4, 1.1, 5.8, G, 0.4), 0, -0.6, 2.6), at(box(3.4, 0.2, 5, '#c94a5a'), 0, -0.02, 2.6));
  for (let i = 0; i < 6; i++) jaw.add(at(box(0.32, 0.45, 0.32, '#ffffff'), -1.5 + i * 0.6, 0.2, 5.1));
  const arms = [-1, 1].map(s => { const a = grp(at(box(0.9, 2.4, 0.9, G, 0.2), 0, -1.1, 0)); a.position.set(s * 2.9, 1.2, 4.4); a.rotation.x = -0.9; body.add(a); return a; });
  const tail = []; let prev = body, z = -5.4;
  for (let i = 0; i < 4; i++) { const s = 1 - i * 0.2, seg = grp(at(box(4.4 * s, 4.4 * s, 4.2, G, 0.4), 0, 0, -2)); seg.position.set(0, i === 0 ? 1.8 : 0, i === 0 ? z : -3.8); prev.add(seg); tail.push(seg); prev = seg; }
  const legs = [-1, 1].map(s => { const l = grp(at(box(2.9, 5.2, 3.8, G, 0.4), 0, -2.2, 0), at(box(2.1, 4.6, 2.3, G, 0.3), 0, -6.4, -0.5), at(box(2.9, 0.9, 4.4, G, 0.2), 0, -8.55, 0.7)); l.position.set(s * 2.5, 0, 0); hip.add(l); return l; });
  const tears = [0, 1].map(s => { const t = prop(box(0.35, 0.6, 0.35, glow('#7fd0ff', 1.4))); head.add(t); return t; });
  const hat = prop(grp(at(box(3, 0.3, 3, '#17181c'), 0, 0, 0), at(box(2, 2.4, 2, '#17181c'), 0, 1.3, 0), at(box(2.05, 0.45, 2.05, '#e8413c'), 0, 0.5, 0))); hat.position.set(0.4, 2.3, 2.2); hat.rotation.z = -0.15; head.add(hat);
  parent.add(D); prop(D);
  // at(x, z, ry, t, o): o.walk speed, o.roar 0..1, o.sit 0..1, o.cry, o.kick 0..1, o.look [x, y] head tilt, o.hat 0..1
  D.at = (x, z, ry, t, o = {}) => {
    D.show(); D.position.set(x, 0, z); D.rotation.y = ry; D.scale.setScalar(0.72 * (o.size === undefined ? 1 : o.size));
    const w = o.walk || 0, ph = t * 3.2 * (w || 1), sit = o.sit || 0;
    hip.position.y = 9 - sit * 5 + (w ? Math.abs(Math.cos(ph)) * 0.4 : Math.sin(t * 1.6) * 0.12); hip.rotation.x = 0.12 - sit * 0.2;
    legs.forEach((l, i) => { l.rotation.x = (w ? Math.sin(ph + i * Math.PI) * 0.45 : 0) - sit * 1.35; });
    if (o.kick) legs[1].rotation.x = -E.back(clamp(o.kick)) * 1.1;
    body.rotation.z = w ? Math.sin(ph) * 0.05 : 0; body.rotation.y = 0;
    tail.forEach((s, i) => { s.rotation.y = Math.sin(t * 2 - i * 0.7) * 0.18; s.rotation.x = i === 0 ? 0.25 - sit * 0.4 : 0.05; });
    const roar = clamp(o.roar || 0); jaw.rotation.x = roar * 0.75 + (o.chew ? Math.abs(Math.sin(t * 6)) * 0.2 : 0);
    head.rotation.x = -roar * 0.35 + (o.look ? o.look[1] : 0) + (o.cry ? 0.35 : 0); head.rotation.y = o.look ? o.look[0] : 0; head.rotation.z = o.tilt || 0;
    arms.forEach((a, i) => { a.rotation.z = roar ? (i ? -1 : 1) * 0.5 * roar : 0; a.rotation.x = -0.9 + (w ? Math.sin(ph * 2 + i) * 0.15 : 0); });
    if (o.cry) tears.forEach((tr, i) => { tr.show(); const d = (t * 1.2 + i * 0.5) % 1; tr.position.set((i ? 1 : -1) * 2.25, 0.8 - d * 3.2, 5.5 + d * 0.6); });
    if (o.hat !== undefined) { hat.show(); hat.scale.setScalar(E.back(clamp(o.hat))); }
    return D;
  };
  D.headWorld = () => head.getWorldPosition(new THREE.Vector3());
  return D;
}
function makeSheep() { const g = grp(at(box(2.2, 1.6, 3, '#f4f4f4', 0.6), 0, 1.7, 0), at(box(1.1, 1.1, 1.2, '#2b2f38', 0.2), 0, 2.1, 1.9), at(box(0.3, 0.5, 0.2, '#2b2f38'), -0.6, 2.7, 1.8), at(box(0.3, 0.5, 0.2, '#2b2f38'), 0.6, 2.7, 1.8)); for (const [x, z] of [[-0.6, -0.9], [0.6, -0.9], [-0.6, 0.9], [0.6, 0.9]]) g.add(at(box(0.35, 1, 0.35, '#2b2f38'), x, 0.5, z)); return g; }
function cupcake() { const w = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.4, 3.2, 20), mat('#ff8fbd')); w.position.y = 1.6; const f = new THREE.Mesh(new THREE.SphereGeometry(3.3, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat('#fff4ea')); f.position.y = 3.1; const f2 = new THREE.Mesh(new THREE.SphereGeometry(2.1, 18, 12), mat('#fff4ea')); f2.position.y = 5.2; const ch = new THREE.Mesh(new THREE.SphereGeometry(0.7, 14, 10), mat('#e8413c')); ch.position.y = 7.4; const g = grp(w, f, f2, ch); for (let i = 0; i < 14; i++) { const a = i * 2.4; g.add(at(box(0.25, 0.25, 0.7, ['#2f7de1', '#ffd23f', '#2e9e59', '#e84b6a'][i % 4]), Math.cos(a) * 2.4, 4 + (i % 3) * 0.5, Math.sin(a) * 2.4, a)); } return g; }
function mailbox() { return grp(at(box(0.3, 3.2, 0.3, '#5a3524'), 0, 1.6, 0), at(box(1.4, 1.3, 2.2, '#2f5f9a', 0.3), 0, 3.6, 0), at(box(0.1, 0.8, 0.3, '#e8413c'), 0.75, 4, 0.4)); }
function soccer() { const g = grp((() => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), mat('#f4f4f4')); b.castShadow = true; return b; })()); for (const [x, y, z] of [[0, 0.75, 0], [0.55, 0.25, 0.45], [-0.6, 0.2, 0.4], [0, -0.3, 0.68], [0.1, 0.3, -0.68]]) g.add(at(box(0.35, 0.35, 0.12, '#17181c'), x * 0.98, y * 0.98, z * 0.98)); return g; }

start(() => {
  const ST = street(), home = SETS.livingRoom(), room = SETS.bedroom({ poster: 'DINO\nFAN' });
  ST.group.add(at(grp(at(box(0.25, 7, 0.25, '#5a5f6a'), 0, 3.5, 0), at(sign('MAPLE ST', 3.6, 0.9, { bg: '#2e9e59', fg: '#fff' }), 0, 6.8, 0)), -22, 0, 10.6));
  const cake = prop(at(cupcake(), 21, 0, 5.2)); ST.group.add(cake, at(mailbox(), -9, 0, 10.4));
  const dino = makeDino(ST.group);
  const sheep = Array.from({ length: 14 }, (_, i) => { const s = prop(makeSheep()); ST.group.add(s); return s; });
  const ball = prop(soccer()); ST.group.add(ball);
  const SC = cast(ST, ['me', 'mom', 'patel', 'bo', 'mayor', 'nb', 'nb2']);
  const HC = cast(home, ['me', 'mom']), RC = cast(room, ['me']);
  const spS = makeSparkles(ST.group, 4), spR = makeSparkles(room.group, 5), puff = makePuff(ST.group);
  const bang = makeEmote(ST.group, '!', '#ff3b30'), heart = makeEmote(ST.group, '♥', '#ff3b6b'), zzz = makeEmote(room.group, 'zzz', '#7fb8ff');
  const ping = (sp, pos, lt, t0, s = 1) => sp.at(lt - t0, pos, s);
  const shake = (lt, t0, amp = 0.35) => { const d = lt - t0; return d > 0 && d < 0.4 ? Math.sin(d * 70) * amp * (1 - d / 0.4) : 0; };
  // stomps: shaking camera on each word
  const DX = 0, DZ = 18;

  // ═══════════════ THE RULE ═══════════════
  shot({ line: 'In this town, whatever you dream about', set: ST, sfx: [['whoosh', 'town', 0.5]], cam: { pos: [26, 18, 36], look: [0, 4, 4], fov: 50, blur: 0.04, to: { pos: [14, 10, 26] }, ease: 'out' },
    act(lt, c) { cake.show(); } });
  shot({ line: 'shows up in the street the very next night.', set: ST, sfx: [['sparkle', 'shows', 0.5]], cam: frame(21, 6, { size: 'wide', side: 8, dist: 1.0 }),
    act(lt, c) { cake.show(); ping(spS, [21, 0, 5.2], lt, c.w('shows'), 3); } });
  shot({ line: 'Mrs. Patel dreamed of a giant cupcake.', set: ST, cam: frame(16.5, 6.5, { size: 'full', side: -12 }),
    act(lt, c) { cake.show(); SC.patel.reset().place(16.5, 6.5, 0.4).pose(lt > c.w('cupcake') ? 'cheer' : 'idle').idle(c.t).setFace(lt > c.w('cupcake') ? 'laugh' : 'happy'); } });
  shot({ line: 'Next night, there it was, on her lawn.', set: ST, sfx: [['pop', 'lawn', 0.6]], cam: { pos: [12, 4, 18], look: [20, 4.5, 5], fov: 52, blur: 0.1, push: 0.03 },
    act(lt, c) { cake.show(); SC.patel.reset().place(16, 7, 1.0).pose('reach').idle(c.t).setFace('love'); } });
  shot({ line: 'Old Mr. Bo dreamed he was young again, and he danced till morning.', set: ST, sfx: [['boing', 'danced', 0.6]], cam: frame(-14, 6.5, { size: 'full', side: 10 }),
    act(lt, c) { const d = lt > c.w('young'); SC.bo.reset().place(-14, 6.5, d ? Math.sin(c.t * 3) * 0.7 : 0).pose(d ? (Math.floor(c.t * 3) % 2 ? 'cheer' : 'flex') : 'slump').idle(c.t).setFace(d ? 'laugh' : 'sleepy'); if (d) SC.bo.jump((c.t * 1.5) % 1, 0.5); } });

  // ═══════════════ THE DREAM ═══════════════
  shot({ line: 'Then I fell asleep watching a dinosaur movie.', set: room, light: 'night', cam: { pos: [-1, 10, 8], look: [-8, 2.2, -1.5], fov: 55, blur: 0.1, push: 0.02 },
    act(lt, c) { RC.me.reset().place(-8, 1.8, 0, 2.4).setFace(lt < c.w('asleep') ? 'smile' : 'sleepy'); RC.me.root.rotation.x = -Math.PI / 2; zzz.at(lt - c.w('asleep'), { root: { scale: { x: 0.8 }, position: new THREE.Vector3(-8, 1.5, -4) } }, 9); } });
  shot({ line: 'The next night, the ground started shaking.', set: ST, sfx: [['thud', 'ground', 0.8], ['thud', 'shaking', 0.9]], cam: (lt, s) => ({ pos: [6, 4 + shake(lt, s.d * 0.5), 15], look: [0, 3.6 + shake(lt, s.d * 0.5, 0.2), 5], fov: 52, blur: 0.2 }),
    act(lt, c) { SC.me.reset().place(0, 5.5, 0).idle(c.t).setFace(lt < c.w('shaking') ? 'neutral' : 'shock'); } });
  shot({ line: 'Boom. Boom. Boom.', set: ST, sfx: [['thud', 'boom', 1.2], ['thud', ['boom', 1], 1.2], ['thud', ['boom', 2], 1.2]], cam: (lt, s) => { const sh = [0, 1, 2].reduce((a, i) => a + shake(lt, s.ws ? s.ws[i] : i * 0.4, 0.5), 0); return { pos: [40, 4 + sh, 20], look: [10, 3 + sh * 0.5, 18], fov: 50, blur: 0.08 }; },
    act(lt, c) { c.shot.ws = [c.w('boom'), c.w('boom', 1), c.w('boom', 2)]; let step = 0; c.shot.ws.forEach(w => { if (lt > w) step++; }); const foot = (i) => { const k = remap(lt, c.shot.ws[i] - 0.25, c.shot.ws[i]); return k; }; dino.at(-12 + step * 3 + (step < 3 ? foot(step) * 3 : 0), DZ, Math.PI / 2, c.t, { walk: 0.5 }); } });
  shot({ line: 'A T-rex was standing on Maple Street.', set: ST, sfx: [['whoosh', 't-rex', 0.6]], cam: { pos: [40, 5, 24], look: [0, 10, 18], fov: 55, blur: 0.04, push: 0.02 },
    act(lt, c) { dino.at(DX, DZ, Math.PI / 2 + 0.5, c.t, { look: [0.3, 0] }); } });
  shot({ line: 'A big one.', set: ST, sfx: [['thud', 'big', 0.9]], cam: (lt, s) => ({ pos: [34, 3 + shake(lt, s.d * 0.4, 0.4), 22], look: [0, 12, 18], fov: 58, blur: 0.04 }),
    act(lt, c) { dino.at(DX, DZ, 0.4, c.t, { roar: E.out(remap(lt, c.w('big') - 0.1, c.w('big') + 0.3)) }); } });
  shot({ line: 'Bigger than the school bus.', set: ST, cam: { pos: [44, 6, 18], look: [0, 9, 18], fov: 50, blur: 0.04, push: 0.02 },
    act(lt, c) { dino.at(DX, DZ, Math.PI / 2 + 0.3, c.t, { look: [0.2, 0] }); SC.me.reset().place(10, 7, Math.PI / 2 + 0.6).idle(c.t).setFace('shock'); } });
  shot({ line: 'Everybody ran inside.', set: ST, sfx: [['whoosh', 'ran', 0.7]], cam: { pos: [-24, 9, 30], look: [-4, 3, 6], fov: 52, blur: 0.04 },
    act(lt, c) { for (const [a, x, d] of [[SC.nb, -12, 1], [SC.nb2, -4, -1], [SC.patel, 6, -1], [SC.bo, -18, 1]]) a.reset().place(x + d * lt * 5, 7 - lt * 1.2, d * Math.PI / 2).run(c.t + x, 1.4).setFace('scream'); dino.at(14, DZ, -Math.PI / 2, c.t, { roar: 0.6 + Math.sin(c.t * 8) * 0.2 }); } });
  shot({ line: 'The mayor hid behind a mailbox.', set: ST, cam: frame(-9, 8.6, { size: 'full', side: 14, dist: 1.05 }),
    act(lt, c) { SC.mayor.reset().place(-9, 8.6, 0.2).pose({ aL: [130, -10], aR: [130, -10], head: [10, 0, 0], lL: 10 }).setFace('worried'); SC.mayor.hip.position.y = 1.4; SC.mayor.root.position.x += Math.sin(c.t * 30) * 0.05; } });
  shot({ line: 'Mr. Bo stopped dancing.', set: ST, sfx: [['tick', 'stopped', 0.6]], cam: frame(-14, 6.5, { size: 'medium', side: -10 }),
    act(lt, c) { const st = lt > c.w('stopped'); SC.bo.reset().place(-14, 6.5, 0).pose(st ? 'flex' : (Math.floor(c.t * 3) % 2 ? 'cheer' : 'flex')).idle(c.t, st ? 0 : 1).setFace(st ? 'shock' : 'laugh'); } });

  // ═══════════════ MOM ═══════════════
  shot({ line: 'My mom looked at me and said, what did you dream about?', set: home, light: 'night', cam: frame(-1, 1, { size: 'wide', side: 6, dist: 0.72 }),
    act(lt, c) { HC.mom.reset().place(-3.5, 1, 0.6).pose('hips').idle(c.t).talk(c.t).setFace('sus'); HC.me.reset().place(1.5, 1.4, -0.6).idle(c.t).setFace('worried'); } });
  shot({ line: 'I said, maybe a dinosaur.', set: home, light: 'night', cam: frame(1.5, 1.4, { size: 'face', side: -8, push: 0.05 }),
    act(lt, c) { HC.me.reset().place(1.5, 1.4, 0).idle(c.t).talk(c.t, 0.5).setFace(lt < c.w('dinosaur') ? 'worried' : 'cute'); } });
  shot({ line: 'She said, then dream it away!', set: home, light: 'night', cam: frame(-3.5, 1, { size: 'close', h: 1.12, side: 10, push: 0.05 }),
    act(lt, c) { HC.mom.reset().place(-3.5, 1, 0.2).pose('point').idle(c.t).talk(c.t).setFace('angry'); } });
  shot({ line: 'So I tried to sleep.', set: room, light: 'night', cam: { pos: [-1, 10, 8], look: [-8, 2.2, -1.5], fov: 55, blur: 0.1, push: 0.02 },
    act(lt, c) { RC.me.reset().place(-8, 1.8, 0, 2.4).setFace('sleepy'); RC.me.root.rotation.x = -Math.PI / 2; } });
  shot({ line: 'But who can sleep with a dinosaur outside?', set: room, light: 'night', sfx: [['thud', 'dinosaur', 0.9]], cam: (lt, s) => ({ pos: [-4, 6 + shake(lt, 0.9, 0.3), 3], look: [-8, 2.4, -2.5], fov: 50, blur: 0.4 }),
    act(lt, c) { RC.me.reset().place(-8, 1.8, 0, 2.4).setFace('shock'); RC.me.root.rotation.x = -Math.PI / 2; } });
  shot({ line: 'I counted sheep.', set: room, light: 'night', cam: { pos: [-4, 6, 3], look: [-8, 2.4, -2.5], fov: 50, blur: 0.4 },
    act(lt, c) { RC.me.reset().place(-8, 1.8, 0, 2.4).setFace('sleepy'); RC.me.root.rotation.x = -Math.PI / 2; } });
  shot({ line: 'Fifty real sheep showed up in the yard.', set: ST, sfx: [['pop', 'fifty', 0.5], ['pop', 'sheep', 0.5], ['pop', 'showed', 0.5]], cam: { pos: [14, 14, 32], look: [0, 1, 7], fov: 52, blur: 0.04, push: 0.02 },
    act(lt, c) { const r = rng(9); sheep.forEach((s, i) => { const t0 = 0.12 * i; if (lt < t0) return; s.show().position.set(-12 + r() * 24, Math.abs(Math.sin(c.t * 4 + i)) * 0.3, 4 + r() * 9); s.rotation.y = r() * 6; s.scale.setScalar(E.back(remap(lt, t0, t0 + 0.3))); }); dino.at(24, DZ, -Math.PI / 2 - 0.4, c.t, { look: [0.4, 0.3] }); } });
  shot({ line: 'That made it worse.', set: ST, sfx: [['thud', 'worse', 0.6]], cam: frame(0, 6, { size: 'wide', side: -10, dist: 0.8 }),
    act(lt, c) { const r = rng(9); sheep.forEach((s, i) => { s.show().position.set(-12 + r() * 24 + Math.sin(c.t * 2 + i) * 0.5, Math.abs(Math.sin(c.t * 5 + i)) * 0.4, 4 + r() * 9); s.rotation.y = r() * 6 + Math.sin(c.t + i); }); SC.mom.reset().place(0, 6, 0).pose('shrug').idle(c.t).setFace('mad'); } });
  shot({ line: 'Now the dinosaur was chasing sheep.', set: ST, sfx: [['boing', 'chasing', 0.5]], cam: { pos: [38, 10, 30], look: [4, 4, 12], fov: 52, blur: 0.04 },
    act(lt, c) { const x0 = -8 + lt * 9; sheep.slice(0, 7).forEach((s, i) => { s.show().position.set(x0 + 8 + (i % 3) * 2.5, Math.abs(Math.sin(c.t * 9 + i)) * 0.8, 12 + (i % 4) * 2.2); s.rotation.y = Math.PI / 2; }); dino.at(x0, 15, Math.PI / 2, c.t, { walk: 1.6, roar: 0.4 }); } });

  // ═══════════════ THE LONELY DINOSAUR ═══════════════
  shot({ line: 'Then I looked out the window.', set: room, light: 'night', cam: { pos: [4, 6, 8], look: [4, 6, -6], fov: 52, blur: 0.15 },
    act(lt, c) { RC.me.reset().place(4, -3.8, Math.PI).idle(c.t).pose({ aL: [100, 10], aR: [100, 10] }).setFace('sus'); } });
  shot({ line: 'The T-rex was sitting on the curb.', set: ST, cam: { pos: [16, 6, 3.6], look: [0, 5.5, 13], fov: 54, blur: 0.04, push: 0.02 },
    act(lt, c) { dino.at(DX, 16, Math.PI, c.t, { sit: 1, look: [0, 0.3] }); } });
  shot({ line: 'Alone, and crying.', set: ST, sfx: [['sad', 'alone', 0.5]], cam: { pos: [-36, 20, 30], look: [0, 6, 13], fov: 50, blur: 0.03, push: 0.03 },
    act(lt, c) { dino.at(DX, 16, Math.PI, c.t, { sit: 1, look: [0, 0.4], cry: lt > c.w('crying') }); } });
  shot({ line: 'Nobody wanted to play with it.', set: ST, cam: { pos: [-16, 6, 3.6], look: [0, 5, 12], fov: 56, blur: 0.04 },
    act(lt, c) { dino.at(DX, 16, Math.PI, c.t, { sit: 1, cry: true }); for (const [a, x] of [[SC.nb, -4], [SC.nb2, 5]]) a.reset().place(x, 5, x > 0 ? 0.8 : -0.8).idle(c.t).setFace('worried'); } });

  // ═══════════════ PLAYTIME ═══════════════
  shot({ line: 'So I went outside, with my soccer ball.', set: ST, cam: frame(0, 4, { size: 'full', side: -20, dist: 1.15 }),
    act(lt, c) { const k = remap(lt, 0, c.w('soccer')); SC.me.reset().place(lerp(0, 0, k), lerp(2.6, 5, k), 0).walk(c.t).pose({ aR: [60, -10] }).setFace('serious'); ball.show(); const p = SC.me.root.position; ball.position.set(p.x + 0.9, 3.2, p.z + 0.7); } });
  shot({ line: 'I rolled it over.', set: ST, sfx: [['whoosh', 'rolled', 0.4]], cam: { pos: [16, 6, 2.6], look: [0, 4, 8], fov: 58, blur: 0.04 },
    act(lt, c) { SC.me.reset().place(0, 5, Math.PI * 0.05).pose(lt > c.w('rolled') ? { aR: [40, 0], lean: [18, 0] } : 'idle').idle(c.t).setFace('smile'); const k = E.out(remap(lt, c.w('rolled'), c.w('over') + 0.6)); ball.show().position.set(0.6, 0.75, lerp(6, 8.5, k)); ball.rotation.x = k * 6; dino.at(DX, 16, Math.PI, c.t, { sit: 1, look: [0, 0.5] }); } });
  shot({ line: 'It sniffed it.', set: ST, sfx: [['pop', 'sniffed', 0.4]], cam: { pos: [9, 3.5, 3.5], look: [0, 4, 10], fov: 52, blur: 0.1 },
    act(lt, c) { ball.show().position.set(0.6, 0.75, 8.5); dino.at(DX, 16, Math.PI, c.t, { sit: 1, look: [0, 0.9 + Math.sin(c.t * 10) * 0.06] }); } });
  shot({ line: 'It kicked it back.', set: ST, sfx: [['boing', 'kicked', 0.7]], cam: { pos: [16, 6, 2.6], look: [0, 4.5, 8], fov: 58, blur: 0.04 },
    act(lt, c) { const t0 = c.w('kicked'), k = remap(lt, t0, t0 + 0.6); dino.at(DX, 16, Math.PI, c.t, { kick: remap(lt, t0 - 0.2, t0 + 0.1) }); ball.show().position.set(lerp(1.5, 0.5, k), 0.75 + Math.sin(k * Math.PI) * 4, lerp(9, 3.6, k)); SC.me.reset().place(0, 3, 0.1).idle(c.t).setFace(lt > t0 + 0.3 ? 'laugh' : 'wow'); } });
  shot({ line: "Right through Mrs. Patel's cupcake.", set: ST, sfx: [['thud', 'cupcake', 0.8]], cam: { pos: [12, 5, 18], look: [21, 4, 5], fov: 52, blur: 0.08 },
    act(lt, c) { cake.show(); const t0 = c.w('cupcake'), k = remap(lt, 0, t0); ball.show().position.set(lerp(6, 21, k), 4 + Math.sin(k * Math.PI) * 2, lerp(14, 5.2, k)); puff.at(lt - t0, [21, 4, 6]); SC.patel.reset().place(16, 8, 0.8).idle(c.t).setFace(lt > t0 ? 'scream' : 'smile'); } });
  shot({ line: 'We played until the sun came up.', set: ST, light: 'dawn', sfx: [['whoosh', 'played', 0.4]], cam: { pos: [42, 16, 36], look: [0, 4, 12], fov: 52, blur: 0.03, push: 0.02 },
    act(lt, c) { const a = c.t * 2; SC.me.reset().place(Math.sin(a) * 6, 8, Math.cos(a)).run(c.t, 1).setFace('laugh'); dino.at(-Math.sin(a) * 8, 16, Math.PI + Math.cos(a) * 0.4, c.t, { walk: 1.2 }); ball.show().position.set(Math.sin(a * 1.3) * 7, 0.75 + Math.abs(Math.sin(c.t * 3)) * 1.5, 12); } });
  shot({ line: 'Then he waved goodbye and faded into the morning.', set: ST, light: 'dawn', sfx: [['sparkle', 'faded', 0.6]], cam: { pos: [30, 8, 26], look: [-2, 6, 13], fov: 54, blur: 0.04 },
    act(lt, c) { SC.me.reset().place(4, 7, -0.5).pose('wave').idle(c.t).setFace('happy'); const k = remap(lt, c.w('faded'), c.w('morning') + 0.4); if (k < 1) { dino.at(-4, 16, 0.4, c.t, { size: 1 - k * 0.98, look: [0.2, 0.1] }); } ping(spS, [-4, 0, 16], lt, c.w('faded'), 4); } });

  // ═══════════════ BEST FRIENDS ═══════════════
  shot({ line: 'Now every night, at exactly midnight,', set: ST, cam: { pos: [26, 22, 40], look: [0, 4, 8], fov: 50, blur: 0.03 },
    act(lt, c) { dino.at(-24 + lt * 6, DZ, Math.PI / 2, c.t, { walk: 0.8 }); } });
  shot({ line: 'he walks down Maple Street and waits by my door.', set: ST, cam: { pos: [38, 10, 24], look: [0, 7, 9], fov: 54, blur: 0.04 },
    act(lt, c) { const k = E.inOut(remap(lt, 0, c.w('waits'))); dino.at(lerp(-14, 4, k), lerp(17, 15.5, k), lerp(Math.PI / 2, Math.PI, k), c.t, { walk: k < 1 ? 0.8 : 0, look: k >= 1 ? [0, 0.3] : undefined }); } });
  shot({ line: 'Mom says I have to stop dreaming about him.', set: ST, cam: frame(-2, 4.5, { size: 'full', h: 1.12, side: -10 }),
    act(lt, c) { SC.mom.reset().place(-2.5, 4.5, 0.4).pose('hips').idle(c.t).talk(c.t).setFace('sus'); SC.me.reset().place(1.5, 4.8, -0.3).idle(c.t).setFace('cute'); } });
  shot({ line: "But honestly, he's my best friend.", set: ST, sfx: [['sparkle', 'friend', 0.5]], cam: { pos: [16, 6, 2.6], look: [1, 5, 8.5], fov: 58, blur: 0.04, push: 0.03 },
    act(lt, c) { SC.me.reset().place(0.5, 5.5, 0.5).pose('hug').idle(c.t).setFace('love'); dino.at(4, 15.5, Math.PI, c.t, { sit: 0.6, look: [0.2, 0.5] }); heart.at(lt - c.w('friend'), SC.me, 1.5); } });
  { const d = shot({ line: "Tonight, I'm dreaming him a hat.", set: ST, sfx: [['sparkle', 'hat', 0.7], ['pop', 'hat', 0.6]], cam: { pos: [16, 7, 2.6], look: [1.5, 6, 9], fov: 58, blur: 0.04, push: 0.03 },
    act(lt, c) { SC.me.reset().place(0.5, 5.5, 0).pose(lt > c.w('hat') ? 'cheer' : 'wave').idle(c.t).setFace('grin'); const k = remap(lt, c.w('hat'), c.w('hat') + 0.4); dino.at(4, 15.5, Math.PI, c.t, { sit: 0.6, look: [0.2, 0.2], hat: k, roar: k > 0.5 ? 0.3 : 0 }); if (lt > c.w('hat')) { const p = dino.headWorld(); ping(spS, [p.x, p.y + 1, p.z], lt, c.w('hat'), 2); } } }); }
});
