// story.js: when you miss home, your house comes to find you. A homesick kid's house walks to summer camp on chicken legs,
// and he shares it with a city kid whose forty-floor apartment couldn't come.
import { start, shot as kitShot, frame, WORDS, cap, LIGHTS } from './core.js';
import { makeAvatar } from './avatar.js';
import { SETS, TEX, floor, tree, table, chair, bench, building, door, trashCan, lampPost } from './sets.js';
import { nightSky } from './night.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, grp, at, mat, glow, sign, rng, canvasTex, PRE } from './util.js';
import * as THREE from 'three';

LIGHTS.dusk = { amb: 0.85, hemi: 0.7, sun: 1.1, dir: [-14, 8, 10], sunColor: '#ffb070', bg: '#e8a070', exposure: 1.0 };

const LOOK = {
  me: { seed: 361, skin: 'tan', hair: 'curly', hairColor: '#2b1b14', top: 'tee', topColor: '#f2b01e', bottom: 'shorts', bottomColor: '#2e9e59' },
  sam: { seed: 362, skin: 'deep', hair: 'buzz', hairColor: '#17110f', top: 'hoodie', topColor: '#2b2f38', bottom: 'joggers', bottomColor: '#5a5f6a' },
  nb: { seed: 363, skin: 'fair', hair: 'long', hairColor: '#c9822a', top: 'sweater', topColor: '#7b3fc4', sleeves: 'long', bottom: 'jeans', bottomColor: '#3f5f9a', height: 1.08 },
  coun: { seed: 364, skin: 'light', hair: 'ponytail', hairColor: '#e8b04a', top: 'vest', topColor: '#2e9e59', bottom: 'cargo', bottomColor: '#8a7a5a', cap: '#2e9e59', height: 1.12 },
  mom: { seed: 365, skin: 'tan', hair: 'bob', hairColor: '#2b1b14', top: 'cardigan', topColor: '#e84b6a', inner: '#f4f4f4', sleeves: 'long', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.12 },
  k1: { seed: 366, skin: 'light', hair: 'spiky', hairColor: '#e8b04a', top: 'tee', topColor: '#2f7de1', bottom: 'shorts', bottomColor: '#2b3a6b' },
  k2: { seed: 367, skin: 'brown', hair: 'buns', hairColor: '#17110f', top: 'tee', topColor: '#ff6fae', bottom: 'shorts', bottomColor: '#2b3a6b' },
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

// ───────── a house on chicken legs (front is +z) ─────────
function walkingHouse(parent, wall = '#bfe3ff', roofCol = '#2f5f9a') {
  const H = grp(), body = grp(); body.position.y = 4.2; H.add(body);
  const winMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd98a').multiplyScalar(1.4), toneMapped: false });
  body.add(at(box(10, 7, 8, wall, 0.1), 0, 3.5, 0)); const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 6.6, 3.6, 4, 1), mat(roofCol)); roof.rotation.y = Math.PI / 4; roof.scale.set(1.08, 1, 0.86); roof.position.y = 8.8; body.add(roof);
  for (const x of [-3.2, 3.2]) body.add(at(box(2.2, 2.0, 0.2, winMat), x, 4.2, 4.05), at(box(2.5, 0.2, 0.3, '#f4f4f4'), x, 3.15, 4.1));
  const door = grp(at(box(2.4, 4.6, 0.3, '#5a3524'), 1.2, 2.3, 0), at(box(0.25, 0.25, 0.3, '#ffd23f'), 2.0, 2.3, 0.2)); door.position.set(-1.2, 0, 4.1); body.add(door);
  const legs = [[-3, 2.4], [3, 2.4], [-3, -2.4], [3, -2.4]].map(([x, z]) => { const l = grp(at(box(0.7, 4.2, 0.7, '#f2b01e', 0.1), 0, -2.1, 0)); for (const a of [-0.6, 0, 0.6]) l.add(at(box(0.3, 0.25, 1.6, '#f2b01e'), Math.sin(a) * 0.6, -4.1, 0.6, a)); l.position.set(x, 0, z); body.add(l); return l; });
  parent.add(H); prop(H);
  H.at = (x, z, ry, t, o = {}) => { H.show(); H.position.set(x, 0, z); H.rotation.y = ry; H.scale.setScalar(o.size || 1); const w = o.walk || 0, ph = t * 5 * (w || 1);
    legs.forEach((l, i) => { l.rotation.x = w ? Math.sin(ph + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0)) * 0.5 : 0; l.scale.y = o.sit ? 0.3 : 1; });
    body.position.y = (o.sit ? 1.3 : 4.2) + (w ? Math.abs(Math.sin(ph)) * 0.4 : Math.sin(t * 1.5) * 0.08); body.rotation.z = w ? Math.sin(ph) * 0.05 : (o.tilt || 0);
    door.rotation.y = o.wag ? Math.sin(t * 10) * 0.6 - 0.6 : (o.open ? -1.3 : 0); return H; };
  return H;
}
function camp() {
  const g = grp(nightSky(), at(floor(320, 320, TEX.grass('#3f7a3a'), 6), 0, -0.03, -20));
  const r = rng(41); for (let i = 0; i < 120; i++) { const x = -90 + r() * 180, z = -80 + r() * 110; if ((Math.abs(x) < 38 && z > -26) || (x > -50 && x < 10 && z > -34 && z < -18 && Math.abs(x + 14) < 9)) continue; g.add(at(tree(10 + r() * 6, r() < 0.5 ? '#2f7a3a' : '#3a8a44'), x, 0, z)); }
  const cabin = () => grp(at(box(9, 5, 7, '#8a5a34', 0.05), 0, 2.5, 0), (() => { const rr = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 6.2, 3, 4, 1), mat('#5a3524')); rr.rotation.y = Math.PI / 4; rr.scale.set(1.05, 1, 0.85); rr.position.y = 6.5; return rr; })(), at(box(2, 3.6, 0.2, '#3a2a1a'), 0, 1.8, 3.55), at(box(1.6, 1.4, 0.2, glow('#ffd98a', 1.3)), 2.6, 3, 3.55));
  g.add(at(cabin(), -14, 0, -12), at(cabin(), 0, 0, -14), at(cabin(), 14, 0, -12), at(tree(12, '#2f7a3a'), -40, 0, -20.5));
  const lake = new THREE.Mesh(new THREE.CircleGeometry(13, 36).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#2f6fb0', emissive: '#16305a' })); lake.position.set(26, 0.04, 2); g.add(lake);
  const target = grp(at(box(0.3, 3.6, 0.3, '#8a5a34'), 0, 1.8, -0.4)); [[1.6, '#f4f4f4'], [1.2, '#e8413c'], [0.8, '#2f7de1'], [0.4, '#ffd23f']].forEach(([rr, cl], i) => { const d = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, 0.2 + i * 0.02, 24), mat(cl)); d.rotation.x = Math.PI / 2; d.position.set(0, 3.6, 0); g.add(d); target.add(d); }); g.add(at(target, -28, 0, -2));
  const fire = grp(...[0, 1, 2].map(i => at(box(2.2, 0.35, 0.35, '#5a3524'), 0, 0.2, 0, i * 1.05)), at(box(0.8, 1.2, 0.8, glow('#ff9a3c', 2)), 0, 0.8, 0)); g.add(at(fire, 0, 0, 4));
  return { group: g, light: 'night', lake: [26, 2] };
}
function city() {
  const g = grp(nightSky(), at(floor(300, 200, TEX.concrete('#8a8f98'), 6), 0, -0.03, -20));
  const tower = (h, c) => { const t = grp(at(box(12, h, 12, c), 0, h / 2, 0)); for (let y = 3; y < h - 2; y += 3) for (const x of [-4, 0, 4]) t.add(at(box(2, 1.6, 0.2, glow(((x + y) % 3) ? '#ffd98a' : '#3a4150', 1.2)), x, y, 6.05)); return t; };
  g.add(at(tower(50, '#9aa0a8'), -22, 0, -20), at(tower(36, '#7a808a'), 22, 0, -18), at(tower(60, '#6a707a'), -40, 0, -36), at(tower(44, '#8a909a'), 40, 0, -34));
  const sams = tower(80, '#bfc6d2'); sams.add(at(sign('SAM', 5, 1.6, { bg: '#2b2f38', fg: '#fff' }), 0, 2, 6.2)); for (const x of [-3, 3]) sams.add(at(box(0.6, 1.4, 0.6, '#f2b01e'), x, -0.7, 2)); g.add(at(sams, 0, 1.4, -10));
  return { group: g, light: 'night' };
}

start(() => {
  const ST = street(), CP = camp(), CT = city(), home = SETS.livingRoom();
  const bowl = grp((() => { const b = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.7, 0.7, 16), mat('#e8413c')); b.position.y = 0.35; return b; })(), ...Array.from({ length: 9 }, (_, i) => at(box(0.3, 0.3, 0.3, '#fff8e0', 0.1), Math.cos(i * 0.7) * 0.5, 0.8, Math.sin(i * 0.7) * 0.5)));
  home.group.add(at(table(6, 3.4, '#b9783f', 2.7), 0, 0, 2.5), at(bowl, 0, 2.85, 2.5));
  const fridge = grp(at(box(3.2, 7, 2.6, '#e9eef2', 0.2), 0, 3.5, 0)); home.group.add(at(fridge, 11, 0, -4)); const photo = prop(grp(at(box(1.6, 1.2, 0.1, '#ffffff'), 0, 0, 0), at(box(1.3, 0.9, 0.12, '#7fd0ff'), 0, 0, 0), at(box(0.3, 0.5, 0.14, '#f2b01e'), -0.3, -0.1, 0), at(box(0.3, 0.5, 0.14, '#2b2f38'), 0.3, -0.1, 0))); photo.position.set(11, 4.5, -2.65); home.group.add(photo);
  const Hst = walkingHouse(ST.group, '#f2c7d0', '#b84a5a'), Hcp = walkingHouse(CP.group);
  const SC = cast(ST, ['me', 'nb', 'mom']), PC = cast(CP, ['me', 'sam', 'coun', 'k1', 'k2']), HC = cast(home, ['me', 'sam']);
  const suitcase = prop(box(1.4, 1.8, 0.6, '#e84b6a', 0.1)); SC.nb.handR.add(suitcase); suitcase.position.set(0, -0.8, 0);
  const bow = prop(grp(at(box(0.15, 3, 0.15, '#8a5a34'), 0, 0, 0))); PC.me.handL.add(bow); bow.position.set(0, -0.3, 0.4);
  const spC = makeSparkles(CP.group, 4), puffC = makePuff(CP.group), heart = makeEmote(CP.group, '♥', '#ff3b6b'), bangC = [makeEmote(CP.group, '!!', '#ff3b30'), makeEmote(CP.group, '!!', '#ff3b30')], zzz = makeEmote(CP.group, 'zzz', '#7fb8ff'), cryE = makeEmote(CP.group, '...', '#ffffff');
  const fakeAv = (x, y, z, s = 1) => ({ root: { scale: { x: s }, position: new THREE.Vector3(x, y, z) } });

  // ═══════════════ THE RULE ═══════════════
  shot({ line: 'In this town, when you miss home, your house comes to find you.', set: ST, sfx: [['thud', 'house', 0.6], ['thud', 'find', 0.6]], cam: { pos: [26, 12, 34], look: [0, 5, 6], fov: 52, blur: 0.04, to: { pos: [16, 8, 26] }, ease: 'out' },
    act(lt, c) { const x = -14 + lt * 3; SC.nb.reset().place(x + 9, 8, Math.PI / 2).walk(c.t).pose({ aR: [0, 5] }).setFace('sad'); suitcase.show(); Hst.at(x, 10, Math.PI / 2, c.t, { walk: 1, size: 0.55 }); } });
  shot({ line: "It's not scary. It's kind of sweet.", set: ST, sfx: [['boing', 'sweet', 0.5]], cam: frame(2, 8, { size: 'wide', side: 10, dist: 1.2 }),
    act(lt, c) { SC.nb.reset().place(5, 8, -0.6).pose(lt > c.w('sweet') ? 'hug' : 'idle').idle(c.t).setFace('happy'); Hst.at(-1, 9, 0.4, c.t, { size: 0.55, wag: lt > c.w('sweet') }); } });
  shot({ line: "My neighbor's house once followed her to college.", set: ST, cam: { pos: [-30, 10, 30], look: [0, 4, 8], fov: 52, blur: 0.03 },
    act(lt, c) { const x = -10 + lt * 4; SC.nb.reset().place(x + 8, 8, Math.PI / 2).walk(c.t).setFace('smile'); suitcase.show(); Hst.at(x, 10, Math.PI / 2, c.t, { walk: 1, size: 0.55 }); } });
  shot({ line: 'It still visits on weekends.', set: ST, cam: frame(0, 8, { size: 'wide', side: -8, dist: 1.3 }),
    act(lt, c) { Hst.at(2, 10, -0.3, c.t, { size: 0.55, sit: true, wag: true }); SC.mom.reset().place(-4, 8, 0.6).pose('wave').idle(c.t).setFace('happy'); } });

  // ═══════════════ CAMP ═══════════════
  shot({ line: 'Then my parents sent me to summer camp.', set: CP, light: 'dusk', sfx: [['whoosh', 'camp', 0.5]], cam: { pos: [-20, 14, 34], look: [0, 3, -6], fov: 52, blur: 0.03, to: { pos: [-10, 8, 26] }, ease: 'out' },
    act(lt, c) { PC.me.reset().place(-6 + lt * 1.5, 6, Math.PI / 2 - 0.4).walk(c.t, 0.6).pose({ aR: [0, 5] }).setFace('worried'); PC.coun.reset().place(2, 4, -0.6).pose('wave').idle(c.t).setFace('grin'); } });
  shot({ line: 'Two weeks. In the woods. No phone.', set: CP, light: 'dusk', sfx: [['pop', 'weeks', 0.4], ['pop', 'woods', 0.4], ['sad', 'phone', 0.4]], cam: frame(0, 6, { size: 'close', side: 8 }),
    act(lt, c) { PC.me.reset().place(0, 6, 0).idle(c.t).setFace(lt > c.w('phone') ? 'scream' : 'worried'); } });
  shot({ line: 'On the first night, I cried a little.', set: CP, cam: { pos: [-11, 5, 2], look: [-14, 2.5, -8], fov: 50, blur: 0.1 },
    act(lt, c) { PC.me.reset().place(-14, -8, 0).sit(0.6).pose({ head: [20, 0, 0] }).idle(c.t, 0.3).setFace('cry'); } });
  shot({ line: 'The next morning, there was a house standing behind my cabin.', set: CP, light: 'dusk', sfx: [['thud', 'house', 0.7]], cam: { pos: [-6, 6, 22], look: [-14, 6, -14], fov: 54, blur: 0.04 },
    act(lt, c) { Hcp.at(-14, -26, 0, c.t, { size: 0.9 }); PC.me.reset().place(-11, -6, Math.PI - 0.4).idle(c.t).setFace(lt > c.w('house') ? 'shock' : 'sleepy'); } });
  shot({ line: 'My house. On four tiny chicken legs.', set: CP, light: 'dusk', sfx: [['boing', 'legs', 0.5]], cam: { pos: [-11, 3, -14], look: [-14, 3, -26], fov: 52, blur: 0.1, to: { look: [-14, 9, -26] }, ease: 'inOut' },
    act(lt, c) { Hcp.at(-14, -26, 0, c.t, { size: 0.9, walk: lt > c.w('legs') ? 0.4 : 0 }); } });
  shot({ line: 'My counselor screamed. The other kids screamed.', set: CP, light: 'dusk', sfx: [['boing', 'screamed', 0.5], ['boing', ['screamed', 1], 0.5]], cam: frame(0, 2, { size: 'wide', side: 8, dist: 0.9 }),
    act(lt, c) { PC.coun.reset().place(-4, 2, -2.6).pose({ aL: [150, -30], aR: [150, -30] }).idle(c.t).setFace('scream'); bangC[0].at(lt - c.w('screamed'), PC.coun, 1.2); if (lt > c.w('kids') - 0.2) { PC.k1.reset().place(2, 1.5, -2.4).pose({ aL: [150, -30], aR: [150, -30] }).idle(c.t).setFace('scream'); PC.k2.reset().place(5, 2.5, -2.4).pose({ aL: [150, -30], aR: [150, -30] }).idle(c.t).setFace('scream'); bangC[1].at(lt - c.w('screamed', 1), PC.k2, 1.2); } } });
  shot({ line: "I said, please, it's my house, it's friendly.", set: CP, light: 'dusk', cam: frame(-8, -6, { size: 'medium', side: -10 }),
    act(lt, c) { PC.me.reset().place(-8, -6, 0.5).pose('open').idle(c.t).talk(c.t).setFace('worried'); } });
  shot({ line: 'It wagged its front door.', set: CP, light: 'dusk', sfx: [['boing', 'wagged', 0.6]], cam: { pos: [-4, 13, -4], look: [-14, 6, -24], fov: 50, blur: 0.05 },
    act(lt, c) { Hcp.at(-14, -24, 0, c.t, { size: 0.9, wag: lt > c.w('wagged') - 0.2 }); } });
  shot({ line: 'On the second day, it followed me to archery.', set: CP, light: 'dusk', cam: { pos: [-10, 10, 24], look: [-24, 4, -2], fov: 54, blur: 0.04 },
    act(lt, c) { PC.me.reset().place(-20 - lt * 0.6, 4, -Math.PI / 2).walk(c.t, 0.6).setFace('smile'); bow.show(); Hcp.at(-8 - lt * 0.6, -4, -Math.PI / 2, c.t, { size: 0.7, walk: 0.6 }); } });
  shot({ line: 'It tried to hide behind a tree.', set: CP, light: 'dusk', cam: { pos: [-30, 8, 24], look: [-42, 6, -28], fov: 52, blur: 0.04 },
    act(lt, c) { Hcp.at(-40, -26, 0.2, c.t, { size: 0.8, tilt: Math.sin(c.t * 2) * 0.05 }); } });
  shot({ line: 'It did not fit behind a tree.', set: CP, light: 'dusk', sfx: [['boing', 'fit', 0.5]], cam: { pos: [-28, 8, -6], look: [-40, 6, -26], fov: 52, blur: 0.05 },
    act(lt, c) { Hcp.at(-40, -26, 0.2, c.t, { size: 0.8, wag: true }); } });
  shot({ line: 'The squirrels were very confused.', set: CP, light: 'dusk', cam: { pos: [-36, 9, -12], look: [-40, 8, -26], fov: 50, blur: 0.06 },
    act(lt, c) { Hcp.at(-40, -26, 0.2, c.t, { size: 0.8, tilt: -0.05 }); } });
  shot({ line: 'On the third day, it sat in the lake and refused to leave.', set: CP, light: 'dusk', sfx: [['whoosh', 'sat', 0.6]], cam: { pos: [10, 8, 20], look: [26, 3, 2], fov: 52, blur: 0.04 },
    act(lt, c) { const k = E.inOut(remap(lt, c.w('sat') - 0.4, c.w('sat') + 0.4)); Hcp.at(26, 2, -0.8, c.t, { size: 0.8, sit: k > 0.5 }); puffC.at(lt - c.w('sat'), [26, 0, 2]); } });

  // ═══════════════ SAM ═══════════════
  shot({ line: 'Then I met Sam. Sam was from the city.', set: CP, light: 'dusk', cam: frame(0, 4, { size: 'wide', side: -8, dist: 0.7 }),
    act(lt, c) { PC.me.reset().place(-2.4, 4, 0.6).pose('wave').idle(c.t).setFace('smile'); PC.sam.reset().place(2.4, 4, -0.6).idle(c.t).setFace('neutral'); } });
  shot({ line: 'He was homesick too.', set: CP, cam: frame(2.4, 4, { size: 'close', side: 10 }),
    act(lt, c) { PC.sam.reset().place(2.4, 4, -0.2).idle(c.t, 0.3).setFace('sad'); } });
  shot({ line: "He hadn't smiled in four days.", set: CP, cam: frame(2.4, 4, { size: 'face', side: -8, push: 0.05 }),
    act(lt, c) { PC.sam.reset().place(2.4, 4, -0.2).idle(c.t, 0.2).setFace('sad'); } });
  shot({ line: 'But his house was an apartment. Forty floors.', set: CT, sfx: [['boing', 'forty', 0.5]], cam: { pos: [0, 6, 30], look: [0, 30, -10], fov: 60, blur: 0.03, to: { look: [0, 50, -10] }, ease: 'inOut' },
    act(lt, c) { } });
  shot({ line: "It couldn't come.", set: CT, sfx: [['sad', 'come', 0.5]], cam: { pos: [4, 3, 8], look: [0, 1.5, -2], fov: 50, blur: 0.3 },
    act(lt, c) { } });
  shot({ line: 'So I let him sleep in mine.', set: CP, cam: { pos: [-6, 7, 8], look: [-14, 6, -6], fov: 52, blur: 0.05 },
    act(lt, c) { Hcp.at(-14, -8, 0.5, c.t, { size: 0.9, sit: true, open: true }); PC.me.reset().place(-10, 2, -0.8).pose('wave').idle(c.t).setFace('grin'); PC.sam.reset().place(-7, 3, -0.6).idle(c.t).setFace('wow'); } });
  shot({ line: 'We made popcorn in my kitchen. In the middle of the forest.', set: home, light: 'night', sfx: [['pop', 'popcorn', 0.4], ['pop', 'forest', 0.4]], cam: frame(0, 1.5, { size: 'wide', side: 8, dist: 0.75 }),
    act(lt, c) { HC.me.reset().place(-2.4, 0.4, 0.3).sit(1.5).pose({ aR: [80, -10] }).idle(c.t).setFace('laugh'); HC.sam.reset().place(2.4, 0.4, -0.3).sit(1.5).pose({ aL: [80, -10] }).idle(c.t).setFace('laugh'); } });
  shot({ line: 'We watched cartoons. Sam laughed so hard he fell off the couch.', set: home, light: 'night', sfx: [['thud', 'fell', 0.6]], cam: frame(-4, -2, { size: 'wide', side: -6, dist: 0.75 }),
    act(lt, c) { const f = E.in(remap(lt, c.w('fell') - 0.2, c.w('fell') + 0.3)); HC.me.reset().place(-6, -3.4, 0).sit(1.5).idle(c.t).setFace('laugh'); HC.sam.reset().place(-2.5, -3.4 + f * 1.5, 0).sit(1.5 - f * 0.9).idle(c.t).setFace('laugh'); HC.sam.root.rotation.z = -f * 0.6; } });
  shot({ line: 'Every night after that, I missed home a little less.', set: CP, cam: { pos: [6, 10, 30], look: [-10, 4, -6], fov: 52, blur: 0.04 },
    act(lt, c) { Hcp.at(-14, -8, 0.5, c.t, { size: 0.9, sit: true }); zzz.at(lt - 0.4, fakeAv(-14, 4, -6, 0.9), 9); } });
  shot({ line: 'On the last day, my house walked back alone.', set: CP, light: 'dusk', sfx: [['thud', 'walked', 0.5]], cam: { pos: [0, 8, 26], look: [-10, 5, -20], fov: 54, blur: 0.03 },
    act(lt, c) { Hcp.at(-10 - lt * 2, -14 - lt * 4, Math.PI + 0.4, c.t, { size: 0.8, walk: 0.8 }); PC.me.reset().place(0, 6, Math.PI - 0.3).pose('wave').idle(c.t).setFace('happy'); PC.sam.reset().place(3, 6.5, Math.PI - 0.3).pose('wave').idle(c.t).setFace('happy'); } });
  shot({ line: 'And when I got home, it had a new picture on the fridge.', set: home, light: 'night', cam: { pos: [8.5, 4.6, 3.5], look: [11, 4.2, -2.6], fov: 46, blur: 0.3 },
    act(lt, c) { photo.show(); } });
  { const d = shot({ line: 'Me and Sam. At camp.', set: home, light: 'night', sfx: [['sparkle', 'camp', 0.6]], cam: { pos: [10.6, 4.6, 0.2], look: [11, 4.5, -2.6], fov: 40, blur: 0.5, push: 0.04 },
    act(lt, c) { photo.show(); } }); }
});
