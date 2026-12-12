// story.js: if you pretend to be sick, you turn green. A kid fakes a fever to skip a math test, goes pickle green,
// gets followed by frogs, tells the truth and fades back. Then the teacher fakes a cold.
import { start, shot as kitShot, frame, WORDS, cap, LIGHTS } from './core.js';
import { makeAvatar } from './avatar.js';
import { SETS, TEX, floor, tree, table, chair, bench, building, door, trashCan, bush } from './sets.js';
import { nightSky } from './night.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, grp, at, mat, glow, sign, rng, canvasTex, PRE } from './util.js';
import * as THREE from 'three';

const LOOK = {
  me: { seed: 391, skin: 'light', hair: 'messy', hairColor: '#7a4a22', top: 'hoodie', topColor: '#f2b01e', bottom: 'jeans', bottomColor: '#3f5f9a' },
  mom: { seed: 392, skin: 'light', hair: 'long', hairColor: '#7a4a22', top: 'cardigan', topColor: '#8a4fd0', inner: '#fff', sleeves: 'long', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.12 },
  sis: { seed: 393, skin: 'light', hair: 'ponytail', hairColor: '#7a4a22', top: 'dress', topColor: '#ff8fbd', bottom: 'skirt', bottomColor: '#ff8fbd', height: 1.06 },
  hill: { seed: 394, skin: 'tan', hair: 'bald', top: 'shirt', topColor: '#f4f4f4', bottom: 'slacks', bottomColor: '#4a4f5a', glasses: true, height: 1.14 },
  doc: { seed: 395, skin: 'deep', hair: 'short', hairColor: '#17110f', top: 'shirt', topColor: '#f4f4f4', sleeves: 'long', bottom: 'slacks', bottomColor: '#2f5f9a', glasses: true, height: 1.14 },
  max: { seed: 396, skin: 'brown', hair: 'spiky', hairColor: '#17110f', top: 'tee', topColor: '#e8413c', bottom: 'shorts', bottomColor: '#2b3a6b' },
  teach: { seed: 397, skin: 'fair', hair: 'bob', hairColor: '#e8b04a', top: 'cardigan', topColor: '#2e9e59', inner: '#fff', sleeves: 'long', bottom: 'skirt', bottomColor: '#2b2f38', height: 1.12 },
  k1: { seed: 398, skin: 'deep', hair: 'buns', hairColor: '#17110f', top: 'stripes', topColor: '#7fd0ff', stripe: '#fff', bottom: 'jeans', bottomColor: '#3f5f9a' },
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

// ───────── turning green: lerp the skin material toward pickle green ─────────
const GREEN = new THREE.Color('#5fc23a'), MINT = new THREE.Color('#9fe8b8');
function skinOf(av) { if (!av._skin) { av.root.traverse(o => { if (!av._skin && o.isMesh && o.geometry.type === 'LatheGeometry') av._skin = o.material; }); av._base = av._skin.color.clone(); PRE.push(() => av._skin.color.copy(av._base)); } return av._skin; }
function tint(av, k, to = GREEN) { const m = skinOf(av); m.color.copy(av._base).lerp(to, clamp(k)); return av; }
function makeFrog(parent) {
  const F = grp(), b = grp(); F.add(b);
  b.add(at(box(1.1, 0.7, 1.2, '#4fbf3a', 0.3), 0, 0.45, 0), at(box(0.9, 0.3, 0.6, '#c9f08a', 0.12), 0, 0.3, 0.35));
  for (const s of [-1, 1]) { b.add(at(box(0.36, 0.36, 0.36, '#4fbf3a', 0.15), s * 0.32, 0.9, 0.35), at(box(0.2, 0.22, 0.06, '#fff'), s * 0.32, 0.92, 0.54), at(box(0.1, 0.12, 0.04, '#17120f'), s * 0.32, 0.92, 0.58), at(box(0.3, 0.2, 0.7, '#3f9b2f', 0.08), s * 0.55, 0.15, -0.2)); }
  parent.add(F); prop(F);
  F.at = (x, z, ry, t, ph = 0, s = 1) => { F.show(); const h = Math.max(0, Math.sin(t * 7 + ph)); F.position.set(x, h * 0.9, z); F.rotation.y = ry; F.scale.setScalar(s); b.scale.set(1, 1 + h * 0.25, 1); return F; };
  return F;
}

start(() => {
  const ST = street(), room = SETS.bedroom({ poster: 'MATH\nIS FUN?' }), LR = SETS.livingRoom(), cls = SETS.classroom({ board: ['MATH TEST', 'MONDAY!'] });
  const SC = cast(ST, ['me', 'hill', 'max', 'mom']), RC = cast(room, ['me', 'mom', 'doc']), LC = cast(LR, ['me', 'mom', 'sis']), CC = cast(cls, ['me', 'teach', 'k1']);
  const frogs = [0, 1, 2, 3, 4, 5, 6, 7].map(() => makeFrog(ST.group));
  const bird = makeBird(ST.group, { body: '#e8413c', belly: '#ffd0a0', head: '#e8413c', beak: '#f2b01e' });
  const pickle = prop(grp(at(new THREE.Mesh(new THREE.CapsuleGeometry(0.7, 2.6, 6, 12), mat('#5a9a2a')), 0, 0, 0), ...[0, 1, 2, 3, 4, 5].map(i => at(new THREE.Mesh(new THREE.SphereGeometry(0.16, 6, 5), mat('#7fbf3a')), Math.cos(i * 2) * 0.68, -1.2 + i * 0.5, Math.sin(i * 2) * 0.68)))); room.group.add(pickle);
  const nose = prop(box(0.34, 0.3, 0.2, '#5fc23a', 0.08)); LC.me.head.add(nose); nose.position.set(0, 0.5, 0.66);
  const hw = prop(grp(at(box(1.6, 0.1, 2.1, '#fbfbf8'), 0, 0, 0), at(box(1.3, 0.02, 0.1, '#2d5fd0'), 0, 0.06, -0.5), at(box(1.3, 0.02, 0.1, '#2d5fd0'), 0, 0.06, 0), at(box(1.0, 0.02, 0.1, '#2d5fd0'), 0, 0.06, 0.5))); ST.group.add(hw);
  const test = prop(grp(at(box(2.2, 2.8, 0.06, '#fbfbf8'), 0, 0, 0), at(new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), new THREE.MeshBasicMaterial({ map: canvasTex(128, 128, (g, w) => { g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, w, w); g.fillStyle = '#2e9e59'; g.font = '900 110px Montserrat'; g.textAlign = 'center'; g.fillText('B', 64, 104); }), transparent: false })), 0, 0.2, 0.04))); cls.group.add(test);
  const phone = prop(box(0.3, 0.7, 0.12, '#17181c', 0.05)); LR.group.add(phone);
  const cough = makeEmote(ST.group, 'cough!', '#ffffff'), coughR = makeEmote(room.group, 'cough!', '#ffffff'), coughC = makeEmote(cls.group, 'cough cough', '#ffffff'), bangS = makeEmote(ST.group, '!!', '#ff3b3b'), heart = makeEmote(LR.group, '♥', '#ff3b6b');
  const spL = makeSparkles(LR.group, 3), spC = makeSparkles(cls.group, 4), puffC = makePuff(cls.group);
  const DOOR = [0, 4.4];

  // ═══════════════ THE RULE ═══════════════
  shot({ line: 'In this town, if you pretend to be sick, you turn green. For real.', set: ST, sfx: [['whoosh', 'town', 0.4], ['boing', 'green', 0.6]], cam: { pos: [20, 10, 30], look: [0, 3, 6], fov: 52, blur: 0.04, to: { pos: [12, 7, 24] }, ease: 'out' },
    act(lt, c) { const g = lt > c.w('green'); SC.hill.reset().place(2, 6, 0.3).pose(g ? 'shrug' : { aR: [130, -20] }).idle(c.t).setFace(g ? 'worried' : 'sus'); tint(SC.hill, g ? E.out(remap(lt, c.w('green'), c.w('green') + 0.5)) * 0.8 : 0, MINT); } });
  shot({ line: 'Last year, Mr. Hill faked a cold to skip work.', set: ST, sfx: [['pop', 'cold', 0.4]], cam: frame(2, 6, { size: 'medium', side: 10 }),
    act(lt, c) { SC.hill.reset().place(2, 6, 0).pose({ aR: [135, -25], head: [10, 0, 0] }).idle(c.t).setFace('sus'); cough.at(lt - c.w('cold'), SC.hill, 1.2); } });
  shot({ line: 'He was mint green for a week.', set: ST, sfx: [['boing', 'mint', 0.5]], cam: frame(2, 6, { size: 'close', side: -10, push: 0.05 }),
    act(lt, c) { tint(SC.hill, 0.85, MINT); SC.hill.reset().place(2, 6, 0).pose('slump').idle(c.t).setFace('sad'); } });
  shot({ line: 'My sister faked a stomachache before her piano recital. Lime green.', set: LR, sfx: [['boing', 'Lime', 0.5]], cam: frame(-4, -1, { size: 'medium', side: 10 }),
    act(lt, c) { const g = lt > c.w('Lime'); tint(LC.sis, g ? 1 : 0); LC.sis.reset().place(-4, -1, 0).pose({ aL: [60, -30], aR: [60, -30], lean: [12, 0] }).idle(c.t).setFace(g ? 'shock' : 'cry'); } });
  shot({ line: 'So I should have known better.', set: room, light: 'night', cam: frame(2, 3, { size: 'close', side: 10 }),
    act(lt, c) { RC.me.reset().place(2, 3, 0).pose('shrug').idle(c.t).setFace('smirk'); } });
  shot({ line: "But the math test was on Monday, and I hadn't studied at all.", set: cls, sfx: [['thud', 'Monday', 0.5]], cam: { pos: [-3, 5.6, 3], look: [-3, 3.6, 9.9], fov: 54, blur: 0.04 },
    act(lt, c) { CC.me.reset().place(cls.seats[1][0], cls.seats[1][1], Math.PI).sit(1.5).idle(c.t).setFace(lt > c.w('studied') ? 'scream' : 'shock'); } });

  // ═══════════════ FAKING ═══════════════
  shot({ line: 'Sunday night, I coughed really loud so Mom could hear.', set: room, light: 'night', sfx: [['pop', 'coughed', 0.5], ['pop', 'loud', 0.5]], cam: { pos: [-1, 6, 10], look: [-7, 3, -1], fov: 52, blur: 0.04 },
    act(lt, c) { RC.me.reset().place(-8, -0.6, 0).sit(2.3).pose({ aR: [130, -25], head: [-10, 0, 0] }).idle(c.t).setFace('scream'); coughR.at(lt - c.w('coughed'), RC.me, 1.0); coughR.at(lt - c.w('loud'), RC.me, 1.0); } });
  shot({ line: 'Monday morning, my hands were a little green.', set: room, sfx: [['pop', 'green', 0.5]], cam: frame(-8, -0.6, { size: 'close', side: 14, y: 0.3 }),
    act(lt, c) { tint(RC.me, 0.38); RC.me.reset().place(-8, -0.6, 0).sit(2.3).pose({ aL: [70, -10], aR: [70, -10], head: [28, 0, 0] }).idle(c.t).setFace('wow'); } });
  shot({ line: 'I told Mom I had a fever. Greener.', set: room, sfx: [['boing', 'Greener', 0.5]], cam: { pos: [-3, 6, 12], look: [-5.5, 3.4, 0], fov: 52, blur: 0.04 },
    act(lt, c) { const g = remap(lt, c.w('Greener'), c.w('Greener') + 0.4); tint(RC.me, lerp(0.38, 0.55, g)); RC.me.reset().place(-8, -0.6, 0).sit(2.3).pose({ aR: [150, -10] }).idle(c.t).setFace(g > 0 ? 'shock' : 'sad');
      RC.mom.reset().place(-3, 1.5, -1.2).pose('hips').idle(c.t).setFace(g > 0 ? 'sus' : 'worried'); } });
  shot({ line: 'I said my throat hurt. Even greener.', set: room, sfx: [['boing', 'greener', 0.6]], cam: frame(-8, -0.6, { size: 'face', side: 8, y: 0.3 }),
    act(lt, c) { const g = remap(lt, c.w('greener'), c.w('greener') + 0.4); tint(RC.me, lerp(0.55, 0.8, g)); RC.me.reset().place(-8, -0.6, 0).sit(2.3).pose('slump').idle(c.t).setFace(g > 0 ? 'scream' : 'sad'); } });
  shot({ line: 'By evening, I was the color of a pickle.', set: room, light: 'night', sfx: [['boing', 'pickle', 0.5]], cam: frame(2.6, 3, { size: 'medium', side: 6 }),
    act(lt, c) { tint(RC.me, 1); RC.me.reset().place(1.8, 3, 0).idle(c.t).setFace('blank'); if (lt > c.w('pickle')) pickle.show().position.set(4.6, 4.4, 3); } });
  shot({ line: 'Frogs started following me around the yard.', set: ST, sfx: [['boing', 'Frogs', 0.4], ['boing', 'yard', 0.4]], cam: { pos: [4, 6, 22], look: [6, 1.6, 6.5], fov: 54, blur: 0.03 },
    act(lt, c) { tint(SC.me, 1); const x = 6 - lt * 1.6; SC.me.reset().place(x, 7, -Math.PI / 2).walk(c.t, 0.5).setFace('worried');
      frogs.forEach((f, i) => f.at(x + 3 + (i % 4) * 1.6, 5.6 + Math.floor(i / 4) * 2.2 + (i % 2) * 0.5, -Math.PI / 2, c.t, i * 0.8)); } });
  shot({ line: 'A bird tried to land on my head because it thought I was a bush.', set: ST, sfx: [['whoosh', 'land', 0.5], ['thud', 'head', 0.4], ['boing', 'bush', 0.5]], cam: frame(2, 7, { size: 'medium', side: -12 }),
    act(lt, c) { tint(SC.me, 1); const k = E.out(remap(lt, 0, c.w('head'))); const top = 5.6; bird.at(lerp(-8, 2, k), lerp(9, top, k), 7, Math.PI / 2 * (1 - k), c.t, { flap: k < 1 });
      SC.me.reset().place(2, 7, 0).idle(c.t).setFace(lt > c.w('head') ? 'scream' : 'worried'); frogs.forEach((f, i) => f.at(-2 + i * 1.2, 9.5, 0, c.t, i)); bangS.at(lt - c.w('head'), SC.me, 1.0); } });
  shot({ line: 'Mom called the doctor.', set: LR, sfx: [['ding', 'doctor', 0.5]], cam: frame(2, 1, { size: 'medium', side: 10 }),
    act(lt, c) { LC.mom.reset().place(2, 1, 0).pose({ aR: [150, -5], head: [0, 0, 10] }).idle(c.t).setFace('worried'); phone.show().position.set(1.35, 5.3, 1.2); } });
  shot({ line: 'The doctor took one look at me.', set: room, light: 'night', cam: { pos: [0, 5.5, 13], look: [-3, 3.6, 1], fov: 50, blur: 0.04 },
    act(lt, c) { tint(RC.me, 1); RC.me.reset().place(-6, 2, 0.7).idle(c.t).setFace('worried'); RC.doc.reset().place(0, 2.5, -1.2).pose('idle').idle(c.t).setFace('serious'); } });
  shot({ line: 'And said, this is a really bad case of lying.', set: room, light: 'night', sfx: [['thud', 'lying', 0.5]], cam: frame(0, 2.5, { size: 'medium', facing: -1.2, side: -14 }),
    act(lt, c) { RC.doc.reset().place(0, 2.5, -1.2).pose(lt > c.w('lying') ? 'hips' : 'open').idle(c.t).setFace(lt > c.w('lying') ? 'smug' : 'serious'); } });

  // ═══════════════ MAX ═══════════════
  shot({ line: 'Then my best friend Max came by with my homework.', set: ST, sfx: [['ding', 'Max', 0.5]], cam: { pos: [7, 5, 16], look: [0, 3.2, 4.5], fov: 50, blur: 0.04 },
    act(lt, c) { tint(SC.me, 1); SC.me.reset().place(-1.4, 4.2, 0.5).idle(c.t).setFace('shy'); const k = E.out(remap(lt, 0, c.w('homework'))); SC.max.reset().place(lerp(9, 2.2, k), 6.2, -Math.PI / 2 + 0.5 * k).pose('carry').walk(k < 1 ? c.t : 0).setFace('smile');
      hw.show().position.set(lerp(9, 2.2, k) - 1.6, 3.4, 6.4 + 0.4); } });
  shot({ line: "He said everyone missed me, and the test got moved to Friday so I wouldn't miss it.", set: ST, cam: frame(2.2, 6.2, { size: 'close', facing: -1.0, side: 12 }),
    act(lt, c) { SC.max.reset().place(2.2, 6.2, -1.0).pose('open').idle(c.t).setFace('talk'); } });
  shot({ line: 'That made me feel worse than being green.', set: ST, sfx: [['sad', 'worse', 0.5]], cam: frame(-1.4, 4.2, { size: 'face', facing: 0.5, side: -8, push: 0.05 }),
    act(lt, c) { tint(SC.me, 1); SC.me.reset().place(-1.4, 4.2, 0.5).idle(c.t).setFace('cry'); } });
  shot({ line: "So I told Mom the truth. I wasn't sick. I was scared of the test.", set: LR, sfx: [['sad', 'scared', 0.4]], cam: frame(-0.5, 1, { size: 'medium', side: 10, dist: 1.35 }),
    act(lt, c) { tint(LC.me, 1 - remap(lt, c.w('truth'), c.d) * 0.3); LC.me.reset().place(-2.4, 1, 0.9).pose('shy').idle(c.t).setFace('cry'); LC.mom.reset().place(1.4, 1, -0.9).pose(lt > c.w('scared') ? 'hug' : 'idle').idle(c.t).setFace(lt > c.w('scared') ? 'smile' : 'worried'); heart.at(lt - c.w('scared'), LC.mom, 1.4); } });
  shot({ line: 'And slowly, I turned back to normal.', set: LR, sfx: [['sparkle', 'normal', 0.6]], cam: frame(-1, 1, { size: 'close', side: -8 }),
    act(lt, c) { tint(LC.me, 0.7 * (1 - remap(lt, 0, c.w('normal') + 0.3))); LC.me.reset().place(-1, 1, 0).pose('open').idle(c.t).setFace('wow'); spL.at(lt - c.w('slowly'), [-1, 0, 1], 1.1); } });
  shot({ line: 'Except my nose. My nose stayed green for two days.', set: LR, sfx: [['boing', ['nose', 1], 0.5]], cam: frame(-1, 1, { size: 'face', side: 6, push: 0.06 }),
    act(lt, c) { nose.show(); LC.me.reset().place(-1, 1, 0).idle(c.t).setFace(lt > c.w('stayed') ? 'sus' : 'smile'); } });

  // ═══════════════ FRIDAY ═══════════════
  shot({ line: 'I studied all week and got a B on Friday.', set: cls, sfx: [['ding', 'B', 0.6]], cam: { pos: [2, 6.5, 22], look: [0, 4, 8], fov: 52, blur: 0.04 },
    act(lt, c) { cls.desks.visible = false; const b = lt > c.w('B'); CC.me.reset().place(0, 9, 0).pose(b ? 'cheer' : 'carry').idle(c.t).setFace(b ? 'laugh' : 'worried'); test.show().position.set(0, b ? 8.6 : 4.0, 10.4); spC.at(lt - c.w('B'), [0, 0, 9], 1.2); } });
  shot({ line: "On the way out, my teacher said she couldn't make it to parents' night.", set: cls, cam: frame(6, 3, { size: 'medium', facing: -0.4, side: 10 }),
    act(lt, c) { cls.desks.visible = false; CC.teach.reset().place(6, 3, -0.4).pose('open').idle(c.t).setFace('talk'); CC.me.reset().place(1, 5, 0.6).idle(c.t).setFace('smile'); } });
  shot({ line: 'Because she had a cold.', set: cls, sfx: [['pop', 'cold', 0.5]], cam: frame(6, 3, { size: 'close', facing: -0.4, side: -8 }),
    act(lt, c) { cls.desks.visible = false; CC.teach.reset().place(6, 3, -0.4).pose({ aR: [135, -25] }).idle(c.t).setFace('sus'); coughC.at(lt - c.w('cold'), CC.teach, 1.2); } });
  shot({ line: 'And she turned green.', set: cls, sfx: [['boing', 'green', 0.6]], cam: frame(4, 4, { size: 'medium', facing: 0, side: 0, dist: 1.6 }),
    act(lt, c) { cls.desks.visible = false; const g = E.out(remap(lt, c.w('green') - 0.1, c.w('green') + 0.4)); tint(CC.teach, g); CC.teach.reset().place(6, 3, -0.4).pose(g > 0.5 ? 'shrug' : 'idle').idle(c.t).setFace(g > 0.5 ? 'shock' : 'sus'); CC.me.reset().place(1, 5, 0.6).idle(c.t).setFace(g > 0.5 ? 'laugh' : 'smile'); } });
});
