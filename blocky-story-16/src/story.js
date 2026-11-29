// story.js: every birthday gives you a superpower. Speed, X-ray, flight... and he gets glowing hands, a night light.
// Then thirty kids get lost in a dark forest on a camping trip, and the night light walks them all back to the bus.
import { start, shot as kitShot, frame, WORDS, cap, LIGHTS } from './core.js';
import { makeAvatar } from './avatar.js';
import { SETS, TEX, floor, tree, table, chair, bench, building, door } from './sets.js';
import { nightSky } from './night.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, grp, at, mat, glow, sign, rng, canvasTex, PRE } from './util.js';
import * as THREE from 'three';

LIGHTS.dark = { amb: 0.2, hemi: 0.14, sun: 0.22, dir: [-6, 16, 8], sunColor: '#6f7fb0', bg: '#05070e', exposure: 0.85 };
LIGHTS.fdark = { amb: 0.5, hemi: 0.36, sun: 0.5, dir: [-6, 16, 8], sunColor: '#8fa6ff', bg: '#070b18', exposure: 0.92 };
LIGHTS.dusk = { amb: 0.75, hemi: 0.6, sun: 1.0, dir: [-12, 8, 6], sunColor: '#ffb070', bg: '#3a2a50', exposure: 0.95 };

const LOOK = {
  me: { seed: 161, skin: 'light', hair: 'messy', hairColor: '#6b3a1f', top: 'stripes', topColor: '#2e9e59', stripe: '#f4f4f4', bottom: 'jeans', bottomColor: '#3f5f9a' },
  sis: { seed: 162, skin: 'light', hair: 'ponytail', hairColor: '#6b3a1f', top: 'tee', topColor: '#ff6fae', bottom: 'shorts', bottomColor: '#2b3a6b', height: 0.9 },
  jay: { seed: 163, skin: 'brown', hair: 'buzz', hairColor: '#17110f', top: 'hoodie', topColor: '#e8632b', bottom: 'joggers', bottomColor: '#2b2f38' },
  max: { seed: 164, skin: 'fair', hair: 'spiky', hairColor: '#e8b04a', top: 'jersey', topColor: '#2f7de1', number: '1', bottom: 'shorts', bottomColor: '#f4f4f4' },
  mom: { seed: 165, skin: 'light', hair: 'bob', hairColor: '#6b3a1f', top: 'cardigan', topColor: '#7b3fc4', inner: '#f4f4f4', sleeves: 'long', bottom: 'slacks', bottomColor: '#3a3f4a', height: 1.12 },
  teach: { seed: 166, skin: 'tan', hair: 'bald', top: 'vest', topColor: '#3f8a4a', bottom: 'cargo', bottomColor: '#8a7a5a', glasses: true, height: 1.14 },
  dad: { seed: 167, skin: 'light', hair: 'short', hairColor: '#2b1b14', top: 'shirt', topColor: '#3d6fe0', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.15 },
};
const KIDS = ['#e84b6a', '#f2b01e', '#19a7a0', '#8a4fd0', '#e8632b', '#2f7de1', '#2e9e59', '#ff6fae'].map((c, i) => ({ seed: 170 + i, skin: ['fair', 'tan', 'brown', 'light', 'deep', 'fair', 'dark', 'tan'][i], hair: ['short', 'buns', 'curly', 'ponytail', 'spiky', 'bob', 'dreads', 'long'][i], hairColor: ['#2b1b14', '#17110f', '#17110f', '#e8b04a', '#6b3a1f', '#c9822a', '#17110f', '#2b1b14'][i], top: ['tee', 'hoodie', 'tee', 'stripes', 'hoodie', 'tee', 'vest', 'hoodie'][i], topColor: c, stripe: '#fff', bottom: ['jeans', 'shorts', 'joggers', 'jeans', 'shorts', 'jeans', 'joggers', 'shorts'][i], bottomColor: '#2b3a6b', height: 0.92 + (i % 3) * 0.04 }));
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

// ───────── powers ─────────
// glowing hands: a bright cube + halo on each hand. set(k, color)
function handGlow(av) {
  const parts = [];
  for (const h of [av.handL, av.handR]) {
    const m = new THREE.MeshBasicMaterial({ toneMapped: false }); const b = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.82, 0.82), m); b.position.y = -0.05;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
    const g = grp(b, s); h.add(g); prop(g); parts.push({ g, m, s });
  }
  return { set(k, color = '#fff0b0') { for (const p of parts) { p.g.show(); p.m.color.set(color).multiplyScalar(lerp(1, 2.4, clamp(k))); p.s.material.color.set(color).multiplyScalar(0.9); p.s.scale.setScalar(lerp(1.2, 7, clamp(k)) * k); } } };
}
// X-ray eyes: two thin cyan beams straight out of the eyes
function eyeBeams(av) { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color('#7ff0ff').multiplyScalar(2), toneMapped: false, transparent: true, opacity: 0.85 }); const g = grp(); for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 14), m); b.position.set(s * 0.22, 0.62, 7.6); g.add(b); } av.head.add(g); prop(g); return g; }
// speed streaks behind a runner
function streaks(parent) { const g = grp(); for (let i = 0; i < 6; i++) g.add(at(box(5 + (i % 3) * 2, 0.1, 0.1, glow('#ffffff', 1.4)), 0, 1 + i * 0.75, (i % 2 - 0.5) * 0.8)); parent.add(g); prop(g); g.at = (av, dir = 1) => { g.show(); const p = av.root.position; g.position.set(p.x - dir * 4, p.y, p.z); }; return g; }
function cape(av) { const c = box(1.9, 2.7, 0.12, '#e8413c', 0.05); c.position.set(0, 1.0, -0.62); c.rotation.x = 0.18; av.hip.add(c); return c; }
function partyHat(av, color) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.1, 16), mat(color)); h.position.set(0.1, 1.85, 0); h.rotation.z = -0.15; av.head.add(h); return prop(h); }

// ───────── the forest (camping trip) and the school bus ─────────
function forest() {
  const g = grp(nightSky(), at(floor(320, 320, TEX.grass('#2f6b3a'), 6), 0, -0.03, -20), at(floor(140, 7, TEX.concrete('#9a8462'), 5), 0, 0.02, 3));
  const r = rng(31), trees = [];
  for (let i = 0; i < 140; i++) { const x = -80 + r() * 150, z = -70 + r() * 100; if (Math.abs(z - 3) < 6.5 || (x > 26 && z > -10) || (z > 9 && x > -40)) continue; const t = at(tree(10 + r() * 6, r() < 0.5 ? '#2f7a3a' : '#3a8a44'), x, 0, z); g.add(t); trees.push([x, z]); }
  const bus = grp(at(box(16, 5.6, 5.4, '#f2b01e', 0.3), 0, 3.9, 0), at(box(16.2, 0.6, 5.6, '#17181c'), 0, 1.1, 0), at(box(2, 2.4, 5.5, '#f2b01e', 0.2), -8.6, 2.6, 0));
  for (let i = 0; i < 6; i++) bus.add(at(box(1.8, 1.5, 5.5, glow('#ffe7a8', 1.2)), -5.5 + i * 2.3, 4.8, 0));
  for (const x of [-5, 5]) for (const z of [-2.6, 2.6]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.6, 18), mat('#17181c')); w.rotation.x = Math.PI / 2; w.position.set(x, 1, z); bus.add(w); }
  for (const z of [-1.8, 1.8]) bus.add(at(box(0.2, 0.6, 0.9, glow('#fff6d0', 2.2)), -9.65, 2.4, z));
  bus.add(at(sign('SCHOOL BUS', 7, 1, { bg: '#f2b01e', fg: '#17181c' }), 0, 6.3, 2.75));
  g.add(at(bus, 42, 0, 3));
  return { group: g, light: 'night', trees };
}

start(() => {
  const ST = street(), FO = forest();
  const home = SETS.livingRoom(), hall = SETS.hallway({ banner: 'SCIENCE\nFAIR', bannerBg: '#2e9e59' }), room = SETS.bedroom({ poster: 'HEROES' });
  // birthday table and cake
  const cakeTable = grp(table(5, 2.6, '#f4efe6', 1.4), (() => { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.9, 24), mat('#7fd0ff')); c.position.y = 2.0; return c; })(), (() => { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.12, 0.18, 24), mat('#f4f4f4')); c.position.y = 2.5; return c; })());
  home.group.add(at(cakeTable, 2, 0, 2.2)); prop(cakeTable);
  const flames = []; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, x = 2 + Math.cos(a) * 0.7, z = 2.2 + Math.sin(a) * 0.7; cakeTable.add(at(box(0.1, 0.5, 0.1, '#f4f4f4'), x - 2, 2.84, z - 2.2)); const f = prop(box(0.15, 0.28, 0.15, glow('#ffb347', 2.4))); f.position.set(x, 3.25, z); home.group.add(f); flames.push(f); }
  home.group.add(at(chair('#e84b6a'), 8, 0, 3.5, -Math.PI / 2));
  const comic = prop(grp(at(box(1.4, 0.08, 1.9, '#e84b6a'), -0.72, 0, 0, 0.1), at(box(1.4, 0.08, 1.9, '#2f7de1'), 0.72, 0, 0, -0.1))); room.group.add(comic);

  const SC = cast(ST, ['me', 'sis', 'jay', 'max', 'mom']);
  const HC = cast(home, ['me', 'sis', 'jay', 'mom', 'dad']);
  const LC = cast(hall, ['me', 'jay', 'max']), RC = cast(room, ['me', 'max']);
  const FC = cast(FO, ['me', 'sis', 'jay', 'max', 'teach']);
  const kidsF = KIDS.map(k => { const a = makeAvatar(k); FO.group.add(a.root); return a; });
  const kidsH = KIDS.slice(0, 5).map(k => { const a = makeAvatar(k); hall.group.add(a.root); return a; });
  for (const a of [SC.max, LC.max, RC.max, FC.max]) cape(a);
  const hg = { home: handGlow(HC.me), hall: handGlow(LC.me), room: handGlow(RC.me), fo: handGlow(FC.me), st: handGlow(SC.me) };
  const beamsS = eyeBeams(SC.jay), beamsF = eyeBeams(FC.jay);
  const strS = streaks(ST.group), strF = streaks(FO.group);
  const hats = [partyHat(HC.me, '#ff6fae'), partyHat(HC.sis, '#2f7de1'), partyHat(HC.jay, '#ffd23f')];
  const LF = glowLight(FO.group), LR = glowLight(room.group), LHm = glowLight(home.group), LS = glowLight(ST.group);
  const spH = makeSparkles(home.group, 4), spF = makeSparkles(FO.group, 5), puffS = makePuff(ST.group), puffF = makePuff(FO.group);
  const bang = makeEmote(FO.group, '!', '#ff3b30'), qF = [0, 1, 2].map(() => makeEmote(FO.group, '?', '#ffd23f'));
  const box0 = prop(grp(at(box(2, 1.2, 1.4, '#b9783f', 0.05), 0, 0, 0))); FC.teach.handR.add(box0); box0.position.set(-0.6, -0.4, 0.8);
  const branchTree = prop(tree(15, '#2f7a3a')); branchTree.position.set(3, 0, 1.5); FO.group.add(branchTree);
  const ping = (sp, av, lt, t0) => sp.at(lt - t0, av.root.position.toArray(), av.root.scale.x);
  const hatsOn = () => hats.forEach(h => h.show());
  const DISCO = t => new THREE.Color().setHSL((t * 1.7) % 1, 1, 0.6).getStyle();

  // ═══════════════ THE RULE ═══════════════
  shot({ line: 'In this town, every birthday gives you a superpower.', set: ST, sfx: [['whoosh', 'town', 0.5], ['whoosh', 'superpower', 0.6]], cam: { pos: [22, 14, 34], look: [0, 5, 4], fov: 52, blur: 0.04, to: { pos: [12, 8, 24] }, ease: 'out' },
    act(lt, c) { SC.max.reset().place(-14 + lt * 6, 7, Math.PI / 2, 9 + Math.sin(c.t * 2)).pose({ aR: [170, 10], aL: [0, 20], lL: 0, lR: 20 }).setFace('grin'); const x = -30 + lt * 22; SC.sis.reset().place(x, 7.5, Math.PI / 2).run(c.t, 2).setFace('laugh'); strS.at(SC.sis); } });
  shot({ line: 'My sister turned ten and got super speed.', set: ST, sfx: [['whoosh', 'speed', 0.8]], cam: frame(0, 7, { size: 'full', h: 0.9, side: 10 }),
    act(lt, c) { const t0 = c.w('speed'); if (lt < t0) SC.sis.reset().place(0, 7, 0).pose('hips').idle(c.t).setFace('smug'); else { const x = (lt - t0) * 40; SC.sis.reset().place(x, 7, Math.PI / 2).run(c.t, 2).setFace('laugh'); strS.at(SC.sis); puffS.at(lt - t0, [0, 0, 7]); } } });
  shot({ line: 'My best friend Jay got X-ray vision.', set: ST, sfx: [['ding', 'x-ray', 0.6]], cam: frame(0, 7, { size: 'close', side: -16 }),
    act(lt, c) { const on = lt > c.w('x-ray'); SC.jay.reset().place(0, 7, -0.25).idle(c.t).setFace(on ? 'smug' : 'smile'); if (on) beamsS.show(); } });
  shot({ line: 'My neighbor can fly.', set: ST, sfx: [['whoosh', 'fly', 0.7]], cam: { pos: [4, 3, 18], look: [0, 9, 4], fov: 55, blur: 0.06, push: 0.03 },
    act(lt, c) { SC.max.reset().place(-5 + lt * 9, 4, Math.PI / 2, 9 + Math.sin(c.t * 2) * 0.6).pose({ aR: [170, 10], aL: [0, 20], lR: 20 }).setFace('grin'); } });

  // ═══════════════ THE BIRTHDAY ═══════════════
  shot({ line: 'Then I turned eleven.', set: home, light: 'warm', sfx: [['pop', 'eleven', 0.5]], cam: frame(2, 1, { size: 'wide', side: 4, dist: 0.8 }),
    act(lt, c) { hatsOn(); cakeTable.show(); flames.forEach(f => f.show()); HC.me.reset().place(2, 0, 0).pose('cheer').idle(c.t).setFace('grin'); HC.mom.reset().place(-3, 0.5, 0.4).idle(c.t).setFace('happy'); HC.dad.reset().place(7, 0.5, -0.4).pose('cheer').idle(c.t).setFace('grin'); HC.sis.reset().place(-6.5, 2.5, 0.5).idle(c.t).setFace('smile'); HC.jay.reset().place(8, 3.5, -Math.PI / 2).sit(1.5).idle(c.t).setFace('grin'); } });
  shot({ line: 'I blew out my candles, closed my eyes, and waited.', set: home, light: 'warm', sfx: [['whoosh', 'blew', 0.4]], cam: { pos: [2.6, 6.6, 6], look: [2, 3.4, 0.6], fov: 52, blur: 0.4, push: 0.03 },
    act(lt, c) { hatsOn(); cakeTable.show(); if (lt < c.w('blew') + 0.2) flames.forEach(f => f.show()); HC.me.reset().place(2, 0, 0).pose({ head: [12, 0, 0] }).idle(c.t, 0.3).setFace(lt < c.w('blew') ? 'smile' : lt < c.w('closed') ? 'wow' : 'sleepy'); } });
  shot({ line: 'Nothing happened.', set: home, light: 'warm', cam: frame(2, 1, { size: 'wide', side: -4, dist: 0.8 }),
    act(lt, c) { hatsOn(); cakeTable.show(); HC.me.reset().place(2, 0, 0).idle(c.t).setFace('blank'); HC.mom.reset().place(-3, 0.5, 0.4).idle(c.t).setFace('sus'); HC.dad.reset().place(7, 0.5, -0.4).idle(c.t).setFace('sus'); HC.sis.reset().place(-6.5, 2.5, 0.5).idle(c.t).setFace('sus'); HC.jay.reset().place(8, 3.5, -Math.PI / 2).sit(1.5).idle(c.t).setFace('sus'); } });
  shot({ line: 'Then my mom said, sweetie, look at your hands.', set: home, light: 'warm', cam: frame(-0.5, 0.3, { size: 'medium', side: -18, dist: 1.4 }),
    act(lt, c) { hatsOn(); HC.mom.reset().place(-3, 0.5, 0.6).pose(lt > c.w('look') ? 'point' : 'idle').idle(c.t).talk(c.t).setFace('wow'); HC.me.reset().place(2, 0, -0.5).idle(c.t).setFace('neutral'); hg.home.set(lt > c.w('hands') ? 0.25 : 0); } });
  shot({ line: 'They were glowing.', set: home, light: 'warm', sfx: [['sparkle', 'glowing', 0.6]], cam: frame(2, 0, { size: 'medium', side: 8, low: 0.3 }),
    act(lt, c) { hatsOn(); const k = E.out(remap(lt, c.w('glowing') - 0.1, c.w('glowing') + 0.4)); HC.me.reset().place(2, 0, 0).pose({ aL: [75, -15], aR: [75, -15], head: [20, 0, 0] }).idle(c.t, 0.3).setFace(k > 0.5 ? 'wow' : 'neutral'); hg.home.set(lerp(0.25, 0.7, k)); LHm.at(HC.me, 4 * k); ping(spH, HC.me, lt, c.w('glowing')); } });
  shot({ line: 'Like a night light.', set: home, light: 'warm', cam: frame(2, 0, { size: 'close', side: 12, low: 0.2 }),
    act(lt, c) { hatsOn(); HC.me.reset().place(2, 0, 0).pose({ aL: [75, -15], aR: [75, -15], head: [20, 0, 0] }).idle(c.t, 0.3).setFace('wow'); hg.home.set(0.7); } });
  shot({ line: 'Not lasers. Not fire. A night light.', set: home, light: 'warm', sfx: [['pop', 'lasers', 0.4], ['pop', 'fire', 0.4]], cam: frame(2, 0, { size: 'medium', side: -10 }),
    act(lt, c) { hatsOn(); const ph = lt < c.w('fire') ? 0 : lt < c.w('a') ? 1 : 2; HC.me.reset().place(2, 0, 0).pose(ph < 2 ? { aL: [90, -10], aR: [90, -10] } : 'shrug').idle(c.t).setFace(['wow', 'cute', 'blank'][ph]); hg.home.set(0.6); } });
  shot({ line: 'That was it.', set: home, light: 'warm', cam: frame(2, 0, { size: 'face', side: 6, push: 0.06 }),
    act(lt, c) { hatsOn(); HC.me.reset().place(2, 0, 0).idle(c.t, 0.2).setFace('blank'); } });
  shot({ line: 'My power was being a night light.', set: home, light: 'warm', sfx: [['sad', 'light', 0.5]], cam: frame(2, 0, { size: 'full', side: -8 }),
    act(lt, c) { hatsOn(); HC.me.reset().place(2, 0, 0).pose('slump').idle(c.t).setFace('sad'); hg.home.set(0.6); } });
  shot({ line: 'Jay laughed so hard he fell off his chair.', set: home, light: 'warm', sfx: [['thud', 'chair', 0.9]], cam: frame(8, 3.5, { size: 'full', side: -30, dist: 1.1 }),
    act(lt, c) { hatsOn(); const t0 = c.w('fell'), f = E.in(remap(lt, t0, t0 + 0.45)); HC.jay.reset().place(8 + f * 1.2, 3.5, -Math.PI / 2).sit(1.5).idle(c.t).setFace('laugh'); HC.jay.root.rotation.z = f * 1.4; HC.jay.root.position.y = -f * 0.2; } });
  shot({ line: 'My sister ran around the block twice just to tell everyone.', set: ST, sfx: [['whoosh', 'ran', 0.6], ['whoosh', 'twice', 0.6]], cam: { pos: [30, 40, 50], look: [0, 0, 6], fov: 52, blur: 0.02, push: 0.02 },
    act(lt, c) { const a = lt * 5; const x = Math.cos(a) * 30, z = 6 + Math.sin(a) * 14; SC.sis.reset().place(x, z, Math.atan2(-Math.sin(a), Math.cos(a)) + Math.PI).run(c.t, 2).setFace('laugh'); SC.mom.reset().place(-6, 6, 0.4).pose('shrug').idle(c.t).setFace('sus'); } });

  // ═══════════════ LAMP BOY ═══════════════
  shot({ line: 'At school they called me Lamp Boy.', set: hall, sfx: [['pop', 'lamp', 0.5]], cam: frame(0, 1, { size: 'wide', side: 6, dist: 0.8 }),
    act(lt, c) { LC.me.reset().place(0, 1.5, 0).pose('slump').idle(c.t).setFace('sad'); hg.hall.set(0.5); kidsH.forEach((a, i) => { const x = [-8, -4.5, 4.5, 8, 11][i]; a.reset().place(x, 0.5 - (i % 2), -x * 0.06).pose(lt > c.w('lamp') ? (i % 2 ? 'point' : 'shrug') : 'idle').idle(c.t + i).setFace(lt > c.w('lamp') ? 'laugh' : 'smirk'); }); } });
  shot({ line: 'The flying kid used me to read comics under his blanket.', set: room, light: 'dark', cam: { pos: [-3, 9, 9], look: [-7.5, 2.4, -1], fov: 55, blur: 0.1, push: 0.02 },
    act(lt, c) { RC.max.reset().place(-8, 1.8, 0, 2.4).setFace('grin'); RC.max.root.rotation.x = -Math.PI / 2; RC.max.pose({ aL: [150, -20], aR: [150, 20] }); comic.show().position.set(-8, 3.6, -1.4); comic.rotation.x = -0.6; RC.me.reset().place(-4.3, -0.6, -Math.PI / 2).pose({ aL: [80, 10], aR: [80, -10] }).idle(c.t, 0.3).setFace('sus'); hg.room.set(0.6); LR.at(RC.me, 8); } });
  shot({ line: 'I hated my birthday.', set: room, light: 'dark', cam: frame(-4.3, -0.6, { size: 'close', side: -60, push: 0.05 }),
    act(lt, c) { RC.me.reset().place(-4.3, -0.6, -Math.PI / 2).pose({ aL: [80, 10], aR: [80, -10] }).idle(c.t, 0.3).setFace('mad'); hg.room.set(0.6); LR.at(RC.me, 8); } });

  // ═══════════════ THE CAMPING TRIP ═══════════════
  const FX = 0, FZ = 3;
  shot({ line: 'Then came the camping trip.', set: FO, light: 'dusk', sfx: [['whoosh', 'camping', 0.5]], cam: { pos: [18, 10, 24], look: [30, 3, 2], fov: 54, blur: 0.04, push: 0.02 },
    act(lt, c) { kidsF.forEach((a, i) => a.reset().place(30 - i * 1.6, 5 + (i % 3) * 1.6, -Math.PI / 2 - 0.3).walk(c.t + i, 0.6).setFace('grin')); FC.teach.reset().place(33, 7.5, -Math.PI / 2).idle(c.t).setFace('smile'); } });
  shot({ line: 'Thirty kids, one forest, and a teacher who forgot the flashlights.', set: FO, light: 'dusk', sfx: [['sad', 'flashlights', 0.5]], cam: frame(8, 4, { size: 'wide', side: 8, dist: 0.9 }),
    act(lt, c) { const k = lt > c.w('forgot'); FC.teach.reset().place(8, 4, 0).pose('carry').idle(c.t).setFace(k ? 'shock' : 'smile'); box0.show(); kidsF.forEach((a, i) => a.reset().place(1 + (i % 4) * 2.4 - (i > 3 ? 1 : 0), 5 + (i > 3 ? 3 : 0), 0.6).idle(c.t + i).setFace(k ? 'sus' : 'smile')); bang.at(lt - c.w('flashlights'), FC.teach); } });
  shot({ line: 'When the sun went down, everyone panicked.', set: FO, light: 'fdark', sfx: [['fall', 'down', 0.6]], cam: frame(2, 5, { size: 'wide', side: -8, dist: 0.9 }),
    act(lt, c) { const p = lt > c.w('everyone'); kidsF.forEach((a, i) => a.reset().place(-3 + (i % 4) * 3 + Math.sin(c.t * 2 + i) * (p ? 0.8 : 0), 4 + (i > 3 ? 3 : 0), p ? Math.sin(c.t * 3 + i) : 0.3).pose(p ? 'reach' : 'idle').idle(c.t + i).setFace(p ? (i % 2 ? 'scream' : 'cry') : 'worried')); } });
  shot({ line: "Jay saw right through the trees, but that doesn't help in the dark.", set: FO, light: 'fdark', sfx: [['ding', 'saw', 0.4]], cam: frame(-2, 6, { size: 'full', side: 24, dist: 1.1 }),
    act(lt, c) { const help = lt > c.w('but'); FC.jay.reset().place(-2, 6, help ? 0.2 : -0.6).pose(help ? 'shrug' : 'idle').idle(c.t).setFace(help ? 'sad' : 'smug'); if (!help) beamsF.show(); } });
  shot({ line: 'My sister ran in circles and got lost.', set: FO, light: 'fdark', sfx: [['whoosh', 'circles', 0.7]], cam: frame(0, 5, { size: 'wide', side: 0, dist: 0.9 }),
    act(lt, c) { const gone = lt > c.w('lost'); const a = c.t * 5, R = 5 + lt * 3; if (!gone) { FC.sis.reset().place(Math.cos(a) * R, 5 + Math.sin(a) * R * 0.6, -a).run(c.t, 2).setFace('scream'); strF.at(FC.sis, Math.sign(Math.sin(a)) || 1); } else puffF.at(lt - c.w('lost'), [0, 0, 5]); } });
  shot({ line: 'And the flying kid hit a branch.', set: FO, light: 'fdark', sfx: [['thud', 'branch', 0.9]], cam: { pos: [6, 5, 22], look: [-2, 9, 4], fov: 55, blur: 0.05 },
    act(lt, c) { branchTree.show(); const t0 = c.w('hit'), f = remap(lt, t0, t0 + 0.7); FC.max.reset().place(-6 + Math.min(lt, t0) * 7, 4, Math.PI / 2, lt < t0 ? 10 : 10 - E.in(f) * 9.6).pose(lt < t0 ? { aR: [170, 10], aL: [0, 20], lR: 20 } : { aL: [150, 30], aR: [150, 30] }).setFace(lt < t0 ? 'grin' : 'scream'); if (lt > t0) FC.max.root.rotation.z = -f * 2; } });
  shot({ line: 'Then someone screamed, the lamp!', set: FO, light: 'fdark', sfx: [['pop', 'lamp', 0.5]], cam: frame(4, 5, { size: 'close', h: 0.94, side: 10, push: 0.05 }),
    act(lt, c) { kidsF[3].reset().place(4, 5, 0).pose(lt > c.w('lamp') ? 'cheer' : 'reach').idle(c.t).talk(c.t).setFace(lt > c.w('lamp') ? 'scream' : 'cry'); } });
  shot({ line: "Where's Lamp Boy?", set: FO, light: 'fdark', cam: frame(2, 5, { size: 'wide', side: 10, dist: 0.85 }),
    act(lt, c) { kidsF.forEach((a, i) => { a.reset().place(-3 + (i % 4) * 3, 4 + (i > 3 ? 3 : 0), Math.sin(c.t * 1.5 + i)).pose('think').idle(c.t + i).setFace('worried'); if (i < 3) qF[i].at(lt - i * 0.15, a, 9); }); } });

  // ═══════════════ THE NIGHT LIGHT ═══════════════
  shot({ line: 'So I held up my hands,', set: FO, light: 'fdark', cam: frame(FX, FZ, { size: 'full', side: -8, low: 0.4 }),
    act(lt, c) { const k = E.out(remap(lt, 0, c.w('hands') + 0.3)); FC.me.reset().place(FX, FZ, 0).pose({ aL: [lerp(10, 165, k), 20], aR: [lerp(10, 165, k), 20] }).idle(c.t).setFace('serious'); hg.fo.set(0.35); LF.at(FC.me, 3); } });
  shot({ line: 'and I glowed as bright as I could.', set: FO, light: 'fdark', sfx: [['sparkle', 'glowed', 0.7], ['rise', 'bright', 0.6]], cam: frame(FX, FZ, { size: 'full', side: 10, low: 0.4, dist: 1.3, push: 0.05 }),
    act(lt, c) { const k = E.back(remap(lt, c.w('glowed'), c.w('could'))); FC.me.reset().place(FX, FZ, 0).pose({ aL: [165, 20], aR: [165, 20] }).idle(c.t).setFace(k > 0.5 ? 'grin' : 'serious'); hg.fo.set(lerp(0.35, 1, k)); LF.at(FC.me, lerp(3, 40, k)); LF.position.y = 9; ping(spF, FC.me, lt, c.w('glowed')); } });
  shot({ line: 'Every kid followed me through the forest.', set: FO, light: 'fdark', cam: { pos: [26, 8, 20], look: [6, 3, 3], fov: 54, blur: 0.04, push: 0.02 },
    act(lt, c) { const x0 = 6 + lt * 3; FC.me.reset().place(x0, 3, Math.PI / 2).pose({ aL: [165, 20], aR: [165, 20] }).walk(c.t).pose({ aL: [165, 20], aR: [165, 20] }).setFace('grin'); hg.fo.set(1); LF.at(FC.me, 40); LF.position.y = 9; [FC.jay, FC.sis, FC.max, ...kidsF].forEach((a, i) => a.reset().place(x0 - 2.6 * (i + 1), 3 + Math.sin(i * 1.7) * 0.6, Math.PI / 2).walk(c.t + i * 0.4).setFace(i % 3 ? 'smile' : 'wow')); } });
  shot({ line: 'Nobody let go of my sleeve.', set: FO, light: 'fdark', cam: { pos: [24, 5.5, 13], look: [15, 3.2, 3], fov: 52, blur: 0.15, push: 0.02 },
    act(lt, c) { const x0 = 14 + lt * 2; FC.me.reset().place(x0, 3, Math.PI / 2).walk(c.t).pose({ aL: [165, 20], aR: [80, -10] }).setFace('smile'); hg.fo.set(1); LF.at(FC.me, 40); LF.position.y = 9; FC.sis.reset().place(x0 - 2.4, 3.2, Math.PI / 2).walk(c.t + 0.3).pose({ aR: [85, 10] }).setFace('cute'); FC.jay.reset().place(x0 - 5, 3, Math.PI / 2).walk(c.t + 0.6).pose({ aR: [85, 10] }).setFace('smile'); } });
  shot({ line: 'Thirty kids, single file, all the way back to the bus.', set: FO, light: 'fdark', sfx: [['whoosh', 'bus', 0.6]], cam: { pos: [0, 60, 50], look: [16, 0, 0], fov: 52, blur: 0.02, to: { pos: [20, 50, 40] }, ease: 'inOut' },
    act(lt, c) { const x0 = 8 + lt * 3.4; FC.me.reset().place(x0, 3, Math.PI / 2).walk(c.t).pose({ aL: [165, 20], aR: [165, 20] }).setFace('grin'); hg.fo.set(1); LF.at(FC.me, 60); LF.position.y = 12; [FC.jay, FC.sis, FC.max, FC.teach, ...kidsF].forEach((a, i) => a.reset().place(x0 - 2.6 * (i + 1), 3, Math.PI / 2).walk(c.t + i * 0.4).setFace('smile')); } });
  shot({ line: 'That night, nobody called me Lamp Boy.', set: FO, light: 'fdark', cam: frame(28, 5, { size: 'wide', side: -10, dist: 0.8 }),
    act(lt, c) { FC.me.reset().place(28, 5, 0).idle(c.t).setFace('smile'); hg.fo.set(0.6); LF.at(FC.me, 14); [FC.jay, FC.sis, FC.max, kidsF[0], kidsF[1], kidsF[2]].forEach((a, i) => a.reset().place(28 + [-4, 4, -7.5, 7.5, -2.5, 2.5][i], 5 + [0.5, 0.5, 1.5, 1.5, 3.5, 3.5][i], [-0.5, 0.5, -0.6, 0.6, 0, 0][i] + Math.PI * 0.0).idle(c.t + i).setFace('happy')); } });
  shot({ line: 'They called me Lighthouse.', set: FO, light: 'fdark', sfx: [['sparkle', 'lighthouse', 0.6]], cam: frame(28, 5, { size: 'full', side: 8, low: 0.35, push: 0.04 }),
    act(lt, c) { const up = E.out(remap(lt, c.w('lighthouse') - 0.2, c.w('lighthouse') + 0.4)); FC.me.reset().place(28, 5, 0, up * 2.2).pose('cheer').idle(c.t).setFace('grin'); hg.fo.set(0.9); LF.at(FC.me, 30); [FC.jay, FC.sis, FC.max, kidsF[0], kidsF[1]].forEach((a, i) => a.reset().place(28 + [-3.4, 3.4, -6, 6, 0][i], 5 + [0.8, 0.8, 1.8, 1.8, -1.5][i], 0).pose('cheer').idle(c.t + i).setFace('laugh')); } });
  shot({ line: "And next year, I'm hoping for an upgrade.", set: FO, light: 'fdark', cam: frame(28, 5, { size: 'close', side: -6, push: 0.05 }),
    act(lt, c) { FC.me.reset().place(28, 5, 0).idle(c.t).talk(c.t, 0.5).setFace('smug'); hg.fo.set(0.5); LF.at(FC.me, 10); } });
  { const d = shot({ line: 'Maybe disco mode.', set: FO, light: 'fdark', sfx: [['sparkle', 'disco', 0.6], ['boing', 'mode', 0.5]], cam: frame(28, 5, { size: 'wide', side: 6, dist: 0.75 }),
    act(lt, c) { const disco = lt > c.w('disco'); const col = disco ? DISCO(c.t) : '#fff0b0'; FC.me.reset().place(28, 5, 0).pose(disco ? (Math.floor(c.t * 4) % 2 ? { aL: [165, 30], aR: [20, 10] } : { aR: [165, 30], aL: [20, 10] }) : 'idle').idle(c.t).setFace(disco ? 'laugh' : 'smug'); hg.fo.set(0.9, col); LF.color.set(col); LF.at(FC.me, disco ? 30 : 10); if (disco) [FC.jay, FC.sis, FC.max, kidsF[0], kidsF[1], kidsF[2]].forEach((a, i) => a.reset().place(28 + [-4, 4, -7.5, 7.5, -2.5, 2.5][i], 5 + [0.5, 0.5, 1.5, 1.5, 3.5, 3.5][i], Math.sin(c.t * 4 + i) * 0.6).pose(Math.floor(c.t * 4 + i) % 2 ? 'cheer' : 'flex').jump((c.t * 2 + i * 0.3) % 1, 0.6).setFace('laugh')); } }); }
});
