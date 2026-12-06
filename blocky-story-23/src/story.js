// story.js: at midnight your shadow peels off the ground and goes out to play. A scared kid's shadow is braver than he is,
// and when it doesn't come back he has to go out in the dark to find it.
import { start, shot as kitShot, frame, WORDS, cap, LIGHTS } from './core.js';
import { makeAvatar } from './avatar.js';
import { SETS, TEX, floor, tree, table, chair, bench, building, door, trashCan, lampPost } from './sets.js';
import { nightSky } from './night.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, grp, at, mat, glow, sign, rng, canvasTex, PRE } from './util.js';
import * as THREE from 'three';

LIGHTS.dawn = { amb: 0.95, hemi: 0.8, sun: 1.3, dir: [-14, 9, 10], sunColor: '#ffc89a', bg: '#f2b48a', exposure: 1.0 };

const SH = '#15161d';
const ghost = (seed, hair, h = 1) => ({ seed, skin: SH, hair, hairColor: SH, top: 'plain', topColor: SH, bottom: 'plain', bottomColor: SH, shoe: SH, sole: SH, height: h, face: 'blank' });
const LOOK = {
  me: { seed: 281, skin: 'light', hair: 'messy', hairColor: '#6b3a1f', top: 'hoodie', topColor: '#f2b01e', bottom: 'joggers', bottomColor: '#2b2f38' },
  shade: ghost(281, 'messy'),
  mia: { seed: 282, skin: 'brown', hair: 'buns', hairColor: '#17110f', top: 'dress', topColor: '#ff6fae', bottom: 'skirt', bottomColor: '#ff6fae' },
  miaS: ghost(282, 'buns'),
  nb: { seed: 283, skin: 'tan', hair: 'short', hairColor: '#17110f', top: 'shirt', topColor: '#2e9e59', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.14 },
  nbS: ghost(283, 'short', 1.14), nb2S: ghost(284, 'ponytail', 1.05), nb3S: ghost(285, 'bald', 1.12), kidS: ghost(286, 'spiky', 0.9),
  mom: { seed: 287, skin: 'light', hair: 'long', hairColor: '#6b3a1f', top: 'cardigan', topColor: '#2f7de1', inner: '#f4f4f4', sleeves: 'long', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.12 },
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

const SHTEX = canvasTex(128, 512, (g) => {
  g.filter = 'blur(4px)'; g.fillStyle = '#000';
  g.fillRect(40, 300, 21, 205); g.fillRect(67, 300, 21, 205);       // legs (feet at the bottom edge)
  g.fillRect(34, 150, 60, 165);                                      // torso
  g.fillRect(13, 156, 19, 140); g.fillRect(96, 156, 19, 140);        // arms
  g.beginPath(); g.ellipse(64, 98, 31, 38, 0, 0, 7); g.fill();       // head
});
const SHGEO = new THREE.PlaneGeometry(2.7, 6).translate(0, 3, 0).rotateX(-Math.PI / 2).translate(0, 0, 0.15); // extends toward -z
function makeShadow(parent) {
  const m = new THREE.Mesh(SHGEO, new THREE.MeshBasicMaterial({ map: SHTEX, color: '#000', transparent: true, opacity: 0.92, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  m.renderOrder = 2; parent.add(m); prop(m);
  // at(av or [x,z], len, [dx,dz]): len = length in body heights
  m.at = (p, len, d = [1, -0.6], wid = 1) => { m.show(); const x = Array.isArray(p) ? p[0] : p.root.position.x, z = Array.isArray(p) ? p[1] : p.root.position.z, s = Array.isArray(p) ? 1 : p.root.scale.x; m.position.set(x, 0.09, z); m.rotation.y = Math.atan2(-d[0], -d[1]); m.scale.set(wid * s, 1, len * s); return m; };
  return m;
}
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

// ───────── shadow people: a black copy of the avatar that peels up from the ground behind its owner ─────────
// peel(sh, x, z, ry, k): k = 0 lying flat behind the feet, 1 standing
function peel(sh, x, z, ry, k) { sh.reset().place(x, z, ry); sh.root.rotation.x = -(1 - E.inOut(clamp(k))) * Math.PI / 2 * Math.cos(ry); sh.root.rotation.z = (1 - E.inOut(clamp(k))) * Math.PI / 2 * Math.sin(ry) * 0; return sh; }
function waterTower() {
  const g = grp(); for (const x of [-3, 3]) for (const z of [-3, 3]) g.add(at(box(0.6, 18, 0.6, '#9aa0a8'), x, 9, z));
  g.add(at(box(9, 0.5, 9, '#7a808a'), 0, 18, 0));
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 6, 24), mat('#bfc6d2')); tank.position.y = 21.3; const top = new THREE.Mesh(new THREE.ConeGeometry(4.5, 2, 24), mat('#8a93a3')); top.position.y = 25.3; g.add(tank, top);
  g.add(at(sign('MAPLE', 5, 1.4, { bg: '#bfc6d2', fg: '#2f5f9a' }), 0, 21.5, 4.25));
  for (let i = 0; i < 17; i++) g.add(at(box(1.6, 0.15, 0.15, '#5a5f6a'), 0, 1 + i, 4.6)); g.add(at(box(0.15, 18, 0.15, '#5a5f6a'), -0.8, 9, 4.6), at(box(0.15, 18, 0.15, '#5a5f6a'), 0.8, 9, 4.6));
  return g;
}

start(() => {
  const ST = street(), room = SETS.bedroom({ poster: 'BE\nBRAVE' }), cls = SETS.classroom({ board: ['SHOW AND', 'TELL'] });
  const WT = [24, -16]; ST.group.add(at(waterTower(), WT[0], 0, WT[1]));
  const TOP = [WT[0], WT[1] + 4.1, 18.25];   // front edge of the platform
  const SC = cast(ST, ['me', 'shade', 'mia', 'miaS', 'nb', 'nbS', 'nb2S', 'nb3S', 'kidS', 'mom']), RC = cast(room, ['me']), CC = cast(cls, ['me']);
  const flatS = { st: makeShadow(ST.group), st2: makeShadow(ST.group), room: makeShadow(room.group) };
  const dog = makeDog(ST.group, { color: '#2b2f38', muzzle: '#4a505e', ear: '#17181c', size: 1.35, brow: '#4a505e' });
  const DOGP = [14, 8.4];
  const blanket = prop(box(4.8, 1.6, 5.6, '#4f8fe8', 0.3)); room.group.add(blanket);
  const spS = makeSparkles(ST.group, 4), heart = makeEmote(ST.group, '♥', '#ff3b6b'), bang = makeEmote(ST.group, '!!', '#ff3b30'), bangR = makeEmote(cls.group, '!', '#ff3b30');
  const shades = () => [SC.nbS, SC.nb2S, SC.nb3S, SC.kidS];
  const T = c => c.t;

  // ═══════════════ THE RULE ═══════════════
  shot({ line: 'In this town, at midnight, your shadow peels off the ground and goes out to play.', set: ST, sfx: [['whoosh', 'peels', 0.6], ['sparkle', 'play', 0.4]], cam: frame(0, 6, { size: 'wide', side: 10, dist: 0.8 }),
    act(lt, c) { SC.nb.reset().place(-1.5, 6, 0.2).idle(c.t).setFace(lt > c.w('peels') ? 'shock' : 'smile'); const k = remap(lt, c.w('peels') - 0.2, c.w('ground') + 0.2); if (k < 1) peel(SC.nbS, -1.5, 5.4, 0, k); else { const w = remap(lt, c.w('goes'), c.w('play') + 0.6); SC.nbS.reset().place(-1.5 + w * 6, 5.4 - w * 1.5, Math.PI / 2).walk(c.t).setFace('blank'); } } });
  shot({ line: 'Most shadows are polite.', set: ST, cam: frame(0, 6, { size: 'wide', side: -8, dist: 0.85 }),
    act(lt, c) { shades().forEach((a, i) => a.reset().place(-6 + i * 4, 6 + (i % 2), 0).pose({ head: [30, 0, 0], lean: [25, 0], aL: [10, 10], aR: [10, 10] }).setFace('blank')); } });
  shot({ line: 'They dance a little.', set: ST, sfx: [['boing', 'dance', 0.5]], cam: frame(0, 7, { size: 'wide', side: 8, dist: 0.85 }),
    act(lt, c) { shades().forEach((a, i) => a.reset().place(-6 + i * 4, 7 + (i % 2), Math.sin(c.t * 3 + i) * 0.8).pose(Math.floor(c.t * 3 + i) % 2 ? 'cheer' : 'flex').jump((c.t * 1.5 + i * 0.3) % 1, 0.5).setFace('blank')); } });
  shot({ line: 'They play tag in the park.', set: ST, sfx: [['whoosh', 'tag', 0.5]], cam: { pos: [20, 14, 34], look: [0, 1, 14], fov: 52, blur: 0.03 },
    act(lt, c) { shades().forEach((a, i) => { const ang = c.t * 1.4 + i * 1.6; a.reset().place(Math.cos(ang) * 8, 16 + Math.sin(ang) * 4, -ang).run(c.t + i, 1.2).setFace('blank'); }); } });
  shot({ line: "They're back before sunrise.", set: ST, light: 'dawn', cam: frame(-1.5, 6, { size: 'full', h: 1.14, side: 10, dist: 1.1 }),
    act(lt, c) { SC.nb.reset().place(-1.5, 6, 0.2).idle(c.t).setFace('smile'); peel(SC.nbS, -1.5, 5.4, 0, 1 - remap(lt, 0.2, c.w('sunrise') + 0.4)); } });

  // ═══════════════ MINE ═══════════════
  shot({ line: 'But mine was different.', set: ST, cam: frame(0, 6, { size: 'close', side: 8 }),
    act(lt, c) { SC.me.reset().place(0, 6, 0).idle(c.t).setFace('worried'); } });
  shot({ line: 'My shadow was brave. Way braver than me.', set: ST, cam: frame(1.5, 6, { size: 'wide', side: -8, dist: 0.7 }),
    act(lt, c) { SC.me.reset().place(-0.5, 6, 0.3).pose('shy').idle(c.t).setFace('worried'); SC.shade.reset().place(3.2, 5.8, -0.2).pose(lt > c.w('braver') ? 'flex' : 'hips').idle(c.t).setFace('blank'); } });
  shot({ line: "I'm scared of the dark.", set: room, light: 'night', cam: { pos: [-1, 9, 8], look: [-8, 2, -1.5], fov: 55, blur: 0.08 },
    act(lt, c) { blanket.show().position.set(-8, 3.0, 0.9); blanket.scale.set(1, 0.6, 0.75); RC.me.reset().place(-8, 1.8, 0, 2.4).setFace('worried'); RC.me.root.rotation.x = -Math.PI / 2; } });
  shot({ line: 'Of dogs.', set: ST, sfx: [['boing', 'dogs', 0.6]], cam: frame(12, 7.5, { size: 'wide', side: 8, dist: 0.6 }),
    act(lt, c) { dog.at(DOGP[0], DOGP[1], -Math.PI / 2, c.t, { bark: true }); SC.me.reset().place(9, 7.5, Math.PI / 2).pose({ aL: [150, -30], aR: [150, -30] }).idle(c.t).setFace('scream'); } });
  shot({ line: 'Of talking in class.', set: cls, sfx: [['pop', 'class', 0.4]], cam: frame(0, 0.5, { size: 'medium', side: 6 }),
    act(lt, c) { cls.desks.visible = false; CC.me.reset().place(0, 0.5, 0).pose('shy').idle(c.t).setFace('worried'); bangR.at(lt - c.w('class'), CC.me, 1.2); } });
  shot({ line: 'Honestly, of most things.', set: cls, cam: frame(0, 0.5, { size: 'close', side: -8, push: 0.05 }),
    act(lt, c) { cls.desks.visible = false; CC.me.reset().place(0, 0.5, 0).idle(c.t).setFace('worried'); } });
  shot({ line: 'My shadow? Not scared of anything.', set: ST, cam: frame(0, 6, { size: 'medium', side: 10, low: 0.35 }),
    act(lt, c) { SC.shade.reset().place(0, 6, 0).pose(lt > c.w('not') ? 'flex' : 'hips').idle(c.t).setFace('blank'); } });
  shot({ line: 'It climbed the water tower.', set: ST, sfx: [['whoosh', 'climbed', 0.4]], cam: { pos: [WT[0] - 14, 13, WT[1] + 20], look: [WT[0], 10, WT[1] + 5], fov: 54, blur: 0.03, to: { look: [WT[0], 16, WT[1] + 5] } },
    act(lt, c) { const k = E.inOut(remap(lt, 0, c.w('tower') + 0.4)); SC.shade.reset().place(WT[0], WT[1] + 5, Math.PI, lerp(0, 18.2, k)).pose({ aL: [160, 10], aR: [130, 10] }).setFace('blank'); SC.shade.armL.rotation.x += Math.sin(c.t * 10) * 0.3; } });
  shot({ line: 'It petted the scariest dog on our street.', set: ST, sfx: [['pop', 'petted', 0.5]], cam: frame(12.5, 8, { size: 'wide', side: -8, dist: 0.6 }),
    act(lt, c) { const p = lt > c.w('petted'); dog.at(DOGP[0], DOGP[1], -Math.PI / 2, c.t, { bark: !p, wag: p, happy: p, look: [0, p ? 0.2 : 0] }); SC.shade.reset().place(11, 8.3, Math.PI / 2).pose(p ? { aR: [80, 0] } : 'idle').idle(c.t).setFace('blank'); } });
  shot({ line: 'It even asked Mia from my class to dance.', set: ST, sfx: [['boing', 'dance', 0.5]], cam: frame(-6, 7, { size: 'wide', side: 8, dist: 0.65 }),
    act(lt, c) { const d = lt > c.w('dance'); SC.mia.reset().place(-4.5, 7, d ? -Math.PI / 2 + Math.sin(c.t * 3) * 0.4 : -0.6).pose(d ? 'cheer' : 'shy').idle(c.t).setFace(d ? 'laugh' : 'cute'); SC.shade.reset().place(-8, 7, Math.PI / 2 + (d ? Math.sin(c.t * 3) * 0.4 : 0)).pose(d ? 'flex' : { aR: [90, 10] }).idle(c.t).setFace('blank'); if (d) { SC.mia.jump((c.t * 1.5) % 1, 0.4); SC.shade.jump((c.t * 1.5 + 0.5) % 1, 0.4); } } });
  shot({ line: 'I watched from my window, hiding under the blanket.', set: room, light: 'night', cam: { pos: [4, 6, 8], look: [4, 6, -6], fov: 52, blur: 0.15 },
    act(lt, c) { RC.me.reset().place(4, -3.8, Math.PI).idle(c.t).pose({ aL: [140, 10], aR: [140, 10], head: [10, 0, 0] }).setFace('worried'); } });

  // ═══════════════ GONE ═══════════════
  shot({ line: "Then one night, my shadow didn't come back.", set: ST, cam: frame(0, 6, { size: 'full', side: -10 }),
    act(lt, c) { SC.me.reset().place(0, 6, 0).pose({ head: [24, 0, 0] }).idle(c.t).setFace('worried'); SC.nb.reset().place(5, 6.5, -0.3).idle(c.t).setFace('smile'); flatS.st.at(SC.nb, 1.1, [0.4, -1]); } });
  shot({ line: 'Sunrise was coming.', set: ST, light: 'dawn', sfx: [['tick', 'sunrise', 0.6]], cam: { pos: [-30, 6, 30], look: [10, 8, -20], fov: 52, blur: 0.03, push: 0.02 },
    act(lt, c) { } });
  shot({ line: 'And a kid without a shadow fades away by noon.', set: ST, light: 'dawn', sfx: [['sad', 'fades', 0.5]], cam: frame(0, 6, { size: 'close', side: 10, push: 0.05 }),
    act(lt, c) { SC.me.reset().place(0, 6, 0).idle(c.t).setFace(lt > c.w('fades') ? 'cry' : 'worried'); } });
  shot({ line: "So I did the bravest thing I'd ever done.", set: ST, cam: frame(0, 3, { size: 'medium', side: -8, low: 0.35 }),
    act(lt, c) { SC.me.reset().place(0, 3, 0).pose('hips').idle(c.t).setFace('serious'); } });
  shot({ line: 'I went outside. In the dark. Alone.', set: ST, cam: { pos: [6, 4, 16], look: [0, 3, 4], fov: 52, blur: 0.1 },
    act(lt, c) { SC.me.reset().place(0, 2.6 + lt * 1.2, 0).walk(c.t, 0.6).setFace('worried'); } });
  shot({ line: 'I walked past the scary dog.', set: ST, sfx: [['thud', 'dog', 0.4]], cam: frame(12, 8, { size: 'wide', side: 10, dist: 0.65 }),
    act(lt, c) { dog.at(DOGP[0], DOGP[1], -Math.PI / 2 - 0.4, c.t, { look: [0.3, 0] }); SC.me.reset().place(8 + lt * 1.8, 6.2, Math.PI / 2).walk(c.t, 0.6).pose({ aL: [20, -10], aR: [20, -10] }).setFace('worried'); } });
  shot({ line: 'He wagged his tail.', set: ST, sfx: [['boing', 'wagged', 0.5]], cam: { pos: [DOGP[0] + 5, 3, DOGP[1] + 5], look: [DOGP[0], 2, DOGP[1]], fov: 50, blur: 0.2 },
    act(lt, c) { dog.at(DOGP[0], DOGP[1], -Math.PI / 2 - 0.4, c.t, { wag: true, happy: true, look: [0.3, 0] }); } });
  shot({ line: 'I climbed the water tower.', set: ST, sfx: [['whoosh', 'climbed', 0.4]], cam: { pos: [WT[0] - 14, 13, WT[1] + 20], look: [WT[0], 8, WT[1] + 5], fov: 54, blur: 0.03, to: { look: [WT[0], 15, WT[1] + 5] } },
    act(lt, c) { const k = E.inOut(remap(lt, 0, c.w('tower') + 0.5)); SC.me.reset().place(WT[0], WT[1] + 5.1, Math.PI, lerp(0, 15, k)).pose({ aL: [160, 10], aR: [130, 10] }).setFace('worried'); SC.me.armL.rotation.x += Math.sin(c.t * 10) * 0.3; } });
  shot({ line: 'My knees were shaking.', set: ST, cam: { pos: [WT[0] + 8, 13, WT[1] + 13], look: [WT[0], 16.5, WT[1] + 5], fov: 50, blur: 0.1 },
    act(lt, c) { SC.me.reset().place(WT[0], WT[1] + 5.1, Math.PI, 15).pose({ aL: [160, 10], aR: [160, 10], lL: Math.sin(c.t * 30) * 6, lR: -Math.sin(c.t * 30) * 6 }).setFace('scream'); SC.me.root.position.x += Math.sin(c.t * 40) * 0.05; } });
  shot({ line: "I didn't look down. Not once.", set: ST, cam: { pos: [WT[0] + 8, 14, WT[1] + 13], look: [WT[0], 18, WT[1] + 5], fov: 50, blur: 0.1 },
    act(lt, c) { SC.me.reset().place(WT[0], WT[1] + 5.1, Math.PI, 16.5).pose({ aL: [160, 10], aR: [160, 10], head: [-20, 0, 0] }).setFace('serious'); } });
  shot({ line: 'And at the top, I found my shadow.', set: ST, sfx: [['pop', 'found', 0.4]], cam: { pos: [TOP[0] + 6, TOP[2] + 3, TOP[1] + 9], look: [TOP[0], TOP[2] + 2, TOP[1]], fov: 52, blur: 0.06 },
    act(lt, c) { SC.shade.reset().place(TOP[0] - 1.6, TOP[1], 0, TOP[2] - 1.2).sit(1.3).pose({ lL: 80, lR: 80 }).idle(c.t).setFace('blank'); SC.me.reset().place(TOP[0] + 2, TOP[1] - 0.2, -0.9, TOP[2]).idle(c.t).setFace(lt > c.w('found') ? 'wow' : 'worried'); } });
  shot({ line: 'Sitting there. Waiting.', set: ST, cam: { pos: [TOP[0] + 3, TOP[2] + 3, TOP[1] + 11], look: [TOP[0] - 1, TOP[2] + 1, TOP[1]], fov: 50, blur: 0.08 },
    act(lt, c) { SC.shade.reset().place(TOP[0] - 1.6, TOP[1], 0, TOP[2] - 1.2).sit(1.3).pose({ lL: 80, lR: 80 }).idle(c.t).setFace('blank'); } });
  shot({ line: 'Swinging its little shadow legs.', set: ST, cam: { pos: [TOP[0] + 2, TOP[2] + 1, TOP[1] + 8], look: [TOP[0] - 1.6, TOP[2] - 0.5, TOP[1]], fov: 50, blur: 0.15 },
    act(lt, c) { SC.shade.reset().place(TOP[0] - 1.6, TOP[1], 0, TOP[2] - 1.2).sit(1.3).pose({ lL: 80 + Math.sin(c.t * 6) * 25, lR: 80 - Math.sin(c.t * 6) * 25 }).idle(c.t).setFace('blank'); } });
  shot({ line: 'It pointed at me, then at itself.', set: ST, cam: { pos: [TOP[0] + 1, TOP[2] + 3, TOP[1] + 10], look: [TOP[0], TOP[2] + 2.5, TOP[1]], fov: 52, blur: 0.06 },
    act(lt, c) { const self = lt > c.w('itself') - 0.2; SC.shade.reset().place(TOP[0] - 1.6, TOP[1], 0.6, TOP[2]).pose(self ? { aR: [60, -60] } : { aR: [90, -40] }).idle(c.t).setFace('blank'); SC.me.reset().place(TOP[0] + 2, TOP[1] - 0.2, -0.6, TOP[2]).idle(c.t).setFace('wow'); } });
  shot({ line: 'Like it was saying, see? You were brave the whole time.', set: ST, sfx: [['sparkle', 'brave', 0.5]], cam: { pos: [TOP[0] + 2.5, TOP[2] + 4, TOP[1] + 8], look: [TOP[0] + 2, TOP[2] + 3.6, TOP[1]], fov: 48, blur: 0.25, push: 0.03 },
    act(lt, c) { SC.me.reset().place(TOP[0] + 2, TOP[1] - 0.2, -0.3, TOP[2]).idle(c.t).setFace(lt > c.w('brave') ? 'happy' : 'cute'); } });
  shot({ line: 'The sun came up, and it slid back under my feet.', set: ST, light: 'dawn', sfx: [['whoosh', 'slid', 0.5]], cam: { pos: [TOP[0] + 1, TOP[2] + 5, TOP[1] + 11], look: [TOP[0], TOP[2] + 1.5, TOP[1] - 1], fov: 52, blur: 0.05 },
    act(lt, c) { const k = E.inOut(remap(lt, c.w('slid') - 0.2, c.w('feet') + 0.3)); SC.me.reset().place(TOP[0], TOP[1] - 0.3, 0, TOP[2]).pose('cheer').idle(c.t).setFace('grin'); peel(SC.shade, TOP[0], TOP[1] - 0.9, 0, 1 - k).root.position.y = TOP[2]; } });

  // ═══════════════ BRAVE ═══════════════
  shot({ line: "Now when I'm scared, I look down.", set: ST, light: 'dawn', cam: frame(0, 6, { size: 'full', side: 10 }),
    act(lt, c) { SC.me.reset().place(0, 6, 0).pose({ head: lt > c.w('down') ? [30, 0, 0] : [0, 0, 0] }).idle(c.t).setFace('worried'); flatS.st2.at(SC.me, 1.2, [0.5, -1]); } });
  shot({ line: 'And my shadow gives me a thumbs up.', set: ST, light: 'dawn', sfx: [['pop', 'thumbs', 0.5]], cam: { pos: [3, 9, 15], look: [0, 1.5, 4], fov: 52, blur: 0.08 },
    act(lt, c) { SC.me.reset().place(0, 6, 0).pose({ head: [30, 0, 0] }).idle(c.t).setFace('happy'); peel(SC.shade, 0, 6.5, Math.PI, lt > c.w('thumbs') ? 0.3 : 0.02).pose({ aR: [170, 20] }).setFace('blank'); } });
  { const d = shot({ line: 'And yes. I asked Mia to dance. She said yes.', set: ST, sfx: [['sparkle', ['yes', 1], 0.6]], cam: frame(-1, 7, { size: 'wide', side: -8, dist: 0.7 }),
    act(lt, c) { const d = lt > c.w('dance'); SC.mia.reset().place(1.2, 7, d ? -Math.PI / 2 + Math.sin(c.t * 3) * 0.4 : -0.7).pose(d ? 'cheer' : 'shy').idle(c.t).setFace(d ? 'laugh' : 'cute'); SC.me.reset().place(-2.4, 7, Math.PI / 2 + (d ? Math.sin(c.t * 3) * 0.4 : 0)).pose(d ? 'flex' : { aR: [90, 10] }).idle(c.t).setFace(d ? 'laugh' : 'worried'); if (d) { SC.mia.jump((c.t * 1.5) % 1, 0.4); SC.me.jump((c.t * 1.5 + 0.5) % 1, 0.4); SC.shade.reset().place(-6, 9, Math.PI / 2).pose(Math.floor(c.t * 3) % 2 ? 'cheer' : 'flex').jump((c.t * 1.5) % 1, 0.5).setFace('blank'); SC.miaS.reset().place(4.8, 9, -Math.PI / 2).pose(Math.floor(c.t * 3 + 1) % 2 ? 'cheer' : 'flex').jump((c.t * 1.5 + 0.5) % 1, 0.5).setFace('blank'); } heart.at(lt - c.w('yes', 1), SC.mia, 2); } }); }
});
