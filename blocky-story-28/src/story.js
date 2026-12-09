// story.js: every time you say you're fine when you're not, you lose a little color. The brightest kid in class goes gray,
// until his best friend asks what is actually going on.
import { start, shot as kitShot, frame, WORDS, cap, LIGHTS } from './core.js';
import { makeAvatar } from './avatar.js';
import { SETS, TEX, floor, tree, table, chair, bench, building, door, trashCan, lampPost } from './sets.js';
import { nightSky } from './night.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, grp, at, mat, glow, sign, rng, canvasTex, PRE } from './util.js';
import * as THREE from 'three';

const G = '#8f949c', GS = '#a3a7ae', GD = '#6f747c';
// Ollie in five stages of gray: 0 bright orange ... 4 an old photo
const OL = (k) => ({ seed: 341, skin: k >= 4 ? GS : 'tan', hair: 'curly', hairColor: k >= 3 ? GD : '#c9822a', top: 'hoodie', topColor: k >= 2 ? G : '#ff8a1e', bottom: 'jeans', bottomColor: k >= 2 ? GD : '#3f5f9a', shoe: k >= 1 ? GS : '#ff8a1e', sole: k >= 1 ? GD : '#f4f4f4' });
const LOOK = {
  me: { seed: 342, skin: 'deep', hair: 'buzz', hairColor: '#17110f', top: 'stripes', topColor: '#2f7de1', stripe: '#ffffff', bottom: 'joggers', bottomColor: '#2b2f38' },
  ol0: OL(0), ol1: OL(1), ol2: OL(2), ol3: OL(3), ol4: OL(4),
  uncle: { seed: 343, skin: 'light', hair: 'short', hairColor: '#8f949c', top: 'shirt', topColor: '#2e9e59', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.15 },
  teach: { seed: 344, skin: 'light', hair: 'bob', hairColor: '#6b3a1f', top: 'cardigan', topColor: '#7b3fc4', inner: '#f4f4f4', sleeves: 'long', bottom: 'skirt', bottomColor: '#2b2f38', glasses: true, height: 1.1 },
  k1: { seed: 345, skin: 'fair', hair: 'ponytail', hairColor: '#e8b04a', top: 'tee', topColor: '#ff6fae', bottom: 'jeans', bottomColor: '#3f5f9a', shoe: GS },
  k2: { seed: 346, skin: 'brown', hair: 'spiky', hairColor: '#17110f', top: 'hoodie', topColor: '#2e9e59', bottom: 'shorts', bottomColor: '#2b3a6b' },
  k3: { seed: 347, skin: 'tan', hair: 'buns', hairColor: '#17110f', top: 'stripes', topColor: '#ffd23f', stripe: '#e84b6a', bottom: 'skirt', bottomColor: '#7b3fc4', shoe: GS },
  dad: { seed: 348, skin: 'tan', hair: 'short', hairColor: '#2b1b14', top: 'shirt', topColor: '#3d6fe0', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.15 },
  mom: { seed: 349, skin: 'tan', hair: 'long', hairColor: '#2b1b14', top: 'cardigan', topColor: '#e84b6a', inner: '#f4f4f4', sleeves: 'long', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.12 },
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

start(() => {
  const ST = street(), cls = SETS.classroom({ board: ['MATH TEST', 'today'] }), cafe = SETS.cafeteria({ menu: 'TODAY: NOODLES' }), hall = SETS.hallway({ banner: 'ART\nWEEK', bannerBg: '#ff8a1e' });
  const OLS = ['ol0', 'ol1', 'ol2', 'ol3', 'ol4'];
  const SC = cast(ST, ['me', 'uncle', 'dad', 'mom', ...OLS]), CC = cast(cls, ['me', 'teach', 'k1', 'k2', 'k3', ...OLS]), FC = cast(cafe, ['me', 'k1', 'k2', ...OLS]), HC = cast(hall, ['me', 'k1', 'k3', ...OLS]);
  const ol = (set, k) => set[OLS[clamp(Math.round(k), 0, 4)]];
  const dog = makeDog(ST.group, { color: '#e8a04a', size: 0.8 });
  const testF = prop(sign('F', 1.2, 1.4, { bg: '#ffffff', fg: '#e8413c' })); CC.ol3.handR.add(testF); testF.position.set(0, -0.4, 0.5); testF.rotation.x = -1.2;
  const tray = prop(grp(at(box(2.4, 0.1, 1.6, '#ff9f2e', 0.04), 0, 0, 0), at(box(0.9, 0.3, 0.9, '#f4efe6'), 0.4, 0.2, 0))); cafe.group.add(tray);
  const spS = makeSparkles(ST.group, 4), spF = makeSparkles(cafe.group, 5), shout = [makeEmote(ST.group, '!!', '#ff3b30'), makeEmote(ST.group, '#@!', '#ff3b30')], dots = makeEmote(cafe.group, '...', '#ffffff'), heart = makeEmote(ST.group, '♥', '#ff3b6b');
  const fakeAv = (x, y, z, s = 1) => ({ root: { scale: { x: s }, position: new THREE.Vector3(x, y, z) } });
  const OH = 14;   // Ollie's house (x = 14 on the near row)
  const SEAT = [[-17.4, 3.4], [-12.6, 3.4]];   // cafeteria: table at x = -15, z = 6, chairs on the near side

  // ═══════════════ THE RULE ═══════════════
  shot({ line: "In this town, every time you say you're fine when you're not, you lose a little color.", set: hall, sfx: [['fall', 'color', 0.6]], cam: frame(0, 1.5, { size: 'wide', side: 8, dist: 0.85 }),
    act(lt, c) { HC.k1.reset().place(-3, 1.5, 0.4).idle(c.t).talk(c.t, lt < c.w('fine') + 0.4 ? 0.6 : 0).setFace('smile'); HC.k3.reset().place(3, 1.8, -0.4).idle(c.t).setFace('neutral'); } });
  shot({ line: 'Most people have a few gray spots.', set: hall, cam: { pos: [-1, 2.4, 10], look: [-1.5, 0.8, 1.5], fov: 50, blur: 0.3 },
    act(lt, c) { HC.k1.reset().place(-3, 1.5, 0.4).idle(c.t).setFace('smile'); HC.k3.reset().place(1, 1.8, -0.4).idle(c.t).setFace('neutral'); } });
  shot({ line: "My uncle has a gray mustache, but that's just age.", set: ST, cam: frame(0, 6, { size: 'close', h: 1.15, side: 8 }),
    act(lt, c) { SC.uncle.reset().place(0, 6, 0).idle(c.t).talk(c.t, 0.4).setFace(lt > c.w('age') ? 'smug' : 'smile'); } });
  shot({ line: 'My best friend Ollie, though, was always bright orange.', set: cls, sfx: [['sparkle', 'orange', 0.5]], cam: frame(0, 0.5, { size: 'full', side: 8 }),
    act(lt, c) { cls.desks.visible = false; CC.ol0.reset().place(0, 0.5, 0).pose('cheer').idle(c.t).setFace('grin'); } });
  shot({ line: 'The happiest color in our class.', set: cls, cam: frame(0, 0.5, { size: 'wide', side: -8, dist: 0.85 }),
    act(lt, c) { cls.desks.visible = false; CC.ol0.reset().place(0, 0.5, 0).pose('flex').idle(c.t).setFace('laugh'); [[CC.k1, -4.5], [CC.k2, 4.5], [CC.me, -8]].forEach(([a, x], i) => a.reset().place(x, 1.5, -x * 0.06).idle(c.t + i).setFace('laugh')); } });

  // ═══════════════ GRAYING ═══════════════
  shot({ line: 'He even had orange sneakers. Custom ones.', set: cls, sfx: [['pop', 'sneakers', 0.4]], cam: { pos: [2.5, 2.6, 8], look: [0, 1, 0.5], fov: 46, blur: 0.3 },
    act(lt, c) { cls.desks.visible = false; CC.ol0.reset().place(0, 0.5, 0).pose({ lR: lt > c.w('custom') ? 40 : 0 }).idle(c.t).setFace('grin'); } });
  shot({ line: 'Then his parents started fighting.', set: ST, sfx: [['thud', 'fighting', 0.6]], cam: { pos: [OH + 5, 6, 18], look: [OH, 4, 1], fov: 52, blur: 0.05 },
    act(lt, c) { shout[0].at(lt - c.w('started'), fakeAv(OH - 3.2, -2.5, 2.3, 0.8), 9); shout[1].at(lt - c.w('fighting'), fakeAv(OH + 3.2, -2.5, 2.3, 0.8), 9); SC.ol0.reset().place(OH, 6.5, 0).idle(c.t).setFace('worried'); } });
  shot({ line: "Ollie said, I'm fine.", set: ST, sfx: [['pop', 'fine', 0.4]], cam: frame(OH, 6.5, { size: 'close', side: -8 }),
    act(lt, c) { SC.ol0.reset().place(OH, 6.5, 0).idle(c.t).talk(c.t, 0.6).setFace('smile'); } });
  shot({ line: 'His shoes turned gray.', set: ST, sfx: [['fall', 'gray', 0.6]], cam: { pos: [OH + 3, 2.4, 13.5], look: [OH, 1, 6.5], fov: 46, blur: 0.3 },
    act(lt, c) { ol(SC, lt > c.w('gray') ? 1 : 0).reset().place(OH, 6.5, 0).idle(c.t).setFace('smile'); } });
  shot({ line: 'His dog ran away for two days.', set: ST, sfx: [['whoosh', 'ran', 0.5]], cam: { pos: [OH + 14, 6, 20], look: [OH, 2, 8], fov: 52, blur: 0.04 },
    act(lt, c) { dog.at(OH + 2 + lt * 7, 9, Math.PI / 2, c.t, { walk: true }); SC.ol1.reset().place(OH, 6.5, 0.6).pose('reach').idle(c.t).setFace('worried'); } });
  shot({ line: "I'm fine.", set: ST, cam: frame(OH, 6.5, { size: 'face', side: 8, push: 0.05 }),
    act(lt, c) { SC.ol1.reset().place(OH, 6.5, 0).idle(c.t).talk(c.t, 0.6).setFace('smile'); } });
  shot({ line: 'His shirt went gray.', set: ST, sfx: [['fall', 'gray', 0.6]], cam: frame(OH, 6.5, { size: 'medium', side: -8 }),
    act(lt, c) { ol(SC, lt > c.w('gray') ? 2 : 1).reset().place(OH, 6.5, 0).idle(c.t).setFace('smile'); } });
  shot({ line: 'He failed a math test.', set: cls, sfx: [['sad', 'failed', 0.5]], cam: frame(0, 0.5, { size: 'medium', side: 10 }),
    act(lt, c) { cls.desks.visible = false; CC.ol2.reset().place(0, 0.5, 0).pose({ aR: [60, -10] }).idle(c.t).setFace('sad'); CC.ol2.handR.add(testF); testF.show(); } });
  shot({ line: "I'm fine. Totally fine.", set: cls, cam: frame(0, 0.5, { size: 'close', side: -8 }),
    act(lt, c) { cls.desks.visible = false; CC.ol2.reset().place(0, 0.5, 0).pose('shrug').idle(c.t).talk(c.t, 0.6).setFace('grin'); } });
  shot({ line: 'His hair. His hands. His face.', set: cls, sfx: [['fall', 'hair', 0.5], ['fall', 'hands', 0.5], ['fall', 'face', 0.5]], cam: frame(0, 0.5, { size: 'medium', side: 6, push: 0.04 }),
    act(lt, c) { const k = lt > c.w('face') ? 4 : lt > c.w('hair') ? 3 : 2; ol(CC, k).reset().place(0, 0.5, 0).idle(c.t, 0.4).setFace('neutral'); } });
  shot({ line: 'By Friday, Ollie looked like an old photo.', set: hall, cam: frame(0, 1.5, { size: 'full', side: 10 }),
    act(lt, c) { HC.ol4.reset().place(0, 1.5, 0).pose('slump').idle(c.t, 0.3).setFace('blank'); } });
  shot({ line: 'You could barely see him against the wall.', set: hall, cam: frame(5, -3.5, { size: 'full', side: 6 }),
    act(lt, c) { HC.ol4.reset().place(5, -3.6, 0).pose('slump').idle(c.t, 0.3).setFace('blank'); } });
  shot({ line: "Teachers didn't notice. Everyone was busy.", set: hall, cam: frame(0, 1.5, { size: 'wide', side: -8, dist: 0.9 }),
    act(lt, c) { HC.ol4.reset().place(0, 1.5, 0).pose('slump').idle(c.t, 0.3).setFace('blank'); HC.k1.reset().place(-6 + lt * 3, 3, Math.PI / 2).walk(c.t).setFace('smile'); HC.k3.reset().place(6 - lt * 3, 3.5, -Math.PI / 2).walk(c.t + 1).setFace('smile'); } });
  shot({ line: 'But I did.', set: hall, cam: frame(-4, 1.5, { size: 'close', side: 10 }),
    act(lt, c) { HC.me.reset().place(-4, 1.5, 0.8).idle(c.t).setFace('worried'); } });

  // ═══════════════ LUNCH ═══════════════
  shot({ line: "So I sat next to him at lunch, and I didn't ask if he was fine.", set: cafe, cam: { pos: [-13, 8.5, 17], look: [-15, 3.6, 3.4], fov: 52, blur: 0.05 },
    act(lt, c) { FC.ol4.reset().place(SEAT[1][0], SEAT[1][1], 0).sit(1.5).idle(c.t, 0.3).setFace('blank'); const k = E.inOut(remap(lt, 0, c.w('lunch'))); FC.me.reset().place(lerp(-22, SEAT[0][0], k), lerp(1, SEAT[0][1], k), k < 1 ? Math.PI / 2 : 0); if (k < 1) FC.me.walk(c.t); else FC.me.sit(1.5); FC.me.idle(c.t).setFace('serious'); } });
  shot({ line: 'I asked him what was actually going on.', set: cafe, cam: { pos: [SEAT[0][0] + -1.4, 6, 10.5], look: [SEAT[0][0], 4.4, 3.4], fov: 44, blur: 0.25, push: 0.03 },
    act(lt, c) { FC.me.reset().place(SEAT[0][0], SEAT[0][1], 0.6).sit(1.5).idle(c.t).talk(c.t, 0.6).setFace('serious'); } });
  shot({ line: "He didn't answer.", set: cafe, cam: { pos: [SEAT[1][0] + 1.4, 6, 10.5], look: [SEAT[1][0], 4.4, 3.4], fov: 44, blur: 0.25, push: 0.03 },
    act(lt, c) { FC.ol4.reset().place(SEAT[1][0], SEAT[1][1], -0.3).sit(1.5).idle(c.t, 0.2).setFace('blank'); dots.at(lt - 0.2, FC.ol4, 9); } });
  shot({ line: 'Then he did. For like an hour.', set: cafe, cam: { pos: [-17, 8.5, 17], look: [-15, 3.6, 3.4], fov: 52, blur: 0.05 },
    act(lt, c) { FC.ol4.reset().place(SEAT[1][0], SEAT[1][1], -0.5).sit(1.5).pose(Math.floor(c.t * 1.5) % 2 ? 'open' : 'shrug').idle(c.t).talk(c.t).setFace('sad'); FC.me.reset().place(SEAT[0][0], SEAT[0][1], 0.5).sit(1.5).idle(c.t).setFace('serious'); } });
  shot({ line: 'He talked about his parents. The yelling. The dog.', set: cafe, cam: { pos: [SEAT[1][0] + 1.0, 6, 10.5], look: [SEAT[1][0], 4.4, 3.4], fov: 50, blur: 0.25, push: 0.03 },
    act(lt, c) { FC.ol4.reset().place(SEAT[1][0], SEAT[1][1], -0.4).sit(1.5).pose('open').idle(c.t).talk(c.t).setFace(lt > c.w('dog') ? 'cry' : 'sad'); } });
  shot({ line: 'And with every true word, a little color came back.', set: cafe, sfx: [['sparkle', 'color', 0.6]], cam: { pos: [SEAT[1][0] + -1.0, 6, 10.5], look: [SEAT[1][0], 4.4, 3.4], fov: 50, blur: 0.25, push: 0.03 },
    act(lt, c) { const k = lt > c.w('color') ? 3 : 4; ol(FC, k).reset().place(SEAT[1][0], SEAT[1][1], -0.2).sit(1.5).idle(c.t).talk(c.t, 0.5).setFace(k < 4 ? 'wow' : 'sad'); spF.at(lt - c.w('color'), [SEAT[1][0], 0.8, SEAT[1][1]], 0.9); } });
  shot({ line: 'Orange on his shoes. Orange on his sleeves.', set: cafe, sfx: [['pop', 'shoes', 0.5], ['pop', 'sleeves', 0.5]], cam: { pos: [-14, 8, 16], look: [-15, 3.6, 3.4], fov: 52, blur: 0.05 },
    act(lt, c) { const k = lt > c.w('sleeves') ? 1 : lt > c.w('shoes') ? 2 : 3; ol(FC, k).reset().place(SEAT[1][0], SEAT[1][1], -0.5).sit(1.5).idle(c.t).setFace('happy'); FC.me.reset().place(SEAT[0][0], SEAT[0][1], 0.5).sit(1.5).idle(c.t).setFace('grin'); } });

  // ═══════════════ AFTER ═══════════════
  shot({ line: 'His dog came home that weekend.', set: ST, sfx: [['boing', 'home', 0.5]], cam: frame(OH, 6.5, { size: 'wide', side: 10, dist: 0.7 }),
    act(lt, c) { const k = E.out(remap(lt, 0, c.w('home'))); dog.at(lerp(OH + 12, OH + 1.6, k), 6.6, -Math.PI / 2, c.t, { walk: k < 1, wag: true, happy: true }); SC.ol1.reset().place(OH - 1.5, 6.5, Math.PI / 2).pose(k > 0.9 ? 'hug' : 'cheer').idle(c.t).setFace('laugh'); } });
  shot({ line: 'His parents are still figuring it out.', set: ST, cam: { pos: [OH + 5, 5, 18], look: [OH, 3.5, 3], fov: 52, blur: 0.05 },
    act(lt, c) { SC.dad.reset().place(OH - 2.2, 3.4, 0.3).pose('shrug').idle(c.t).talk(c.t, 0.5).setFace('sad'); SC.mom.reset().place(OH + 2.2, 3.4, -0.3).pose({ aL: [80, -60], aR: [80, -60] }).idle(c.t).setFace('neutral'); } });
  shot({ line: 'Some nights are loud. Some are quiet.', set: ST, sfx: [['thud', 'loud', 0.4]], cam: { pos: [OH + 6, 9, 22], look: [OH, 4, 0], fov: 52, blur: 0.04 },
    act(lt, c) { if (lt < c.w('some', 1)) shout[0].at(lt - c.w('loud'), fakeAv(OH - 3.2, -2.5, 2.3, 0.8), 9); } });
  shot({ line: "But Ollie's orange again. Mostly.", set: ST, sfx: [['sparkle', 'orange', 0.6]], cam: frame(OH, 6.5, { size: 'full', side: -8 }),
    act(lt, c) { ol(SC, lt > c.w('mostly') ? 1 : 0).reset().place(OH, 6.5, 0).pose(lt > c.w('mostly') ? 'shrug' : 'cheer').idle(c.t).setFace('grin'); spS.at(lt - c.w('orange'), [OH, 0, 6.5], 1); } });
  { const d = shot({ line: "And now when someone in our class says I'm fine, we check their shoes.", set: cls, sfx: [['pop', 'shoes', 0.6]], cam: frame(-1, 1, { size: 'wide', side: 8, dist: 0.8 }),
    act(lt, c) { cls.desks.visible = false; const look = lt > c.w('check'); CC.k3.reset().place(-1, 1, 0).idle(c.t).talk(c.t, lt < c.w('fine') + 0.3 ? 0.6 : 0).setFace(look ? 'worried' : 'smile'); CC.ol1.reset().place(-5, 1.6, 0.5).pose(look ? { head: [30, 0, 0] } : 'idle').idle(c.t).setFace('sus'); CC.me.reset().place(3, 1.6, -0.5).pose(look ? { head: [30, 0, 0] } : 'idle').idle(c.t).setFace('sus'); } }); }
});
