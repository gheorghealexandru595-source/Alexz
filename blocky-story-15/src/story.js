// story.js: every secret you keep lights a star above your head. Sam collects eleven of them in a week,
// keeps every one, and lights up the whole square when the festival loses power.
import { start, shot as kitShot, frame, WORDS, cap, LIGHTS } from './core.js';
import { makeAvatar } from './avatar.js';
import { SETS, TEX, floor, tree, table, bench, building, door, bed as bedMesh } from './sets.js';
import { nightSky } from './night.js';
import { makeSparkles, makePuff, makeEmote } from './fx.js';
import { remap, E, lerp, clamp, box, grp, at, mat, glow, sign, rng, canvasTex, PRE } from './util.js';
import * as THREE from 'three';

LIGHTS.dark = { amb: 0.2, hemi: 0.14, sun: 0.22, dir: [-6, 16, 8], sunColor: '#6f7fb0', bg: '#05070e', exposure: 0.85 };

const LOOK = {
  sam: { seed: 151, skin: 'tan', hair: 'curly', hairColor: '#2b1b14', top: 'hoodie', topColor: '#2f7de1', bottom: 'joggers', bottomColor: '#2b2f38' },
  kai: { seed: 152, skin: 'light', hair: 'messy', hairColor: '#e8b04a', top: 'tee', topColor: '#e84b6a', bottom: 'jeans', bottomColor: '#3f5f9a' },
  lily: { seed: 153, skin: 'fair', hair: 'long', hairColor: '#c9822a', top: 'dress', topColor: '#7fd0ff', bottom: 'skirt', bottomColor: '#7fd0ff' },
  dad: { seed: 154, skin: 'tan', hair: 'short', hairColor: '#2b1b14', top: 'shirt', topColor: '#2e9e59', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.15 },
  mom: { seed: 155, skin: 'tan', hair: 'long', hairColor: '#17110f', top: 'cardigan', topColor: '#e0228c', inner: '#f4f4f4', sleeves: 'long', bottom: 'slacks', bottomColor: '#3a3f4a', height: 1.1 },
  teach: { seed: 156, skin: 'deep', hair: 'buns', hairColor: '#17110f', top: 'cardigan', topColor: '#7b3fc4', inner: '#f4f4f4', sleeves: 'long', bottom: 'slacks', bottomColor: '#2b2f38', glasses: true, height: 1.1 },
  gran: { seed: 157, skin: 'fair', hair: 'bob', hairColor: '#e8e8ee', top: 'sweater', topColor: '#ff8fbd', sleeves: 'long', bottom: 'skirt', bottomColor: '#5a3524', glasses: true, height: 1.02 },
  nb: { seed: 158, skin: 'dark', hair: 'dreads', hairColor: '#17110f', top: 'vest', topColor: '#f2b01e', bottom: 'jeans', bottomColor: '#3f5f9a', height: 1.1 },
  pb: { seed: 159, skin: 'light', hair: 'bald', top: 'suit', topColor: '#2b2f38', tie: '#e8413c', sleeves: 'long', bottom: 'slacks', bottomColor: '#2b2f38', height: 1.12 },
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

// ───────── the night market square ─────────
function square() {
  const g = grp(nightSky(), at(floor(260, 200, TEX.concrete('#a9a39a'), 6), 0, -0.03, -20));
  for (const [x, z, c, s] of [[-36, -26, '#f2c7d0', 'BOOKS'], [-12, -30, '#bfe3ff', 'CAFE'], [12, -30, '#fff0b8', 'TOYS'], [36, -26, '#d6f2c4', 'FLOWERS']]) g.add(at(building(20, 14, 8, c, { sign: s, signFg: '#7b3fc4', windows: [3, 2] }), x, 0, z));
  // fountain behind the middle
  const basin = new THREE.Mesh(new THREE.CylinderGeometry(5, 5.4, 1.4, 32), mat('#cfcbc4')); basin.position.set(0, 0.7, -12);
  const water = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.5, 0.2, 32), glow('#6fb8ff', 0.9)); water.position.set(0, 1.35, -12);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.9, 4, 16), mat('#cfcbc4')); spout.position.set(0, 2.6, -12); g.add(basin, water, spout);
  // market stalls: striped roofs on four posts
  const stall = (c, label, food) => { const s = grp(at(box(7, 3, 3, '#b9783f'), 0, 1.5, 0), at(box(7.4, 0.3, 3.4, '#f4f4f4'), 0, 3.15, 0)); for (const x of [-3.4, 3.4]) s.add(at(box(0.3, 7, 0.3, '#5a3524'), x, 3.5, -1.4), at(box(0.3, 7, 0.3, '#5a3524'), x, 3.5, 1.4)); for (let i = 0; i < 7; i++) s.add(at(box(1.1, 0.4, 4.2, i % 2 ? '#f4f4f4' : c), -3.3 + i * 1.1, 7.2, 0)); s.add(at(sign(label, 5, 1.1, { bg: c, fg: '#fff' }), 0, 6, 1.6)); for (let i = 0; i < 4; i++) s.add(at(box(0.9, 0.7, 0.9, food[i % food.length], 0.15), -2.4 + i * 1.6, 3.65, 0.3)); return s; };
  g.add(at(stall('#e84b6a', 'SWEETS', ['#ff9ad1', '#ffe07a']), -17, 0, -6, 0.35), at(stall('#2f7de1', 'CORN', ['#ffd23f']), 17, 0, -7, -0.35), at(stall('#2e9e59', 'TACOS', ['#f2b01e', '#e84b6a']), -24, 0, 6, 0.9), at(stall('#7b3fc4', 'LEMONADE', ['#ffe45c', '#f4f4f4']), 26, 0, 8, -0.9));
  // light rows (z) and lamps
  const rows = [-14, -6, 2, 10].map((z, i) => { const r = at(lightRow(56, 0, i % 2 ? ['#ffcf5a', '#7fd0ff', '#ff6fae'] : ['#9be37a', '#ffcf5a', '#ff6fae', '#7fd0ff']), 0, 12, z); g.add(r); return r; });
  const lamps = [[-9, 3], [13, -1.5], [-30, -8], [32, -6]].map(([x, z]) => { const l = at(lamp(11), x, 0, z); g.add(l); return l; });
  g.add(at(bench('#b9783f'), 10.5, 0, -1.2));
  // every glowing window / water surface, so a blackout can kill them too
  const glows = []; g.traverse(o => { if (o.isMesh && o.material.isMeshBasicMaterial && o.material.toneMapped === false && !o.material.userData.base) { o.material.userData.base = o.material.color.clone(); glows.push(o.material); } });
  const S = { group: g, light: 'night', rows, lamps, glows,
    level(k) { rows.forEach(r => r.level(k)); lamps.forEach(l => l.level(k)); glows.forEach(m => { if (m.userData.base) m.color.copy(m.userData.base).multiplyScalar(lerp(0.05, 1, k)); }); },
    reset() { S.level(1); } };
  return S;
}


// ───────── the stars: little five-point stars orbiting above the head, plus a warm halo when it glows ─────────
const STAR = canvasTex(128, 128, (g, w) => { const c = w / 2; g.translate(c, c); const gr = g.createRadialGradient(0, 0, 0, 0, 0, c); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#fff3a0'); gr.addColorStop(1, '#ffc93f'); g.fillStyle = gr; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? c * 0.42 : c * 0.96; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fill(); });
const HALO = canvasTex(128, 128, (g, w) => { const c = w / 2, gr = g.createRadialGradient(c, c, 0, c, c, c); gr.addColorStop(0, 'rgba(255,240,190,0.9)'); gr.addColorStop(0.35, 'rgba(255,220,140,0.35)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); });
function starCrown(parent, max = 12) {
  const g = grp(), ss = [];
  for (let i = 0; i < max; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: STAR, transparent: true, depthWrite: false, toneMapped: false, color: new THREE.Color(2.2, 2.0, 1.5) })); g.add(s); ss.push(s); }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, color: new THREE.Color(1.3, 1.15, 0.8) })); g.add(halo);
  parent.add(g); prop(g);
  // at(av, n, t, pop = seconds since the newest star appeared (or -1), glow = halo size)
  g.at = (av, n, t, pop = -1, glowK = 0, lift = 0) => {
    g.show(); const s = av.root.scale.x, p = av.root.position, hy = av.hip.position.y - 2;
    g.position.set(p.x, p.y + (6.5 + hy + lift) * s, p.z);
    ss.forEach((sp, i) => {
      sp.visible = i < n; if (!sp.visible) return;
      const a = t * 1.5 + (i * 2 * Math.PI) / Math.max(n, 1), r = n <= 1 ? 0 : 1.05 + n * 0.07;
      sp.position.set(Math.cos(a) * r * s, (0.22 * Math.sin(t * 2.3 + i) + (n <= 1 ? 0.15 : 0)) * s, Math.sin(a) * r * s);
      let k = 0.62; if (i === n - 1 && pop >= 0) k *= E.back(clamp(pop / 0.35)); sp.scale.setScalar(k * s);
    });
    halo.visible = glowK > 0; halo.position.set(0, -2.6 * s, 0); halo.scale.setScalar(glowK * s);
    return g;
  };
  return g;
}
// warm light that really lights the people around a glowing kid
function glowLight(parent) { const l = new THREE.PointLight('#ffe2a0', 0, 70, 1); parent.add(l); PRE.push(() => { l.intensity = 0; }); l.at = (av, k) => { const p = av.root.position; l.position.set(p.x, p.y + 6.5 * av.root.scale.x, p.z + 1); l.intensity = k; }; return l; }
// moths: tiny flapping grey wings
function moths(parent, n = 7) { const g = grp(), ms = []; for (let i = 0; i < n; i++) { const m = grp(at(box(0.5, 0.06, 0.35, '#c9c2b0'), -0.28, 0, 0), at(box(0.5, 0.06, 0.35, '#c9c2b0'), 0.28, 0, 0), box(0.12, 0.12, 0.4, '#6a5f4a')); g.add(m); ms.push(m); } parent.add(g); prop(g);
  g.at = (av, t) => { g.show(); const p = av.root.position; ms.forEach((m, i) => { const a = t * (1.6 + i * 0.13) + i * 1.9; m.position.set(p.x + Math.cos(a) * (1.6 + (i % 3) * 0.5), 5.4 + Math.sin(t * 3 + i) * 0.9 + (i % 2), p.z + Math.sin(a) * (1.4 + (i % 2) * 0.6)); m.rotation.y = -a; m.children[0].rotation.z = Math.sin(t * 30 + i) * 0.8; m.children[1].rotation.z = -Math.sin(t * 30 + i) * 0.8; }); }; return g; }

const WHISPER = { aR: [120, -30], head: [6, 0, 10] }, SHH = { aR: [150, -55], head: [4, 0, 0] }, SHIELD = { aL: [150, -40], aR: [150, -40], head: [-6, 0, 0] };

start(() => {
  const ST = street(), SQ = square();
  const hall = SETS.hallway({ banner: 'SPRING\nTEST', bannerBg: '#2f7de1' }), home = SETS.livingRoom(), cls = SETS.classroom({ board: ['BIG TEST', 'Friday'] }), room = SETS.bedroom({ poster: 'SAM' }), school = SETS.schoolFront({ name: 'PINE HILL SCHOOL' });
  // festival bits in the square: party table with a cake, a little stage
  const cake = grp(table(6, 3.2, '#f4efe6', 2.7), (() => { const c = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 1, 24), mat('#ff9ad1')); c.position.y = 3.35; return c; })(), (() => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.7, 24), mat('#f4f4f4')); c.position.y = 4.2; return c; })(), ...[-0.3, 0, 0.3].map(x => at(box(0.1, 0.5, 0.1, glow('#ffb347', 1.8)), x, 4.8, 0)));
  SQ.group.add(at(cake, 14, 4));
  SQ.group.add(at(box(14, 1.6, 7, '#5a3524'), -18, 0.8, 4), at(sign('BAND', 4, 1.2, { bg: '#e8413c', fg: '#fff' }), -18, 6.2, 0.4));

  const QC = cast(SQ, ['sam', 'kai', 'lily', 'mom', 'dad', 'teach', 'gran', 'nb', 'pb']);
  const TC = cast(ST, ['sam', 'gran', 'nb', 'pb', 'mom']);
  const HC = cast(hall, ['sam', 'kai', 'lily', 'nb']), LC = cast(home, ['sam', 'dad']), CC = cast(cls, ['sam', 'teach']), RC = cast(room, ['sam']), SC = cast(school, ['sam']);
  const crown = {}; for (const [k, s, n] of [['qs', SQ], ['qg', SQ], ['ts', ST], ['tg', ST], ['tn', ST], ['tp', ST], ['hs', hall], ['ls', home], ['cs', cls], ['rs', room], ['ss', school]]) crown[k] = starCrown(s.group);
  const LQ = glowLight(SQ.group), LR = glowLight(room.group), LH = glowLight(hall.group);
  const mothsS = moths(school.group);
  const spQ = makeSparkles(SQ.group, 5), spT = makeSparkles(ST.group, 6), spH = makeSparkles(hall.group, 7), spL = makeSparkles(home.group, 8), spC = makeSparkles(cls.group, 9);
  const guitar = prop(grp(at(box(1.1, 1.4, 0.3, '#b9783f', 0.2), 0, 0, 0), at(box(0.22, 1.8, 0.2, '#5a3524'), 0, 1.5, 0))); QC.nb.handR.add(guitar); guitar.position.set(0.6, -0.4, 0.5); guitar.rotation.z = 0.9;
  const ping = (sp, av, lt, t0) => sp.at(lt - t0, av.root.position.toArray(), av.root.scale.x);
  const GLOW = 5;

  // ═══════════════ THE RULE ═══════════════
  shot({ line: 'In this town, every secret you keep', set: ST, sfx: [['whoosh', 'town', 0.5]], cam: { pos: [24, 16, 34], look: [0, 4, 4], fov: 50, blur: 0.04, to: { pos: [12, 8, 22] }, ease: 'out' },
    act(lt, c) { TC.nb.reset().place(-6 + lt * 3, 6, Math.PI / 2).walk(c.t).setFace('smile'); crown.tn.at(TC.nb, 2, c.t); TC.pb.reset().place(8 - lt * 3, 7.5, -Math.PI / 2).walk(c.t + 1).setFace('smug'); crown.tp.at(TC.pb, 1, c.t + 2); } });
  shot({ line: 'lights a tiny star above your head.', set: ST, sfx: [['ding', 'star', 0.6]], cam: frame(0, 6, { size: 'close', side: 10 }),
    act(lt, c) { TC.mom.reset().place(0, 6, 0).idle(c.t).setFace(lt < c.w('star') ? 'smile' : 'wow'); crown.tg.at(TC.mom, lt < c.w('star') ? 0 : 1, c.t, lt - c.w('star')); } });
  shot({ line: 'Most people have one or two.', set: ST, cam: frame(0, 6, { size: 'wide', side: -8, dist: 0.8 }),
    act(lt, c) { TC.nb.reset().place(-3.5, 6, 0.3).idle(c.t).pose('wave').setFace('grin'); crown.tn.at(TC.nb, 2, c.t); TC.pb.reset().place(3.5, 6.5, -0.3).idle(c.t).setFace('smile'); crown.tp.at(TC.pb, 1, c.t + 2); } });
  shot({ line: 'My grandma has nine.', set: ST, sfx: [['sparkle', 'nine', 0.5]], cam: frame(0, 6, { size: 'full', side: 6, push: 0.04 }),
    act(lt, c) { TC.gran.reset().place(0, 6, 0).idle(c.t).pose('hips').setFace('happy'); crown.tg.at(TC.gran, 9, c.t); } });
  shot({ line: 'Nobody knows why.', set: ST, cam: frame(0, 6, { size: 'face', h: 1.02, side: -8, push: 0.05 }),
    act(lt, c) { TC.gran.reset().place(0, 6, 0).idle(c.t).setFace(lt < c.w('why') ? 'smile' : 'wink'); crown.tg.at(TC.gran, 9, c.t); } });
  shot({ line: "My name's Sam, and I had zero.", set: ST, cam: frame(0, 6, { size: 'medium', side: 8 }),
    act(lt, c) { TC.sam.reset().place(0, 6, 0).pose(lt < c.w('zero') ? 'wave' : 'shrug').idle(c.t).talk(c.t, 0.5).setFace(lt < c.w('zero') ? 'grin' : 'neutral'); } });
  shot({ line: 'Until Monday.', set: ST, cam: frame(0, 6, { size: 'face', side: -6, push: 0.06 }),
    act(lt, c) { TC.sam.reset().place(0, 6, 0).idle(c.t).setFace('sus'); } });

  // ═══════════════ COLLECTING SECRETS ═══════════════
  shot({ line: 'My best friend Kai told me he liked Lily.', set: hall, cam: frame(0, 1, { size: 'wide', side: 8, dist: 0.72 }),
    act(lt, c) { HC.kai.reset().place(-1.8, 1, 0.9).pose(WHISPER).idle(c.t).talk(c.t).setFace('cute'); HC.sam.reset().place(1.6, 1.2, -0.5).idle(c.t).setFace(lt < c.w('lily') ? 'neutral' : 'shock'); } });
  shot({ line: 'Ping. My first star.', set: hall, sfx: [['ding', 'ping', 0.7]], cam: frame(1.6, 1.2, { size: 'close', side: 6, low: 0.3, push: 0.05 }),
    act(lt, c) { HC.sam.reset().place(1.6, 1.2, 0).pose(lt > c.w('first') ? { head: [-18, 0, 0] } : 'idle').idle(c.t).setFace(lt < c.w('first') ? 'wow' : 'cute'); crown.hs.at(HC.sam, 1, c.t, lt - c.w('ping')); ping(spH, HC.sam, lt, c.w('ping')); } });
  shot({ line: 'It felt warm, and kind of nice.', set: hall, cam: frame(1.6, 1.2, { size: 'medium', side: -10 }),
    act(lt, c) { HC.sam.reset().place(1.6, 1.2, 0).pose('hug').idle(c.t).setFace('happy'); crown.hs.at(HC.sam, 1, c.t); } });
  shot({ line: 'On Tuesday, Lily told me she liked Kai. Ping.', set: hall, sfx: [['ding', 'ping', 0.7]], cam: frame(0, 1, { size: 'wide', side: -8, dist: 0.72 }),
    act(lt, c) { HC.lily.reset().place(-1.8, 1, 0.9).pose(WHISPER).idle(c.t).talk(c.t).setFace('love'); HC.sam.reset().place(1.6, 1.2, -0.5).idle(c.t).setFace(lt < c.w('ping') ? 'neutral' : 'wow'); crown.hs.at(HC.sam, lt < c.w('ping') ? 1 : 2, c.t, lt - c.w('ping')); ping(spH, HC.sam, lt, c.w('ping')); } });
  shot({ line: 'On Wednesday, my dad told me he was planning a surprise party for Mom. Ping.', set: home, light: 'night', sfx: [['ding', 'ping', 0.7]], cam: frame(-3, 1, { size: 'wide', side: 6, dist: 0.8 }),
    act(lt, c) { LC.dad.reset().place(-5.5, 1, 0.8).pose(SHH).idle(c.t).talk(c.t).setFace('smug'); LC.sam.reset().place(-1, 1.5, -0.5).idle(c.t).setFace(lt < c.w('ping') ? 'smile' : 'wow'); crown.ls.at(LC.sam, lt < c.w('ping') ? 2 : 3, c.t, lt - c.w('ping')); ping(spL, LC.sam, lt, c.w('ping')); } });
  shot({ line: "My teacher said the big test was canceled, but don't tell anyone. Ping.", set: cls, sfx: [['ding', 'ping', 0.7]], cam: frame(-3, 0.5, { size: 'wide', side: -6, dist: 0.8 }),
    act(lt, c) { cls.desks.visible = false; CC.teach.reset().place(-6, 0, 0.6).pose(lt < c.w('but') ? 'open' : SHH).idle(c.t).talk(c.t).setFace(lt < c.w('but') ? 'smile' : 'wink'); CC.sam.reset().place(-0.5, 1, -0.5).idle(c.t).setFace(lt < c.w('ping') ? 'cute' : 'wow'); crown.cs.at(CC.sam, lt < c.w('ping') ? 3 : 4, c.t, lt - c.w('ping')); ping(spC, CC.sam, lt, c.w('ping')); } });
  shot({ line: 'By Friday, I had eleven stars spinning around my head.', set: ST, sfx: [['sparkle', 'eleven', 0.6], ['whoosh', 'spinning', 0.5]], cam: { pos: [0, 5.5, 16], look: [0, 5, 6], fov: 52, blur: 0.25, to: { pos: [10, 7, 13] }, ease: 'inOut' },
    act(lt, c) { const n = lt < c.w('eleven') ? 4 : 11; TC.sam.reset().place(0, 6, 0).idle(c.t).setFace(n > 4 ? 'shock' : 'smile'); crown.ts.at(TC.sam, n, c.t * (n > 4 ? 1.8 : 1), lt - c.w('eleven'), n > 4 ? 4 : 0); ping(spT, TC.sam, lt, c.w('eleven')); } });

  // ═══════════════ TOO BRIGHT ═══════════════
  shot({ line: "I glowed so bright I couldn't sleep.", set: room, light: 'dark', cam: { pos: [-3, 11, 4], look: [-8, 2.2, -1.5], fov: 55, blur: 0.08, push: 0.02 },
    act(lt, c) { RC.sam.reset().place(-8, 1.8, 0, 2.4).setFace(lt < c.w('sleep') ? 'worried' : 'mad'); RC.sam.root.rotation.x = -Math.PI / 2; RC.sam.pose({ aL: [0, 10], aR: [0, 10] }); crown.rs.at(RC.sam, 11, c.t, -1, GLOW); crown.rs.position.set(-8, 3.6, -4.6); LR.at(RC.sam, 10); LR.position.set(-8, 6, -2); } });
  shot({ line: 'Moths followed me to school.', set: school, light: 'outdoor', cam: frame(0, 6, { size: 'medium', side: 12 }),
    act(lt, c) { SC.sam.reset().place(-3 + lt * 2, 6, Math.PI / 2 - 0.5).walk(c.t).setFace('sus'); crown.ss.at(SC.sam, 11, c.t, -1, 4); mothsS.at(SC.sam, c.t); } });
  shot({ line: 'Everyone squinted at me in the hallway.', set: hall, sfx: [['pop', 'squinted', 0.4]], cam: frame(0, 1.5, { size: 'wide', side: 8, dist: 0.85 }),
    act(lt, c) { HC.sam.reset().place(0, 2, 0).idle(c.t).setFace('worried'); crown.hs.at(HC.sam, 11, c.t, -1, GLOW); LH.at(HC.sam, 6); const on = lt > c.w('squinted'); [[HC.kai, -5, 0.5], [HC.lily, 5, 0.5], [HC.nb, 8.5, -1]].forEach(([a, x, z], i) => a.reset().place(x, z, -x * 0.06).pose(on ? SHIELD : 'idle').idle(c.t + i).setFace(on ? 'laugh' : 'shock')); } });
  shot({ line: 'Then Kai asked, dude, why are you so shiny?', set: hall, cam: frame(-1.8, 1, { size: 'medium', side: -14, dist: 1.2 }),
    act(lt, c) { HC.kai.reset().place(-2.2, 1, 0.8).pose({ aL: [150, -40], head: [-6, 0, 0] }).idle(c.t).talk(c.t).setFace('laugh'); HC.sam.reset().place(2, 1.4, -0.7).idle(c.t).setFace('worried'); crown.hs.at(HC.sam, 11, c.t, -1, GLOW); LH.at(HC.sam, 6); } });
  shot({ line: 'I almost told him.', set: hall, cam: frame(2, 1.4, { size: 'face', side: 8, push: 0.06 }),
    act(lt, c) { HC.sam.reset().place(2, 1.4, 0).idle(c.t).setFace(lt < c.w('told') ? 'say' : 'shock'); crown.hs.at(HC.sam, 11, c.t, -1, GLOW); LH.at(HC.sam, 6); } });
  shot({ line: "But a secret isn't yours to give away.", set: hall, cam: frame(2, 1.4, { size: 'close', side: -8, push: 0.04 }),
    act(lt, c) { HC.sam.reset().place(2, 1.4, 0).pose(SHH).idle(c.t).setFace('serious'); crown.hs.at(HC.sam, 11, c.t, -1, GLOW); LH.at(HC.sam, 6); } });
  shot({ line: 'So I kept every single one.', set: hall, sfx: [['sparkle', 'kept', 0.5]], cam: frame(2, 1.4, { size: 'medium', side: 4, low: 0.3 }),
    act(lt, c) { HC.sam.reset().place(2, 1.4, 0).pose('hips').idle(c.t).setFace('grin'); crown.hs.at(HC.sam, 11, c.t * 1.5, -1, GLOW); LH.at(HC.sam, 6); ping(spH, HC.sam, lt, c.w('kept')); } });

  // ═══════════════ THE FESTIVAL GOES DARK ═══════════════
  shot({ line: 'On Saturday night, during the big festival, the whole town lost power.', set: SQ, sfx: [['whoosh', 'festival', 0.5], ['fall', 'power', 0.9]], cam: { pos: [-14, 16, 42], look: [0, 4, -4], fov: 52, blur: 0.04, push: 0.02 },
    act(lt, c) { const off = lt > c.w('power'); SQ.level(off ? 0 : 1); c.shot.lightOff = off; QC.kai.reset().place(-6, 6, 0.4).idle(c.t).setFace(off ? 'shock' : 'grin'); QC.lily.reset().place(6, 7, -0.3).idle(c.t).setFace(off ? 'shock' : 'smile'); QC.mom.reset().place(12, 8, -0.4).idle(c.t).setFace(off ? 'shock' : 'happy'); QC.nb.reset().place(-18, 6, 0).pose('cheer').idle(c.t).setFace(off ? 'shock' : 'laugh'); guitar.show(); QC.sam.reset().place(0, 10, 0).idle(c.t).setFace('smile'); crown.qs.at(QC.sam, 11, c.t, -1, 3); } });
  shot({ line: 'Total darkness.', set: SQ, light: 'dark', sfx: [['sad', 'darkness', 0.5]], cam: { pos: [-10, 12, 34], look: [0, 3, -4], fov: 52, blur: 0.04 },
    act(lt, c) { SQ.level(0); QC.kai.reset().place(-6, 6, 0.4).pose('reach').idle(c.t).setFace('scream'); QC.lily.reset().place(6, 7, -0.3).pose('reach').idle(c.t).setFace('worried'); } });
  shot({ line: 'Nobody could see a thing.', set: SQ, light: 'dark', cam: frame(0, 7, { size: 'wide', side: -6, dist: 0.75 }),
    act(lt, c) { SQ.level(0); QC.teach.reset().place(-3, 7, 0.3).pose('reach').walk(c.t, 0.3).setFace('worried'); QC.dad.reset().place(3, 8, -0.3).pose('reach').walk(c.t + 1, 0.3).setFace('shock'); } });
  shot({ line: "The band couldn't find the stage.", set: SQ, light: 'dark', sfx: [['thud', 'stage', 0.6]], cam: frame(-16, 7, { size: 'wide', side: 10, dist: 0.8 }),
    act(lt, c) { SQ.level(0); QC.nb.reset().place(-16 + Math.sin(c.t) * 2, 8, Math.sin(c.t * 1.3)).pose('reach').walk(c.t, 0.4).setFace('worried'); guitar.show(); QC.pb.reset().place(-12 - lt * 1.5, 9, -1.2).pose('reach').walk(c.t, 0.4).setFace('shock'); } });
  shot({ line: "Mom's surprise party was happening in the dark.", set: SQ, light: 'dark', cam: frame(14, 6.5, { size: 'wide', side: -14, dist: 0.75 }),
    act(lt, c) { SQ.level(0); QC.mom.reset().place(11, 7.5, 0.4).pose('reach').idle(c.t).setFace('worried'); QC.dad.reset().place(17, 7, -0.4).pose('shrug').idle(c.t).setFace('sad'); } });

  // ═══════════════ SAM LIGHTS THE SQUARE ═══════════════
  const FX = 0, FY = 4.6, FZ = -12;
  shot({ line: 'So I climbed on top of the fountain.', set: SQ, light: 'dark', sfx: [['boing', 'top', 0.5]], cam: { pos: [6, 5, 4], look: [0, 6, -12], fov: 55, blur: 0.1, push: 0.03 },
    act(lt, c) { SQ.level(0); const k = E.out(remap(lt, c.w('climbed'), c.w('fountain') + 0.2)); QC.sam.reset().place(FX, lerp(-6.5, FZ, k), 0, lerp(1.4, FY, k)); if (k < 1) QC.sam.walk(c.t, 0.8); QC.sam.idle(c.t).setFace('serious'); crown.qs.at(QC.sam, 11, c.t, -1, 4); LQ.at(QC.sam, 6); } });
  shot({ line: 'And I glowed.', set: SQ, light: 'dark', sfx: [['sparkle', 'glowed', 0.8], ['rise', 'glowed', 0.5]], cam: { pos: [0, 4, 0], look: [0, 8.5, -12], fov: 55, blur: 0.06, push: 0.05 },
    act(lt, c) { SQ.level(0); const k = E.back(remap(lt, c.w('glowed'), c.w('glowed') + 0.5)); QC.sam.reset().place(FX, FZ, 0, FY).pose(k > 0.3 ? 'cheer' : 'idle').idle(c.t).setFace(k > 0.3 ? 'grin' : 'serious'); crown.qs.at(QC.sam, 11, c.t * (1 + k), -1, lerp(4, 9, k)); LQ.at(QC.sam, lerp(6, 40, k)); ping(spQ, QC.sam, lt, c.w('glowed')); } });
  shot({ line: 'Eleven stars lit up the whole square.', set: SQ, light: 'dark', cam: { pos: [-18, 22, 30], look: [0, 3, -6], fov: 52, blur: 0.04, to: { pos: [-8, 16, 26] }, ease: 'inOut' },
    act(lt, c) { SQ.level(0); QC.sam.reset().place(FX, FZ, 0, FY).pose('cheer').idle(c.t).setFace('grin'); crown.qs.at(QC.sam, 11, c.t * 2, -1, 9); LQ.at(QC.sam, 40); for (const [a, x, z, r] of [[QC.kai, -6, 4, 0.4], [QC.lily, 6, 5, -0.4], [QC.mom, 12, 7.5, -0.3], [QC.dad, 16, 7, -0.4], [QC.nb, -16, 7, 0.3], [QC.teach, -2, 9, 0]]) a.reset().place(x, z, Math.PI + r).idle(c.t).pose({ head: [-20, 0, 0] }).setFace('wow'); guitar.show(); } });
  shot({ line: 'Kai finally saw Lily.', set: SQ, light: 'dark', sfx: [['pop', 'lily', 0.5]], cam: frame(-4, 4, { size: 'medium', side: 14, dist: 1.1 }),
    act(lt, c) { SQ.level(0); LQ.at({ root: { position: new THREE.Vector3(-6, 0, 12), scale: { x: 1 } } }, 18); QC.kai.reset().place(-4, 4, lt < c.w('saw') ? 0.1 : 0.9).idle(c.t).setFace(lt < c.w('lily') ? 'wow' : 'love'); } });
  shot({ line: 'Lily saw Kai.', set: SQ, light: 'dark', sfx: [['pop', 'kai', 0.5]], cam: frame(2, 4.5, { size: 'medium', side: 18, dist: 1.1 }),
    act(lt, c) { SQ.level(0); LQ.at({ root: { position: new THREE.Vector3(4, 0, 13), scale: { x: 1 } } }, 18); QC.lily.reset().place(2, 4.5, -0.6).idle(c.t).pose('shy').setFace(lt < c.w('kai') ? 'cute' : 'love'); } });
  shot({ line: 'Mom saw the cake and cried.', set: SQ, light: 'dark', sfx: [['sparkle', 'cried', 0.5]], cam: frame(14, 7, { size: 'full', side: -8, dist: 1.05 }),
    act(lt, c) { SQ.level(0); LQ.at({ root: { position: new THREE.Vector3(12, 0, 16), scale: { x: 1 } } }, 18); QC.mom.reset().place(12, 7.5, 0.3).pose(lt < c.w('cried') ? 'idle' : 'hug').idle(c.t).setFace(lt < c.w('cake') ? 'wow' : 'cry'); QC.dad.reset().place(17, 7, -0.4).pose('cheer').idle(c.t).setFace('grin'); } });
  shot({ line: 'And my teacher just winked.', set: SQ, light: 'dark', sfx: [['pop', 'winked', 0.4]], cam: frame(-2, 9, { size: 'close', h: 1.1, side: 8, push: 0.05 }),
    act(lt, c) { SQ.level(0); LQ.at({ root: { position: new THREE.Vector3(-1, 0, 15), scale: { x: 1 } } }, 14); QC.teach.reset().place(-2, 9, 0).idle(c.t).setFace(lt < c.w('winked') ? 'smile' : 'wink'); } });

  // ═══════════════ GRANDMA ═══════════════
  shot({ line: 'Then Grandma walked up, smiled, and whispered,', set: SQ, light: 'dark', cam: frame(0, -5, { size: 'wide', side: 14, dist: 0.65 }),
    act(lt, c) { SQ.level(0); QC.sam.reset().place(1.5, -5.5, -0.4).idle(c.t).setFace('smile'); crown.qs.at(QC.sam, 11, c.t, -1, 4); LQ.at({ root: { position: new THREE.Vector3(0, 0, 3), scale: { x: 1 } } }, 14); const k = remap(lt, 0, c.w('smiled')); QC.gran.reset().place(lerp(-9, -2, k), -4.5, k < 1 ? Math.PI / 2 : 0.5); if (k < 1) QC.gran.walk(c.t, 0.7); QC.gran.idle(c.t).pose(lt > c.w('whispered') ? WHISPER : 'idle').setFace(lt < c.w('smiled') ? 'smile' : 'happy'); crown.qg.at(QC.gran, 9, c.t); } });
  shot({ line: 'the secret is, they never go out.', set: SQ, light: 'dark', cam: frame(-2, -4.5, { size: 'face', h: 1.02, side: -10, push: 0.05 }),
    act(lt, c) { SQ.level(0); LQ.at({ root: { position: new THREE.Vector3(-1, -2, 2), scale: { x: 1 } } }, 10); QC.gran.reset().place(-2, -4.5, 0.4).idle(c.t).talk(c.t).setFace(lt < c.w('never') ? 'smile' : 'wink'); crown.qg.at(QC.gran, 9, c.t); } });
  shot({ line: 'And she showed me her nine stars.', set: SQ, light: 'dark', sfx: [['sparkle', 'nine', 0.6]], cam: frame(-0.5, -5, { size: 'full', side: 6, dist: 1.1, low: 0.3 }),
    act(lt, c) { SQ.level(0); const k = E.back(remap(lt, c.w('showed'), c.w('stars'))); QC.gran.reset().place(-2, -4.5, 0.4).pose('open').idle(c.t).setFace('happy'); crown.qg.at(QC.gran, 9, c.t * (1 + k), -1, 5 * k, 1.2 * k); QC.sam.reset().place(1.5, -5.5, -0.4).idle(c.t).setFace('wow'); crown.qs.at(QC.sam, 11, c.t, -1, 4); LQ.at({ root: { position: new THREE.Vector3(0, -2, 3), scale: { x: 1 } } }, lerp(10, 24, k)); } });
  { const d = shot({ line: 'Every single one was about me.', set: SQ, light: 'dark', sfx: [['sparkle', 'me', 0.6]], cam: frame(0, -5, { size: 'medium', side: -6, dist: 1.3, push: 0.05 }),
    act(lt, c) { SQ.level(0); const hug = lt > c.w('about'); QC.gran.reset().place(-1.6, -4.8, 0.6).pose(hug ? 'hug' : 'open').idle(c.t).setFace('happy'); crown.qg.at(QC.gran, 9, c.t * 1.6, -1, 5, 1.2); QC.sam.reset().place(1.2, -5.2, -0.6).pose(hug ? 'hug' : 'idle').idle(c.t).setFace(lt < c.w('me') ? 'wow' : 'love'); crown.qs.at(QC.sam, 11, c.t * 1.6, -1, 4); LQ.at({ root: { position: new THREE.Vector3(0, -2, 3), scale: { x: 1 } } }, 22); } }); }
});
