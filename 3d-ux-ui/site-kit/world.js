// Draws the approved world from blueprint.json, exactly as it looked in the design space.
import * as THREE from 'three';
import { mergeGeometries } from './vendor/addons/utils/BufferGeometryUtils.js';
import { realGeo, realMat, pageMat, brand, REAL_BASE, fadeEdge, isWords } from './real.js';
import { travel } from './journey.js';
export const rad = d => d * Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const V = (...a) => new THREE.Vector3(...a), GLOSS = { matte: 1, satin: .7, metal: .45 }, GROUND = { planks: 19, tiles: 14, paving: 12, grass: 9, sand: 16, asphalt: 12 };
const BASE = { wall: '#E9E6DF', roof: '#4A5568', trim: '#C9CDD6', wood: '#A97B50', stone: '#8D93A1', leaf: '#4E7A5B', dark: '#2A3142', accent: '#8B7CFF', light: '#FFD9A0', glass: '#DCEBF7' };

function simple(s) {                            // the few shapes real.js leaves out
  if (s === 'pyramid') return new THREE.ConeGeometry(.7071, 1, 4).rotateY(Math.PI / 4);
  if (s === 'roof') { const g = new THREE.CylinderGeometry(.5774, .5774, 1, 3).rotateX(-Math.PI / 2); g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(V()), d = b.getSize(V()); return g.translate(-c.x, -c.y, -c.z).scale(1 / d.x, 1 / d.y, 1 / d.z); }
  if (s === 'arch') { const p = new THREE.Shape(); p.moveTo(-.5, 0); p.lineTo(-.5, 1); p.lineTo(.5, 1); p.lineTo(.5, 0); p.lineTo(.3, 0); p.lineTo(.3, .45); p.absarc(0, .45, .3, 0, Math.PI, false); p.lineTo(-.3, 0); return new THREE.ExtrudeGeometry(p, { depth: 1, bevelEnabled: false, curveSegments: 14 }).translate(0, -.5, -.5); }
  return new THREE.BoxGeometry(1, 1, 1);
}

// moving: pieces that extras.js wants to move. They stay separate; everything else is merged, so it's quick to draw.
export function world(env, { site = {}, lite = false, moving = [] } = {}) {
  brand(site.brand);
  const root = new THREE.Group(), L = env.look || {}, colors = L.colors || {}, mats = new Map(), glow = [], lamps = [], items = {}, movers = {}, words = [], one = V(1, 1, 1);
  const height = (x, z) => (env.hills || []).reduce((h, k) => h + k.h * Math.exp(-((x - k.x) ** 2 + (z - k.z) ** 2) / (k.r * k.r)), 0);
  function mat(p) {
    const key = [p.m, p.k || p.m, p.c || '', p.oneSide ? 1 : 0].join('|'); if (mats.has(key)) return mats.get(key);
    const m = new THREE.MeshStandardMaterial(realMat(p.k || p.m)), kind = p.k || p.m; if (p.oneSide) m.side = THREE.FrontSide;
    m.color.set(p.c || colors[p.m] || REAL_BASE[p.m] || BASE[p.m] || '#E4E2DD'); m.roughness *= GLOSS[L.finish] || 1;
    if (kind === 'neon') { m.emissive.copy(m.color); glow.push({ m, f: n => .9 + n * 2.2 }); }
    if (kind === 'light') { m.emissive.set(p.c || colors.light || '#FFD9A0'); glow.push({ m, f: n => .7 + n * 2 }); }
    if (kind === 'ceiling') glow.push({ m, f: n => .34 * (1 - n * .88) });
    mats.set(key, m); return m;
  }
  function fill(g, parts) {
    const bucket = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion();
    for (const p of parts) {
      const [w, h, d] = p.size, at = V(p.at[0], p.at[1] + (p.s === 'tube' ? 0 : h / 2), p.at[2]); M.compose(at, Q.setFromEuler(new THREE.Euler(rad(p.tilt || 0), rad(p.turn || 0), rad(p.lean || 0))), one);
      if (p.lamp) {
        const q = p.lamp, l = q.aim ? new THREE.SpotLight(q.color || '#FFD9A0', 0, q.dist || 40, rad(q.angle || 50), .6, 1.6) : new THREE.PointLight(q.color || '#FFD9A0', 0, q.dist || 30, 1.7); l.position.copy(at); l.userData.power = q.power || 60;
        if (q.aim) { l.target.position.set(...q.aim); g.add(l.target); if (!lite) { l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.002; l.shadow.normalBias = .04; l.shadow.radius = 4; l.shadow.autoUpdate = false; } }
        g.add(l); lamps.push(l); if (q.only) continue;
      }
      const base = realGeo(p) || simple(p.s).scale(w, h, d), x = base.index ? base.toNonIndexed() : base.clone(); x.applyMatrix4(M);
      for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(k)) x.deleteAttribute(k); if (!x.attributes.uv) x.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(x.attributes.position.count * 2), 2));
      if (p.page) { const m = new THREE.Mesh(x, isWords(p) ? pageMat(p).clone() : pageMat(p)); m.receiveShadow = !p.page.glow; m.userData.words = isWords(p); m.userData.title = p.page.title || ''; g.add(m); if (p.page.glow) glow.push({ m: m.material, f: n => p.page.glow * (p.page.daylight ? 1 - n * .94 : 1 - n * .25) }); continue; }
      const m = mat(p), shade = !(p.oneSide || p.noShadow) && p.m !== 'glass', k = m.uuid + shade; if (!bucket.has(k)) bucket.set(k, { m, shade, list: [] }); bucket.get(k).list.push(x);
    }
    bucket.forEach(({ m, shade, list }) => { const o = new THREE.Mesh(mergeGeometries(list), m); o.castShadow = shade; o.receiveShadow = true; g.add(o); }); return g;
  }
  function put(id, it, stop) {
    const g = new THREE.Group(); g.position.set(it.x, height(it.x, it.z) + (it.y || 0), it.z); g.rotation.y = rad(it.rot || 0); g.scale.setScalar(it.scale || 1); g.userData.stop = stop; g.userData.id = id; let parts = it.parts || [];
    for (const q of moving.filter(q => q.in === id)) { const mine = parts.filter(q.pick); if (!mine.length) { console.warn(`extras.js: nothing to move for "${q.name}"`); continue; } parts = parts.filter(p => !mine.includes(p)); const o = new THREE.Group(), i = new THREE.Group(), v = q.pivot || [0, 0, 0]; o.position.set(...v); i.position.set(...v.map(n => -n)); fill(i, mine); o.add(i); o.userData.home = o.position.clone(); g.add(o); movers[q.name] = o; }
    root.add(fill(g, parts)); items[id] = g; if (stop) g.traverse(o => { if (o.userData.words) words.push({ o, id }); });
  }
  (env.scenery || []).forEach(s => put(s.id, s, null)); Object.entries(env.places).forEach(([id, p]) => put(id, p, id));
  const S = env.size, n = env.hills?.length ? 110 : 2, geo = new THREE.PlaneGeometry(S, S, n, n).rotateX(-Math.PI / 2), P = geo.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, height(P.getX(i), P.getZ(i))); geo.computeVertexNormals();
  const kind = L.ground || 'planks', t = realMat(kind), fm = new THREE.MeshStandardMaterial(t), k = S / (GROUND[kind] || 12); for (const a of ['map', 'bumpMap']) if (t[a]) { fm[a] = t[a].clone(); fm[a].repeat.set(k, k); } fm.color.set(colors.ground || REAL_BASE.planks); if (kind === 'plain') { fm.alphaMap = fadeEdge(); fm.transparent = true; if (L.light === 'soft') fm.color.multiplyScalar(.9); }
  const ground = new THREE.Mesh(geo, fm); ground.receiveShadow = true; ground.renderOrder = -1; root.add(ground); const slab = new THREE.Mesh(new THREE.BoxGeometry(S, 1.2, S), new THREE.MeshStandardMaterial({ roughness: 1, color: new THREE.Color(colors.ground || '#8a9a76').multiplyScalar(.6) })); slab.position.y = -.62; if (kind !== 'plain') root.add(slab);
  root.updateMatrixWorld(true); const boxes = {}; for (const id of Object.keys(env.places)) { const b = new THREE.Box3(); items[id].traverse(o => { if (o.isMesh && o.material.side !== THREE.FrontSide || o.isMesh && o.castShadow) { o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } }); boxes[id] = b.isEmpty() ? new THREE.Box3().setFromObject(items[id]) : b; }
  // where the visitor stands at each stop: the approved view
  function shot(id) {
    const p = env.places[id], c = p.cam || {}, r = rad(p.rot || 0), gy = height(p.x, p.z) + (p.y || 0), up = q => (q.y = Math.max(q.y, height(q.x, q.z) + 1.2), q);
    if (c.pos) { const w = a => V(...a).applyAxisAngle(V(0, 1, 0), r).add(V(p.x, gy, p.z)); return { q: up(w(c.pos)), t: w(c.look) }; }
    const solid = (p.parts || []).filter(q => !q.oneSide && q.s !== 'tube'), top = Math.max(1, ...solid.map(q => q.at[1] + (Math.abs(q.tilt || 0) > 60 || Math.abs(q.lean || 0) > 60 ? q.size[1] / 2 : q.size[1]))), wide = Math.max(1, ...solid.map(q => Math.max(Math.abs(q.at[0]) + q.size[0] / 2, Math.abs(q.at[2]) + q.size[2] / 2)));
    const s = p.scale || 1, a = r + rad(c.turn || 0), e = rad(c.up ?? 14), d = c.dist || Math.max(13, wide * 2.6, top * 2.1) * s, t = V(p.x, gy + Math.min(top * .5, 4) * s + (c.lift || 0), p.z); return { t, q: up(V(t.x + Math.sin(a) * Math.cos(e) * d, t.y + Math.sin(e) * d, t.z + Math.cos(a) * Math.cos(e) * d)) };
  }
  // the way from one view to the next, the same as in the design space
  const between = (A, B, k, via) => travel(env, height, A, B, k, via);
  words.forEach(w => Object.assign(w, shot(w.id))); return { root, items, movers, words, boxes, lamps, shot, between, setNight(n) { glow.forEach(({ m, f }) => m.emissiveIntensity = f(n)); lamps.forEach(l => l.intensity = l.userData.power * (.3 + n * 1.7)); } };
}
const DAY = [[0, '#D9C6C4', '#FFD9BE', 2.2, 16, .2], [.4, '#C3D6E4', '#FFF6E8', 3, 50, 0], [.72, '#A99BB5', '#FFC79A', 2.3, 20, .45], [1, '#18213F', '#A9BBFF', 1.3, 42, 1]];
export function dayAt(t) { let i = DAY.findIndex(d => d[0] >= t); if (i < 1) i = 1; const a = DAY[i - 1], b = DAY[i], k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1); return { sky: new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k), sun: new THREE.Color(a[2]).lerp(new THREE.Color(b[2]), k), power: lerp(a[3], b[3], k), el: lerp(a[4], b[4], k), night: lerp(a[5], b[5], k) }; }
