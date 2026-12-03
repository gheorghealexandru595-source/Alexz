// story.js: every time you say sorry, a flower grows in your front yard. The kid who never said sorry has a yard of dirt,
// until he crosses the street at midnight to apologise to the friend he pushed off a swing.
import { start, shot as kitShot, frame, WORDS, cap, LIGHTS } from './core.js';
import { makeAvatar } from './avatar.js';
import { SETS, TEX, floor, tree, table, chair, bench, building, door, trashCan } from './sets.js';
import { nightSky } from './night.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, grp, at, mat, glow, sign, rng, canvasTex, PRE } from './util.js';
import * as THREE from 'three';

LIGHTS.dawn = { amb: 0.95, hemi: 0.8, sun: 1.3, dir: [-14, 9, 10], sunColor: '#ffc89a', bg: '#f2b48a', exposure: 1.0 };

const LOOK = {
  me: { seed: 211, skin: 'light', hair: 'spiky', hairColor: '#2b1b14', top: 'hoodie', topColor: '#2b2f38', bottom: 'jeans', bottomColor: '#3f5f9a' },
  bro: { seed: 212, skin: 'light', hair: 'short', hairColor: '#2b1b14', top: 'tee', topColor: '#f2b01e', bottom: 'shorts', bottomColor: '#2b3a6b', height: 0.78 },
  kim: { seed: 213, skin: 'fair', hair: 'bob', hairColor: '#17110f', top: 'cardigan', topColor: '#9be37a', inner: '#f4f4f4', sleeves: 'long', bottom: 'skirt', bottomColor: '#5a3524', glasses: true, height: 1.04 },
  leo: { seed: 214, skin: 'brown', hair: 'curly', hairColor: '#17110f', top: 'stripes', topColor: '#2f7de1', stripe: '#ffffff', bottom: 'shorts', bottomColor: '#f4f4f4' },
  mom: { seed: 215, skin: 'light', hair: 'ponytail', hairColor: '#6b3a1f', top: 'shirt', topColor: '#e8632b', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.12 },
  nb: { seed: 216, skin: 'deep', hair: 'buns', hairColor: '#17110f', top: 'dress', topColor: '#8a4fd0', bottom: 'skirt', bottomColor: '#8a4fd0', height: 1.1 },
  nb2: { seed: 217, skin: 'tan', hair: 'bald', top: 'vest', topColor: '#19a7a0', bottom: 'slacks', bottomColor: '#5a5f6a', height: 1.14 },
  kid: { seed: 218, skin: 'fair', hair: 'ponytail', hairColor: '#e8b04a', top: 'tee', topColor: '#ff6fae', bottom: 'jeans', bottomColor: '#3f5f9a' },
  kid2: { seed: 219, skin: 'dark', hair: 'buzz', hairColor: '#17110f', top: 'hoodie', topColor: '#2e9e59', bottom: 'joggers', bottomColor: '#2b2f38' },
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

// ───────── the street: houses set back with front yards. Our house (x = 0) has a dirt yard; Leo moves into the house across the street (x = 7). ─────────
function street() {
  const winMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd98a').multiplyScalar(1.4), toneMapped: false });
  const g = grp(nightSky(), at(floor(300, 160, TEX.grass('#3f8a4a'), 6), 0, -0.03, -20), at(floor(300, 8, TEX.concrete('#b8b4ad'), 5), 0, 0.02, 7), at(floor(300, 14, TEX.road(), 6), 0, 0.01, 18), at(floor(300, 4, TEX.concrete('#b8b4ad'), 5), 0, 0.02, 27));
  for (let i = -14; i <= 14; i++) g.add(at(box(4, 0.04, 0.6, '#ffe45c'), i * 9, 0.04, 18));
  const COLS = [['#f2c7d0', '#b84a5a'], ['#bfe3ff', '#2f5f9a'], ['#fff0b8', '#c9822a'], ['#d6f2c4', '#3f8a4a'], ['#e4d0ff', '#6a4ab0'], ['#ffd9c2', '#b8603a']];
  const house = (c, r) => { const h = grp(at(box(10, 7, 8, c, 0.1), 0, 3.5, 0)); const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 6.6, 3.6, 4, 1), mat(r)); roof.rotation.y = Math.PI / 4; roof.scale.set(1.08, 1, 0.86); roof.position.y = 8.8; h.add(roof); h.add(at(box(2.4, 4.6, 0.3, '#5a3524'), 0, 2.3, 4.05), at(box(3.6, 0.5, 1.6, '#9aa0a8'), 0, 0.25, 4.8)); for (const x of [-3.2, 3.2]) { const w = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.0, 0.2), winMat); w.position.set(x, 4.0, 4.05); h.add(w, at(box(2.5, 0.2, 0.3, '#f4f4f4'), x, 2.95, 4.1)); } return h; };
  for (let i = -6; i <= 6; i++) { const [c, r] = COLS[(i + 12) % 6]; g.add(at(house(c, r), i * 14, 0, -8)); g.add(at(lightRow(9, 0), i * 14, 7.4, -3.8)); if (i % 2) g.add(at(tree(9, '#2f7a3a'), i * 14 + 7, 0, -12)); }
  for (let i = -7; i <= 7; i++) { const [c, r] = COLS[(i + 13) % 6]; g.add(at(house(c, r), i * 14 + 7, 0, 36, Math.PI)); }
  // our yard: bare dirt with a little fence
  g.add(at(box(10, 0.1, 6.6, '#7a5a3a', 0.02), 0, 0.03, -0.6));
  for (const x of [-5.2, 5.2]) g.add(at(box(0.25, 1.2, 6.6, '#f4efe6'), x, 0.6, -0.6));
  return { group: g, light: 'night' };
}
// ───────── flowers ─────────
const STEM = '#3f8a4a';
function makeFlower(kind, color, h = 1.6) {
  const g = grp(at(box(0.14, h, 0.14, STEM), 0, h / 2, 0), at(box(0.6, 0.08, 0.26, STEM), 0.25, h * 0.45, 0, 0.3)), head = grp(); head.position.y = h; g.add(head);
  if (kind === 'daisy') { for (let i = 0; i < 7; i++) { const p = box(0.55, 0.1, 0.22, '#ffffff'); p.position.set(Math.cos(i * 0.9) * 0.3, 0, Math.sin(i * 0.9) * 0.3); p.rotation.y = -i * 0.9; head.add(p); } head.add(at(box(0.32, 0.18, 0.32, '#ffd23f', 0.05), 0, 0.04, 0)); head.rotation.x = 0.7; }
  else if (kind === 'rose') { const s = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 9), mat(color)); head.add(s); for (let i = 0; i < 4; i++) head.add(at(box(0.3, 0.3, 0.12, color, 0.1), Math.cos(i * 1.57) * 0.28, -0.05, Math.sin(i * 1.57) * 0.28, i * 1.57)); }
  else if (kind === 'tulip') { head.add(at(box(0.46, 0.6, 0.46, color, 0.12), 0, 0.2, 0)); for (const [x, z] of [[-0.15, 0], [0.15, 0], [0, 0.15]]) head.add(at(box(0.16, 0.22, 0.16, color), x, 0.6, z)); }
  else if (kind === 'sun') { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.2, 18), mat('#6b3a1f')); c.rotation.x = Math.PI / 2; head.add(c); for (let i = 0; i < 12; i++) { const p = box(0.8, 0.32, 0.12, '#ffd23f'); const a = i * Math.PI / 6; p.position.set(Math.cos(a) * 0.85, Math.sin(a) * 0.85, -0.02); p.rotation.z = a; head.add(p); } }
  return g;
}
const KINDS = [['rose', '#e8413c'], ['daisy', '#fff'], ['tulip', '#ff6fae'], ['rose', '#ff9ad1'], ['tulip', '#f2b01e'], ['daisy', '#fff'], ['tulip', '#8a4fd0'], ['rose', '#e8632b']];
// a set of flowers that pop up at given times
function garden(parent, spots, seed = 1) {
  const r = rng(seed), list = spots.map(([x, z, t, kind]) => { const k = kind || (r() < 0.12 ? ['sun', '#ffd23f'] : KINDS[Math.floor(r() * KINDS.length)]); const h = k[0] === 'sun' ? 5 + r() * 2.5 : 1.2 + r() * 1.2; const f = makeFlower(k[0], k[1], h); f.position.set(x, 0.05, z); f.rotation.y = r() * 0.6 - 0.3; parent.add(f); prop(f); return { f, t, s: 0.9 + r() * 0.3 }; });
  return { list, at(lt, shift = 0, sway = 0) { for (const it of list) { const k = E.back(remap(lt, it.t + shift, it.t + shift + 0.35)); if (k <= 0) continue; it.f.show(); it.f.scale.setScalar(k * it.s); it.f.rotation.z = Math.sin(lt * 2 + it.f.position.x) * 0.04 * sway; } } };
}
function swingSet() { const g = grp(); for (const x of [-4, 4]) for (const z of [-1.2, 1.2]) { const l = box(0.3, 8, 0.3, '#e84b6a'); l.position.set(x, 3.8, z); l.rotation.x = z > 0 ? -0.15 : 0.15; g.add(l); } g.add(at(box(8.6, 0.35, 0.35, '#e84b6a'), 0, 7.7, 0)); const piv = grp(at(box(0.08, 5.4, 0.08, '#9aa0a8'), -0.8, -2.7, 0), at(box(0.08, 5.4, 0.08, '#9aa0a8'), 0.8, -2.7, 0), at(box(2, 0.2, 0.9, '#2b2f38'), 0, -5.45, 0)); piv.position.set(0, 7.6, 0); g.add(piv); g.piv = piv; return g; }

start(() => {
  const ST = street(), home = SETS.livingRoom(), park = SETS.park(), room = SETS.bedroom({ poster: 'NO\nREGRETS' });
  // the broken window, the cake, the swing
  const crack = prop(grp(...[0, 1, 2, 3, 4, 5].map(i => { const b = box(0.12, 1.6 + (i % 2), 0.05, '#2b2f38'); b.position.set(Math.cos(i) * 0.6, Math.sin(i) * 0.6, 0); b.rotation.z = i * 1.05; return b; }))); crack.position.set(6.5, 7.6, -5.55); home.group.add(crack);
  const ballH = prop((() => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.6, 16, 12), mat('#e8413c')); return b; })()); home.group.add(ballH);
  const cakeT = prop(grp(table(5, 2.6, '#f4efe6', 2.7), (() => { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.9, 24, 1, false, 0, Math.PI * 1.4), mat('#ff9ad1')); c.position.y = 3.3; return c; })())); home.group.add(at(cakeT, -1.5, 0, 2.6));
  park.group.children[0].visible = false; park.group.add(nightSky());
  const sw = swingSet(); park.group.add(at(sw, 0, 0, -1));
  // gardens: Mrs Kim's (always there), my brother's three tulips, the path to Leo's door and my yard, Leo's daisy
  const R = rng(5), kimSpots = []; for (let i = 0; i < 46; i++) kimSpots.push([-14 - 4.6 + R() * 9.2, -3.6 + R() * 6, -9]);
  const kim = garden(ST.group, kimSpots, 3);
  const broT = garden(ST.group, [[3.6, 1.8, -9, ['tulip', '#ff6fae']], [4.3, 1.2, -9, ['tulip', '#f2b01e']], [3.9, 0.6, -9, ['tulip', '#8a4fd0']]], 4);
  const pathSpots = []; for (let i = 0; i <= 30; i++) { const k = i / 30, x = lerp(7, 0.5, k) + (i % 2 ? 1.1 : -1.1), z = lerp(29.5, 3.2, k); pathSpots.push([x, z, k * 2.6]); }
  const yardSpots = []; for (let i = 0; i < 70; i++) yardSpots.push([-4.6 + R() * 9.2, -3.8 + R() * 6.4, 2.6 + R() * 1.4]);
  const path = garden(ST.group, pathSpots, 6), yard = garden(ST.group, yardSpots, 7);
  const leoDaisy = garden(ST.group, [[5.2, 30.6, 0, ['daisy', '#fff']]], 8);
  const sorryF = garden(ST.group, [[-20, 1, 0, ['rose', '#e8413c']]], 9);

  const SC = cast(ST, ['me', 'bro', 'kim', 'leo', 'nb', 'nb2', 'kid', 'kid2']), HC = cast(home, ['me', 'bro']), PC = cast(park, ['me', 'leo']), RC = cast(room, ['me']);
  for (const a of [SC.leo]) { const c = prop(box(1.08, 1.5, 1.08, '#f4f4f4', 0.1)); c.position.set(0, -1.05, 0); a.armL.add(c); a.cast = c; }
  const spS = makeSparkles(ST.group, 4), puff = makePuff(ST.group), puffP = makePuff(park.group), heart = makeEmote(ST.group, '♥', '#ff3b6b'), dots = makeEmote(ST.group, '...', '#ffffff');
  const qm = [makeEmote(ST.group, '?', '#ffd23f'), makeEmote(ST.group, '?', '#ffd23f')];
  const water = prop(grp(at(box(1.2, 1, 0.8, '#2e9e59', 0.1), 0, 0, 0), at(box(0.2, 0.2, 1, '#2e9e59'), 0, 0.3, 0.8))); SC.kim.handR.add(water); water.position.set(0, -0.4, 0.5);
  const STATIC = () => { kim.at(99); broT.at(99); };
  const ALL = () => { STATIC(); path.at(99); yard.at(99); };
  const LD = [7, 30.6];   // Leo's doorstep (across the street)

  // ═══════════════ THE RULE ═══════════════
  shot({ line: 'In this town, every time you say sorry,', set: ST, sfx: [['whoosh', 'town', 0.5]], cam: { pos: [-30, 16, 30], look: [-16, 3, 2], fov: 50, blur: 0.04, to: { pos: [-26, 9, 20] }, ease: 'out' },
    act(lt, c) { STATIC(); SC.kid.reset().place(-21, 4, 0.8).pose('shy').idle(c.t).talk(c.t, 0.6).setFace('cute'); SC.kid2.reset().place(-18, 4.5, -0.8).idle(c.t).setFace('sad'); } });
  shot({ line: 'a flower grows in your front yard.', set: ST, sfx: [['pop', 'flower', 0.6], ['sparkle', 'flower', 0.4]], cam: { pos: [-17, 3.5, 9], look: [-20, 1.2, 1], fov: 50, blur: 0.25 },
    act(lt, c) { STATIC(); sorryF.at(lt - c.w('flower')); spS.at(lt - c.w('flower'), [-20, 0, 1], 0.6); SC.kid.reset().place(-24, 2.5, 0.6).idle(c.t).setFace(lt > c.w('flower') ? 'wow' : 'cute'); } });
  shot({ line: 'Real sorry, not fake sorry.', set: ST, sfx: [['pop', 'fake', 0.4]], cam: frame(-19.5, 4.2, { size: 'full', side: 8, dist: 1.1 }),
    act(lt, c) { STATIC(); sorryF.at(99); const fake = lt > c.w('fake'); SC.kid2.reset().place(-18, 4.5, -0.4).pose(fake ? 'shrug' : 'idle').idle(c.t).talk(c.t, 0.6).setFace(fake ? 'smug' : 'sad'); puff.at(lt - c.w('sorry', 1) - 0.2, [-17, 0, 2]); } });
  shot({ line: 'My neighbor Mrs. Kim has a whole garden.', set: ST, cam: frame(-14, 1.5, { size: 'wide', h: 1.04, side: 10, dist: 0.95 }),
    act(lt, c) { STATIC(); SC.kim.reset().place(-12.5, 1.4, -0.6).pose({ aR: [70, -10] }).idle(c.t).setFace('happy'); water.show(); } });
  shot({ line: 'My little brother has three tulips.', set: ST, sfx: [['pop', 'three', 0.4]], cam: frame(3.4, 2.4, { size: 'full', h: 0.78, side: -12, dist: 1.2 }),
    act(lt, c) { STATIC(); SC.bro.reset().place(2.4, 2.6, 0.3).pose('hips').idle(c.t).setFace('smug'); } });
  shot({ line: 'And our yard? Just dirt.', set: ST, sfx: [['sad', 'dirt', 0.5]], cam: { pos: [0, 9, 16], look: [0, 0.5, -1], fov: 52, blur: 0.06, push: 0.03 },
    act(lt, c) { STATIC(); } });
  shot({ line: 'Because I had never said sorry. Not once.', set: ST, cam: frame(0, 1, { size: 'medium', side: 8, push: 0.04 }),
    act(lt, c) { STATIC(); SC.me.reset().place(0, 1, 0).pose({ aL: [80, -60], aR: [80, -60] }).idle(c.t).setFace(lt < c.w('not') ? 'smug' : 'sus'); } });

  // ═══════════════ NEVER SORRY ═══════════════
  shot({ line: 'Not when I broke the window.', set: home, light: 'night', sfx: [['thud', 'broke', 0.8]], cam: frame(4, 0, { size: 'wide', side: -10, dist: 0.8 }),
    act(lt, c) { const b = lt > c.w('broke'); if (b) crack.show(); ballH.show().position.set(b ? 5 : 2, 0.6, b ? -2 : 1); HC.me.reset().place(1, 1.5, b ? 0.6 : -0.6).pose(b ? { aL: [0, 5], aR: [0, 5], head: [0, 30, 0] } : 'point').idle(c.t).setFace(b ? 'smug' : 'grin'); } });
  shot({ line: "Not when I ate my brother's birthday cake.", set: home, light: 'night', sfx: [['sad', 'cake', 0.5]], cam: frame(-1.5, 0.5, { size: 'wide', side: 8, dist: 0.75 }),
    act(lt, c) { cakeT.show(); HC.me.reset().place(-0.5, 0, -0.3).pose({ aR: [100, -10] }).idle(c.t).talk(c.t, 1).setFace('laugh'); HC.bro.reset().place(-4.5, 1.2, 0.6).idle(c.t).setFace('cry'); } });
  shot({ line: 'Not even when I pushed Leo off the swing.', set: park, light: 'night', sfx: [['whoosh', 'pushed', 0.5], ['thud', 'swing', 0.8]], cam: frame(0, 1, { size: 'wide', side: 16, dist: 0.95 }),
    act(lt, c) { const t0 = c.w('pushed'), f = remap(lt, t0, t0 + 0.7); const a = lt < t0 ? Math.sin(c.t * 2) * 0.35 : 0.35 + f * 0.6; sw.piv.rotation.x = -a; PC.me.reset().place(0, -4.6, 0).pose(lt > t0 && lt < t0 + 0.6 ? { aL: [90, 0], aR: [90, 0] } : 'idle').idle(c.t).setFace(lt > t0 ? 'laugh' : 'smug');
      if (lt < t0 + 0.25) { const sy = 7.6 - Math.cos(a) * 5.45, sz = -1 + Math.sin(a) * 5.45; PC.leo.reset().place(0, sz, 0, sy - 1.5).sit(1.5).setFace('happy'); } else { PC.leo.reset().place(0, lerp(4, 7, f), 0, Math.max(0, 3 - f * 3) * Math.sin(f * Math.PI)).pose({ aL: [150, 30], aR: [150, 30] }).setFace('scream'); PC.leo.root.rotation.x = f * 1.4; puffP.at(lt - t0 - 0.7, [0, 0, 7]); } } });
  shot({ line: 'People walked past our house and whispered.', set: ST, cam: frame(0, 6, { size: 'wide', side: 6, dist: 0.95 }),
    act(lt, c) { STATIC(); SC.nb.reset().place(-6 + lt * 2.4, 6.5, Math.PI / 2 - 0.4).walk(c.t).pose(lt > c.w('whispered') ? { aR: [120, -30] } : 'idle').setFace('sus'); SC.nb2.reset().place(-3.5 + lt * 2.4, 7.2, Math.PI / 2 - 0.4).walk(c.t + 0.5).setFace('sus'); } });
  shot({ line: 'The dirt house. The no sorry kid.', set: ST, cam: frame(1, 6.5, { size: 'wide', side: -10, dist: 0.7 }),
    act(lt, c) { STATIC(); SC.nb.reset().place(-1, 6.5, -0.8).pose('point').idle(c.t).talk(c.t).setFace('smirk'); SC.nb2.reset().place(2.5, 7.2, -0.8).pose({ aR: [120, -30] }).idle(c.t).setFace('laugh'); } });
  shot({ line: "I told myself I didn't care.", set: ST, cam: frame(0, -2.5, { size: 'full', side: 10, dist: 1.1 }),
    act(lt, c) { STATIC(); SC.me.reset().place(0, -2.6, 0).sit(0.6).pose({ aL: [60, -40], aR: [60, -40] }).idle(c.t).setFace('sus'); } });
  shot({ line: 'Sorry is for losers.', set: ST, cam: frame(0, -2.6, { size: 'close', y: -0.8, side: -8, push: 0.05 }),
    act(lt, c) { STATIC(); SC.me.reset().place(0, -2.6, 0).sit(0.6).idle(c.t).talk(c.t, 0.5).setFace('smug'); } });

  // ═══════════════ LEO ═══════════════
  shot({ line: "Then Leo's family moved into the house across the street.", set: ST, sfx: [['whoosh', 'moved', 0.5]], cam: { pos: [-6, 10, 2], look: [7, 3, 30], fov: 52, blur: 0.04, push: 0.02 },
    act(lt, c) { STATIC(); SC.leo.reset().place(7 - 3 + lt * 1.5, 28.5, Math.PI / 2 + 0.6).walk(c.t).pose({ aL: [60, 0] }).setFace('neutral'); SC.leo.cast.show(); } });
  shot({ line: 'And every night I watched him from my window.', set: room, light: 'night', cam: { pos: [4, 6, 8], look: [4, 6, -6], fov: 52, blur: 0.15 },
    act(lt, c) { RC.me.reset().place(4, -3.8, Math.PI).idle(c.t).pose({ aL: [100, 10], aR: [100, 10] }).setFace('sus'); } });
  shot({ line: 'Sitting alone. With a cast on his arm.', set: ST, cam: { pos: [3, 4, 22], look: [7, 2.5, 31], fov: 50, blur: 0.12, push: 0.04 },
    act(lt, c) { STATIC(); SC.leo.reset().place(LD[0], LD[1] + 0.6, Math.PI).sit(0.6).pose({ aL: lt > c.w('cast') ? [70, 0] : [40, 0], head: [16, 0, 0] }).idle(c.t, 0.3).setFace('sad'); SC.leo.cast.show(); } });
  shot({ line: 'From the swing.', set: ST, sfx: [['sad', 'swing', 0.4]], cam: frame(0, -2.6, { size: 'face', y: -0.8, side: 6, push: 0.06 }),
    act(lt, c) { STATIC(); SC.me.reset().place(0, -2.6, 0).sit(0.6).idle(c.t, 0.2).setFace('worried'); } });
  shot({ line: 'My chest felt heavy.', set: ST, cam: frame(0, -2.6, { size: 'medium', y: -0.6, side: -10 }),
    act(lt, c) { STATIC(); SC.me.reset().place(0, -2.6, 0).sit(0.6).pose({ aR: [70, -40], head: [18, 0, 0] }).idle(c.t, 0.3).setFace('sad'); } });

  // ═══════════════ SORRY ═══════════════
  shot({ line: 'So at midnight, I walked across the street and knocked.', set: ST, sfx: [['thud', 'knocked', 0.5], ['thud', 'knocked', 0.7]], cam: { pos: [-14, 8, 14], look: [4, 2, 24], fov: 52, blur: 0.04 },
    act(lt, c) { STATIC(); const k = E.inOut(remap(lt, 0, c.w('knocked') - 0.2)); SC.me.reset().place(lerp(0, LD[0] - 0.6, k), lerp(4, LD[1] - 2.4, k), 0.1); if (k < 1) SC.me.walk(c.t); else SC.me.pose({ aR: [100, 0] }); SC.me.idle(c.t).setFace('serious'); } });
  shot({ line: 'He opened the door.', set: ST, sfx: [['pop', 'opened', 0.4]], cam: frame(LD[0], LD[1] - 2.4, { size: 'wide', facing: Math.PI, side: 20, dist: 0.65 }),
    act(lt, c) { STATIC(); SC.leo.reset().place(LD[0], LD[1] + 0.4, Math.PI).idle(c.t).setFace('neutral'); SC.leo.cast.show(); SC.me.reset().place(LD[0] - 0.6, LD[1] - 2.4, 0.1).idle(c.t).setFace('worried'); } });
  shot({ line: "I said, Leo. I'm sorry.", set: ST, sfx: [['sparkle', "sorry", 0.4]], cam: frame(LD[0] - 0.6, LD[1] - 2.4, { size: 'close', facing: Math.PI, side: 160, push: 0.05 }),
    act(lt, c) { STATIC(); SC.me.reset().place(LD[0] - 0.6, LD[1] - 2.4, 0).idle(c.t).talk(c.t, 0.6).setFace('worried'); } });
  shot({ line: "I'm really, really sorry.", set: ST, cam: frame(LD[0] - 0.6, LD[1] - 2.4, { size: 'face', facing: Math.PI, side: 170, push: 0.06 }),
    act(lt, c) { STATIC(); SC.me.reset().place(LD[0] - 0.6, LD[1] - 2.4, 0).idle(c.t).talk(c.t, 0.6).setFace('cry'); } });
  shot({ line: "He didn't say anything.", set: ST, cam: frame(LD[0], LD[1] + 0.4, { size: 'close', facing: Math.PI, side: 10, push: 0.03 }),
    act(lt, c) { STATIC(); SC.leo.reset().place(LD[0], LD[1] + 0.4, Math.PI).idle(c.t, 0.2).setFace('blank'); SC.leo.cast.show(); dots.at(lt - 0.2, SC.leo, 9); } });
  shot({ line: 'Then something tickled my feet.', set: ST, sfx: [['pop', 'tickled', 0.5]], cam: { pos: [LD[0] + 2.5, 1.4, LD[1] - 5.5], look: [LD[0] - 0.6, 0.6, LD[1] - 2.4], fov: 48, blur: 0.4 },
    act(lt, c) { STATIC(); SC.me.reset().place(LD[0] - 0.6, LD[1] - 2.4, 0.1).idle(c.t).setFace('shock'); path.at(lt - c.w('tickled') + 0.05, 0); } });
  shot({ line: 'A tiny flower popped out of the sidewalk.', set: ST, sfx: [['pop', 'popped', 0.6]], cam: { pos: [LD[0] + 2, 2.4, LD[1] - 6.5], look: [LD[0] - 0.6, 1.0, LD[1] - 2.4], fov: 50, blur: 0.3 },
    act(lt, c) { STATIC(); SC.me.reset().place(LD[0] - 0.6, LD[1] - 2.4, 0.1).pose({ head: [24, 0, 0] }).idle(c.t, 0.3).setFace('wow'); path.at(99 * 0 + Math.min(lt + 0.4, 0.45)); } });
  shot({ line: 'Then another.', set: ST, sfx: [['pop', 'another', 0.6]], cam: { pos: [LD[0] + 2, 2.4, LD[1] - 6.5], look: [LD[0] - 0.6, 1.0, LD[1] - 3.4], fov: 50, blur: 0.3 },
    act(lt, c) { STATIC(); SC.me.reset().place(LD[0] - 0.6, LD[1] - 2.4, 0.1).pose({ head: [24, 0, 0] }).idle(c.t, 0.3).setFace('wow'); path.at(Math.min(0.45 + Math.max(0, lt - c.w('another')), 0.6)); } });
  shot({ line: 'Then a whole path of them, all the way back to my house.', set: ST, sfx: [['sparkle', 'path', 0.5], ['whoosh', 'all', 0.5]], cam: { pos: [26, 30, 34], look: [3, 0, 14], fov: 52, blur: 0.02, push: 0.02 },
    act(lt, c) { STATIC(); path.at(lerp(0.6, 3.0, remap(lt, c.w('path') - 0.3, c.w('house') + 0.2)) ); SC.me.reset().place(LD[0] - 0.6, LD[1] - 2.4, Math.PI).idle(c.t).setFace('wow'); } });
  shot({ line: 'Every sorry I never said came out at once.', set: ST, sfx: [['sparkle', 'once', 0.7], ['rise', 'came', 0.5]], cam: { pos: [0, 10, 18], look: [0, 1, -1], fov: 54, blur: 0.04, push: 0.02 },
    act(lt, c) { STATIC(); path.at(99); yard.at(lerp(2.6, 4.2, remap(lt, c.w('came') - 0.2, c.w('once') + 0.4))); spS.at(lt - c.w('once'), [0, 0, -0.5], 3); } });
  shot({ line: 'Roses. Daisies. Sunflowers taller than me.', set: ST, sfx: [['pop', 'roses', 0.4], ['pop', 'daisies', 0.4], ['pop', 'sunflowers', 0.5]], cam: { pos: [-3, 3, 7], look: [0, 3, -2], fov: 54, blur: 0.08, push: 0.03 },
    act(lt, c) { ALL(); SC.me.reset().place(3, 2.4, -0.4).pose({ head: [-22, 0, 0] }).idle(c.t).setFace('wow'); } });
  shot({ line: 'By morning, our yard was the biggest garden in town.', set: ST, light: 'dawn', sfx: [['sparkle', 'biggest', 0.5]], cam: { pos: [18, 26, 36], look: [0, 0, 4], fov: 52, blur: 0.02, to: { pos: [8, 18, 28] }, ease: 'out' },
    act(lt, c) { ALL(); for (const [a, x] of [[SC.nb, -6], [SC.nb2, 6], [SC.kid, -9], [SC.kid2, 9]]) a.reset().place(x, 7, x > 0 ? -0.6 : 0.6).idle(c.t).setFace('wow'); } });

  // ═══════════════ LEO'S DAISY ═══════════════
  shot({ line: 'Leo laughed and said, took you long enough.', set: ST, light: 'dawn', cam: frame(2, 5, { size: 'wide', side: 10, dist: 0.7 }),
    act(lt, c) { ALL(); SC.leo.reset().place(4, 5.4, -0.5).idle(c.t).talk(c.t).setFace('laugh'); SC.leo.cast.show(); SC.me.reset().place(0, 5, 0.5).idle(c.t).setFace('grin'); } });
  shot({ line: 'Then he looked at his own empty yard,', set: ST, light: 'dawn', cam: { pos: [2, 5, 20], look: [7, 1.5, 31], fov: 50, blur: 0.06, push: 0.03 },
    act(lt, c) { ALL(); SC.leo.reset().place(6.5, 27.8, Math.PI).idle(c.t).pose({ head: [20, 0, 0] }).setFace('sad'); SC.leo.cast.show(); } });
  shot({ line: 'and whispered, sorry for calling you the dirt kid.', set: ST, light: 'dawn', cam: frame(6.5, 27.8, { size: 'close', facing: Math.PI, side: 10, push: 0.04 }),
    act(lt, c) { ALL(); SC.leo.reset().place(6.5, 27.8, Math.PI - 0.3).idle(c.t).talk(c.t, 0.6).setFace('cute'); SC.leo.cast.show(); } });
  { const d = shot({ line: 'And one tiny daisy grew right by his door.', set: ST, light: 'dawn', sfx: [['pop', 'daisy', 0.6], ['sparkle', 'grew', 0.5]], cam: { pos: [3, 3.2, 25], look: [5.6, 1.2, 30.5], fov: 48, blur: 0.25, push: 0.04 },
    act(lt, c) { ALL(); leoDaisy.at(lt - c.w('daisy')); spS.at(lt - c.w('grew'), [5.2, 0, 30.6], 0.6); SC.leo.reset().place(8.6, 29.6, Math.PI - 0.3).idle(c.t).setFace(lt > c.w('grew') ? 'grin' : 'cute'); SC.leo.cast.show(); heart.at(lt - c.w('door'), SC.leo, 2); } }); }
});
