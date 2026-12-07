// story.js: every broken promise puts a crack in the moon. A big brother cracks it so badly a piece falls into the lake,
// then keeps one promise every day until it starts to heal.
import { start, shot as kitShot, frame, WORDS, cap, LIGHTS } from './core.js';
import { makeAvatar } from './avatar.js';
import { SETS, TEX, floor, tree, table, chair, bench, building, door, trashCan, lampPost } from './sets.js';
import { nightSky } from './night.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, grp, at, mat, glow, sign, rng, canvasTex, PRE } from './util.js';
import * as THREE from 'three';

const LOOK = {
  me: { seed: 311, skin: 'brown', hair: 'short', hairColor: '#17110f', top: 'hoodie', topColor: '#2f5f9a', bottom: 'jeans', bottomColor: '#3f5f9a' },
  lily: { seed: 312, skin: 'brown', hair: 'buns', hairColor: '#17110f', top: 'stripes', topColor: '#ff9ad1', stripe: '#ffffff', bottom: 'shorts', bottomColor: '#7b3fc4', height: 0.74 },
  lilyPJ: { seed: 312, skin: 'brown', hair: 'buns', hairColor: '#17110f', top: 'tee', topColor: '#bfe3ff', bottom: 'slacks', bottomColor: '#bfe3ff', height: 0.74 },
  jake: { seed: 313, skin: 'fair', hair: 'spiky', hairColor: '#e8b04a', top: 'tee', topColor: '#e8413c', bottom: 'shorts', bottomColor: '#2b3a6b' },
  peters: { seed: 314, skin: 'light', hair: 'short', hairColor: '#6b3a1f', top: 'vest', topColor: '#f2b01e', bottom: 'cargo', bottomColor: '#5a5f6a', height: 1.14 },
  mayor: { seed: 315, skin: 'tan', hair: 'swoop', hairColor: '#d9d9d9', top: 'suit', topColor: '#2b2f38', tie: '#e8413c', sleeves: 'long', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.15 },
  mom: { seed: 316, skin: 'brown', hair: 'long', hairColor: '#17110f', top: 'cardigan', topColor: '#2e9e59', inner: '#f4f4f4', sleeves: 'long', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.12 },
  nb: { seed: 317, skin: 'fair', hair: 'bob', hairColor: '#c9822a', top: 'sweater', topColor: '#8a4fd0', sleeves: 'long', bottom: 'jeans', bottomColor: '#3f5f9a', height: 1.1 },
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
function bike() { const g = grp(); for (const z of [-1.6, 1.6]) { const w = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.12, 8, 20), mat('#17181c')); w.rotation.y = Math.PI / 2; w.position.set(0, 1.1, z); g.add(w); } g.add(at(box(0.15, 0.15, 3.2, '#e8413c'), 0, 1.8, 0), at(box(0.15, 1.2, 0.15, '#e8413c'), 0, 1.6, -0.6), at(box(0.5, 0.15, 0.9, '#17181c'), 0, 2.3, -0.6), at(box(1.4, 0.12, 0.12, '#17181c'), 0, 2.6, 1.3)); return g; }
function swingSet() { const g = grp(); for (const x of [-4, 4]) for (const z of [-1.2, 1.2]) { const l = box(0.3, 8, 0.3, '#e84b6a'); l.position.set(x, 3.8, z); l.rotation.x = z > 0 ? -0.15 : 0.15; g.add(l); } g.add(at(box(8.6, 0.35, 0.35, '#e84b6a'), 0, 7.7, 0)); const piv = grp(at(box(0.08, 5.4, 0.08, '#9aa0a8'), -0.8, -2.7, 0), at(box(0.08, 5.4, 0.08, '#9aa0a8'), 0.8, -2.7, 0), at(box(2, 0.2, 0.9, '#2b2f38'), 0, -5.45, 0)); piv.position.set(0, 7.6, 0); g.add(piv); g.piv = piv; return g; }

// ───────── the moon: a big glowing sprite placed in front of whatever camera the shot uses; cracks drawn per count ─────────
const CRACKS = (() => { const r = rng(17), out = []; for (let i = 0; i < 10; i++) { const a = r() * Math.PI * 2; let x = 256 + Math.cos(a) * (40 + r() * 80), y = 256 + Math.sin(a) * (40 + r() * 80); const pts = [[x, y]]; for (let j = 0; j < 6; j++) { const b = a + (r() - 0.5) * 1.4; x += Math.cos(b) * 32; y += Math.sin(b) * 32; pts.push([x, y]); } out.push(pts); } return out; })();
const moonTex = {}; function getMoonTex(n, chunk = false) { const key = n + (chunk ? 'c' : ''); if (moonTex[key]) return moonTex[key];
  moonTex[key] = canvasTex(512, 512, (g) => { g.save(); g.beginPath(); g.arc(256, 256, 230, 0, 7); g.clip(); const gr = g.createRadialGradient(220, 220, 20, 256, 256, 240); gr.addColorStop(0, '#fffbe8'); gr.addColorStop(1, '#f0e2b0'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); const r = rng(5); for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(190,170,120,0.35)'; g.beginPath(); g.arc(80 + r() * 350, 80 + r() * 350, 12 + r() * 30, 0, 7); g.fill(); }
    g.strokeStyle = '#2a2010'; g.lineWidth = 16; g.lineJoin = 'round'; for (let i = 0; i < Math.min(n, CRACKS.length); i++) { g.beginPath(); CRACKS[i].forEach(([x, y], j) => j ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); }
    if (chunk) { g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(330, 60); g.lineTo(470, 160); g.lineTo(480, 300); g.lineTo(380, 250); g.lineTo(350, 150); g.closePath(); g.fill(); }
    g.restore(); }); return moonTex[key]; }
function makeMoon(parent) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: getMoonTex(0), transparent: true, depthWrite: false, toneMapped: false, color: new THREE.Color(1.08, 1.04, 0.96), fog: false })); parent.add(s); prop(s);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, (g, w) => { const gr = g.createRadialGradient(64, 64, 20, 64, 64, 64); gr.addColorStop(0, 'rgba(255,245,200,0.5)'); gr.addColorStop(1, 'rgba(255,245,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })); parent.add(halo); prop(halo);
  // at(camera, ox, oy, size, cracks, chunk): ox/oy = position in the frame (-1..1)
  s.at = (cam, ox, oy, size, n, chunk = false) => { s.show(); halo.show(); const f = new THREE.Vector3(), rt = new THREE.Vector3(), up = new THREE.Vector3(); cam.getWorldDirection(f); rt.crossVectors(f, cam.up).normalize(); up.crossVectors(rt, f).normalize(); const D = 300, h = Math.tan(cam.fov * Math.PI / 360) * D; s.position.copy(cam.position).addScaledVector(f, D).addScaledVector(rt, ox * h * cam.aspect).addScaledVector(up, oy * h); s.scale.setScalar(size * h); halo.position.copy(s.position); halo.scale.setScalar(size * h * 1.9); s.material.map = getMoonTex(n, chunk); s.renderOrder = -1; };
  return s;
}
const crackT = (lt, t0, a, b) => lt > t0 ? b : a;

start(() => {
  const ST = street(), park = SETS.park(), cls = SETS.classroom({ board: ['SCHOOL PLAY', 'tonight 6pm'] }), home = SETS.livingRoom();
  park.group.children[0].visible = false; park.group.add(nightSky());
  const lake = new THREE.Mesh(new THREE.CircleGeometry(18, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#2f5f9a', emissive: '#16305a' })); lake.position.set(10, 0.04, -22); park.group.add(lake);
  park.group.children.forEach(o => { const p = o.position; if (!o.isMesh && ((p.x === 1 && p.z === -1.6) || (Math.hypot(p.x - 10, p.z + 22) < 21 && p.z < -8) || (p.x > 6 && p.z > -12 && p.z < -4))) o.visible = false; });
  const sw = swingSet(); park.group.add(at(sw, -8, 0, 0));
  const brokenSwing = grp(at(box(2, 0.2, 0.9, '#2b2f38'), 0, 0.15, 0, 0.6)); park.group.add(at(brokenSwing, -8, 0, 1.2));
  home.group.add(at(table(6, 3.4, '#b9783f', 2.7), 2, 0, 2.5)); const cake = grp((() => { const c = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.9, 20), mat('#ff9ad1')); c.position.y = 3.3; return c; })(), ...[-0.4, 0, 0.4].map(x => at(box(0.1, 0.5, 0.1, '#f4f4f4'), x, 4, 0))); home.group.add(at(cake, 2, 0, 2.5));
  const moons = { st: makeMoon(ST.group), park: makeMoon(park.group), home: makeMoon(home.group) };
  const chunk = prop(new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, (g) => { g.fillStyle = '#f0e2b0'; g.beginPath(); g.moveTo(20, 10); g.lineTo(120, 50); g.lineTo(110, 120); g.lineTo(40, 90); g.closePath(); g.fill(); }), transparent: true, toneMapped: false, color: new THREE.Color(1.3, 1.25, 1.1) }))); park.group.add(chunk);
  const bk = prop(bike()); ST.group.add(bk); const bkP = prop(bike()); park.group.add(bkP);
  const star = prop(grp(at(box(1.6, 1.6, 0.2, '#ffd23f', 0.1), 0, 0, 0, 0))); star.rotation.z = Math.PI / 4;
  const SC = cast(ST, ['me', 'lily', 'lilyPJ', 'jake', 'mayor', 'mom', 'nb', 'peters']), PC = cast(park, ['me', 'lilyPJ', 'peters', 'nb', 'mom', 'jake']), CC = cast(cls, ['lily']), HC = cast(home, ['lily']);
  CC.lily.head.add(star); star.position.set(0, 2, 0);
  const spS = makeSparkles(ST.group, 4), puffP = makePuff(park.group), splashE = makeEmote(park.group, 'SPLASH!', '#7fd0ff'), heartS = makeEmote(ST.group, '♥', '#ff3b6b'), cryS = makeEmote(ST.group, '...', '#ffffff');
  const N = { start: 2, peters: 3, mayor: 6, bike: 7, play: 8, bday: 9 };   // cracks after each broken promise

  // ═══════════════ THE RULE ═══════════════
  shot({ line: 'In this town, every time you break a promise, the moon gets a crack.', set: ST, sfx: [['whoosh', 'town', 0.5], ['thud', 'crack', 0.8]], cam: { pos: [14, 4, 30], look: [-4, 10, -10], fov: 54, blur: 0.03, push: 0.02 },
    act(lt, c) { moons.st.at(c.camera, 0.15, 0.45, 0.5, crackT(lt, c.w('crack'), 1, 2)); } });
  shot({ line: 'Everyone can see it. Everyone knows.', set: ST, cam: frame(0, 7, { size: 'wide', side: -6, dist: 0.9, low: 0.2 }),
    act(lt, c) { moons.st.at(c.camera, -0.2, 0.55, 0.35, 2); [[SC.nb, -4], [SC.peters, 0], [SC.mayor, 4]].forEach(([a, x], i) => a.reset().place(x, 7 + (i % 2), 0).pose({ head: [-24, 0, 0] }).idle(c.t + i).setFace('sus')); } });
  shot({ line: "When Mr. Peters promised to fix the swings and didn't, crack.", set: park, light: 'night', sfx: [['thud', ['crack', 0], 0.8]], cam: frame(-6, 3, { size: 'wide', side: 10, dist: 0.85 }),
    act(lt, c) { moons.park.at(c.camera, 0.3, 0.6, 0.3, crackT(lt, c.w('crack'), 2, 3)); PC.peters.reset().place(-3, 3, -0.5).pose(lt > c.w('didn\'t') ? 'shrug' : 'idle').idle(c.t).setFace(lt > c.w('crack') ? 'worried' : 'smile'); } });
  shot({ line: 'When the mayor promised free pizza Fridays, crack. Crack. Crack.', set: ST, sfx: [['thud', 'crack', 0.7], ['thud', ['crack', 1], 0.7], ['thud', ['crack', 2], 0.7]], cam: frame(2, 7, { size: 'full', h: 1.15, side: 8, low: 0.45 }),
    act(lt, c) { const n = lt > c.w('crack', 2) ? 6 : lt > c.w('crack', 1) ? 5 : lt > c.w('crack') ? 4 : 3; moons.st.at(c.camera, -0.25, 0.55, 0.35, n); SC.mayor.reset().place(2, 7, 0).pose(lt > c.w('crack') ? { aL: [150, -20], aR: [150, -20] } : 'open').idle(c.t).talk(c.t).setFace(lt > c.w('crack') ? 'scream' : 'grin'); } });

  // ═══════════════ MY CRACKS ═══════════════
  shot({ line: 'But the biggest cracks were mine.', set: ST, cam: frame(0, 6, { size: 'medium', side: 8 }),
    act(lt, c) { SC.me.reset().place(0, 6, 0).idle(c.t).setFace('sus'); } });
  shot({ line: "I promised my little sister Lily I'd teach her to ride her bike.", set: ST, cam: frame(0, 6.5, { size: 'wide', side: -8, dist: 0.65 }),
    act(lt, c) { bk.show().position.set(3, 0, 6.8); bk.rotation.y = Math.PI / 2; SC.lily.reset().place(1.6, 6.5, -0.5).pose('cheer').idle(c.t).setFace('grin'); SC.me.reset().place(-1.8, 6.5, 0.5).pose({ aR: [80, -10] }).idle(c.t).setFace('smile'); } });
  shot({ line: "Then I went to Jake's house instead. Crack.", set: ST, sfx: [['thud', 'crack', 0.8]], cam: { pos: [12, 5, 20], look: [10, 8, 0], fov: 54, blur: 0.04 },
    act(lt, c) { moons.st.at(c.camera, -0.3, 0.6, 0.3, crackT(lt, c.w('crack'), N.mayor, N.bike)); SC.me.reset().place(8 + lt * 2, 7, Math.PI / 2).walk(c.t).setFace('grin'); SC.jake.reset().place(14, 6.5, -Math.PI / 2).pose('wave').idle(c.t).setFace('grin'); SC.lily.reset().place(2, 6, Math.PI / 2).idle(c.t).setFace('sad'); bk.show().position.set(3, 0, 7.5); bk.rotation.y = Math.PI / 2; } });
  shot({ line: "I promised I'd come to her school play. I forgot. Crack.", set: cls, sfx: [['thud', 'crack', 0.8], ['sad', 'forgot', 0.4]], cam: frame(0, 0, { size: 'full', h: 0.74, side: 8 }),
    act(lt, c) { cls.desks.visible = false; star.show(); CC.lily.reset().place(0, 0, 0).pose(lt > c.w('forgot') ? 'slump' : 'cheer').idle(c.t).setFace(lt > c.w('forgot') ? 'sad' : 'grin'); } });
  shot({ line: "I promised I'd be home for her birthday. I was playing games at a friend's. Crack.", set: home, light: 'night', sfx: [['thud', 'crack', 0.8]], cam: frame(2, 5, { size: 'wide', h: 0.74, side: 10, dist: 0.85 }),
    act(lt, c) { moons.home.at(c.camera, 0.4, 0.7, 0.18, crackT(lt, c.w('crack'), N.play, N.bday)); HC.lily.reset().place(2, 5, Math.PI).sit(1.5).pose({ head: [24, 0, 0] }).idle(c.t, 0.3).setFace('cry'); } });

  // ═══════════════ THE MOON BREAKS ═══════════════
  shot({ line: 'One night, a huge piece of the moon fell off.', set: park, light: 'night', sfx: [['thud', 'piece', 0.8], ['fall', 'fell', 0.8]], cam: { pos: [-6, 6, 30], look: [8, 14, -20], fov: 56, blur: 0.02 },
    act(lt, c) { const t0 = c.w('fell'); moons.park.at(c.camera, 0.1, 0.65, 0.4, 9, lt > t0); if (lt > t0) { const f = remap(lt, t0, t0 + 1.4); const m = moons.park; chunk.show().position.set(lerp(m.position.x + m.scale.x * 0.25, 10, f), lerp(m.position.y + m.scale.x * 0.25, 0, E.in(f)), lerp(m.position.z, -22, f)); chunk.scale.setScalar(lerp(m.scale.x * 0.3, 4, f)); } } });
  shot({ line: 'It landed in the lake with a giant splash.', set: park, light: 'night', sfx: [['thud', 'landed', 1.0], ['whoosh', 'splash', 0.7]], cam: { pos: [18, 7, 4], look: [10, 1, -22], fov: 52, blur: 0.04 },
    act(lt, c) { moons.park.at(c.camera, -0.3, 0.7, 0.25, 9, true); const t0 = c.w('landed'); if (lt < t0) chunk.show().position.set(10, lerp(14, 0, remap(lt, 0, t0)), -22), chunk.scale.setScalar(4); puffP.at(lt - t0, [10, 0, -20]); splashE.at(lt - c.w('splash'), { root: { scale: { x: 2.4 }, position: new THREE.Vector3(10, -2, -20) } }, 1.6); } });
  shot({ line: 'The whole town came out to look.', set: park, light: 'night', cam: { pos: [2, 6, -16], look: [0, 3, 2.5], fov: 54, blur: 0.04 },
    act(lt, c) { [PC.peters, PC.nb, PC.mom, PC.jake].forEach((a, i) => a.reset().place(-6 + i * 4, 2 + (i % 2), Math.PI + (i - 1.5) * 0.15).idle(c.t + i).setFace('shock')); } });
  shot({ line: 'Lily stood next to me in her pajamas.', set: park, light: 'night', cam: { pos: [5, 4.5, -7.5], look: [0.5, 3, 3.5], fov: 52, blur: 0.1 },
    act(lt, c) { PC.me.reset().place(-1, 3.5, Math.PI).idle(c.t).setFace('worried'); PC.lilyPJ.reset().place(2, 3.5, Math.PI).idle(c.t).setFace('sad'); } });
  shot({ line: "She didn't say anything.", set: park, light: 'night', cam: frame(2, 3.5, { size: 'close', h: 0.74, side: 160, push: 0.05 }),
    act(lt, c) { PC.lilyPJ.reset().place(2, 3.5, Math.PI - 0.6).idle(c.t, 0.3).setFace('sad'); } });
  shot({ line: "She didn't have to.", set: park, light: 'night', cam: frame(-1, 3.5, { size: 'face', side: 170, push: 0.05 }),
    act(lt, c) { PC.me.reset().place(-1, 3.5, Math.PI + 0.4).idle(c.t, 0.3).setFace('cry'); } });

  // ═══════════════ ONE MORE PROMISE ═══════════════
  shot({ line: 'So I made one more promise. Just one.', set: park, light: 'night', cam: frame(0.5, 3.5, { size: 'wide', side: 10, dist: 0.6 }),
    act(lt, c) { PC.me.reset().place(-0.6, 3.5, Math.PI / 2).pose({ aR: [90, 0] }).idle(c.t).talk(c.t, 0.5).setFace('serious'); PC.lilyPJ.reset().place(2, 3.5, -Math.PI / 2).idle(c.t).setFace('cute'); moons.park.at(c.camera, 0.3, 0.7, 0.2, 9, true); } });
  shot({ line: 'And this time I kept it.', set: ST, sfx: [['sparkle', 'kept', 0.5]], cam: frame(0, 6, { size: 'medium', side: 8 }),
    act(lt, c) { SC.me.reset().place(0, 6, 0).pose('hips').idle(c.t).setFace('serious'); } });
  shot({ line: 'Every day after school, I held the back of her bike.', set: ST, cam: frame(-2, 7, { size: 'wide', side: 12, dist: 0.75 }),
    act(lt, c) { const x = -6 + lt * 2; bk.show().position.set(x, 0, 7); bk.rotation.y = Math.PI / 2; SC.lily.reset().place(x - 0.6, 7, Math.PI / 2, 0.9).sit(1.4).pose({ aL: [80, 0], aR: [80, 0] }).setFace('worried'); SC.me.reset().place(x - 3, 7.6, Math.PI / 2).walk(c.t, 0.6).pose({ aR: [80, 0] }).setFace('serious'); } });
  shot({ line: 'She fell. A lot.', set: ST, sfx: [['thud', 'fell', 0.6]], cam: frame(0, 7, { size: 'wide', h: 0.74, side: -10, dist: 0.8 }),
    act(lt, c) { const f = E.in(remap(lt, c.w('fell') - 0.2, c.w('fell') + 0.2)); bk.show().position.set(0, 0, 7); bk.rotation.set(0, Math.PI / 2, 0); bk.rotation.x = 0; bk.rotation.z = f * 1.4; SC.lily.reset().place(0 - f * 1.2, 7, Math.PI / 2, 0.9 - f * 0.6).sit(1.4).setFace(f > 0.5 ? 'scream' : 'worried'); SC.lily.root.rotation.z = f * 1.2; } });
  shot({ line: 'She cried. A little.', set: ST, cam: frame(0, 7, { size: 'close', h: 0.74, side: 8 }),
    act(lt, c) { SC.lily.reset().place(0, 7, 0).idle(c.t).setFace(lt > c.w('little') ? 'sad' : 'cry'); } });
  shot({ line: 'But on the seventh day, I let go, and she didn\'t notice.', set: ST, sfx: [['whoosh', 'go', 0.5]], cam: frame(-2, 7, { size: 'wide', side: 14, dist: 0.85 }),
    act(lt, c) { const t0 = c.w('go'), x = -6 + lt * 2.6; bk.show().position.set(x, 0, 7); bk.rotation.set(0, Math.PI / 2, 0); SC.lily.reset().place(x - 0.6, 7, Math.PI / 2, 0.9).sit(1.4).pose({ aL: [80, 0], aR: [80, 0] }).setFace(lt > t0 ? 'laugh' : 'worried'); const mx = lt < t0 ? x - 3 : (-6 + t0 * 2.6) - 3; SC.me.reset().place(mx, 7.6, Math.PI / 2); if (lt < t0) SC.me.walk(c.t, 0.8).pose({ aR: [80, 0] }); else SC.me.pose('cheer').idle(c.t); SC.me.setFace(lt > t0 ? 'grin' : 'serious'); } });
  shot({ line: 'She rode all the way to the end of the street.', set: ST, sfx: [['sparkle', 'end', 0.5]], cam: { pos: [-24, 8, 24], look: [10, 2, 7], fov: 52, blur: 0.03 },
    act(lt, c) { const x = 2 + lt * 6; bk.show().position.set(x, 0, 7); bk.rotation.set(0, Math.PI / 2, 0); SC.lily.reset().place(x - 0.6, 7, Math.PI / 2, 0.9).sit(1.4).pose({ aL: [80, 0], aR: [170, 20] }).setFace('laugh'); SC.me.reset().place(-6, 7.6, Math.PI / 2).pose('cheer').idle(c.t).setFace('laugh'); } });
  shot({ line: 'And when I looked up, the moon had one less crack.', set: ST, sfx: [['sparkle', 'less', 0.6]], cam: frame(0, 6, { size: 'full', side: 8, low: 0.6 }),
    act(lt, c) { moons.st.at(c.camera, -0.1, 0.55, 0.38, lt > c.w('less') ? 8 : 9, true); SC.me.reset().place(0, 6, 0).pose({ head: [-25, 0, 0] }).idle(c.t).setFace(lt > c.w('less') ? 'wow' : 'neutral'); } });
  shot({ line: "It's still not perfect.", set: ST, cam: { pos: [6, 3, 20], look: [0, 12, -10], fov: 52, blur: 0.04 },
    act(lt, c) { moons.st.at(c.camera, 0, 0.3, 0.55, 8, true); } });
  { const d = shot({ line: 'But every promise I keep, it gets a little rounder.', set: ST, sfx: [['sparkle', 'rounder', 0.6]], cam: frame(1, 6.5, { size: 'wide', side: -8, dist: 0.75, low: 0.4 }),
    act(lt, c) { moons.st.at(c.camera, 0.1, 0.6, 0.35, lt > c.w('rounder') ? 7 : 8, lt < c.w('rounder')); SC.me.reset().place(-0.8, 6.5, 0.3).pose({ aR: [120, -20] }).idle(c.t).setFace('happy'); SC.lily.reset().place(2.4, 6.5, -0.3).pose('hug').idle(c.t).setFace('happy'); heartS.at(lt - c.w('rounder'), SC.lily, 2); } }); }
});
