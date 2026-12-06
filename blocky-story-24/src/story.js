// story.js: snow only falls on people who forgive. Two brothers holding a grudge stand dry on their porch while the whole
// town plays in the snow, until a hidden gift and two words bring the snow down on them too.
import { start, shot as kitShot, frame, WORDS, cap, LIGHTS } from './core.js';
import { makeAvatar } from './avatar.js';
import { SETS, TEX, floor, tree, table, chair, bench, building, door, trashCan, lampPost } from './sets.js';
import { nightSky } from './night.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, grp, at, mat, glow, sign, rng, canvasTex, PRE } from './util.js';
import * as THREE from 'three';

const LOOK = {
  me: { seed: 291, skin: 'light', hair: 'short', hairColor: '#2b1b14', top: 'vest', topColor: '#e8413c', sleeves: 'long', bottom: 'jeans', bottomColor: '#3f5f9a' },
  leo: { seed: 292, skin: 'light', hair: 'messy', hairColor: '#2b1b14', top: 'hoodie', topColor: '#2e9e59', bottom: 'jeans', bottomColor: '#2b3a6b', height: 0.92 },
  mom: { seed: 293, skin: 'light', hair: 'bob', hairColor: '#6b3a1f', top: 'sweater', topColor: '#7b3fc4', sleeves: 'long', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.12 },
  gramps: { seed: 294, skin: 'fair', hair: 'bald', top: 'vest', topColor: '#2f5f9a', sleeves: 'long', bottom: 'slacks', bottomColor: '#5a5f6a', glasses: true, height: 1.08 },
  k1: { seed: 295, skin: 'brown', hair: 'buns', hairColor: '#17110f', top: 'vest', topColor: '#ff6fae', sleeves: 'long', bottom: 'jeans', bottomColor: '#2b3a6b' },
  k2: { seed: 296, skin: 'tan', hair: 'spiky', hairColor: '#17110f', top: 'hoodie', topColor: '#2f7de1', bottom: 'joggers', bottomColor: '#2b2f38' },
  k3: { seed: 297, skin: 'fair', hair: 'ponytail', hairColor: '#e8b04a', top: 'vest', topColor: '#f2b01e', sleeves: 'long', bottom: 'jeans', bottomColor: '#3f5f9a', height: 0.95 },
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

// ───────── the winter street: everything white except our house (x = 0), which nobody has forgiven ─────────
function winterStreet() {
  const winMat = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd98a').multiplyScalar(1.4), toneMapped: false });
  const g = grp(nightSky(), at(floor(300, 160, TEX.concrete('#eef3f8'), 8), 0, -0.03, -20), at(floor(300, 8, TEX.concrete('#dfe6ee'), 5), 0, 0.02, 7), at(floor(300, 14, TEX.road(), 6), 0, 0.01, 18));
  for (let i = -14; i <= 14; i++) g.add(at(box(4, 0.04, 0.6, '#ffe45c'), i * 9, 0.04, 18));
  const COLS = ['#f2c7d0', '#bfe3ff', '#fff0b8', '#d6f2c4', '#e4d0ff', '#ffd9c2'];
  const house = (c, roofCol) => { const h = grp(at(box(10, 7, 8, c, 0.1), 0, 3.5, 0)); const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 6.6, 3.6, 4, 1), mat(roofCol)); roof.rotation.y = Math.PI / 4; roof.scale.set(1.08, 1, 0.86); roof.position.y = 8.8; h.add(roof); h.add(at(box(2.4, 4.6, 0.3, '#5a3524'), 0, 2.3, 4.05)); for (const x of [-3.2, 3.2]) { const w = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.0, 0.2), winMat); w.position.set(x, 4.0, 4.05); h.add(w, at(box(2.5, 0.2, 0.3, '#f4f4f4'), x, 2.95, 4.1)); } h.roof = roof; return h; };
  let ours;
  for (let i = -6; i <= 6; i++) { const h = house(COLS[(i + 12) % 6], i === 0 ? '#b84a5a' : '#f4f8fc'); g.add(at(h, i * 14, 0, -2)); if (i === 0) ours = h; if (i % 2) g.add(at(lightRow(9, 0), i * 14, 7.4, 2.2)); }
  for (let i = -7; i <= 7; i++) g.add(at(house(COLS[(i + 13) % 6], '#f4f8fc'), i * 14 + 7, 0, 36, Math.PI));
  for (let i = -5; i <= 5; i++) { const t = tree(9, '#2f6a3a'); g.add(at(t, i * 14 + 7, 0, -6)); t.add(at(box(4, 1, 4, '#f4f8fc', 0.4), 0, 8.6, 0)); }
  // our porch and the dry patch
  g.add(at(box(9, 0.5, 2.6, '#8a5a34'), 0, 0.25, 3.3));
  const dry = at(box(12, 0.06, 9.4, '#5a8a4a'), 0, 0.05, 6.4); g.add(dry);
  const ourSnowRoof = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 6.7, 3.7, 4, 1), mat('#f4f8fc')); ourSnowRoof.rotation.y = Math.PI / 4; ourSnowRoof.scale.set(1.08, 1, 0.86); ourSnowRoof.position.y = 8.82; ours.add(ourSnowRoof); prop(ourSnowRoof);
  return { group: g, light: 'night', dry, ourSnowRoof, winter(k) { dry.visible = k < 0.5; if (k >= 0.5) ourSnowRoof.show(); } , reset() { dry.visible = true; } };
}
// snowfall: flakes everywhere except inside the exclusion circles
function snowfall(parent, n = 700) {
  const m = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), geo = new THREE.BoxGeometry(0.16, 0.16, 0.16), r = rng(91), g = grp(), flakes = [];
  for (let i = 0; i < n; i++) { const f = new THREE.Mesh(geo, m); f.userData = { x: r(), z: r(), ph: r(), sp: 0.6 + r() * 0.5 }; g.add(f); flakes.push(f); }
  parent.add(g); prop(g);
  // at(t, box [x0, x1, z0, z1, top], excl [[x, z, r]])
  g.at = (t, b = [-40, 40, -12, 32, 24], excl = []) => { g.show(); for (const f of flakes) { const u = f.userData, x = b[0] + u.x * (b[1] - b[0]) + Math.sin(t * 1.3 + u.ph * 9) * 0.6, z = b[2] + u.z * (b[3] - b[2]); f.visible = !excl.some(([ex, ez, er]) => Math.hypot(x - ex, z - ez) < er); if (!f.visible) continue; f.position.set(x, b[4] - ((t * 0.12 * u.sp + u.ph) % 1) * b[4], z); } };
  return g;
}
function snowman() { const g = grp(); [[1.6, 1.4], [1.15, 3.6], [0.8, 5.2]].forEach(([r, y]) => { const s = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat('#f4f8fc')); s.position.y = y; g.add(s); }); const n = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.8, 8), mat('#e8632b')); n.rotation.x = Math.PI / 2; n.position.set(0, 5.2, 1.1); g.add(n, at(box(0.15, 0.15, 0.1, '#17181c'), -0.3, 5.45, 0.74), at(box(0.15, 0.15, 0.1, '#17181c'), 0.3, 5.45, 0.74), at(box(1.2, 0.15, 1.2, '#17181c'), 0, 5.95, 0), at(box(0.8, 0.8, 0.8, '#17181c'), 0, 6.4, 0)); return g; }
function xmasTree() { const g = grp(at(box(0.6, 1.2, 0.6, '#5a3524'), 0, 0.6, 0)); [[2.6, 2.4, 1.6], [2.0, 2.2, 3.4], [1.3, 2, 5]].forEach(([r, h, y]) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 12), mat('#2e7a3a')); c.position.y = y; g.add(c); }); const cols = ['#ff6fae', '#ffd23f', '#7fd0ff', '#e8413c']; for (let i = 0; i < 18; i++) { const a = i * 1.1, y = 1.6 + (i / 18) * 4.2, r = 2.3 - (i / 18) * 1.7; g.add(at(box(0.22, 0.22, 0.22, glow(cols[i % 4], 1.8)), Math.cos(a) * r, y, Math.sin(a) * r)); } g.add(at(box(0.6, 0.6, 0.15, glow('#ffd23f', 2)), 0, 6.4, 0)); return g; }
function gift() { return grp(at(box(1.8, 1.2, 1.4, '#e8413c', 0.08), 0, 0.6, 0), at(box(0.25, 1.24, 1.44, '#ffd23f'), 0, 0.6, 0), at(box(1.84, 1.24, 0.25, '#ffd23f'), 0, 0.6, 0)); }
function consoleBox(broken) { const g = grp(at(box(2.2, 0.5, 1.6, '#17181c', 0.1), 0, 0.25, 0), at(box(0.5, 0.06, 0.5, glow('#7fd0ff', 1.4)), 0.6, 0.52, 0.4)); if (broken) g.add(at(box(0.06, 0.08, 1.6, '#e8e8e8'), -0.3, 0.52, 0, 0.5)); return g; }

start(() => {
  const ST = winterStreet(), home = SETS.livingRoom();
  const flakes = snowfall(ST.group);
  home.group.add(at(xmasTree(), 12, 0, -2.5));
  const giftB = prop(gift()); home.group.add(at(giftB, 10, 0, 0));
  const newCon = prop(consoleBox(false)); home.group.add(newCon);
  const oldCon = prop(consoleBox(true)); home.group.add(oldCon);
  const note = prop(sign(["I'M SORRY.", "I WAS TOO SCARED", 'TO SAY IT.'], 4.6, 2.6, { bg: '#fff8e8', fg: '#2b2f38' })); home.group.add(note);
  home.group.add(at(table(7, 3.4, '#b9783f', 2.7), -1, 0, 2.2));
  const SC = cast(ST, ['me', 'leo', 'mom', 'gramps', 'k1', 'k2', 'k3']), HC = cast(home, ['me', 'leo', 'mom']);
  const snowmen = [snowman(), snowman()]; ST.group.add(at(snowmen[0], -12, 0, 6.5, 0.4), at(snowmen[1], 16, 0, 7, -0.3));
  const balls = [0, 1, 2].map(() => { const b = prop(new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), mat('#ffffff'))); ST.group.add(b); return b; });
  const spS = makeSparkles(ST.group, 4), spH = makeSparkles(home.group, 5), heart = makeEmote(ST.group, '♥', '#ff3b6b'), puffS = makePuff(ST.group);
  const ANG = { aL: [80, -60], aR: [80, -60] };
  const PORCH = (c, fme = 'mad', fleo = 'mad', o = {}) => { SC.me.reset().place(-2, 3.4, o.rme || 0.2, 0.5).pose(o.pme || ANG).idle(c.t).setFace(fme); SC.leo.reset().place(2, 3.4, o.rleo || -0.2, 0.5).pose(o.pleo || ANG).idle(c.t).setFace(fleo); };
  const SNOW = (t, excl = [[0, 4.5, 6.5]]) => flakes.at(t, [-40, 40, -12, 32, 24], excl);
  const throwBall = (b, lt, t0, from, to, dur = 0.7) => { const f = clamp((lt - t0) / dur); if (lt < t0) return; b.show().position.set(lerp(from[0], to[0], f), lerp(from[1], to[1], f) + Math.sin(f * Math.PI) * 2.5, lerp(from[2], to[2], f)); };

  // ═══════════════ THE RULE ═══════════════
  shot({ line: 'In this town, snow only falls on people who forgive.', set: ST, sfx: [['whoosh', 'town', 0.5]], cam: { pos: [-26, 12, 30], look: [-10, 3, 6], fov: 52, blur: 0.03, to: { pos: [-18, 7, 22] }, ease: 'out' },
    act(lt, c) { SNOW(c.t); SC.k1.reset().place(-14, 8, 0.4).pose({ head: [-25, 0, 0], aL: [150, 30], aR: [150, 30] }).idle(c.t).setFace('laugh'); SC.gramps.reset().place(-8, 7, -0.3).idle(c.t).setFace('happy'); } });
  shot({ line: 'If you hold a grudge, you stay dry.', set: ST, cam: frame(-20, 7, { size: 'full', side: 10 }),
    act(lt, c) { SNOW(c.t, [[-20, 7, 2.6]]); SC.k2.reset().place(-20, 7, 0).pose(ANG).idle(c.t).setFace('mad'); } });
  shot({ line: 'And kind of cold inside.', set: ST, sfx: [['sad', 'cold', 0.5]], cam: frame(-20, 7, { size: 'close', side: -8, push: 0.05 }),
    act(lt, c) { SNOW(c.t, [[-20, 7, 2.6]]); SC.k2.reset().place(-20, 7, 0).idle(c.t).setFace('sad'); } });
  shot({ line: 'Every winter, the whole town turns white.', set: ST, sfx: [['sparkle', 'white', 0.5]], cam: { pos: [30, 34, 50], look: [0, 0, 6], fov: 50, blur: 0.02, push: 0.02 },
    act(lt, c) { SNOW(c.t); } });
  shot({ line: 'Except one house. Mine.', set: ST, sfx: [['pop', 'mine', 0.5]], cam: { pos: [10, 12, 26], look: [0, 3, 2], fov: 52, blur: 0.04, push: 0.03 },
    act(lt, c) { SNOW(c.t); } });
  shot({ line: 'Because of me, and my little brother Leo.', set: ST, cam: frame(0, 3.4, { size: 'wide', y: 0.5, side: 8, dist: 0.7 }),
    act(lt, c) { SNOW(c.t); PORCH(c, 'sus', 'sus', { rme: 0.6, rleo: -0.6 }); } });

  // ═══════════════ THE GRUDGE ═══════════════
  shot({ line: 'Six months ago, he broke my favorite game console.', set: home, light: 'night', sfx: [['thud', 'broke', 0.7]], cam: frame(1, 3, { size: 'wide', side: -8, dist: 0.7 }),
    act(lt, c) { const b = lt > c.w('broke'); oldCon.show().position.set(1, b ? 0 : 1.5, 4.5); HC.leo.reset().place(1, 3, 0).pose(b ? { aL: [60, 20], aR: [60, 20] } : { aL: [70, -10], aR: [70, -10] }).idle(c.t).setFace(b ? 'shock' : 'grin'); HC.me.reset().place(-3.5, 3.4, 0.7).idle(c.t).setFace(b ? 'angry' : 'neutral'); } });
  shot({ line: "I said I'd never forgive him.", set: home, light: 'night', cam: frame(-3.5, 3.4, { size: 'close', side: 10 }),
    act(lt, c) { HC.me.reset().place(-3.5, 3.4, 0.4).pose('point').idle(c.t).talk(c.t).setFace('angry'); } });
  shot({ line: "He said he'd never say sorry.", set: home, light: 'night', cam: frame(1, 3, { size: 'close', h: 0.92, side: -10 }),
    act(lt, c) { HC.leo.reset().place(1, 3, -0.4).pose(ANG).idle(c.t).talk(c.t).setFace('mad'); } });
  shot({ line: 'So we stopped talking.', set: home, light: 'night', cam: frame(-1, 3, { size: 'wide', side: 6, dist: 0.7 }),
    act(lt, c) { HC.me.reset().place(-3.5, 3.4, -Math.PI / 2).pose(ANG).idle(c.t).setFace('mad'); HC.leo.reset().place(1.5, 3.2, Math.PI / 2).pose(ANG).idle(c.t).setFace('mad'); } });
  shot({ line: 'We ate dinner in silence.', set: home, light: 'night', cam: frame(-1, 2.2, { size: 'wide', side: -8, dist: 0.72 }),
    act(lt, c) { HC.me.reset().place(-4.5, 2.2, Math.PI / 2).sit(1.5).idle(c.t, 0.2).setFace('mad'); HC.leo.reset().place(2.5, 2.2, -Math.PI / 2).sit(1.5).idle(c.t, 0.2).setFace('mad'); HC.mom.reset().place(-1, -0.4, 0).sit(1.5).idle(c.t, 0.2).setFace('worried'); } });
  shot({ line: 'We passed notes through Mom.', set: home, light: 'night', sfx: [['pop', 'notes', 0.4]], cam: frame(-1, 2.2, { size: 'wide', side: 10, dist: 0.72 }),
    act(lt, c) { HC.me.reset().place(-4.5, 2.2, Math.PI / 2).sit(1.5).pose({ aR: [80, 0] }).idle(c.t, 0.2).setFace('sus'); HC.leo.reset().place(2.5, 2.2, -Math.PI / 2).sit(1.5).idle(c.t, 0.2).setFace('sus'); HC.mom.reset().place(-1, -0.4, 0).sit(1.5).pose({ aL: [80, 20], aR: [80, 20] }).idle(c.t, 0.2).setFace('sleepy'); } });

  // ═══════════════ CHRISTMAS EVE ═══════════════
  shot({ line: 'Mom started charging us a dollar per note.', set: home, light: 'night', sfx: [['ding', 'dollar', 0.5]], cam: frame(-1, -0.4, { size: 'close', h: 1.12, y: 0.3, side: 8 }),
    act(lt, c) { HC.mom.reset().place(-1, -0.4, 0).sit(1.5).pose({ aR: [100, -10] }).idle(c.t).talk(c.t).setFace('smug'); } });
  shot({ line: 'On Christmas Eve, the whole street had a giant snowball fight.', set: ST, sfx: [['whoosh', 'snowball', 0.5], ['thud', 'fight', 0.5]], cam: frame(-6, 8, { size: 'wide', side: 8, dist: 1.1 }),
    act(lt, c) { SNOW(c.t); SC.k1.reset().place(-11, 8, Math.PI / 2 - 0.3).pose(Math.floor(c.t * 2) % 2 ? { aR: [160, 20] } : { aR: [60, 20] }).idle(c.t).setFace('laugh'); SC.k2.reset().place(-2, 9, -Math.PI / 2 + 0.3).pose('cheer').idle(c.t).setFace('laugh'); SC.k3.reset().place(-6, 6.5, 0.2).pose({ aL: [150, 30], aR: [60, 20] }).idle(c.t).setFace('grin'); throwBall(balls[0], (lt % 1.2), 0, [-10.5, 4.5, 8], [-2.5, 4, 9], 0.8); throwBall(balls[1], ((lt + 0.6) % 1.2), 0, [-2.5, 4.5, 9], [-10.5, 4, 8], 0.8); } });
  shot({ line: 'Kids built snowmen.', set: ST, cam: frame(-12, 7.5, { size: 'wide', side: -10, dist: 0.75 }),
    act(lt, c) { SNOW(c.t); SC.k3.reset().place(-9.5, 7.5, -0.6).pose({ aL: [90, 0], aR: [90, 0] }).idle(c.t).setFace('happy'); } });
  shot({ line: 'Grandpa made snow angels.', set: ST, cam: { pos: [6, 10, 14], look: [8, 0, 8], fov: 50, blur: 0.06 },
    act(lt, c) { SNOW(c.t); SC.gramps.reset().place(8, 10.5, 0, 0.4).setFace('laugh'); SC.gramps.root.rotation.x = -Math.PI / 2; const w = Math.sin(c.t * 5) * 35; SC.gramps.pose({ aL: [0, 60 + w], aR: [0, 60 + w], lL: 0, lR: 0 }); SC.gramps.legL.rotation.z = -0.3 - Math.sin(c.t * 5) * 0.2; SC.gramps.legR.rotation.z = 0.3 + Math.sin(c.t * 5) * 0.2; } });
  shot({ line: "And Leo and I stood on our porch, completely dry, pretending we didn't care.", set: ST, cam: frame(0, 3.4, { size: 'wide', y: 0.5, side: -6, dist: 0.85 }),
    act(lt, c) { SNOW(c.t); PORCH(c, lt > c.w('pretending') ? 'smug' : 'sad', lt > c.w('pretending') ? 'smug' : 'sad'); } });

  // ═══════════════ THE GIFT ═══════════════
  shot({ line: 'Then I went inside, and I saw something under the tree.', set: home, light: 'night', cam: frame(10, 1.5, { size: 'wide', side: -10, dist: 0.72 }),
    act(lt, c) { giftB.show(); HC.me.reset().place(lerp(4, 7.5, remap(lt, 0, c.w('saw'))), 2.5, Math.PI / 2 - 0.3).walk(c.t, lt < c.w('saw') ? 1 : 0).setFace(lt > c.w('something') ? 'wow' : 'neutral'); } });
  shot({ line: 'A brand new console.', set: home, light: 'night', sfx: [['sparkle', 'console', 0.6]], cam: { pos: [8.5, 3.5, 4.5], look: [10, 1, 0.8], fov: 48, blur: 0.3 },
    act(lt, c) { newCon.show().position.set(10, 0, 1.2); spH.at(lt - c.w('console'), [10, 0, 1.2], 0.6); } });
  shot({ line: 'Leo had saved his allowance all year.', set: home, light: 'night', cam: frame(7.5, 2.5, { size: 'close', side: -12 }),
    act(lt, c) { newCon.show().position.set(10, 0, 1.2); HC.me.reset().place(7.5, 2.5, 0.6).idle(c.t).setFace('shock'); } });
  shot({ line: "There was a note. It said, I'm sorry. I was too scared to say it.", set: home, light: 'night', cam: { pos: [10, 4, 13], look: [10, 3.4, 2.6], fov: 50, blur: 0.4 },
    act(lt, c) { note.show().position.set(10, 3.4, 2.6); } });
  shot({ line: 'I read it twice.', set: home, light: 'night', cam: frame(7.5, 2.5, { size: 'face', side: 8, push: 0.06 }),
    act(lt, c) { HC.me.reset().place(7.5, 2.5, 0.3).idle(c.t).setFace('cry'); } });

  // ═══════════════ FORGIVE ═══════════════
  shot({ line: 'Then three times.', set: home, light: 'night', cam: { pos: [10, 4, 13], look: [10, 3.4, 2.6], fov: 46, blur: 0.4, push: 0.04 },
    act(lt, c) { note.show().position.set(10, 3.4, 2.6); } });
  shot({ line: 'Then I walked outside, and I said, Leo, I forgive you.', set: ST, sfx: [['sparkle', 'forgive', 0.4]], cam: frame(0, 4.2, { size: 'wide', side: 8, dist: 0.7 }),
    act(lt, c) { SNOW(c.t); const k = remap(lt, 0, c.w('said')); SC.me.reset().place(lerp(-2, -0.8, k), lerp(1.5, 5, k), 0.4).walk(c.t, k < 1 ? 1 : 0).idle(c.t).talk(c.t, lt > c.w('said') ? 0.6 : 0).setFace(lt > c.w('forgive') ? 'happy' : 'worried'); SC.leo.reset().place(2, 3.4, -0.6, 0.5).pose(ANG).idle(c.t).setFace(lt > c.w('forgive') ? 'shock' : 'sad'); } });
  shot({ line: 'A single snowflake landed on my nose.', set: ST, sfx: [['ding', 'nose', 0.6]], cam: frame(-0.8, 5, { size: 'face', side: 6, push: 0.04 }),
    act(lt, c) { const f = clamp(lt / (c.w('nose') + 0.05)); SC.me.reset().place(-0.8, 5, 0).pose({ head: [-10, 0, 0] }).idle(c.t, 0.3).setFace(lt > c.w('nose') ? 'wow' : 'happy'); flakes.show(); flakes.children.forEach((fl, i) => { fl.visible = i === 0; }); flakes.children[0].position.set(-0.8, lerp(9, 4.85, f), 5.75); } });
  shot({ line: 'Then another.', set: ST, cam: frame(-0.8, 5, { size: 'close', side: -8 }),
    act(lt, c) { SNOW(c.t * 0.5, [[0, 4.5, 6.5]]); flakes.children.forEach((fl, i) => { if (i < 12) { fl.visible = true; const u = fl.userData; fl.position.set(-0.8 + (u.x - 0.5) * 3, 9 - ((c.t * 0.3 + u.ph) % 1) * 9, 5 + (u.z - 0.5) * 3); } }); SC.me.reset().place(-0.8, 5, 0).pose({ head: [-14, 0, 0] }).idle(c.t).setFace('laugh'); } });
  shot({ line: "Then it was snowing so hard, I couldn't see my feet.", set: ST, sfx: [['whoosh', 'hard', 0.6]], cam: { pos: [4, 9, 18], look: [0, 3, 3], fov: 54, blur: 0.05 },
    act(lt, c) { SNOW(c.t, lt < c.w('snowing') ? [[2, 3.4, 2]] : [[2, 3.4, 2]]); ST.winter(1); SC.me.reset().place(-0.8, 5, 0.2).pose('cheer').idle(c.t).setFace('laugh'); SC.leo.reset().place(2, 3.4, -0.6, 0.5).pose(ANG).idle(c.t).setFace('wow'); } });
  shot({ line: 'Leo looked up at me and said, I forgive you too.', set: ST, cam: frame(2, 3.4, { size: 'close', y: 0.5, h: 0.92, side: -14 }),
    act(lt, c) { SNOW(c.t, [[2, 3.4, 2]]); ST.winter(1); SC.leo.reset().place(2, 3.4, -0.6, 0.5).pose({ head: [-12, 0, 0] }).idle(c.t).talk(c.t, 0.6).setFace('cute'); } });
  shot({ line: 'For being so stubborn.', set: ST, cam: frame(2, 3.4, { size: 'close', y: 0.5, h: 0.92, side: 10 }),
    act(lt, c) { SNOW(c.t, [[2, 3.4, 2]]); ST.winter(1); SC.leo.reset().place(2, 3.4, -0.4, 0.5).pose('shrug').idle(c.t).talk(c.t, 0.6).setFace('smug'); } });
  shot({ line: 'And the snow fell on him too.', set: ST, sfx: [['sparkle', 'snow', 0.5]], cam: frame(0.6, 4.2, { size: 'wide', side: 8, dist: 0.7 }),
    act(lt, c) { SNOW(c.t, lt < c.w('snow') ? [[2, 3.4, 2]] : []); ST.winter(1); SC.leo.reset().place(2, 3.4, -0.4, 0.5).pose(lt > c.w('fell') ? 'cheer' : 'idle').idle(c.t).setFace(lt > c.w('fell') ? 'laugh' : 'wow'); SC.me.reset().place(-0.8, 5, 0.4).pose('cheer').idle(c.t).setFace('laugh'); spS.at(lt - c.w('snow'), [2, 0.5, 3.4], 0.9); } });
  shot({ line: 'Then I threw a snowball right at his face.', set: ST, sfx: [['whoosh', 'threw', 0.4], ['thud', 'face', 0.6]], cam: frame(0.6, 4.2, { size: 'wide', side: -10, dist: 0.7 }),
    act(lt, c) { SNOW(c.t, []); ST.winter(1); SC.me.reset().place(-0.8, 5, 0.4).pose(lt > c.w('threw') ? { aR: [160, 10] } : { aR: [40, 10] }).idle(c.t).setFace('smug'); throwBall(balls[2], lt, c.w('threw'), [-0.2, 4.5, 5.2], [2, 5.4, 3.6], c.w('face') - c.w('threw')); if (lt > c.w('face')) { balls[2].visible = false; puffS.at(lt - c.w('face'), [2, 4.6, 3.8]); } SC.leo.reset().place(2, 3.4, -0.4, 0.5).idle(c.t).setFace(lt > c.w('face') ? 'shock' : 'grin'); } });
  { const d = shot({ line: 'Best Christmas ever.', set: ST, sfx: [['sparkle', 'christmas', 0.6]], cam: { pos: [12, 10, 26], look: [0, 3, 4], fov: 52, blur: 0.04, to: { pos: [20, 18, 40] }, ease: 'inOut' },
    act(lt, c) { SNOW(c.t, []); ST.winter(1); SC.me.reset().place(-1.5, 6, 0.5).pose('cheer').idle(c.t).setFace('laugh'); SC.leo.reset().place(2, 5.5, -0.5).pose('cheer').idle(c.t).setFace('laugh'); SC.mom.reset().place(-4, 3.4, 0.4, 0.5).pose('hug').idle(c.t).setFace('happy'); heart.at(lt - c.w('best'), SC.leo, 2); } }); }
});
