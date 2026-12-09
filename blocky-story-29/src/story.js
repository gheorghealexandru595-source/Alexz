// story.js: every time you tell the truth, a bird lands on your shoulder. A kid down to his last bird, Pete,
// finally tells the truth and ends up looking like a walking birdhouse.
import { start, shot as kitShot, frame, WORDS, cap, LIGHTS } from './core.js';
import { makeAvatar } from './avatar.js';
import { SETS, TEX, floor, tree, table, chair, bench, building, door, trashCan, lampPost } from './sets.js';
import { nightSky } from './night.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, grp, at, mat, glow, sign, rng, canvasTex, PRE } from './util.js';
import * as THREE from 'three';

const LOOK = {
  me: { seed: 351, skin: 'light', hair: 'messy', hairColor: '#6b3a1f', top: 'hoodie', topColor: '#2e9e59', bottom: 'jeans', bottomColor: '#3f5f9a' },
  zoe: { seed: 352, skin: 'brown', hair: 'bob', hairColor: '#17110f', top: 'tee', topColor: '#8a4fd0', bottom: 'jeans', bottomColor: '#2b3a6b' },
  gran: { seed: 353, skin: 'fair', hair: 'buns', hairColor: '#e8e8ee', top: 'cardigan', topColor: '#ff8fbd', inner: '#f4f4f4', sleeves: 'long', bottom: 'skirt', bottomColor: '#5a3524', glasses: true, height: 1.0 },
  mayor: { seed: 354, skin: 'tan', hair: 'swoop', hairColor: '#2b1b14', top: 'suit', topColor: '#2b2f38', tie: '#e8413c', sleeves: 'long', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.15 },
  mom: { seed: 355, skin: 'light', hair: 'long', hairColor: '#6b3a1f', top: 'shirt', topColor: '#e8632b', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.12 },
  coach: { seed: 356, skin: 'deep', hair: 'bald', top: 'vest', topColor: '#e8413c', bottom: 'cargo', bottomColor: '#2b2f38', height: 1.16 },
  teach: { seed: 357, skin: 'light', hair: 'short', hairColor: '#2b1b14', top: 'sweater', topColor: '#2f5f9a', sleeves: 'long', bottom: 'slacks', bottomColor: '#5a5f6a', glasses: true, height: 1.14 },
  k1: { seed: 358, skin: 'tan', hair: 'spiky', hairColor: '#17110f', top: 'jersey', topColor: '#e8413c', number: '5', bottom: 'shorts', bottomColor: '#f4f4f4' },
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

// ───────── truth birds ─────────
const PERCH = [[1.35, 4.12, 0], [-1.35, 4.12, 0], [0, 5.72, 0], [0.75, 4.12, 0.25], [-0.75, 4.12, 0.25], [0.45, 5.72, -0.25], [-0.45, 5.72, 0.2], [1.6, 3.0, 0.35], [-1.6, 3.0, 0.35], [1.6, 2.1, 0.35], [-1.6, 2.1, 0.35], [0.5, 4.12, -0.45], [-0.5, 4.12, -0.45]];
const BCOLS = [['#8a6a4a', '#d9c2a0', '#6b4a2a'], ['#2f7de1', '#bfe3ff', '#2f5f9a'], ['#f2d23e', '#fff3b0', '#c9a020'], ['#2e9e59', '#9be37a', '#1f6a3a'], ['#8a93a3', '#c9ced6', '#5a6070'], ['#ff8fbd', '#ffd0e0', '#c95a8a']];
function flock(parent, n, seed) {
  const r = rng(seed), birds = [];
  for (let i = 0; i < n; i++) { const c = BCOLS[Math.floor(r() * BCOLS.length)]; const b = makeBird(parent, { body: c[0], belly: c[1], head: c[0], beak: '#f2b01e', wing: c[2], size: 0.3 + r() * 0.06 }); b.userData = { ph: r() * 6, r: r() }; birds.push(b); }
  // at(av, count, t, o): o.land = seconds since the newest bird started landing
  return { birds, at(av, count, t, o = {}) { const p = av.root.position, ry = av.root.rotation.y, s = av.root.scale.x, cs = Math.cos(ry), sn = Math.sin(ry); for (let i = 0; i < Math.min(count, birds.length); i++) { const b = birds[i], u = b.userData; let lx, ly, lz, flying = false;
      if (i < PERCH.length) [lx, ly, lz] = PERCH[i]; else { const a = t * (0.8 + u.r) + u.ph; lx = Math.cos(a) * (1.8 + u.r * 1.4); lz = Math.sin(a) * (1.6 + u.r); ly = 6.4 + u.r * 2.2 + Math.sin(t * 2 + u.ph) * 0.3; flying = true; }
      let x = p.x + (lx * cs + lz * sn) * s, y = p.y + ly * s, z = p.z + (-lx * sn + lz * cs) * s;
      if (i === count - 1 && o.land !== undefined && o.land < 0.6) { const k = E.out(clamp(o.land / 0.6)); x = lerp(x + 6, x, k); y = lerp(y + 5, y, k); flying = true; }
      b.at(x, y, z, flying ? Math.atan2(-lx, lz) + Math.PI / 2 : ry + (u.r - 0.5) * 1.2, t, { flap: flying, talk: false }); } } };
}
function makePete(parent) { return makeBird(parent, { body: '#e8413c', belly: '#ff9a8a', head: '#e8413c', beak: '#f2b01e', wing: '#b8302c', size: 0.42 }); }
function petePos(av) { const p = av.root.position, ry = av.root.rotation.y, s = av.root.scale.x; const lx = 1.35, lz = 0; return [p.x + (lx * Math.cos(ry)) * s, p.y + 4.12 * s, p.z + (-lx * Math.sin(ry)) * s, ry]; }

start(() => {
  const ST = street(), home = SETS.livingRoom(), park = SETS.park(), cls = SETS.classroom({ board: ['SCIENCE FAIR', 'volcanoes!'] });
  park.group.children[0].visible = false; park.group.add(nightSky());
  home.group.add(at(table(6, 3.4, '#b9783f', 2.7), 0, 0, 2.5));
  const volcano = (col) => grp((() => { const v = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.8, 12), mat(col)); v.position.y = 3.8; return v; })(), at(box(0.5, 0.2, 0.5, glow('#ff6a1c', 1.8)), 0, 4.75, 0));
  cls.group.add(at(table(9, 3, '#f4efe6', 2.7), 9, 0, -3.5), at(volcano('#8a5a34'), 6.8, 0, -3.5), at(volcano('#8a5a34'), 11.2, 0, -3.5));
  const SC = cast(ST, ['me', 'gran', 'mayor', 'zoe']), HC = cast(home, ['me', 'mom']), PC = cast(park, ['me', 'coach', 'k1']), CC = cast(cls, ['me', 'zoe', 'teach']);
  const F = { st: flock(ST.group, 28, 1), gran: flock(ST.group, 26, 2), home: flock(home.group, 6, 3), park: flock(park.group, 6, 4), cls: flock(cls.group, 4, 5), zoe: flock(ST.group, 8, 6), zoeC: flock(cls.group, 8, 7) };
  const P = { st: makePete(ST.group), home: makePete(home.group), park: makePete(park.group), cls: makePete(cls.group) };
  const bags = prop(grp(at(box(0.35, 0.3, 0.25, '#8a5a34', 0.05), 0, 0, 0), at(box(0.3, 0.25, 0.22, '#5a3524', 0.05), 0.4, 0, 0))); ST.group.add(bags);
  const pete = (key, av, t, q = {}) => { const [x, y, z, ry] = petePos(av); P[key].at(x + (q.dx || 0), y + (q.dy || 0), z + (q.dz || 0), ry + (q.turn || 0), t, q); };
  const spS = makeSparkles(ST.group, 4), spC = makeSparkles(cls.group, 5), dots = makeEmote(home.group, '...', '#ffffff'), sigh = makeEmote(park.group, '...', '#ffffff'), bangC = makeEmote(cls.group, '!', '#ff3b30'), heart = makeEmote(ST.group, '♥', '#ff3b6b');
  const FLY = (b, t, x0, y0, z0, k) => b.at(x0 + k * 10, y0 + k * 8, z0 - k * 6, -Math.PI / 2, t, { flap: true });

  // ═══════════════ THE RULE ═══════════════
  shot({ line: 'In this town, every time you tell the truth, a little bird lands on your shoulder.', set: ST, sfx: [['whoosh', 'town', 0.5], ['pop', 'lands', 0.6]], cam: frame(0, 6, { size: 'full', h: 1.0, side: 10 }),
    act(lt, c) { SC.gran.reset().place(0, 6, 0).idle(c.t).talk(c.t, lt < c.w('truth') ? 0.6 : 0).setFace('smile'); F.gran.at(SC.gran, lt > c.w('lands') - 0.6 ? 1 : 0, c.t, { land: lt - c.w('lands') + 0.6 }); } });
  shot({ line: 'And it stays for the whole day.', set: ST, cam: frame(0, 6, { size: 'medium', h: 1.0, side: -8 }),
    act(lt, c) { SC.gran.reset().place(0, 6, 0).idle(c.t).setFace('happy'); F.gran.at(SC.gran, 1, c.t); } });
  shot({ line: 'Honest people walk around covered in birds.', set: ST, cam: { pos: [16, 9, 26], look: [0, 3, 6], fov: 52, blur: 0.04 },
    act(lt, c) { SC.gran.reset().place(-3 + lt * 1.5, 6, Math.PI / 2).walk(c.t, 0.6).setFace('happy'); F.gran.at(SC.gran, 18, c.t); SC.zoe.reset().place(3 + lt * 1.5, 7.5, Math.PI / 2).walk(c.t + 1).setFace('smile'); F.zoe.at(SC.zoe, 6, c.t); } });
  shot({ line: 'My grandma looks like a tree.', set: ST, sfx: [['boing', 'tree', 0.5]], cam: frame(0, 6, { size: 'full', h: 1.0, side: 6, push: 0.04 }),
    act(lt, c) { SC.gran.reset().place(0, 6, 0).pose({ aL: [80, 40], aR: [80, 40] }).idle(c.t).setFace('laugh'); F.gran.at(SC.gran, 26, c.t); } });
  shot({ line: 'The mayor? Zero birds. Ever.', set: ST, sfx: [['sad', 'zero', 0.4]], cam: frame(8, 6, { size: 'full', h: 1.15, side: -8 }),
    act(lt, c) { SC.mayor.reset().place(8, 6, 0).pose('open').idle(c.t).talk(c.t).setFace('grin'); } });
  shot({ line: "Even the pigeons won't land near him.", set: ST, cam: frame(8, 6, { size: 'wide', h: 1.15, side: 10, dist: 0.8 }),
    act(lt, c) { SC.mayor.reset().place(8, 6, 0).pose('shrug').idle(c.t).setFace('sad'); F.zoe.birds.slice(0, 3).forEach((b, i) => b.at(8 + Math.cos(c.t + i * 2) * 5, 7 + i, 6 + Math.sin(c.t + i * 2) * 3, -c.t, c.t, { flap: true })); } });
  shot({ line: 'Me? I had one bird.', set: ST, cam: frame(0, 6, { size: 'medium', side: 8 }),
    act(lt, c) { SC.me.reset().place(0, 6, 0).idle(c.t).setFace('smile'); pete('st', SC.me, c.t); } });
  shot({ line: 'His name was Pete.', set: ST, sfx: [['pop', 'pete', 0.4]], cam: { pos: [2.2, 4.6, 9.5], look: [1.3, 4.2, 6], fov: 44, blur: 0.5 },
    act(lt, c) { SC.me.reset().place(0, 6, 0).idle(c.t).setFace('smile'); pete('st', SC.me, c.t, { talk: lt > c.w('pete') && lt < c.w('pete') + 0.4 }); } });
  shot({ line: 'And Pete was about to leave.', set: ST, cam: { pos: [2.2, 4.6, 9.5], look: [1.3, 4.2, 6], fov: 44, blur: 0.5 },
    act(lt, c) { SC.me.reset().place(0, 6, 0).idle(c.t).setFace('worried'); pete('st', SC.me, c.t, { turn: Math.PI * 0.8 }); bags.show().position.set(1.0, 4.2, 6.2); } });
  shot({ line: "Because I'd been lying all week.", set: ST, cam: frame(0, 6, { size: 'close', side: -10 }),
    act(lt, c) { SC.me.reset().place(0, 6, 0).idle(c.t).setFace('smug'); pete('st', SC.me, c.t); } });

  // ═══════════════ THE LIES ═══════════════
  shot({ line: 'I told Mom I finished my homework.', set: home, light: 'night', cam: frame(-1, 2, { size: 'wide', side: 8, dist: 0.7 }),
    act(lt, c) { HC.mom.reset().place(-4, 1.5, 0.6).pose('hips').idle(c.t).setFace('sus'); HC.me.reset().place(1.5, 1.8, -0.6).pose('open').idle(c.t).talk(c.t).setFace('grin'); pete('home', HC.me, c.t); } });
  shot({ line: 'Pete looked away.', set: home, light: 'night', cam: { pos: [3.6, 4.6, 5.3], look: [2.6, 4.2, 1.5], fov: 44, blur: 0.5 },
    act(lt, c) { HC.me.reset().place(1.5, 1.8, -0.6).idle(c.t).setFace('grin'); pete('home', HC.me, c.t, { turn: lt > c.w('away') ? Math.PI * 0.9 : 0 }); } });
  shot({ line: 'I told Coach my ankle hurt so I could skip laps.', set: park, light: 'night', cam: frame(0, 1, { size: 'wide', side: -8, dist: 0.7 }),
    act(lt, c) { PC.coach.reset().place(-3.5, 1, 0.6).pose({ aL: [80, -60], aR: [80, -60] }).idle(c.t).setFace('sus'); PC.me.reset().place(1.5, 1.4, -0.6).pose({ lR: 30 }).idle(c.t).talk(c.t).setFace('worried'); pete('park', PC.me, c.t); PC.k1.reset().place(-10 + lt * 5, 7, Math.PI / 2).run(c.t).setFace('laugh'); } });
  shot({ line: 'Pete sighed.', set: park, light: 'night', cam: { pos: [3.6, 4.6, 5], look: [2.6, 4.2, 1.2], fov: 44, blur: 0.5 },
    act(lt, c) { PC.me.reset().place(1.5, 1.4, -0.6).idle(c.t).setFace('worried'); pete('park', PC.me, c.t, { dy: -Math.abs(Math.sin(lt * 2)) * 0.1 }); sigh.at(lt - c.w('sighed'), { root: { scale: { x: 0.5 }, position: new THREE.Vector3(2.6, 2, 1.2) } }, 1.4); } });
  shot({ line: 'I told my best friend Zoe I liked her haircut.', set: ST, cam: frame(0, 6.5, { size: 'wide', side: 8, dist: 0.65 }),
    act(lt, c) { SC.zoe.reset().place(2, 6.5, -0.6).pose('shy').idle(c.t).setFace('cute'); F.zoe.at(SC.zoe, 4, c.t); SC.me.reset().place(-2, 6.5, 0.6).pose('point').idle(c.t).talk(c.t).setFace('grin'); pete('st', SC.me, c.t); } });
  shot({ line: 'Okay, that one was nice. Pete stayed.', set: ST, sfx: [['pop', 'stayed', 0.4]], cam: { pos: [-0.4, 4.6, 10], look: [-1.0, 4.2, 6.5], fov: 44, blur: 0.5 },
    act(lt, c) { SC.me.reset().place(-2, 6.5, 0.6).idle(c.t).setFace('smile'); pete('st', SC.me, c.t, { talk: lt > c.w('stayed') && lt < c.w('stayed') + 0.4 }); } });

  // ═══════════════ THE TRUTH ═══════════════
  shot({ line: "Then on Friday, Zoe found out I'd copied her science project.", set: cls, sfx: [['pop', 'copied', 0.5]], cam: frame(0, 0.5, { size: 'wide', side: 8, dist: 0.8 }),
    act(lt, c) { cls.desks.visible = false; CC.zoe.reset().place(-3, 0.5, 0.6).pose('point').idle(c.t).setFace(lt > c.w('copied') ? 'angry' : 'sus'); F.zoeC.at(CC.zoe, 4, c.t); CC.me.reset().place(2.5, 0.5, -0.6).idle(c.t).setFace('worried'); pete('cls', CC.me, c.t); bangC.at(lt - c.w('copied'), CC.zoe, 1.2); } });
  shot({ line: 'She asked me straight up. Did you copy it?', set: cls, cam: frame(-3, 0.5, { size: 'close', side: 10 }),
    act(lt, c) { cls.desks.visible = false; CC.zoe.reset().place(-3, 0.5, 0.5).pose({ aL: [80, -60], aR: [80, -60] }).idle(c.t).talk(c.t).setFace('mad'); F.zoeC.at(CC.zoe, 4, c.t); } });
  shot({ line: 'I could have lied.', set: cls, cam: frame(2.5, 0.5, { size: 'close', side: -10 }),
    act(lt, c) { cls.desks.visible = false; CC.me.reset().place(2.5, 0.5, -0.4).idle(c.t).setFace('sus'); pete('cls', CC.me, c.t); } });
  shot({ line: 'Pete was packing his tiny bags.', set: cls, sfx: [['pop', 'bags', 0.4]], cam: { pos: [4.1, 4.6, 4.3], look: [3.3, 4.2, 0.6], fov: 44, blur: 0.5 },
    act(lt, c) { cls.desks.visible = false; CC.me.reset().place(2.5, 0.5, -0.4).idle(c.t).setFace('worried'); pete('cls', CC.me, c.t, { turn: Math.PI * 0.8, flap: lt > c.w('bags') }); } });
  shot({ line: "So I said, yes. I did. I'm sorry.", set: cls, sfx: [['ding', 'yes', 0.6]], cam: frame(0, 0.5, { size: 'wide', side: -8, dist: 0.8 }),
    act(lt, c) { cls.desks.visible = false; CC.zoe.reset().place(-3, 0.5, 0.6).idle(c.t).setFace(lt > c.w('yes') ? 'shock' : 'mad'); F.zoeC.at(CC.zoe, 4, c.t); CC.me.reset().place(2.5, 0.5, -0.6).pose('slump').idle(c.t).talk(c.t, 0.6).setFace('sad'); pete('cls', CC.me, c.t); } });
  shot({ line: "Zoe didn't talk to me for three days.", set: cls, sfx: [['sad', 'three', 0.5]], cam: frame(0, 0.5, { size: 'wide', side: 8, dist: 0.8 }),
    act(lt, c) { cls.desks.visible = false; CC.zoe.reset().place(-3, 0.5, -Math.PI / 2 - 0.3).pose({ aL: [80, -60], aR: [80, -60] }).idle(c.t).setFace('mad'); F.zoeC.at(CC.zoe, 4, c.t); CC.me.reset().place(2.5, 0.5, -0.6).idle(c.t).setFace('sad'); pete('cls', CC.me, c.t); } });
  shot({ line: 'But a second bird landed.', set: ST, sfx: [['sparkle', 'landed', 0.5]], cam: frame(0, 6, { size: 'medium', side: 8 }),
    act(lt, c) { SC.me.reset().place(0, 6, 0).idle(c.t).setFace(lt > c.w('landed') ? 'wow' : 'sad'); pete('st', SC.me, c.t); F.st.at(SC.me, 2, c.t, { land: lt - c.w('landed') + 0.4 }); F.st.birds[0].visible = false; } });
  shot({ line: 'Then I told Mom the truth about my homework.', set: home, light: 'night', sfx: [['pop', 'homework', 0.4]], cam: frame(-1, 2, { size: 'wide', side: -8, dist: 0.7 }),
    act(lt, c) { HC.mom.reset().place(-4, 1.5, 0.6).pose('hips').idle(c.t).setFace(lt > c.w('homework') ? 'smile' : 'sus'); HC.me.reset().place(1.5, 1.8, -0.6).pose('shy').idle(c.t).talk(c.t).setFace('worried'); pete('home', HC.me, c.t); F.home.at(HC.me, 3, c.t, { land: lt - c.w('homework') }); F.home.birds[0].visible = false; } });
  shot({ line: 'Third bird. Told Coach my ankle was fine.', set: park, light: 'night', sfx: [['pop', 'third', 0.4]], cam: frame(0, 1, { size: 'wide', side: 8, dist: 0.7 }),
    act(lt, c) { PC.coach.reset().place(-3.5, 1, 0.6).pose(lt > c.w('fine') ? 'point' : 'hips').idle(c.t).setFace(lt > c.w('fine') ? 'smug' : 'sus'); PC.me.reset().place(1.5, 1.4, -0.6).idle(c.t).talk(c.t).setFace('worried'); pete('park', PC.me, c.t); F.park.at(PC.me, 4, c.t, { land: lt - c.w('fine') }); F.park.birds[0].visible = false; } });
  shot({ line: 'Fourth bird, and twenty laps.', set: park, light: 'night', sfx: [['boing', 'laps', 0.5]], cam: { pos: [14, 6, 22], look: [0, 2, 4], fov: 52, blur: 0.04 },
    act(lt, c) { const a = lt * 2; PC.me.reset().place(Math.cos(a) * 7, 4 + Math.sin(a) * 4, -a).run(c.t).setFace('scream'); pete('park', PC.me, c.t); F.park.at(PC.me, 4, c.t); F.park.birds[0].visible = false; } });

  // ═══════════════ THE BIRDHOUSE ═══════════════
  shot({ line: 'By the next week, I had so many birds I could barely see.', set: ST, sfx: [['sparkle', 'many', 0.5]], cam: frame(0, 6, { size: 'full', side: 8, push: 0.04 }),
    act(lt, c) { SC.me.reset().place(0, 6, 0).pose({ aL: [80, 40], aR: [80, 40] }).idle(c.t).setFace('laugh'); pete('st', SC.me, c.t); F.st.at(SC.me, Math.round(lerp(6, 28, remap(lt, 0, c.w('see')))), c.t); F.st.birds[0].visible = false; } });
  shot({ line: 'Zoe forgave me.', set: ST, sfx: [['sparkle', 'forgave', 0.5]], cam: frame(0, 6.5, { size: 'wide', side: -8, dist: 0.65 }),
    act(lt, c) { SC.zoe.reset().place(2.4, 6.5, -0.6).pose(lt > c.w('forgave') ? 'hug' : 'idle').idle(c.t).setFace('happy'); F.zoe.at(SC.zoe, 8, c.t); SC.me.reset().place(-2, 6.5, 0.6).idle(c.t).setFace('happy'); pete('st', SC.me, c.t); F.st.at(SC.me, 20, c.t); F.st.birds[0].visible = false; heart.at(lt - c.w('forgave'), SC.zoe, 2); } });
  shot({ line: 'She even said I looked like a walking birdhouse.', set: ST, sfx: [['boing', 'birdhouse', 0.5]], cam: frame(-2, 6.5, { size: 'full', side: 12 }),
    act(lt, c) { SC.me.reset().place(-2, 6.5, 0.3).pose('cheer').idle(c.t).setFace('laugh'); pete('st', SC.me, c.t); F.st.at(SC.me, 28, c.t); F.st.birds[0].visible = false; } });
  shot({ line: 'And Pete?', set: ST, cam: { pos: [-0.6, 4.7, 10], look: [-1.0, 4.3, 6.5], fov: 44, blur: 0.5 },
    act(lt, c) { SC.me.reset().place(-2, 6.5, 0.6).idle(c.t).setFace('smile'); pete('st', SC.me, c.t); } });
  { const d = shot({ line: "Pete got promoted. He's in charge of all of them now.", set: ST, sfx: [['ding', 'promoted', 0.6]], cam: frame(-2, 6.5, { size: 'medium', side: 8, push: 0.03 }),
    act(lt, c) { SC.me.reset().place(-2, 6.5, 0.3).idle(c.t).setFace('grin'); const p = SC.me.root.position; P.st.at(p.x, 6.5 + Math.sin(c.t * 2) * 0.2, p.z + 0.3, 0.3, c.t, { flap: true, talk: lt > c.w('charge') }); F.st.at(SC.me, 28, c.t); F.st.birds[0].visible = false; F.st.birds[2].visible = false; spS.at(lt - c.w('promoted'), [p.x, 4.5, p.z], 0.7); } }); }
});
