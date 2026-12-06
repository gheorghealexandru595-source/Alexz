// story.js: every time you win, you get a little smaller. Nobody wants to win anything, until a five-year-old
// sinks the shot in a zero-zero championship and turns out to love being tiny.
import { start, shot as kitShot, frame, WORDS, cap, LIGHTS } from './core.js';
import { makeAvatar } from './avatar.js';
import { SETS, TEX, floor, tree, table, chair, bench, building, door, trashCan, lampPost } from './sets.js';
import { nightSky, stringLights } from './night.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, grp, at, mat, glow, sign, rng, canvasTex, PRE } from './util.js';
import * as THREE from 'three';

const J = (seed, skin, hair, hc, color, num, extra = {}) => ({ seed, skin, hair, hairColor: hc, top: 'jersey', topColor: color, number: num, bottom: 'shorts', bottomColor: color, ...extra });
const LOOK = {
  me: J(251, 'light', 'messy', '#2b1b14', '#2f7de1', '7'),
  max: J(252, 'light', 'short', '#2b1b14', '#2f7de1', '1', { height: 0.7 }),
  t1: J(253, 'brown', 'buzz', '#17110f', '#2f7de1', '12'), t2: J(254, 'fair', 'ponytail', '#e8b04a', '#2f7de1', '4'),
  b1: J(255, 'tan', 'spiky', '#17110f', '#8a5a34', '9'), b2: J(256, 'deep', 'curly', '#17110f', '#8a5a34', '22'), b3: J(257, 'fair', 'bob', '#c9822a', '#8a5a34', '3'),
  coach: { seed: 258, skin: 'tan', hair: 'bald', top: 'vest', topColor: '#2f7de1', bottom: 'cargo', bottomColor: '#5a5f6a', glasses: true, height: 1.15 },
  coachB: { seed: 259, skin: 'light', hair: 'swoop', hairColor: '#d9d9d9', top: 'vest', topColor: '#8a5a34', bottom: 'cargo', bottomColor: '#5a5f6a', height: 1.14 },
  mom: { seed: 260, skin: 'light', hair: 'long', hairColor: '#2b1b14', top: 'cardigan', topColor: '#e84b6a', inner: '#f4f4f4', sleeves: 'long', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.12 },
  hend: { seed: 261, skin: 'fair', hair: 'bald', top: 'suit', topColor: '#2b2f38', tie: '#ffd23f', sleeves: 'long', bottom: 'slacks', bottomColor: '#2b2f38', glasses: true, height: 1.12 },
  speller: { seed: 262, skin: 'deep', hair: 'buns', hairColor: '#17110f', top: 'cardigan', topColor: '#8a4fd0', inner: '#f4f4f4', sleeves: 'long', bottom: 'skirt', bottomColor: '#2b3a6b' },
  dad: { seed: 263, skin: 'light', hair: 'short', hairColor: '#2b1b14', top: 'sweater', topColor: '#2e9e59', sleeves: 'long', bottom: 'jeans', bottomColor: '#3f5f9a', height: 1.15 },
};
const CROWD = ['#e8632b', '#8a4fd0', '#2e9e59', '#ff6fae', '#2f7de1', '#f2b01e', '#19a7a0', '#e84b6a'].map((c, i) => ({ seed: 270 + i, skin: ['fair', 'tan', 'brown', 'light', 'deep', 'dark', 'fair', 'tan'][i], hair: ['short', 'buns', 'curly', 'ponytail', 'spiky', 'bob', 'long', 'messy'][i], hairColor: ['#2b1b14', '#17110f', '#17110f', '#e8b04a', '#6b3a1f', '#c9822a', '#e8b04a', '#2b1b14'][i], top: ['tee', 'hoodie', 'vest', 'stripes', 'hoodie', 'tee', 'sweater', 'hoodie'][i], topColor: c, stripe: '#fff', sleeves: 'long', bottom: 'jeans', bottomColor: '#2b3a6b' }));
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

// ───────── the night court: one hoop at z = -6.6, bleachers behind it, scoreboard ─────────
function court() {
  const g = grp(nightSky(), at(floor(200, 140, TEX.grass('#3f8a4a'), 6), 0, -0.03, -20));
  g.add(at(box(30, 0.1, 22, '#3f7fd8'), 0, 0.05, 1), at(box(11, 0.11, 6, '#ff8a3c'), 0, 0.06, -4.5), at(box(30, 0.12, 0.25, '#ffffff'), 0, 0.07, 6), at(box(0.25, 0.12, 22, '#ffffff'), -15, 0.07, 1), at(box(0.25, 0.12, 22, '#ffffff'), 15, 0.07, 1));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.08, 8, 20), mat('#ff6a1c')); ring.rotation.x = Math.PI / 2; ring.position.set(0, 9.2, -6.6);
  const net = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.55, 1.2, 12, 1, true), new THREE.MeshLambertMaterial({ color: '#f4f4f4', wireframe: true })); net.position.set(0, 8.55, -6.6);
  g.add(at(box(0.5, 9.5, 0.5, '#2b2f38'), 0, 4.75, -8.6), at(box(5, 3.2, 0.25, '#f4f4f4'), 0, 10.3, -7.6), at(box(1.8, 1.2, 0.27, '#e8413c'), 0, 9.9, -7.55), ring, net);
  for (let i = 0; i < 5; i++) g.add(at(box(30, 0.6, 1.6, '#9aa0a8'), 0, 0.3 + i * 0.75, -11 - i * 1.5));
  g.add(at(stringLights(34, 0), 0, 14, -10), at(lampPost(13), -17, 0, -9), at(lampPost(13), 17, 0, -9), at(tree(10, '#2f7a3a'), -24, 0, -14), at(tree(11, '#2f7a3a'), 24, 0, -15));
  const boards = ['0     0', '0     1', '7     9'].map(t => { const s = at(sign(['BEARS  HOME', t], 6, 2.6, { bg: '#15171c', fg: '#ffd23f' }), 11, 11, -12); g.add(s); return prop(s); });
  g.add(at(box(0.3, 9.5, 0.3, '#2b2f38'), 11, 4.75, -12.2));
  return { group: g, light: 'night', boards, ring, seat: i => [0.3 + i * 0.75 + 0.3, -11 - i * 1.5] };
}
const RIM = [0, 9.2, -6.6];
const sz = (av, k) => av.size(av.baseHeight * k);
function ballProp(parent) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 12), mat('#ff6a1c')); b.castShadow = true; const g = grp(b, at(box(1.22, 0.05, 0.05, '#17181c'), 0, 0, 0), at(box(0.05, 1.22, 0.05, '#17181c'), 0, 0, 0)); parent.add(g); return prop(g); }

start(() => {
  const CT = court(), ST = street(), cls = SETS.classroom({ board: ['SPELLING BEE', 'final round'] }), home = SETS.livingRoom(), room = SETS.bedroom({ poster: 'MVP' });
  home.group.add(at(table(6, 3.4, '#b9783f', 2.7), 0, 0, 2), at(grp(at(box(3, 0.1, 3, '#f4efe6'), 0, 0, 0), ...[0, 1, 2, 3].map(i => at(box(0.3, 0.5, 0.3, ['#e8413c', '#2f7de1', '#2e9e59', '#ffd23f'][i]), -0.9 + i * 0.6, 0.3, (i % 2) * 0.6 - 0.3))), 0, 2.85, 2));
  const shoebox = grp(at(box(3.4, 1.2, 1.8, '#e8632b', 0.05), 0, 0.6, 0), at(box(3.1, 0.2, 1.5, '#7fd0ff'), 0, 1.15, 0)); room.group.add(at(shoebox, 3, 0, 3));
  const cereal = grp(at(box(1.6, 2.4, 0.6, '#ffd23f', 0.05), 0, 1.2, 0), at(sign('CEREAL', 1.4, 0.6, { bg: '#e8413c', fg: '#fff' }), 0, 1.6, 0.32)); ST.group.add(at(cereal, 2, 0, 6.2));
  const tape = prop(box(10, 0.15, 0.08, '#ffffff')); ST.group.add(tape);
  const C = cast(CT, ['me', 'max', 't1', 't2', 'b1', 'b2', 'b3', 'coach', 'coachB', 'mom', 'dad']);
  const crowd = CROWD.map(k => { const a = makeAvatar(k); CT.group.add(a.root); return a; });
  const S = cast(ST, ['hend', 'me', 't1', 't2', 'max']), K = cast(cls, ['speller']), H = cast(home, ['mom', 'dad', 'me', 'max']), R = cast(room, ['max', 'me']);
  const ball = ballProp(CT.group);
  const spC = makeSparkles(CT.group, 4), spK = makeSparkles(cls.group, 5), spS = makeSparkles(ST.group, 6), puffC = makePuff(CT.group);
  const zzzC = makeEmote(CT.group, 'zzz', '#7fb8ff'), zzzH = makeEmote(home.group, 'zzz', '#7fb8ff'), zzzR = makeEmote(room.group, 'zzz', '#7fb8ff'), bang = makeEmote(CT.group, '!!', '#ff3b30');
  const fakeAv = (x, y, z, s = 1) => ({ root: { scale: { x: s }, position: new THREE.Vector3(x, y, z) } });
  const ping = (sp, av, lt, t0) => sp.at(lt - t0, av.root.position.toArray(), av.root.scale.x);
  const CROWDSEAT = (c, face, opts = {}) => crowd.forEach((a, i) => { const row = i % 3, x = -10 + i * 2.8; const [y, z] = CT.seat(row); a.reset().place(x, z + 0.6, 0, y).sit(0.3).idle(c.t + i, opts.sleep ? 0.2 : 1).setFace(typeof face === 'function' ? face(i) : face); if (opts.cheer && i % 2) a.pose('cheer'); if (opts.sleep) a.pose({ head: [24, 0, (i % 2 ? 1 : -1) * 14] }); });
  const TEAMS = (c, o = {}) => { [[C.me, -3, 2], [C.t1, -7, 3], [C.t2, 5, 3.5], [C.b1, 3, 0.5], [C.b2, -4.5, -1.5], [C.b3, 7.5, 0]].forEach(([a, x, z], i) => { a.reset().place(x, z, (i < 3 ? 0 : Math.PI) + Math.sin(c.t + i) * 0.3).idle(c.t + i).setFace(o.face || 'neutral'); if (o.k !== undefined) sz(a, o.k); if (o.pose) a.pose(o.pose); }); };

  // ═══════════════ THE RULE ═══════════════
  shot({ line: 'In this town, every time you win something, you get a little bit smaller.', set: cls, sfx: [['sparkle', 'win', 0.5], ['fall', 'smaller', 0.6]], cam: frame(0, 1, { size: 'full', side: 8 }),
    act(lt, c) { const k = lerp(1, 0.82, E.out(remap(lt, c.w('smaller') - 0.4, c.w('smaller') + 0.3))); cls.desks.visible = false; K.speller.reset().place(0, 1, 0).pose(lt > c.w('win') ? 'cheer' : 'idle').idle(c.t).setFace(lt > c.w('smaller') ? 'shock' : 'grin'); sz(K.speller, k); ping(spK, K.speller, lt, c.w('win')); } });
  shot({ line: 'Win a spelling bee? Lose an inch.', set: cls, sfx: [['pop', 'inch', 0.5]], cam: frame(0, 1, { size: 'full', h: 0.8, side: -8 }),
    act(lt, c) { cls.desks.visible = false; K.speller.reset().place(0, 1, 0).pose('shrug').idle(c.t).setFace('sad'); sz(K.speller, 0.8); } });
  shot({ line: 'Win the lottery? Mr. Henderson is now the size of a cereal box.', set: ST, sfx: [['sparkle', 'lottery', 0.5], ['boing', 'cereal', 0.5]], cam: { pos: [4, 2.6, 11.5], look: [1.6, 1.3, 6.2], fov: 48, blur: 0.3 },
    act(lt, c) { S.hend.reset().place(0.6, 6.6, 0.4).pose('cheer').idle(c.t).setFace('laugh'); sz(S.hend, 0.42); } });
  shot({ line: 'So nobody wants to win anything.', set: ST, cam: frame(0, 6, { size: 'wide', side: 6, dist: 0.9 }),
    act(lt, c) { [[S.me, -3], [S.t1, 0.5], [S.t2, 4]].forEach(([a, x], i) => a.reset().place(x, 6.2, -x * 0.06).pose('shrug').idle(c.t + i).setFace('worried')); } });
  shot({ line: 'Races end in ties.', set: ST, sfx: [['whoosh', 'races', 0.5]], cam: { pos: [12, 4, 11], look: [0, 2.5, 7], fov: 52, blur: 0.08 },
    act(lt, c) { const x = -14 + lt * 14; tape.show().position.set(0.5, 3.5, 7); [[S.t1, 6], [S.t2, 8]].forEach(([a, z], i) => a.reset().place(Math.min(x, 0.4), z, Math.PI / 2).run(c.t + i * 0.3).setFace('worried')); } });
  shot({ line: 'Board games last forever.', set: home, light: 'night', cam: frame(0, 2, { size: 'wide', side: 10, dist: 0.7 }),
    act(lt, c) { [[H.mom, -3, 2, Math.PI / 2], [H.dad, 3, 2, -Math.PI / 2], [H.me, 0, 4.3, Math.PI]].forEach(([a, x, z, r], i) => a.reset().place(x, z, r).sit(1.5).pose({ head: [30, 0, 10] }).idle(c.t + i, 0.2).setFace('sleepy')); zzzH.at(lt - 0.2, H.dad, 9); } });
  shot({ line: 'And our basketball team? Undefeated at losing.', set: CT, sfx: [['sad', 'losing', 0.5]], cam: frame(0, 3, { size: 'wide', side: -6, dist: 0.8 }),
    act(lt, c) { [[C.me, -3.5], [C.t1, 0], [C.t2, 3.5]].forEach(([a, x], i) => a.reset().place(x, 3, -x * 0.05).pose(lt > c.w('undefeated') ? 'cheer' : 'hips').idle(c.t + i).setFace('grin')); C.coach.reset().place(7, 4.5, -0.5).pose('shrug').idle(c.t).setFace('sad'); } });

  // ═══════════════ THE CHAMPIONSHIP ═══════════════
  shot({ line: "Our trophy shelf is completely empty. We're very proud.", set: CT, cam: frame(0, 3, { size: 'wide', side: 8, dist: 0.8 }),
    act(lt, c) { [[C.me, -3.5], [C.t1, 0], [C.t2, 3.5]].forEach(([a, x], i) => a.reset().place(x, 3, -x * 0.05).pose(lt > c.w('proud') ? 'flex' : 'hips').idle(c.t + i).setFace(lt > c.w('proud') ? 'smug' : 'grin')); } });
  shot({ line: 'Then came the championship.', set: CT, sfx: [['whoosh', 'championship', 0.6]], cam: { pos: [-20, 14, 30], look: [0, 5, -6], fov: 52, blur: 0.03, to: { pos: [-10, 9, 24] }, ease: 'out' },
    act(lt, c) { CT.boards[0].show(); TEAMS(c, { face: 'serious' }); CROWDSEAT(c, 'grin', { cheer: true }); } });
  shot({ line: 'Against the Bears, who also tried really hard to lose.', set: CT, cam: frame(4, 0, { size: 'wide', side: 10, dist: 0.75 }),
    act(lt, c) { CT.boards[0].show(); [[C.b1, 1.5], [C.b2, 5], [C.b3, 8.5]].forEach(([a, x], i) => a.reset().place(x, 0.5, -x * 0.04).pose(i === 1 ? 'shrug' : 'hips').idle(c.t + i).setFace('smug')); } });
  shot({ line: 'Both teams missed every shot. On purpose.', set: CT, sfx: [['boing', 'missed', 0.6], ['boing', 'purpose', 0.6]], cam: { pos: [6, 6, 12], look: [0, 6, -5], fov: 54, blur: 0.04 },
    act(lt, c) { CT.boards[0].show(); TEAMS(c, { face: 'smug' }); const f = (lt * 0.9) % 1; ball.show().position.set(lerp(-3, 2.6, f), 3 + Math.sin(f * Math.PI) * 9, lerp(2, -7.5, f)); } });
  shot({ line: 'Eight hours. Zero to zero.', set: CT, sfx: [['tick', 'eight', 0.5], ['tick', 'zero', 0.5]], cam: { pos: [6, 10, 0], look: [11, 11, -12], fov: 46, blur: 0.2 },
    act(lt, c) { CT.boards[0].show(); } });
  shot({ line: 'The crowd fell asleep.', set: CT, cam: { pos: [0, 6, 6], look: [0, 3.5, -12], fov: 54, blur: 0.04 },
    act(lt, c) { CT.boards[0].show(); CROWDSEAT(c, 'sleepy', { sleep: true }); zzzC.at(lt - 0.3, crowd[3], 9); } });

  // ═══════════════ MAX ═══════════════
  shot({ line: 'Even the referee started snoring.', set: CT, cam: frame(9, 5, { size: 'medium', side: -10 }),
    act(lt, c) { CT.boards[0].show(); C.coachB.reset().place(9, 5, -0.3).pose('slump').idle(c.t, 0.3).setFace('sleepy'); zzzC.at(lt - 0.3, C.coachB, 9); } });
  shot({ line: 'Then my little brother Max ran onto the court.', set: CT, sfx: [['whoosh', 'ran', 0.5]], cam: frame(0, 5, { size: 'wide', h: 0.7, side: 14, dist: 0.8 }),
    act(lt, c) { CT.boards[0].show(); const k = E.out(remap(lt, c.w('ran') - 0.3, c.w('court') + 0.2)); C.max.reset().place(lerp(-8, 0, k), 5, Math.PI / 2 * (1 - k)); if (k < 1) C.max.run(c.t, 1.4); C.max.idle(c.t).setFace('grin'); } });
  shot({ line: "He's five. He's never won anything.", set: CT, cam: frame(0, 5, { size: 'medium', h: 0.7, side: -8 }),
    act(lt, c) { CT.boards[0].show(); C.max.reset().place(0, 5, 0).pose('hips').idle(c.t).setFace(lt < c.w('never') ? 'grin' : 'smug'); } });
  shot({ line: 'He grabbed the ball, closed his eyes, and threw it.', set: CT, sfx: [['whoosh', 'threw', 0.6]], cam: frame(0, 5, { size: 'full', h: 0.7, side: -20, dist: 1.2 }),
    act(lt, c) { CT.boards[0].show(); const t0 = c.w('threw'), thrown = lt > t0; C.max.reset().place(0, 5, 0).pose(thrown ? { aL: [170, 10], aR: [170, 10] } : { aL: [60, -20], aR: [60, -20] }).idle(c.t).setFace(lt > c.w('closed') ? 'sleepy' : 'serious'); if (thrown) C.max.jump(remap(lt, t0, t0 + 0.4), 0.6); const f = clamp((lt - t0) / 1.2); ball.show().position.set(0, thrown ? 2.6 + Math.sin(f * Math.PI * 0.9) * 9 : 2.2, thrown ? lerp(5.6, -2, f) : 5.8); } });
  shot({ line: 'Swish.', set: CT, sfx: [['ding', 'swish', 0.9]], cam: { pos: [2.5, 9.6, -1.5], look: [0, 8.8, -6.6], fov: 44, blur: 0.3 },
    act(lt, c) { CT.boards[0].show(); const f = clamp(lt / 0.6); ball.show().position.set(0, lerp(11.2, 7.4, E.in(f)), lerp(-4.6, -6.6, Math.min(1, f * 1.6))); } });
  shot({ line: 'Everyone gasped.', set: CT, sfx: [['pop', 'gasped', 0.5]], cam: { pos: [0, 6, 6], look: [0, 3.5, -12], fov: 54, blur: 0.04 },
    act(lt, c) { CT.boards[1].show(); CROWDSEAT(c, 'shock'); bang.at(lt - c.w('gasped'), crowd[4], 1.5); } });
  shot({ line: "The Bears' coach dropped his clipboard.", set: CT, sfx: [['thud', 'clipboard', 0.6]], cam: frame(9, 5, { size: 'medium', side: 10 }),
    act(lt, c) { CT.boards[1].show(); C.coachB.reset().place(9, 5, -0.3).pose(lt > c.w('dropped') ? { aL: [20, 30], aR: [20, 30] } : { aR: [60, -10] }).idle(c.t).setFace(lt > c.w('dropped') ? 'scream' : 'sleepy'); } });
  shot({ line: 'He started shrinking.', set: CT, sfx: [['fall', 'shrinking', 0.7], ['sparkle', 'started', 0.5]], cam: frame(0, 5, { size: 'full', h: 0.7, side: 8, dist: 1.1 }),
    act(lt, c) { CT.boards[1].show(); const k = lerp(1, 0.75, E.out(remap(lt, c.w('shrinking') - 0.2, c.w('shrinking') + 0.5))); C.max.reset().place(0, 5, 0).pose('cheer').idle(c.t).setFace('wow'); sz(C.max, k); ping(spC, C.max, lt, c.w('started')); } });
  shot({ line: 'Smaller. And smaller.', set: CT, sfx: [['fall', 'smaller', 0.5], ['fall', ['smaller', 1], 0.5]], cam: { pos: [1.5, 2.4, 9.5], look: [0, 1.2, 5], fov: 50, blur: 0.3 },
    act(lt, c) { CT.boards[1].show(); const k = lt < c.w('smaller', 1) ? lerp(0.75, 0.5, E.out(remap(lt, c.w('smaller') - 0.1, c.w('smaller') + 0.3))) : lerp(0.5, 0.32, E.out(remap(lt, c.w('smaller', 1) - 0.1, c.w('smaller', 1) + 0.3))); C.max.reset().place(0, 5, 0).pose('cheer').idle(c.t).setFace('wow'); sz(C.max, k); } });
  shot({ line: 'Until he was the size of the ball.', set: CT, sfx: [['pop', 'ball', 0.5]], cam: { pos: [1.2, 1.4, 8], look: [0.5, 0.8, 5], fov: 46, blur: 0.4 },
    act(lt, c) { CT.boards[1].show(); C.max.reset().place(0, 5, 0).pose('hips').idle(c.t).setFace('grin'); sz(C.max, 0.24); ball.show().position.set(1.4, 0.6, 5); } });
  shot({ line: 'And he was laughing.', set: CT, cam: { pos: [0.6, 1.1, 6.6], look: [0, 1, 5], fov: 44, blur: 0.5 },
    act(lt, c) { CT.boards[1].show(); C.max.reset().place(0, 5, 0).pose('cheer').idle(c.t).setFace('laugh'); sz(C.max, 0.24); C.max.jump((c.t * 1.6) % 1, 0.4); } });
  shot({ line: 'He said, now I fit in the hoop!', set: CT, cam: { pos: [0.6, 1.1, 6.6], look: [0, 1, 5], fov: 44, blur: 0.5 },
    act(lt, c) { CT.boards[1].show(); C.max.reset().place(0, 5, 0.3).pose(lt > c.w('hoop') ? 'point' : 'open').idle(c.t).talk(c.t).setFace('grin'); sz(C.max, 0.24); } });
  shot({ line: 'And he jumped right in.', set: CT, sfx: [['boing', 'jumped', 0.6], ['ding', 'in', 0.6]], cam: { pos: [3, 9.8, -1], look: [0, 8.8, -6.6], fov: 44, blur: 0.3 },
    act(lt, c) { CT.boards[1].show(); const f = E.inOut(remap(lt, c.w('jumped') - 0.3, c.w('in') + 0.2)); C.max.reset().place(0, lerp(-3, -6.6, f), 0, lerp(0, 8.75, f) + Math.sin(f * Math.PI) * 2).pose(f > 0.95 ? 'cheer' : { aL: [170, 20], aR: [170, 20] }).setFace('laugh'); sz(C.max, 0.24); } });

  // ═══════════════ EVERYBODY WINS ═══════════════
  shot({ line: 'He waved at us from the net.', set: CT, cam: { pos: [2, 9.2, -2.5], look: [0, 8.7, -6.6], fov: 40, blur: 0.3 },
    act(lt, c) { CT.boards[1].show(); C.max.reset().place(0, -6.6, 0, 8.75).pose('wave').idle(c.t).setFace('laugh'); sz(C.max, 0.24); } });
  shot({ line: 'Suddenly, everybody wanted to win.', set: CT, sfx: [['whoosh', 'suddenly', 0.5]], cam: frame(0, 1, { size: 'wide', side: -8, dist: 0.85 }),
    act(lt, c) { CT.boards[1].show(); TEAMS(c, { face: 'grin', pose: 'reach' }); CROWDSEAT(c, 'laugh', { cheer: true }); } });
  shot({ line: 'The Bears scored. We scored.', set: CT, sfx: [['ding', 'scored', 0.6], ['ding', ['scored', 1], 0.6], ['fall', 'we', 0.4]], cam: { pos: [6, 6, 12], look: [0, 6, -5], fov: 54, blur: 0.04 },
    act(lt, c) { CT.boards[2].show(); const t1 = c.w('scored'), t2 = c.w('scored', 1); TEAMS(c, { face: 'laugh', pose: 'cheer', k: lt > t2 ? 0.55 : lt > t1 ? 0.75 : 1 }); const f = (lt % 0.9) / 0.9; ball.show().position.set(lerp(-3, 0, f), 3 + Math.sin(f * Math.PI) * 8, lerp(2, -6.6, f)); } });
  shot({ line: 'The coaches shrank to the size of teapots.', set: CT, sfx: [['boing', 'teapots', 0.5]], cam: { pos: [-7, 3, 13], look: [-9.6, 1, 5.6], fov: 46, blur: 0.2 },
    act(lt, c) { CT.boards[2].show(); C.coach.reset().place(-11, 5.5, 0.4).pose('cheer').idle(c.t).setFace('laugh'); sz(C.coach, 0.28); C.coachB.reset().place(-8.5, 5.8, -0.4).pose('point').idle(c.t).talk(c.t).setFace('grin'); sz(C.coachB, 0.26); } });
  shot({ line: 'By midnight, the whole team was tiny, laughing, and playing on a court made for giants.', set: CT, sfx: [['sparkle', 'giants', 0.5]], cam: { pos: [10, 3.5, 12], look: [0, 1, 2], fov: 50, blur: 0.06, push: 0.02 },
    act(lt, c) { CT.boards[2].show(); [C.me, C.t1, C.t2, C.b1, C.b2, C.b3].forEach((a, i) => { const ang = c.t * 0.9 + i; a.reset().place(Math.cos(ang) * 3, 2 + Math.sin(ang) * 2.2, ang + Math.PI / 2).run(c.t + i, 1.2).setFace('laugh'); sz(a, 0.3); }); ball.show().position.set(Math.sin(c.t * 1.3) * 2, 0.6 + Math.abs(Math.sin(c.t * 4)) * 1.2, 2.5); } });
  shot({ line: 'Mom called it a disaster.', set: CT, cam: frame(10, 8, { size: 'full', h: 1.12, side: -10, dist: 1.1 }),
    act(lt, c) { C.mom.reset().place(10, 8, -0.4).pose('hips').idle(c.t).talk(c.t).setFace('mad'); C.dad.reset().place(13.5, 8.5, -0.6).pose('shrug').idle(c.t).setFace('laugh'); } });
  shot({ line: 'I called it the best game ever.', set: CT, sfx: [['sparkle', 'best', 0.5]], cam: { pos: [1.4, 1.4, 8], look: [0, 1, 4.5], fov: 46, blur: 0.4 },
    act(lt, c) { C.me.reset().place(0, 4.5, 0).pose('cheer').idle(c.t).setFace('grin'); sz(C.me, 0.3); ping(spC, C.me, lt, c.w('best')); } });
  shot({ line: 'And Max?', set: room, light: 'night', cam: { pos: [4.6, 3.6, 7], look: [3, 1.3, 3], fov: 44, blur: 0.3 },
    act(lt, c) { R.max.reset().place(3, 3.6, 0, 1.3).setFace('sleepy'); sz(R.max, 0.22); R.max.root.rotation.x = -Math.PI / 2; } });
  { const d = shot({ line: "He sleeps in a shoebox now. He says it's cozy.", set: room, light: 'night', cam: { pos: [3.8, 2.8, 5.6], look: [3, 1.3, 2.8], fov: 40, blur: 0.5, push: 0.03 },
    act(lt, c) { R.max.reset().place(3, 3.6, 0, 1.3).setFace(lt > c.w('cozy') ? 'happy' : 'sleepy'); sz(R.max, 0.22); R.max.root.rotation.x = -Math.PI / 2; zzzR.at(lt - 0.3, fakeAv(3, -0.6, 3, 0.4), 9); } }); }
});
