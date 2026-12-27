import * as THREE from 'three';
import { OrbitControls } from './vendor/controls/OrbitControls.js';
import { EffectComposer } from './vendor/addons/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/addons/postprocessing/RenderPass.js';
import { GTAOPass } from './vendor/addons/postprocessing/GTAOPass.js';
import { OutputPass } from './vendor/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from './vendor/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from './vendor/addons/utils/BufferGeometryUtils.js';
import { realGeo, realMat, pageMat, isSpecial, brand, REAL_BASE, mood, fadeEdge, flatWords, isWords, fadeWords } from './real.js';
import { LIMITS, rulesOf, planOf, where, follow, orderOf, viaOf, tripLength, travel } from './journey.js';

const $ = s => document.querySelector(s), V = (x, y, z) => new THREE.Vector3(x, y, z);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const rad = d => d * Math.PI / 180, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const snap = v => Math.round(v * 2) / 2, uid = p => p + Math.random().toString(36).slice(2, 7);
const C = { paper: 0x0E1320, surface: 0x1B2540, raise: 0x2A375A, ink: 0xEDF0F6, trace: 0x6B7698, guide: 0x263049, you: 0xFF6B2E };

/* ---------- data ---------- */
const NONE = { id: '', name: '', kind: '', idea: '', size: 60, look: {}, hills: [], scenery: [], places: {} };
let D, rev, sel = null, step = 'world', look = 'blueprint', visitor = null, undo = [], redo = [], last = '', dirty = null, listening = false, sent = null;
const env = () => D.environments.find(e => e.id === D.env) || D.environments[0] || NONE;
const stop = id => D.stops.find(s => s.id === id);
const placed = () => D.stops.filter(s => env().places[s.id]);
const itemOf = s => !s ? null : s.type === 'place' ? env().places[s.id] : env()[s.type === 'hill' ? 'hills' : 'scenery'].find(x => x.id === s.id);
const nameOf = s => s.type === 'place' ? stop(s.id).name : itemOf(s).name || (s.type === 'hill' ? 'Hill' : 'Shape');
const openNotes = () => D.notes.filter(n => n.status === 'open');

async function load() { const r = await (await fetch('/api/blueprint')).json(); D = r.data; rev = r.rev; D.notes ||= []; D.environments.forEach(e => { e.hills ||= []; e.scenery ||= []; e.look ||= {}; e.places ||= {}; }); brandNow(); last = JSON.stringify(D); }
let branded = ''; function brandNow() { const b = JSON.stringify(D.site.brand || {}); if (b !== branded) { branded = b; brand(D.site.brand); } }
function commit(quiet) {                       // one undoable change, saved to blueprint.json
  const now = JSON.stringify(D); if (now === last) return;
  if (D.status === 'approved') { D.status = 'draft'; sent = null; }
  undo.push(last); if (undo.length > 80) undo.shift(); redo = []; last = JSON.stringify(D);
  save(); buttons(); if (!quiet) panel();
}
function save() { clearTimeout(dirty); dirty = setTimeout(flush, 350); }
let saving = Promise.resolve();
function flush() { clearTimeout(dirty); if (!dirty) return saving; dirty = null;
  return saving = saving.then(async () => {
    const r = await fetch('/api/blueprint', { method: 'PUT', keepalive: last.length < 6e4, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ rev, data: D }) });
    const j = await r.json(); if (r.ok) rev = j.rev; else if (r.status === 409) await fromClaude();
  }).catch(() => toast('Not saved: the blueprint server is not running.')); }
async function fromClaude() {
  const before = last, here = D.env, had = new Set(D.environments.map(e => e.id)), wanted = new Set(asked().map(n => n.id)); await load();
  const fresh = D.environments.filter(e => !had.has(e.id)), mine = [...wanted].some(id => D.notes.find(n => n.id === id)?.status === 'done'), open = fresh.length && (!had.size || mine) ? fresh[0] : null;
  if (open) { if (walking) endWalk(); D.env = open.id; sel = null; if (step !== 'world') setStep('world'); } else if (had.has(here) && D.environments.some(e => e.id === here)) D.env = here;
  undo.push(before); redo = []; if (!asked().length) sent = null; if (sel && !itemOf(sel)) sel = null; rebuild(!!open || !fresh.length);
  if (open) { if (isReal()) look = 'preview'; applyLook(); overview(!had.size); } if (JSON.stringify(D) !== last) { last = JSON.stringify(D); save(); } panel(); buttons();
  if (fresh.length) { const e = fresh[fresh.length - 1]; toast(`${e.name} is ready.`, open === e ? '' : 'Open it', () => openWorld(e.id)); } else toast('Claude updated the model.', 'Undo', back); }
function openWorld(id) { if (id === D.env || !D.environments.some(e => e.id === id)) return; if (walking) endWalk(); leg = null; D.env = id; sel = null; commit(true); rebuild(true); if (isReal()) { look = 'preview'; applyLook(); } overview(); panel(); }
function swap(from, to) { if (!from.length) return; to.push(last); last = from.pop(); D = JSON.parse(last); if (sel && !itemOf(sel)) sel = null; rebuild(false); save(); panel(); buttons(); }
const back = () => swap(undo, redo), fwd = () => swap(redo, undo);
function buttons() { $('#undo').disabled = !undo.length; $('#redo').disabled = !redo.length; }
setInterval(async () => { if (dirty || !D || busy) return; try { const s = await (await fetch('/api/state?page=1')).json(); listening = s.listening; live(); if (s.look) return takePictures(s.look); if (s.rev !== rev && !dirty) { await saving; if (s.rev !== rev && !dirty) { const t = await (await fetch('/api/state')).json(); if (t.rev !== rev && !dirty) await fromClaude(); } } } catch { listening = false; live(); } }, 1500);

/* ---------- scene ---------- */
const view = $('#view'), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .1, 600);
const gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false }); gl.setPixelRatio(Math.min(devicePixelRatio, 2)); gl.shadowMap.enabled = true; gl.toneMapping = THREE.ACESFilmicToneMapping;
view.prepend(gl.domElement);
const orbit = new OrbitControls(cam, gl.domElement); orbit.enableDamping = !calm; orbit.dampingFactor = .09; orbit.maxPolarAngle = 1.5; orbit.minDistance = 5; orbit.maxDistance = 170;
const sun = new THREE.DirectionalLight(0xffffff, 2), hemi = new THREE.HemisphereLight(0xffffff, 0x445, 1); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05;
sun.shadow.camera.far = 220; scene.add(sun, sun.target, hemi);
const world = new THREE.Group(), paths = new THREE.Group(), marks = new THREE.Group(); scene.add(world, paths, marks);
let items = [], terrain, slab, born = 0;

/* ---------- realistic worlds: "real": true in the environment ---------- */
const isReal = () => !!env().real; let studio = null, composer = null, ao = null;
const realMats = new Map(), GLOSS = { matte: 1, satin: .7, metal: .45 };
function realOf(p) { const key = [p.m, p.k || p.m, p.c || '', p.oneSide ? 1 : 0].join('|'); if (!realMats.has(key)) { const m = new THREE.MeshStandardMaterial(realMat(p.k || p.m)); if (p.oneSide) m.side = THREE.FrontSide; realMats.set(key, { m, p, rough: m.roughness }); } return realMats.get(key).m; }
function realColors() { const L = env().look, c = L.colors || {}, night = dayAt(L.time ?? .4).night;
  realMats.forEach(({ m, p, rough }) => { m.color.set(p.c || c[p.m] || REAL_BASE[p.m] || BASE[p.m] || (p.m === 'accent' ? '#8B7CFF' : p.m === 'light' ? '#FFD9A0' : p.m === 'glass' ? '#DCEBF7' : '#E4E2DD')); m.roughness = rough * (GLOSS[L.finish] || 1); if (p.k === 'neon') { m.emissive.copy(m.color); m.emissiveIntensity = .9 + night * 2.2; } if ((p.k || p.m) === 'light') { m.emissive.set(p.c || c.light || '#FFD9A0'); m.emissiveIntensity = .7 + night * 2; } });
  realMats.forEach(({ m, p }) => { if (p.k === 'ceiling') m.emissiveIntensity = .34 * (1 - night * .88); });
  items.forEach(i => i.pages?.forEach(({ m, p }) => { if (p.page.glow) m.emissiveIntensity = p.page.glow * (p.page.daylight ? 1 - night * .94 : 1 - night * .25); })); items.forEach(i => i.lamps?.forEach(l => l.intensity = look === 'blueprint' ? 0 : l.userData.power * (.3 + night * 1.7))); }
function makeReal(g, it, i) {                  // one mesh per material, so a detailed object stays quick to draw
  const bucket = new Map(), lines = [], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), one = V(1, 1, 1); i.pages = []; i.lamps = [];
  for (const p of it.parts || []) {
    const [w, h, d] = p.size, at = V(p.at[0], p.at[1] + (p.s === 'tube' ? 0 : h / 2), p.at[2]); Q.setFromEuler(new THREE.Euler(rad(p.tilt || 0), rad(p.turn || 0), rad(p.lean || 0))); M.compose(at, Q, one);
    if (p.lamp) { const l = p.lamp.aim ? new THREE.SpotLight(p.lamp.color || '#FFD9A0', 0, p.lamp.dist || 40, rad(p.lamp.angle || 50), .6, 1.6) : new THREE.PointLight(p.lamp.color || '#FFD9A0', 0, p.lamp.dist || 30, 1.7); l.position.copy(at); l.userData.power = p.lamp.power || 60; if (p.lamp.aim) { l.target.position.set(...p.lamp.aim); g.add(l.target); l.castShadow = true; l.shadow.mapSize.set(1024, 1024); l.shadow.bias = -.002; l.shadow.normalBias = .04; l.shadow.radius = 4; } g.add(l); i.lamps.push(l); if (p.lamp.only) continue; }
    const base = realGeo(p) || geo(p.s).clone().scale(w, h, d), x = base.index ? base.toNonIndexed() : base.clone(); x.applyMatrix4(M); for (const k of Object.keys(x.attributes)) if (!['position', 'normal', 'uv'].includes(k)) x.deleteAttribute(k); if (!x.attributes.uv) x.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(x.attributes.position.count * 2), 2));
    if (p.page) { const m = new THREE.Mesh(x, null); m.userData = { g, real: isWords(p) ? pageMat(p).clone() : pageMat(p), flat: p.flat || 'trim', words: isWords(p) }; m.receiveShadow = !p.page.glow; m.castShadow = false; g.add(m); i.pages.push({ m: m.userData.real, p }); }
    else { const mat = realOf(p), k = mat.uuid + (p.oneSide || p.noShadow ? 'n' : ''); if (!bucket.has(k)) bucket.set(k, { mat, list: [], flat: mats[p.m] ? p.m : 'trim', shadow: !(p.oneSide || p.noShadow) && p.m !== 'glass' }); bucket.get(k).list.push(x); }
    if (!p.oneSide) { const e = isSpecial(p.s) || p.s === 'box' || p.s === 'cyl' || p.s === 'pyramid' ? (isSpecial(p.s) ? new THREE.EdgesGeometry(base, 38) : edge(p.s).clone().scale(w, h, d)) : null; if (e) lines.push(e.applyMatrix4(M)); }
  }
  bucket.forEach(({ mat, list, flat, shadow }) => { const m = new THREE.Mesh(mergeGeometries(list), null); m.userData = { g, real: mat, flat }; m.castShadow = shadow; m.receiveShadow = true; g.add(m); });
  if (lines.length) { const l = new THREE.LineSegments(mergeGeometries(lines), lineMat); l.raycast = () => {}; g.add(l); }
}
function dressReal() {                         // swap between the blueprint look and the real materials
  const blue = look === 'blueprint'; items.forEach(i => i.g.traverse(o => { if (o.isMesh && o.userData.real) { o.material = blue ? (o.userData.real.side === THREE.FrontSide && !o.userData.real.map ? mats.roof : mats[o.userData.flat]) : o.userData.real; } })); realColors();
}
function setupStudio() {
  if (studio) return; const pm = new THREE.PMREMGenerator(gl); studio = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); const r = Math.min(devicePixelRatio, 1.5);
  composer = new EffectComposer(gl, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })); composer.setPixelRatio(r); composer.addPass(new RenderPass(scene, cam)); ao = new GTAOPass(scene, cam, 4, 4); flatWords(ao); ao.updateGtaoMaterial({ radius: 1.7, distanceExponent: 1.4, thickness: 1.6, scale: 1.15, samples: 16 }); ao.updatePdMaterial({ radius: 6, samples: 12, rings: 2, lumaPhi: 10, depthPhi: 2, normalPhi: 3 }); composer.addPass(ao); composer.addPass(new OutputPass()); size();
}
function words() { if (!isReal()) return; const pl = env().places; items.forEach(i => { if (i.type !== 'place' || !pl[i.id]) return; const mine = []; i.g.traverse(o => { if (o.userData.words) mine.push(o); }); if (!mine.length) return; if (look === 'blueprint' || isSel(i)) return mine.forEach(o => { o.visible = true; if (look !== 'blueprint') o.material.opacity = 1; }); const { q, t } = shot(i.id); fadeWords(mine.map(o => ({ o, q, t })), cam.position); }); }
const draw = () => { words(); return look === 'preview' && isReal() && composer ? composer.render() : gl.render(scene, cam); };
let awake = 0; const seenCam = new THREE.Matrix4(), wake = (ms = 1500) => { awake = Math.max(awake, performance.now() + ms); }; for (const e of ['pointermove', 'pointerdown', 'keydown', 'input', 'click', 'resize', 'page-ready']) addEventListener(e, () => wake(), true);
const floors = {}; function floor() { const kind = env().look.ground || 'planks', key = kind + env().size; if (!floors[key]) { const t = realMat(kind), m = floors[key] = new THREE.MeshStandardMaterial(t), k = env().size / ({ planks: 19, tiles: 14, paving: 12, grass: 9, sand: 16, asphalt: 12 }[kind] || 12); for (const n of ['map', 'bumpMap']) if (t[n]) { m[n] = t[n].clone(); m[n].repeat.set(k, k); } } if (kind === 'plain') { floors[key].alphaMap = fadeEdge(); floors[key].transparent = true; } floors[key].color.set(env().look.colors?.ground || REAL_BASE.planks); if (kind === 'plain' && env().look.light === 'soft') floors[key].color.multiplyScalar(.9); return floors[key]; }

const height = (x, z) => env().hills.reduce((h, k) => h + k.h * Math.exp(-((x - k.x) ** 2 + (z - k.z) ** 2) / (k.r * k.r)), 0);
const groundY = (it, x = it.x, z = it.z) => height(x, z) + (it.y || 0);

const geos = {};
function geo(s) { return geos[s] ||= ({
  box: () => new THREE.BoxGeometry(1, 1, 1), cyl: () => new THREE.CylinderGeometry(.5, .5, 1, 28), cone: () => new THREE.ConeGeometry(.5, 1, 7), pyramid: () => new THREE.ConeGeometry(.7071, 1, 4).rotateY(Math.PI / 4),
  sphere: () => new THREE.SphereGeometry(.5, 20, 14), rock: () => new THREE.IcosahedronGeometry(.55, 0), ring: () => new THREE.TorusGeometry(.5, .05, 8, 36),
  roof: () => { const g = new THREE.CylinderGeometry(.5774, .5774, 1, 3).rotateX(-Math.PI / 2); g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(V()), d = b.getSize(V()); return g.translate(-c.x, -c.y, -c.z).scale(1 / d.x, 1 / d.y, 1 / d.z); },
  arch: () => { const p = new THREE.Shape(); p.moveTo(-.5, 0); p.lineTo(-.5, 1); p.lineTo(.5, 1); p.lineTo(.5, 0); p.lineTo(.3, 0); p.lineTo(.3, .45); p.absarc(0, .45, .3, 0, Math.PI, false); p.lineTo(-.3, 0); return new THREE.ExtrudeGeometry(p, { depth: 1, bevelEnabled: false, curveSegments: 14 }).translate(0, -.5, -.5); }
}[s] || (() => new THREE.BoxGeometry(1, 1, 1)))(); }
const edges = {}; const edge = s => edges[s] ||= new THREE.EdgesGeometry(geo(s), 24);

const mats = {}, lineMat = new THREE.LineBasicMaterial({ color: C.ink, transparent: true, opacity: .72 }), softLine = new THREE.LineBasicMaterial({ color: C.trace, transparent: true, opacity: .75 }), selLine = new THREE.LineBasicMaterial({ color: C.you });
const BASE = { wall: '#E9E6DF', roof: '#4A5568', trim: '#C9CDD6', wood: '#A97B50', stone: '#8D93A1', leaf: '#4E7A5B', dark: '#2A3142' };
const FINISH = { matte: [.92, 0], satin: [.45, .1], metal: [.28, .75] };
function materials() {
  const L = env().look, [ro, me] = FINISH[L.finish] || FINISH.matte, night = dayAt(L.time ?? .4).night;
  for (const k of ['wall', 'roof', 'trim', 'wood', 'stone', 'leaf', 'dark', 'accent', 'light', 'glass']) {
    const m = mats[k] ||= new THREE.MeshStandardMaterial({ flatShading: k === 'stone' || k === 'leaf' });
    m.transparent = false; m.opacity = 1; m.emissive.set(0); m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1;
    if (look === 'blueprint') { m.color.set(k === 'light' || k === 'accent' ? 0x55648F : k === 'glass' ? 0x31406A : k === 'leaf' || k === 'stone' ? C.surface : C.raise); m.roughness = 1; m.metalness = 0; if (k === 'glass') { m.transparent = true; m.opacity = .55; } }
    else { const c = L.colors || {}; m.color.set(c[k] || (k === 'accent' ? '#8B7CFF' : k === 'light' ? '#FFD9A0' : k === 'glass' ? '#9CC4E8' : BASE[k])); m.roughness = k === 'glass' ? .12 : ro; m.metalness = k === 'leaf' || k === 'wood' ? 0 : me;
      if (k === 'glass') { m.transparent = true; m.opacity = .62; if (night > .3) { m.emissive.set('#FFC98A'); m.emissiveIntensity = night * .5; } }
      if (k === 'light') { m.emissive.set(m.color); m.emissiveIntensity = .25 + night * 1.6; } }
    m.needsUpdate = true;
  }
}
const DAY = [[0, '#D9C6C4', '#FFD9BE', 2.2, 16, .2], [.4, '#C3D6E4', '#FFF6E8', 3, 50, 0], [.72, '#A99BB5', '#FFC79A', 2.3, 20, .45], [1, '#18213F', '#A9BBFF', 1.3, 42, 1]];
function dayAt(t) { let i = DAY.findIndex(d => d[0] >= t); if (i < 1) i = 1; const a = DAY[i - 1], b = DAY[i], k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1); return { sky: new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), k), sun: new THREE.Color(a[2]).lerp(new THREE.Color(b[2]), k), power: lerp(a[3], b[3], k), el: lerp(a[4], b[4], k), night: lerp(a[5], b[5], k) }; }
const blueGround = new THREE.ShaderMaterial({ uniforms: {}, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader: `varying vec3 w;float ln(float v,float s,float t){float f=abs(fract(v/s-.5)-.5)/fwidth(v/s);return 1.-min(f/t,1.);}
  void main(){vec3 c=vec3(.0545,.075,.126);float g=max(ln(w.x,2.5,1.),ln(w.z,2.5,1.))*.35;float G=max(ln(w.x,10.,1.3),ln(w.z,10.,1.3))*.7;c=mix(c,vec3(.149,.188,.286),max(g,G));
  if(w.y>.12){c+=vec3(.012,.018,.035)*min(w.y,20.)*.16;float k=ln(w.y,1.,1.1)*.55;float K=ln(w.y,5.,1.7);c=mix(c,vec3(.34,.40,.56),max(k,K));}
  gl_FragColor=vec4(c,1.);
  }` });
const realGround = new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), slabMat = new THREE.MeshStandardMaterial({ roughness: 1 });

function applyLook() {
  wake(4500);
  materials(); const L = env().look, d = dayAt(L.time ?? .4), blue = look === 'blueprint', S = env().size;
  const f = S * .66; Object.assign(sun.shadow.camera, { left: -f, right: f, top: f, bottom: -f }); sun.shadow.camera.updateProjectionMatrix();
  if (!blue && /^#[0-9a-f]{6}$/i.test(L.colors?.sky || '')) d.sky.set(L.colors.sky); scene.background = blue ? new THREE.Color(C.paper) : d.sky; scene.fog = blue ? null : new THREE.Fog(d.sky, S * lerp(2.2, .35, L.haze ?? .2), S * lerp(7, 1.7, L.haze ?? .2));
  sun.color.set(blue ? 0xffffff : d.sun); sun.intensity = blue ? 1.7 : d.power; hemi.intensity = blue ? 1.5 : lerp(1.7, 1.15, d.night); hemi.color.set(blue ? 0xffffff : d.sky); hemi.groundColor.set(blue ? 0x8890a8 : L.colors?.ground || '#7d8a6a');
  const az = rad(38), el = rad(blue ? 50 : d.el); sun.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(100); gl.shadowMap.enabled = true; sun.castShadow = !blue; gl.toneMappingExposure = blue ? 1 : 1.02;
  gl.toneMapping = blue ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
  realGround.color.set(L.colors?.ground || '#8a9a76'); realGround.needsUpdate = true; terrain.material = blue ? blueGround : realGround; terrain.receiveShadow = !blue;
  if (isReal()) { if (!blue) { setupStudio(); terrain.material = floor(); terrain.renderOrder = -1; } dressReal(); }
  scene.environment = isReal() && !blue ? studio : null; scene.environmentIntensity = lerp(.5, .15, d.night); sun.shadow.radius = 1; if (isReal() && !blue) mood(L, d, { gl, scene, sun, hemi });
  slabMat.color.set(blue ? 0x131b2e : new THREE.Color(L.colors?.ground || '#8a9a76').multiplyScalar(.6)); slab.visible = blue || !isReal() || L.ground !== 'plain';
  items.forEach(i => i.g.traverse(o => { if (o.isLineSegments) o.visible = blue || isSel(i); })); paint();
  $('#lk-b').setAttribute('aria-pressed', blue); $('#lk-p').setAttribute('aria-pressed', !blue);
}
const isSel = i => !!sel && i.type === sel.type && i.id === sel.id;
function paint() { items.forEach(i => { i.g.traverse(o => { if (o.isLineSegments) { o.material = isSel(i) ? selLine : i.type === 'place' ? lineMat : softLine; o.visible = look === 'blueprint' || isSel(i); } }); }); items.forEach(i => { if (i.type === 'hill') i.g.visible = step === 'world' && !walking; }); }

function buildTerrain() {
  const S = env().size, n = env().hills.length ? 110 : 2, g = new THREE.PlaneGeometry(S, S, n, n).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, height(x, z)); } g.computeVertexNormals();
  if (terrain) { terrain.geometry.dispose(); terrain.geometry = g; } else { terrain = new THREE.Mesh(g, blueGround); scene.add(terrain); }
  if (!slab) { slab = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), slabMat); scene.add(slab); } slab.scale.set(S, 1.2, S); slab.position.y = -.62;
}
function makeItem(type, id, it) {
  const g = new THREE.Group(), extra = {}; g.userData = { type, id };
  if (type === 'hill') { const m = new THREE.Mesh(new THREE.OctahedronGeometry(.9), new THREE.MeshBasicMaterial({ color: C.ink })); m.userData.g = g; g.add(m); }
  else if (isReal()) makeReal(g, it, extra);
  else (it.parts || []).forEach(p => { const [w, h, d] = p.size, m = new THREE.Mesh(geo(p.s), mats[p.m] || mats.wall); m.scale.set(w, h, d); m.position.set(p.at[0], p.at[1] + h / 2, p.at[2]); m.rotation.set(rad(p.tilt || 0), rad(p.turn || 0), rad(p.lean || 0)); m.castShadow = m.receiveShadow = true; m.userData.g = g; const l = new THREE.LineSegments(edge(p.s), lineMat); l.raycast = () => {}; m.add(l); g.add(m); });
  const top = type === 'hill' ? 1 : Math.max(1, ...(it.parts || []).filter(p => !p.oneSide && p.s !== 'tube').map(p => p.at[1] + (Math.abs(p.tilt || 0) > 60 || Math.abs(p.lean || 0) > 60 ? p.size[1] / 2 : p.size[1]))), wide = Math.max(1, ...(it.parts || []).filter(p => !p.oneSide && p.s !== 'tube').map(p => Math.max(Math.abs(p.at[0]) + p.size[0] / 2, Math.abs(p.at[2]) + p.size[2] / 2)));
  world.add(g); const i = { type, id, g, top, wide, ...extra }; items.push(i); put(i); return i;
}
function put(i) { const it = itemOf(i); if (!it) return; if (i.type === 'hill') i.g.position.set(it.x, height(it.x, it.z) + 1.6, it.z); else { i.g.position.set(it.x, groundY(it), it.z); i.g.rotation.y = rad(it.rot || 0); i.g.userData.s = it.scale || 1; if (performance.now() - born > 3000 || calm) i.g.scale.setScalar(it.scale || 1); } }
function rebuild(anim = true) {
  items.forEach(i => { world.remove(i.g); if (i.pages) i.g.traverse(o => { if (o.isMesh || o.isLineSegments) o.geometry.dispose(); if (o.isLight) o.dispose?.(); }); }); items = []; materials(); buildTerrain(); const e = env();
  if (anim && !calm) born = performance.now(); else born = -1e5;
  e.scenery.forEach(s => makeItem('scenery', s.id, s)); placed().forEach(s => makeItem('place', s.id, e.places[s.id])); e.hills.forEach(h => makeItem('hill', h.id, h));
  applyLook(); routes(); labels(); $('#site').textContent = D.site.name || 'New design';
}

/* ---------- journeys ---------- */
const front = id => { const p = env().places[id], a = rad(p.rot || 0), r = 3.6 * (p.scale || 1); return { x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r, y: p.y || 0 }; };
function polar(p) { return { a: Math.atan2(p.x, p.z), r: Math.hypot(p.x, p.z) }; }
function mix(a, b, t) {                        // a point on the way from a to b, following this world's kind of path
  if (env().path === 'spiral') { const A = polar(a), B = polar(b); let d = B.a - A.a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; const r = Math.max(lerp(A.r, B.r, t), Math.min(A.r, B.r, 11)), g = A.a + d * t; return { x: Math.sin(g) * r, z: Math.cos(g) * r, y: lerp(a.y, b.y, t) }; }
  const dx = b.x - a.x, dz = b.z - a.z, bow = Math.sin(Math.PI * t) * .1; return { x: a.x + dx * t - dz * bow, z: a.z + dz * t + dx * bow, y: lerp(a.y, b.y, t) };
}
function legPts(p, q, off = 0) { const a = front(p), b = front(q), n = 40, out = []; for (let i = 0; i <= n; i++) { const m = mix(a, b, i / n); out.push(V(m.x + off, height(m.x, m.z) + m.y + .22, m.z + off)); } return out; }
const legLen = (p, q) => { const l = legPts(p, q); let s = 0; for (let i = 1; i < l.length; i++) s += l[i].distanceTo(l[i - 1]); return s; };
const legSec = (p, q) => clamp(legLen(p, q) / 8, 1.2, 9);
let walkers = [];
function routes() {
  paths.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); paths.clear(); walkers = [];
  D.visitors.forEach((v, k) => {
    if (step === 'journeys' && visitor && visitor !== v.id) return; const r = v.route.filter(id => env().places[id]); if (r.length < 2) return;
    const pts = []; for (let i = 1; i < r.length; i++) pts.push(...legPts(r[i - 1], r[i], (k - 1) * .45)); const strong = step === 'journeys';
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), m = new THREE.Mesh(new THREE.TubeGeometry(curve, pts.length * 3, strong ? .13 : .07, 6), new THREE.MeshBasicMaterial({ color: v.color, transparent: true, opacity: strong ? .95 : .4, fog: false })); m.raycast = () => {}; paths.add(m);
    if (strong) for (let j = 0; j < 5; j++) { const b = new THREE.Mesh(new THREE.SphereGeometry(.34, 14, 10), new THREE.MeshBasicMaterial({ color: v.color })); b.raycast = () => {}; paths.add(b); walkers.push({ b, curve, o: j / 5 }); }
  }); paths.visible = !walking && step !== 'scroll'; camWays();
}
function shot(id) { const p = env().places[id], c = p.cam || {}; if (c.pos) { const w = a => { const v = V(...a).applyAxisAngle(V(0, 1, 0), rad(p.rot || 0)); return v.add(V(p.x, groundY(p), p.z)); }, q = w(c.pos); q.y = Math.max(q.y, height(q.x, q.z) + 1.2); return { q, t: w(c.look) }; } const i = items.find(i => i.type === 'place' && i.id === id), s = p.scale || 1, a = rad((p.rot || 0) + (c.turn || 0)), e = rad(c.up ?? 14), d = c.dist || Math.max(13, i.wide * 2.6, i.top * 2.1) * s; const t = V(p.x, groundY(p) + Math.min(i.top * .5, 4) * s + (c.lift || 0), p.z), q = V(t.x + Math.sin(a) * Math.cos(e) * d, t.y + Math.sin(e) * d, t.z + Math.cos(a) * Math.cos(e) * d); q.y = Math.max(q.y, height(q.x, q.z) + 1.2); return { q, t }; }

/* ---------- checks: is this still a good website? ---------- */
const firstHit = (ray, list) => ray.intersectObjects(list, true).find(h => !h.object.userData.words && !(h.object.userData.real?.side === THREE.FrontSide && h.face && h.face.normal.clone().transformDirection(h.object.matrixWorld).dot(ray.ray.direction) > 0));
// how much of an object's own surface is in sight from a view (0 to 1). Works for rings and other things with holes in them
function inSight(it, q, t, all) {
  const c = new THREE.PerspectiveCamera(42, 1.6, .1, 600); c.position.copy(q); c.lookAt(t); c.updateMatrixWorld(); const pts = [], ray = new THREE.Raycaster();
  it.g.traverse(o => { if (!o.isMesh || o.userData.words) return; const P = o.geometry.attributes.position, N = o.geometry.attributes.normal; if (!N) return; for (let k = 0; k < 40; k++) { const i = Math.floor((k * .618034 % 1) * P.count), v = V().fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld), n = V().fromBufferAttribute(N, i).transformDirection(o.matrixWorld); if (n.dot(V().subVectors(q, v)) > 0) pts.push(v); } });
  let seen = 0; for (const v of pts) { const n = v.clone().project(c); if (Math.abs(n.x) > .97 || Math.abs(n.y) > .97 || n.z > 1) continue; const d = v.distanceTo(q); ray.set(q, v.clone().sub(q).normalize()); const h = firstHit(ray, all); if (!h || h.distance > d - .25 || h.object.userData.g === it.g) seen++; } return pts.length ? seen / pts.length : 0;
}
function mainVisible() {
  if (!D.visitors[0]) return null; const first = D.visitors[0]?.route[0], m = D.site.main; if (!env().places[first] || !env().places[m]) return null; const { q, t } = shot(first), c = new THREE.PerspectiveCamera(42, 1.6, .1, 600); c.position.copy(q); c.lookAt(t); c.updateMatrixWorld(); c.updateProjectionMatrix();
  scene.updateMatrixWorld(true); const it = items.find(i => i.id === m && i.type === 'place'), b = new THREE.Box3(); it.g.traverse(o => { if (o.isMesh && !o.userData.words) { o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } });
  const all = [terrain, ...items.filter(i => i.type !== 'hill').map(i => i.g)], ray = new THREE.Raycaster(); let seen = 0;
  for (const fx of [.2, .5, .8]) for (const fy of [.25, .5, .75]) { const p = V(lerp(b.min.x, b.max.x, fx), lerp(b.min.y, b.max.y, fy), lerp(b.min.z, b.max.z, .5)), n = p.clone().project(c); if (Math.abs(n.x) > .95 || Math.abs(n.y) > .95 || n.z > 1) continue; ray.set(q, p.sub(q).normalize()); const h = firstHit(ray, all); if (h?.object.userData.g === it.g && ++seen > 1) return true; }
  return inSight(it, q, t, all) > .2;
}
function checks() {
  const out = [], e = env(), m = D.site.main, ms = stop(m); if (!ms || !e.places[m]) return [{ bad: 1, t: 'No main action. Pick a place and press "Make this the main action".' }];
  D.visitors.forEach(v => { const k = v.route.filter(id => e.places[id]).indexOf(m); if (k > 0) out.push({ bad: k > 3, t: `${v.name}: ${k} ${k === 1 ? 'move' : 'moves'} to “${ms.name}”`, go: { type: 'place', id: m } }); });
  if (!D.visitors.some(v => v.route.includes(m))) out.push({ bad: 1, t: `Nobody's journey reaches “${ms.name}”.`, step: 'journeys' });
  const v = mainVisible(); if (v !== null) out.push({ bad: !v, t: v ? `“${ms.name}” is in sight from the first view` : `“${ms.name}” is hidden from the first view. Move it, or turn the first view.`, go: { type: 'place', id: m } });
  const way = planOf(e, orderOf(D, e)).find(x => x.id === m)?.a || 0; if (way) out.push({ bad: way > 7, t: `“${ms.name}” comes after ${way.toFixed(1)} screens of scrolling${way > 7 ? '. Shorten the scroll, or move it earlier.' : ''}`, step: 'scroll', leg: m });
  let far = [0]; D.visitors.forEach(v => { const r = v.route.filter(id => e.places[id]); for (let i = 1; i < r.length; i++) { const s = legSec(r[i - 1], r[i]); if (s > far[0]) far = [s, r[i - 1], r[i]]; } });
  if (far[1]) out.push({ bad: far[0] > 4.5, t: `Longest trip: ${far[0].toFixed(1)} s, ${stop(far[1]).name} to ${stop(far[2]).name}${far[0] > 4.5 ? '. Bring them closer.' : ''}`, go: { type: 'place', id: far[2] } });
  const P = placed(), B = new Map(P.map(s => { const g = items.find(x => x.type === 'place' && x.id === s.id)?.g, b = new THREE.Box3(); if (g) { g.updateMatrixWorld(true); g.traverse(o => { if (o.isMesh && !o.userData.words) { o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)); } }); } return [s.id, b]; }));
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i].id, b = P[j].id; if (e.places[a].within === b || e.places[b].within === a) continue; const x = B.get(a).clone().intersect(B.get(b)); if (x.isEmpty()) continue; const v = x.getSize(V()), A = B.get(a).getSize(V()), C = B.get(b).getSize(V()); if (v.x > .15 * Math.min(A.x, C.x) && v.z > .15 * Math.min(A.z, C.z) && v.y > .15 * Math.min(A.y, C.y)) out.push({ bad: 1, t: `${P[i].name} and ${P[j].name} overlap`, go: { type: 'place', id: b } }); }
  const lonely = P.filter(s => !D.visitors.some(v => v.route.includes(s.id))); lonely.forEach(s => out.push({ bad: 1, t: `${s.name} isn't on any journey`, go: { type: 'place', id: s.id } }));
  const have = new Set(P.flatMap(s => s.pages || [])), miss = (D.site.pages || []).filter(p => !have.has(p)); out.push({ bad: miss.length > 0, t: miss.length ? `No place yet for: ${miss.slice(0, 4).join(', ')}${miss.length > 4 ? ` and ${miss.length - 4} more` : ''}` : `All ${D.site.pages.length} pages have a place` });
  return out;
}

/* ---------- pictures: every view of one world on one sheet, so Claude can check its own work ---------- */
let busy = false; const nap = ms => new Promise(r => setTimeout(r, ms));
function inFront() {                            // what stands between the visitor and the object at each stop
  const out = []; scene.updateMatrixWorld(true); const solid = items.filter(i => i.type !== 'hill'); placed().forEach(s => { const { q, t } = shot(s.id), me = items.find(i => i.type === 'place' && i.id === s.id), far = t.distanceTo(q), block = {}; let mine = 0;
    const quiet = D.site.brand?.energy === 'quiet', [A, B, da, db] = quiet ? [4, 2, .2, .35] : [2, 1, .22, .25];   // empty space around the object is fine for a quiet brand
    for (let a = -A; a <= A; a++) for (let b = -B; b <= B; b++) { const c = new THREE.PerspectiveCamera(42, 1.6, .1, 600); c.position.copy(q); c.lookAt(t); c.updateMatrixWorld(); const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(a * da, b * db), c); const h = firstHit(r, solid.map(i => i.g)); const g = h?.object.userData.g?.userData; if (!g) continue; const pl = env().places; if (g.id === s.id || pl[g.id]?.within === s.id || pl[s.id].within === g.id && h.distance > far * .8) mine++; else if (h.distance < far * .8) { const n = nameOf(g); block[n] = (block[n] || 0) + 1; } }
    const worst = Object.entries(block).sort((a, b) => b[1] - a[1])[0]; if (worst && worst[1] > (quiet ? 8 : 2)) out.push(`${s.name}: ${worst[0]} stands in front of it`); if (mine < (quiet ? 2 : 3) && inSight(me, q, t, solid.map(i => i.g)) < .5) out.push(`${s.name}: the object is hardly in the picture. Aim the camera at it or move closer`); }); return out;
}
async function takePictures(job) {
  if (drag || fly || pull || hold || walking && (auto || flight || performance.now() - stirred < 4000)) return; busy = true; const keep = { env: D.env, look, step, sel, q: cam.position.clone(), t: orbit.target.clone(), a: cam.aspect, r: gl.getPixelRatio() }, veil = document.createElement('div'); veil.id = 'veil'; veil.textContent = 'Claude is checking the views'; view.append(veil);
  try {
    D.env = job.world; sel = null; step = 'places'; look = 'preview'; rebuild(false); setupStudio(); paths.visible = false; await document.fonts?.ready; await nap(900);
    const own = (await Promise.all((D.site.brand?.images || []).slice(0, 3).map(src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; })))).filter(Boolean), top = own.length ? 1 : 0;
    const w = 640, h = 400, list = [null, ...placed()], cols = 3, rows = top + Math.ceil(list.length / cols), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = cols * w; c.height = rows * (h + 34); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    own.forEach((m, i) => { const k = Math.max(w / m.width, h / m.height), W = w / k, H = h / k; x.drawImage(m, (m.width - W) / 2, 0, W, H, i * w, 34, w, h); x.fillStyle = '#111'; x.font = '600 20px sans-serif'; x.fillText(i ? 'The brand' : 'THE BRAND ITSELF: does the world below belong to it?', i * w + 10, 24); });
    cam.clearViewOffset(); cam.fov = 42; gl.setPixelRatio(1); gl.setSize(w, h, false); composer.setPixelRatio(1); composer.setSize(w, h); cam.aspect = w / h;
    list.forEach((s, i) => { if (s) { const p = shot(s.id); cam.position.copy(p.q); orbit.target.copy(p.t); } else overview(true); cam.lookAt(orbit.target); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); draw(); const X = i % cols * w, Y = (top + Math.floor(i / cols)) * (h + 34); x.drawImage(gl.domElement, X, Y + 34, w, h); x.fillStyle = '#111'; x.font = '600 20px sans-serif'; x.fillText(s ? `${i}. ${s.name}${s.id === D.site.main ? ' (main action)' : ''}` : 'Overview', X + 10, Y + 24); });
    const all = checks(), report = { problems: [...all.filter(c => c.bad).map(c => c.t), ...inFront()], fine: all.filter(c => !c.bad).map(c => c.t) };
    await fetch('/api/look', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: job.id, image: c.toDataURL('image/jpeg', .85), report }) });
  } catch (e) { await fetch('/api/look', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: job.id, error: String(e.message || e) }) }).catch(() => {}); }
  D.env = keep.env; look = keep.look; step = keep.step; sel = keep.sel; cam.position.copy(keep.q); orbit.target.copy(keep.t); gl.setPixelRatio(keep.r); composer?.setPixelRatio(Math.min(devicePixelRatio, 1.5)); size(); rebuild(false); panel(); veil.remove(); busy = false; wake();
}

/* ---------- labels ---------- */
let labs = [], legs = [];
function labels() {
  const box = $('#labels'); box.innerHTML = ''; labs = []; legs = [];
  placed().forEach(s => { const p = env().places[s.id], n = D.stops.indexOf(s) + 1, pg = s.pages || [], lead = document.createElement('div'); lead.className = 'lead'; const b = document.createElement('button'); b.className = 'lab' + (p.edited ? ' edited' : ''); b.innerHTML = `<b><i>${n}</i>${esc(s.name)}</b>${D.site.main === s.id ? '<em>main action</em>' : ''}<small>${esc(pg[0] || 'no page yet')}${pg.length > 1 ? ` + ${pg.length - 1} pages` : ''}</small>`; b.onclick = () => step === 'scroll' ? setLeg(s.id) : select({ type: 'place', id: s.id }, true); box.append(lead, b); labs.push({ id: s.id, b, lead, w: b.offsetWidth, h: b.offsetHeight }); });
  if (step === 'journeys' && visitor) { const r = D.visitors.find(v => v.id === visitor).route.filter(id => env().places[id]); for (let i = 1; i < r.length; i++) { const b = document.createElement('div'); b.className = 'lab leg'; b.textContent = legSec(r[i - 1], r[i]).toFixed(1) + ' s'; box.append(b); legs.push({ b, p: legPts(r[i - 1], r[i])[20], w: b.offsetWidth, h: b.offsetHeight }); } }
}
const tmp = V();
function placeLabels() {
  if (walking) return; const W = view.clientWidth, H = view.clientHeight, fade = calm ? 1 : clamp((performance.now() - born - 1500) / 500, 0, 1), done = []; $('#labels').style.opacity = fade;
  const L = labs.map(l => { const i = items.find(i => i.type === 'place' && i.id === l.id); tmp.set(0, i.top + .3, 0).applyMatrix4(i.g.matrixWorld).project(cam); return { l, x: (tmp.x + 1) / 2 * W, y: (1 - tmp.y) / 2 * H, z: tmp.z }; }).sort((a, b) => b.y - a.y);
  L.forEach(({ l, x, y, z }) => { const show = z < 1 && x > -40 && x < W + 40 && y > -20 && y < H + 60; l.b.style.display = l.lead.style.display = show ? '' : 'none'; if (!show) return;
    let bx = clamp(x - l.w / 2, 6, W - l.w - 6), by = y - 30 - l.h; for (let t = 0; t < 14; t++) { const h = done.find(d => bx < d.x + d.w + 6 && bx + l.w + 6 > d.x && by < d.y + d.h + 5 && by + l.h + 5 > d.y); if (!h) break; by = h.y - l.h - 7; } by = Math.max(6, by); done.push({ x: bx, y: by, w: l.w, h: l.h });
    l.b.style.transform = `translate(${bx}px,${by}px)`; const ty = by + l.h, tx = clamp(x, bx + 8, bx + l.w - 8), dx = x - tx, dy = y - ty, len = Math.hypot(dx, dy); l.lead.style.height = Math.max(0, len) + 'px'; l.lead.style.transform = `translate(${tx}px,${ty}px) rotate(${Math.atan2(-dx, dy)}rad)`;
    const on = step === 'scroll' ? leg === l.id : sel?.type === 'place' && sel.id === l.id; l.b.classList.toggle('sel', !!on); l.b.classList.toggle('dim', step === 'journeys' && !!visitor && !D.visitors.find(v => v.id === visitor)?.route.includes(l.id)); });
  legs.forEach(l => { tmp.copy(l.p).project(cam); l.b.style.display = tmp.z < 1 ? '' : 'none'; l.b.style.transform = `translate(${(tmp.x + 1) / 2 * W - l.w / 2}px,${(1 - tmp.y) / 2 * H - l.h - 6}px)`; });
}

/* ---------- select, drag, keys ---------- */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(), plane = new THREE.Plane(), hitP = V(); let drag = null;
const aim = e => { const r = gl.domElement.getBoundingClientRect(); ptr.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ptr, cam); };
const under = e => { aim(e); const h = ray.intersectObjects([terrain, ...items.filter(i => i.g.visible).map(i => i.g)], true)[0]; return h?.object.userData.g ? { ...h.object.userData.g.userData, point: h.point } : null; };
function select(s, fly) { sel = s ? { type: s.type, id: s.id } : null; if (s && step !== 'world' && s.type === 'hill') sel = null; if (sel?.type === 'place' && step === 'world') setStep('places', true); paint(); panel(); if (fly && s) { const p = items.find(isSel).g.position; flyTo(cam.position.clone().add(p.clone().sub(orbit.target).multiplyScalar(.75)), orbit.target.clone().lerp(p, .75)); } }
gl.domElement.addEventListener('pointerdown', e => { if (walking || e.button) return; if (step === 'scroll') return wayDown(e); const h = under(e); drag = { e, h, moved: false }; if (h) { const it = itemOf(h); plane.set(V(0, 1, 0), -h.point.y); drag.dx = it.x - h.point.x; drag.dz = it.z - h.point.z; drag.y0 = it.y || 0; drag.h0 = it.h; orbit.enabled = false; } }, true);
addEventListener('pointermove', e => {
  if (walking) return; if (pull) return pullMove(e); if (!drag) { if (e.target === gl.domElement) gl.domElement.style.cursor = step === 'scroll' ? (onWay(e) ? 'grab' : under(e)?.type === 'place' ? 'pointer' : '') : under(e) ? 'grab' : ''; return; } if (!drag.moved && Math.hypot(e.clientX - drag.e.clientX, e.clientY - drag.e.clientY) < 5) return; if (!drag.h) { drag.moved = true; return; }
  if (!drag.moved) { drag.moved = true; if (!sel || sel.id !== drag.h.id) select(drag.h); gl.domElement.style.cursor = 'grabbing'; } const it = itemOf(drag.h), S = env().size / 2 - 1; if (!it) return;
  if (e.shiftKey) { const d = (drag.e.clientY - e.clientY) * .05; if (drag.h.type === 'hill') it.h = clamp(snap(drag.h0 + d), -6, 30); else it.y = clamp(snap(drag.y0 + d), -2, 40); }
  else { aim(e); if (!ray.ray.intersectPlane(plane, hitP)) return; it.x = clamp(snap(hitP.x + drag.dx), -S, S); it.z = clamp(snap(hitP.z + drag.dz), -S, S); } moved(drag.h.type);
});
let soon = 0;
function moved(type) { if (type === 'hill') { buildTerrain(); terrain.material = look === 'blueprint' ? blueGround : isReal() ? floor() : realGround; items.forEach(put); } else { const i = items.find(isSel); if (i) put(i); } cancelAnimationFrame(soon); soon = requestAnimationFrame(routes); }
function touched(it = itemOf(sel)) { if (it) it.edited = true; }
addEventListener('pointerup', e => { if (wayUp(e) || !drag) return; const d = drag; drag = null; orbit.enabled = true; gl.domElement.style.cursor = ''; if (!d.moved) { if (e.target === gl.domElement) select(d.h); return; } if (d.h) { touched(); labels(); commit(); } });
addEventListener('pointercancel', e => { wayUp(e); drag = null; orbit.enabled = true; });
addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'range') return; const k = e.key;
  if ((e.metaKey || e.ctrlKey) && k.toLowerCase() === 'z') { e.preventDefault(); return e.shiftKey ? fwd() : back(); }
  if (walking) { if (k === 'Escape') return endWalk(); if (e.target.type === 'range' || e.target.closest?.('button') && k === ' ') return; if (k === 'ArrowRight') hop(1); if (k === 'ArrowLeft') hop(-1); if (k === ' ') { e.preventDefault(); play(!auto); } return; }
  if (k === 'Escape') { if (step === 'scroll') return setLeg(null); select(null); } if (!sel || e.target.type === 'range') return; const m = { ArrowLeft: [-.5, 0], ArrowRight: [.5, 0], ArrowUp: [0, -.5], ArrowDown: [0, .5] }[k];
  if (m) { e.preventDefault(); const it = itemOf(sel), S = env().size / 2 - 1; it.x = clamp(it.x + m[0], -S, S); it.z = clamp(it.z + m[1], -S, S); touched(); moved(sel.type); labels(); commit(); } if (k === 'Delete' || k === 'Backspace') remove();
});
function remove() { if (!sel) return; const n = nameOf(sel), e = env(); if (sel.type === 'place') { delete e.places[sel.id]; if (!D.environments.some(x => x.places[sel.id])) { D.stops = D.stops.filter(s => s.id !== sel.id); D.visitors.forEach(v => v.route = v.route.filter(r => r !== sel.id)); } } else { const k = sel.type === 'hill' ? 'hills' : 'scenery'; e[k] = e[k].filter(x => x.id !== sel.id); } sel = null; commit(true); rebuild(false); panel(); toast(`${n} deleted.`, 'Undo', back); }
function spot() { const t = orbit.target, S = env().size / 2 - 4; return { x: snap(clamp(t.x, -S, S)), z: snap(clamp(t.z + 4, -S, S)) }; }
const SHAPES = { Block: ['box', [3, 3, 3], 'wall'], Tower: ['cyl', [2.5, 8, 2.5], 'trim'], Tree: ['cone', [2.6, 5, 2.6], 'leaf'], Rock: ['rock', [3, 2.2, 3], 'stone'], Arch: ['arch', [5, 5, 1.2], 'accent'], Light: ['sphere', [1.4, 1.4, 1.4], 'light'] };
function addShape(n) { const [s, size, m] = SHAPES[n], o = { id: uid('s'), name: n, ...spot(), y: 0, rot: 0, scale: 1, edited: true, parts: [{ s, at: [0, 0, 0], size, m }] }; env().scenery.push(o); commit(true); rebuild(false); select({ type: 'scenery', id: o.id }); }
function addHill() { const o = { id: uid('h'), name: 'Hill', ...spot(), h: 5, r: 7, edited: true }; env().hills.push(o); commit(true); rebuild(false); select({ type: 'hill', id: o.id }); }
function addPlace() { const id = uid('p'); D.stops.push({ id, name: 'New place', pages: [], question: '', headline: '', shows: [], action: { label: '', href: '' } }); D.environments.forEach(e => { if (e === env()) e.places[id] = { ...spot(), y: 0, rot: 0, scale: 1, edited: true, parts: [{ s: 'cyl', at: [0, 0, 0], size: [6, .4, 6], m: 'stone' }, { s: 'box', at: [0, .4, 0], size: [3.4, 3, 3], m: 'wall' }] }; }); commit(true); rebuild(false); select({ type: 'place', id }); }

/* ---------- camera ---------- */
let fly = null; function flyTo(q, t, s = .9) { fly = { a: cam.position.clone(), b: q, c: orbit.target.clone(), d: t, t0: performance.now(), s: calm ? .01 : s }; }
function overview(now) { const S = env().size, tall = Math.max(4, ...items.filter(i => i.type !== 'hill').map(i => groundY(itemOf(i)) + i.top * (itemOf(i).scale || 1))), k = Math.max(1, 1.25 / Math.max(cam.aspect, .5)), R = Math.max(S, tall * 2.1) * k, t = V(0, tall * .32, 0), q = V(R * .42, R * .6, R * .96); if (now) { cam.position.copy(q); orbit.target.copy(t); } else flyTo(q, t); }

/* ---------- scroll through it: the visit, before the website exists. The scroll and the camera come from journey.js, the same file the website uses ---------- */
let walking = false, trying = false, phone = false, auto = false, W = [], plan = [], Y = 0, pos = 0, flight = null, keep = null, lastPose = null, shown = -1, heights = [], stirred = 0, settleTo = null, clock = 0, touch = null;
const PHONE = { w: 390, h: 844 }, BAR = 92; let frame = { x: 0, y: 0, w: 1, h: 1, k: 1 };
const endY = () => plan.length ? plan[plan.length - 1].b : 0;
function startWalk(list, o = {}) {
  const ids = list.filter(id => env().places[id]); if (!ids.length) return; if (!walking) keep = { q: cam.position.clone(), t: orbit.target.clone(), look };
  W = ids; walking = true; trying = !!o.trying; look = 'preview'; sel = null; orbit.enabled = false; fly = null; document.body.classList.add('walking'); document.body.classList.toggle('trying', trying); applyLook(); routes();
  plan = planOf(env(), W); Y = 0; pos = 0; flight = null; lastPose = null; settleTo = null; stirred = performance.now(); play(false); if (trying) panel(); else strip(); size(); measureCards();
}
function endWalk() {
  if (!walking) return; walking = trying = false; auto = false; touch = null; document.body.classList.remove('walking', 'trying'); cam.clearViewOffset(); cam.fov = 42; orbit.enabled = true; look = keep.look; cam.position.copy(keep.q); orbit.target.copy(keep.t); applyLook(); routes(); size(); panel();
}
function usePhone(on) { phone = on; $('#w-phone').setAttribute('aria-pressed', on); cam.clearViewOffset(); cam.fov = 42; size(); if (walking) measureCards(); }
function play(v) { auto = v; settleTo = null; $('#w-play').textContent = v ? 'Pause' : 'Play'; }
// after a change: the new scroll lengths, without losing the place where you are
function replan() {
  if (!walking) return; const s = plan.length ? spotOf(Y) : null, n = W.length; W = W.filter(id => env().places[id]); if (!W.length) return endWalk(); plan = planOf(env(), W); Y = clamp(s && W.length === n ? yOf(s) : Y, 0, endY()); pos = clamp(pos, 0, W.length - 1); settleTo = null; stirred = performance.now();
}
function spotOf(y) { for (let i = 0; i < plan.length; i++) { const p = plan[i], n = plan[i + 1]; if (y <= p.b || !n) return { i, go: false, f: (y - p.a) / (p.b - p.a) }; if (y < n.a) return { i, go: true, f: (y - p.b) / (n.a - p.b) }; } return { i: 0, go: false, f: 0 }; }
const yOf = s => s.go ? lerp(plan[s.i].b, plan[s.i + 1].a, s.f) : lerp(plan[s.i].a, plan[s.i].b, s.f);
function goStop(i) {
  if (!walking || !W[i]) return; play(false); const from = clamp(Math.round(pos), 0, W.length - 1), via = Math.abs(pos - from) < .05 ? viaOf(env(), W[from], W[i]) : null, B = shot(W[i]);
  if (!calm && lastPose && i !== from) flight = { t0: performance.now(), from: lastPose, via, s: clamp(tripLength(lastPose, B, via) / 22, .8, 2.2) * 1000 }; Y = i ? plan[i].a + (plan[i].b - plan[i].a) * .4 : 0; pos = i; stirred = performance.now();
}
const hop = d => goStop(clamp(Math.round(pos), 0, W.length - 1) + d);
function scrollBy(px) { play(false); if (flight && performance.now() - flight.t0 > 500) flight = null; Y = clamp(Y + px / frame.h, 0, endY()); stirred = performance.now(); }
// on a phone the object gets the top of the screen and the panel the bottom, like on the website
function phoneFrame(i) { const h = Math.max(140, PHONE.h - 54 - 70 - (heights[i] || PHONE.h * .4)); return { x: 0, y: 54, w: PHONE.w, h, z: clamp((i ? 1.4 : 1.6) / (PHONE.w / h), 1, 2.4) }; }
const blend = (a, b, k) => Object.fromEntries(['x', 'y', 'w', 'h', 'z'].map(n => [n, lerp(a[n], b[n], k)]));
function pose(p) { const i = clamp(Math.floor(p), 0, W.length - 1), j = Math.min(W.length - 1, i + 1), k = p - i; return { ...(k ? travel(env(), height, shot(W[i]), shot(W[j]), k, viaOf(env(), W[i], W[j])) : shot(W[i])), r: blend(phoneFrame(i), phoneFrame(j), k) }; }
function look_(P) {
  cam.position.copy(P.q); orbit.target.copy(P.t); cam.up.set(0, 1, 0);
  if (phone) { cam.fov = 2 * Math.atan(Math.tan(rad(21)) * P.r.z) * 180 / Math.PI; cam.aspect = P.r.w / P.r.h; cam.setViewOffset(P.r.w, P.r.h, -P.r.x, -P.r.y, PHONE.w, PHONE.h); } cam.lookAt(P.t); cam.updateMatrixWorld();
}
function card(i) {
  const s = stop(W[i]), c = $('#stopcard'); shown = i; if (!s) return; c.innerHTML = `<q>${esc(s.question)}</q><h2>${esc(s.headline || s.name)}</h2>${s.shows?.length ? `<ul>${s.shows.slice(0, 4).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${s.action?.label ? `<span class="cta">${esc(s.action.label)}</span>` : ''}`; $('#w-prev').disabled = i === 0; $('#w-next').disabled = i === W.length - 1;
}
function measureCards() { heights = W.map((_, i) => { card(i); return Math.min(PHONE.h * .47, $('#stopcard').offsetHeight); }); shown = -1; }
function tickWalk(now) {
  const dt = clamp((now - clock) / 1000, .001, .05), R = rulesOf(env()); clock = now;
  if (auto) { Y = Math.min(endY(), Y + dt * .5); stirred = now; if (Y >= endY()) play(false); }
  else if (settleTo !== null) { Y = calm ? settleTo : Y + (settleTo - Y) * (1 - Math.exp(-dt * 9)); if (Math.abs(settleTo - Y) < .002) { Y = settleTo; settleTo = null; } }
  else if (R.snap === 'settle' && !flight && touch === null && !hold && now - stirred > 420) { const w = where(plan, Y), i = Math.round(w); if (Math.abs(w - i) > .004) settleTo = i > w ? plan[i].a + .003 : plan[i].b - .003; }
  const w = where(plan, Y); if (flight && now - flight.t0 >= flight.s) flight = null; if (!flight) pos = calm ? Math.round(w) : Math.abs(w - pos) > .0004 ? pos + (w - pos) * follow(R.smooth, dt) : w;
  let P = pose(pos), o; if (flight) { const k = clamp((now - flight.t0) / flight.s, 0, 1), e = ease(k); P = { ...travel(env(), height, flight.from, P, e, flight.via), r: blend(flight.from.r, P.r, e) }; o = clamp((k - .55) / .35, 0, 1); }
  lastPose = { q: P.q.clone(), t: P.t.clone(), r: { ...P.r } }; look_(P); const i = clamp(Math.round(pos), 0, W.length - 1); if (i !== shown) card(i); o ??= clamp((.42 - Math.abs(pos - i)) / .24, 0, 1);
  const c = $('#stopcard'), f = frame; c.style.opacity = o; c.style.transform = phone ? `translate(${f.x + 10 * f.k}px,${f.y + f.h - (66 + (heights[i] || 0) - (1 - o) * 60) * f.k}px) scale(${f.k})` : ''; const line = $('#head'); if (line) line.style.transform = `translateX(${Y * perScreen}px)`;
}
$('#w-prev').onclick = () => hop(-1); $('#w-next').onclick = () => hop(1); $('#w-exit').onclick = endWalk; $('#w-phone').onclick = () => usePhone(!phone);
$('#w-play').onclick = () => { if (!auto && Y >= endY() - .01) { Y = 0; pos = 0; } play(!auto); };
view.addEventListener('wheel', e => { if (!walking) return; e.preventDefault(); if (!e.ctrlKey) scrollBy(e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? frame.h : 1)); }, { passive: false });
gl.domElement.addEventListener('pointerdown', e => { if (walking) touch = e.clientY; }); addEventListener('pointermove', e => { if (touch === null) return; scrollBy(touch - e.clientY); touch = e.clientY; }); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => touch = null);

/* ---------- the timeline: how far people scroll to each stop, and how long they stay ---------- */
let leg = null, hold = null, held = 0, perScreen = 60;
const onScroll = () => orderOf(D, env()), before = id => { const o = onScroll(), i = o.indexOf(id); return i > 0 ? o[i - 1] : null; };
function setRule(id, k, v) { const o = id ? env().places[id].scroll ||= {} : env().scroll ||= {}; o[k] = v; o.mine = true; }   // "mine": a person chose it, so add.mjs keeps it
function setLeg(id) { leg = id; camWays(); panel(); }
function strip() {
  const el = $('#time'), on = !!D.environments.length && (walking || step === 'scroll'); document.body.classList.toggle('timed', on); if (!on) { el.innerHTML = ''; return; } replan(); if (!walking && step !== 'scroll') return;
  const ids = walking ? W : onScroll(), p = planOf(env(), ids), all = p.length ? p[p.length - 1].b : 1, m = p.find(x => x.id === D.site.main), px = perScreen = hold?.px || Math.max(24, (el.clientWidth - 52) / all), h = hold && rulesOf(env(), hold.id);
  const say = hold ? (hold.k === 'length' ? `Scroll to <b>${esc(stop(hold.id).name)}</b>: ${h.length.toFixed(2)} screens` : `Stay at <b>${esc(stop(hold.id).name)}</b>: ${h.pause.toFixed(2)} screens`) : `<b>${all.toFixed(1)} screens</b> of scrolling`, late = m && m.a > 7;
  el.innerHTML = `<div class="say"><span>${say}</span>${m?.a ? `<span class="${late ? 'warn' : ''}">“${esc(stop(m.id).name)}” after ${m.a.toFixed(1)}${late ? '. That is a long way to the main action' : ''}</span>` : ''}<span class="tip">Drag an edge to change the pacing</span></div><div class="track" style="width:${all * px + 20}px">` + p.map((x, i) => { const n = esc(stop(x.id).name), next = p[i + 1]; return (i ? `<div class="go" style="left:${p[i - 1].b * px}px;width:${(x.a - p[i - 1].b) * px}px"></div>` : '') +
    `<button class="nm" data-leg="${esc(x.id)}" style="left:${x.a * px}px;max-width:${Math.max(20, ((next ? next.a : x.b) - x.a) * px - 6)}px">${n}</button><button class="st" tabindex="-1" aria-hidden="true" data-leg="${esc(x.id)}" aria-pressed="${leg === x.id && !(walking && !trying)}" style="left:${x.a * px}px;width:${(x.b - x.a) * px}px"></button>` +
    (i ? `<button class="hd" data-hold="length" data-id="${esc(x.id)}" title="Scroll to ${n}" aria-label="Scroll to ${n}: ${(x.a - p[i - 1].b).toFixed(2)} screens. Arrow keys change it" style="left:${x.a * px - 16}px"></button>` : '') + `<button class="hd" data-hold="pause" data-id="${esc(x.id)}" title="Stay at ${n}" aria-label="Stay at ${n}: ${(x.b - x.a).toFixed(2)} screens. Arrow keys change it" style="left:${x.b * px}px"></button>`; }).join('') + `${walking ? `<i id="head" style="transform:translateX(${Y * px}px)"></i>` : ''}</div>`;
}
$('#time').addEventListener('pointerdown', e => { const b = e.target.closest('[data-hold]'); if (!b || e.button) return; e.preventDefault(); play(false); const { hold: k, id } = b.dataset; hold = { k, id, x: e.clientX, v: rulesOf(env(), id)[k], px: perScreen, moved: false }; });
addEventListener('pointermove', e => { if (!hold) return; const v = clamp(Math.round((hold.v + (e.clientX - hold.x) / hold.px) * 20) / 20, ...LIMITS[hold.k]); if (v === rulesOf(env(), hold.id)[hold.k]) return; hold.moved = true; setRule(hold.id, hold.k, v); strip(); });
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => { if (!hold) return; const h = hold; hold = null; held = performance.now(); if (h.moved) commit(true); if (trying || step === 'scroll') panel(); else strip(); });
$('#time').addEventListener('keydown', e => { const b = e.target.closest('[data-hold]'), d = { ArrowLeft: -.05, ArrowRight: .05 }[e.key]; if (!b || !d) return; e.preventDefault(); e.stopPropagation(); const { hold: k, id } = b.dataset; setRule(id, k, clamp(Math.round((rulesOf(env(), id)[k] + d) * 20) / 20, ...LIMITS[k])); commit(true); if (trying || step === 'scroll') panel(); else strip(); $(`#time [data-hold="${k}"][data-id="${CSS.escape(id)}"]`)?.focus(); });
$('#time').addEventListener('click', e => {
  if (performance.now() - held < 250 || e.target.closest('[data-hold]')) return; const b = e.target.closest('[data-leg]'); if (b) { const id = b.dataset.leg; if (walking) goStop(W.indexOf(id)); if (step === 'scroll' && (trying || !walking)) setLeg(id); return; }
  const t = $('#time .track'); if (walking && t && t.contains(e.target)) { play(false); flight = null; Y = clamp((e.clientX - t.getBoundingClientRect().left) / perScreen, 0, endY()); stirred = performance.now(); }
});

/* ---------- the way of the camera, drawn in the model ---------- */
const flights = new THREE.Group(); scene.add(flights); let pull = null; const unseen = new THREE.MeshBasicMaterial({ visible: false });
function camWays() {
  flights.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); flights.clear(); if (step !== 'scroll' || walking || !D.environments.length) return; const ids = onScroll(), r = clamp(env().size * .013, .6, 1.2);
  for (let i = 1; i < ids.length; i++) {
    const A = shot(ids[i - 1]), B = shot(ids[i]), via = viaOf(env(), ids[i - 1], ids[i]), on = leg === ids[i], pts = Array.from({ length: 41 }, (_, k) => travel(env(), height, A, B, k / 40, via).q); if (A.q.distanceTo(B.q) < .5 && !via) continue;
    const curve = new THREE.CatmullRomCurve3(pts), add = (g, m, ball) => { const x = new THREE.Mesh(g, m); x.userData = { from: ids[i - 1], id: ids[i], ball }; flights.add(x); return x; }, paint = c => new THREE.MeshBasicMaterial({ color: c, fog: false, toneMapped: false, transparent: true, depthTest: false });
    const line = add(new THREE.TubeGeometry(curve, 80, on ? .16 : .09, 6), paint(on ? C.you : look === 'blueprint' ? C.ink : 0x3A4666)); line.material.opacity = on ? 1 : .7; line.renderOrder = 5; add(new THREE.TubeGeometry(curve, 40, .7, 5), unseen); const b = add(new THREE.SphereGeometry(r, 18, 12), paint(C.you), true); b.position.copy(pts[20]); b.renderOrder = 6;
  } wake();
}
const onWay = e => { aim(e); flights.updateMatrixWorld(true); const h = ray.intersectObjects(flights.children); return h.find(x => x.object.userData.ball) || h[0] || null; };
function setVia(from, id, v) { const t = env().trips ||= {}; delete t[`${id}>${from}`]; t[`${from}>${id}`] = { via: v && v.map(n => +n.toFixed(1)), mine: true }; }
function bend(kind) {                          // ready-made ways, a start for dragging
  const from = before(leg); if (!from) return; const a = shot(from).q, b = shot(leg).q, m = a.clone().lerp(b, .5), d = Math.max(6, a.distanceTo(b)), n = Math.hypot(b.x - a.x, b.z - a.z) || 1, l = V((b.z - a.z) / n, 0, -(b.x - a.x) / n);
  if (kind === 'left') m.addScaledVector(l, d * .45); if (kind === 'right') m.addScaledVector(l, -d * .45); if (kind === 'over') m.y += d * .4; setVia(from, leg, kind === 'auto' ? null : m.toArray()); commit(); camWays();
}
function pullStart(e, h) { const { from, id } = h.object.userData, p = travel(env(), height, shot(from), shot(id), .5, viaOf(env(), from, id)).q; pull = { from, id, p, e, moved: false }; grip(e); orbit.enabled = false; gl.domElement.style.cursor = 'grabbing'; }
function grip(e) { pull.shift = e.shiftKey; pull.sy = e.clientY; pull.y0 = pull.p.y; aim(e); plane.set(V(0, 1, 0), -pull.p.y); const ok = ray.ray.intersectPlane(plane, hitP); pull.dx = ok ? pull.p.x - hitP.x : 0; pull.dz = ok ? pull.p.z - hitP.z : 0; }
function pullMove(e) {
  if (!pull.moved && Math.hypot(e.clientX - pull.e.clientX, e.clientY - pull.e.clientY) < 5) return; pull.moved = true; if (e.shiftKey !== pull.shift) grip(e); const S = env().size;
  if (e.shiftKey) pull.p.y = clamp(pull.y0 + (pull.sy - e.clientY) * .06, height(pull.p.x, pull.p.z) + 1.2, 70); else { aim(e); if (!ray.ray.intersectPlane(plane, hitP)) return; pull.p.x = clamp(hitP.x + pull.dx, -S, S); pull.p.z = clamp(hitP.z + pull.dz, -S, S); } leg = pull.id; setVia(pull.from, pull.id, pull.p.toArray()); camWays();
}
let tap = null;
function wayDown(e) { const h = onWay(e); if (h) return pullStart(e, h); const u = under(e); tap = u?.type === 'place' ? { id: u.id, x: e.clientX, y: e.clientY } : null; }
function wayUp(e) { if (pull) { const p = pull; pull = null; orbit.enabled = true; gl.domElement.style.cursor = ''; if (p.moved) { commit(true); setLeg(p.id); } else setLeg(p.id); return true; } if (tap) { const t = tap; tap = null; if (e.type === 'pointerup' && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 5) setLeg(t.id); return true; } return false; }

/* ---------- the Scroll step in the side panel ---------- */
const FEEL = [['soft', 'Soft start and landing'], ['steady', 'Steady'], ['landing', 'Quick start, soft landing'], ['dramatic', 'Slow, fast, slow']];
const said = (k, v) => k === 'smooth' ? Math.round(v * 100) + '%' : v.toFixed(2), opts = (list, now) => list.map(([v, n]) => `<option value="${v}" ${v === now ? 'selected' : ''}>${n}</option>`).join('');
const dial = (w, k, n, v) => slider(`${w}:${k}`, n, v, ...LIMITS[k], .05, said(k, v));
function scrollPanel() {
  const e = env(), ids = onScroll(); if (leg && !ids.includes(leg)) leg = null; const g = rulesOf(e, leg), own = leg && e.places[leg].scroll, i = ids.indexOf(leg), other = ids.filter(id => Object.keys(e.places[id].scroll || {}).some(k => k !== 'mine')).length;
  const go = `<div class="btns"><button class="b go full" data-a="try">${trying ? 'Back to the model' : 'Scroll through it'}</button></div>`;
  if (!leg) return `<h2>How it scrolls</h2><p>The website will move exactly like this. Try it, then change it while you scroll.</p>${go}
    <h3>Every stop</h3>${dial('g', 'length', 'Length', g.length)}${dial('g', 'pause', 'Pause', g.pause)}<p>In screens: how far people scroll to the next stop, and how long they stay there.${other ? ` ${other} ${other === 1 ? 'stop has its' : 'stops have their'} own.` : ''}</p><label>The move<select data-ease="g">${opts(FEEL, g.ease)}</select></label>
    <h3>The whole website</h3>${dial('g', 'smooth', 'Smooth', g.smooth)}<p>Low sticks to your scroll. High glides after it.</p><label>When people stop scrolling<select data-snap>${opts([['settle', 'Settle on the nearest stop'], ['free', 'Stay where they are']], g.snap)}</select></label>
    <h3>One stop</h3><div class="list">${ids.map((id, n) => `<button class="row" data-goleg="${esc(id)}"><i>${n + 1}</i><span>${esc(stop(id).name)}</span></button>`).join('')}</div>`;
  const from = before(leg), via = from && viaOf(e, from, leg);
  return `<div class="btns"><button class="b" data-a="unleg">← The whole website</button></div><h2>${esc(stop(leg).name)}</h2>${go}` + (from ? `<h3>Getting here from ${esc(stop(from).name)}</h3>${dial('l', 'length', 'Length', g.length)}<label>The move<select data-ease="l"><option value="">Same as the rest</option>${opts(FEEL, own?.ease)}</select></label>
    <h3>Way of the camera</h3><div class="btns">${[['auto', 'Automatic'], ['straight', 'Straight'], ['left', 'Around the left'], ['right', 'Around the right'], ['over', 'Over']].map(([k, n]) => `<button class="b" data-way="${k}" ${k === 'auto' && !via ? 'disabled' : ''}>${n}</button>`).join('')}</div><p>${trying ? 'Go back to the model to drag the way yourself.' : 'Or drag the orange ball in the model. Hold Shift to lift it. It can go through things, like a ring or a door.'}</p>` : '<p>The website starts here.</p>') +
    `<h3>Staying here</h3>${dial('l', 'pause', 'Pause', g.pause)}<div class="btns">${from ? `<button class="b" data-a="earlier" ${i < 2 ? 'disabled' : ''}>Move earlier</button><button class="b" data-a="later" ${i === ids.length - 1 ? 'disabled' : ''}>Move later</button>` : ''}${own ? '<button class="b" data-a="sameleg">Same pacing as the rest</button>' : ''}</div>`;
}
function shiftLeg(d) { const o = onScroll(), i = o.indexOf(leg), j = i + d; if (i < 1 || j < 1 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; D.site.order = o; if (trying) W = o; commit(); camWays(); if (trying) measureCards(); }
const ACT = { try: () => trying ? endWalk() : startWalk(onScroll(), { trying: true }), unleg: () => setLeg(null), sameleg: () => { delete env().places[leg].scroll; commit(); }, earlier: () => shiftLeg(-1), later: () => shiftLeg(1) };

/* ---------- panel ---------- */
const STEPS = [['world', 'World'], ['places', 'Places'], ['journeys', 'Journeys'], ['scroll', 'Scroll'], ['approve', 'Approve']];
const HINT = { world: 'Drag the ground to look around.', places: 'Drag a place to move it. Hold Shift to lift it.', journeys: 'Pick a visitor to follow their journey.', scroll: 'Drag an orange ball to change the way of the camera. Hold Shift to lift it.', approve: '' };
function setStep(s, keepSel) { if (walking) endWalk(); step = s; leg = null; if (s === 'scroll') { sel = null; overview(); } if (!keepSel) sel = null; if (s !== 'journeys') visitor = null; paint(); routes(); labels(); panel(); }
const slider = (k, n, v, a, b, st, show) => `<label class="sl">${n}<input type="range" data-k="${k}" min="${a}" max="${b}" step="${st}" value="${v}"><output>${show}</output></label>`;
const timeName = t => t < .12 ? 'dawn' : t < .56 ? 'day' : t < .86 ? 'dusk' : 'night';
function panel() {
  $('#steps').innerHTML = STEPS.map(([k, n], i) => `<button data-step="${k}" ${i && !D.environments.length ? 'disabled' : ''} ${step === k ? 'aria-current="step"' : ''}><b>${i + 1}</b>${n}</button>`).join(''); $('#hint').textContent = D.environments.length ? (HINT[step] + (step === 'world' && env()?.hills?.length ? ' Drag a white marker to move a hill.' : '')) : '';
  const e = env(), P = $('#panel'), y = P.scrollTop, was = P.dataset.k, key = sel ? sel.type + sel.id : step + (step === 'scroll' && leg || ''); let h = '';
  if (sel) { const it = itemOf(sel), s = sel.type === 'place' && stop(sel.id);
    h = `<div class="btns"><button class="b" data-a="unsel">← All ${sel.type === 'place' ? 'places' : 'of the world'}</button></div><label>Name<input data-f="name" value="${esc(nameOf(sel))}"></label>`;
    if (s) h += `<label>What the visitor asks here<textarea data-f="question" rows="2">${esc(s.question)}</textarea></label><label>Headline<textarea data-f="headline" rows="2">${esc(s.headline)}</textarea></label><label>What they find, one per line<textarea data-f="shows" rows="4">${esc((s.shows || []).join('\n'))}</textarea></label><label>Button<input data-f="label" value="${esc(s.action?.label)}"></label><label>Pages, one per line<textarea data-f="pages" rows="${clamp((s.pages || []).length, 2, 5)}">${esc((s.pages || []).join('\n'))}</textarea></label>`;
    if (sel.type === 'hill') h += slider('h', 'Height', it.h, -6, 30, .5, it.h) + slider('r', 'Width', it.r, 3, 25, .5, it.r); else h += slider('y', 'Lift', it.y || 0, -2, 40, .5, it.y || 0) + slider('rot', 'Turn', it.rot || 0, -180, 180, 5, (it.rot || 0) + '°') + slider('scale', 'Size', it.scale || 1, .4, 3, .1, (it.scale || 1).toFixed(1) + '×');
    h += `<div class="btns">${s ? `<button class="b" data-a="see">See it as a visitor</button><button class="b" data-a="usecam">Use my view as theirs</button>${D.site.main === sel.id ? '' : '<button class="b" data-a="main">Make this the main action</button>'}` : ''}<button class="b" data-a="del">Delete</button></div>`;
  } else if (step === 'world') { const L = e.look, col = L.colors || {};
    const N = D.environments.length, more = Math.max(0, (D.site.planned || 0) - N); h = `<h2>Pick the world</h2><p>${N > 1 ? `The same pages and journeys, in ${N} different places.` : N ? 'The same pages and journeys, in a different place each time.' : 'Claude is reading the website. Worlds appear here as they are ready.'}</p>` + D.environments.map(x => `<button class="card" data-env="${esc(x.id)}" aria-pressed="${x === e}"><span class="kind">${esc(x.kind)}</span><b>${esc(x.name)}</b><span>${esc(x.idea)}</span></button>`).join('') + (more && N ? `<div class="card wait"><b>${more} more on the way</b><span>You can already look around in ${N === 1 ? 'this one' : 'these'}.</span></div>` : '') + asked().map(n => `<div class="card wait"><span class="kind">${sent === 'unheard' || !sent && !listening ? 'Waiting' : 'In progress'}</span><b>Your world</b><span>${esc(n.text)}</span><button class="mini" data-unworld="${esc(n.id)}">Cancel</button></div>`).join('') +
      `<div id="own"><label for="own-t">${N ? 'Describe another world' : 'Describe your own world'}</label><textarea id="own-t" rows="3" placeholder="${esc(D.site.example || 'A quiet harbor in the morning. The main action is the lighthouse, and each page is a boat.')}">${esc(ownText)}</textarea><button class="b full" id="own-go" data-a="own" ${ownText.trim() ? '' : 'disabled'}>Build this world</button></div>
      ${!N ? '' : `<h3>Light and color</h3>${slider('time', 'Light', L.time ?? .4, 0, 1, .02, timeName(L.time ?? .4))}${slider('haze', 'Haze', L.haze ?? .2, 0, 1, .05, Math.round((L.haze ?? .2) * 100) + '%')}<div class="cols">${[['wall', 'Walls', '#E9E6DF'], ['roof', 'Roofs', '#4A5568'], ['accent', 'Accent', '#8B7CFF'], ['ground', 'Ground', '#8a9a76'], ['sky', 'Background', '#' + dayAt(L.time ?? .4).sky.getHexString()]].map(([k, n, d]) => `<label><input type="color" data-c="${k}" value="${col[k] || d}">${n}</label>`).join('')}</div><label>Surface<select data-finish>${['matte', 'satin', 'metal'].map(f => `<option ${f === (L.finish || 'matte') ? 'selected' : ''}>${f}</option>`).join('')}</select></label><label>Shadows<select data-light><option value="clear" ${L.light === 'soft' ? '' : 'selected'}>clear</option><option value="soft" ${L.light === 'soft' ? 'selected' : ''}>soft</option></select></label>
      <h3>Add to the world</h3><div class="btns"><button class="b" data-a="hill">Hill</button>${Object.keys(SHAPES).map(n => `<button class="b" data-shape="${n}">${n}</button>`).join('')}</div>${D.environments.length > 1 ? `<div class="btns"><button class="b" data-a="delworld">Delete ${esc(e.name)}</button></div>` : ''}`}`;
  } else if (step === 'places') h = `<h2>Where each page goes</h2><p>Select a place to edit it.</p><div class="list">${placed().map(s => `<button class="row" data-sel="${esc(s.id)}"><i>${D.stops.indexOf(s) + 1}</i><span>${esc(s.name)}</span><small>${(s.pages || []).length} ${(s.pages || []).length === 1 ? 'page' : 'pages'}</small></button>`).join('')}</div><div class="btns"><button class="b" data-a="place">Add a place</button><button class="b" data-a="all">See everything</button></div>`;
  else if (step === 'journeys') { h = `<h2>Who walks where</h2>` + D.visitors.map(v => `<button class="card" data-vis="${esc(v.id)}" aria-pressed="${visitor === v.id}"><b><span class="dot" style="display:inline-block;margin:0 8px 0 0;background:${esc(v.color)}"></span>${esc(v.name)}</b><span>${esc(v.wants)}</span></button>`).join('');
    const v = D.visitors.find(v => v.id === visitor); if (v) { const r = v.route.filter(id => e.places[id]); h += `<h3>${esc(v.name)}'s route</h3><div class="list">${r.map((id, i) => `<div class="row"><i>${i + 1}</i><span>${esc(stop(id).name)}</span><button class="mini" data-up="${i}" aria-label="Move ${esc(stop(id).name)} earlier" ${i ? '' : 'disabled'}>↑</button><button class="mini" data-rm="${i}" aria-label="Remove ${esc(stop(id).name)}">×</button></div>`).join('')}</div><label>Add a stop<select data-addstop><option value="">Choose a place</option>${placed().filter(s => !v.route.includes(s.id)).map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('')}</select></label><button class="b go full" data-a="walk">Walk this journey</button>`; } }
  else if (step === 'scroll') h = scrollPanel();
  else { const c = checks(), bad = c.filter(x => x.bad).length; h = `<h2>${bad ? `${bad} ${bad === 1 ? 'thing' : 'things'} to look at` : 'Ready to approve'}</h2><div>${c.map((x, i) => `<button class="chk ${x.bad ? 'warn' : ''}" data-chk="${i}">${esc(x.t)}</button>`).join('')}</div>`;
    const N = D.notes; if (N.length) h += `<h3>Notes for Claude</h3>` + N.slice().reverse().map(n => `<div class="note"><small>${esc(n.about)}${n.status === 'open' ? '' : n.status === 'sent' ? ' · sent' : ' · done'}</small><p>${esc(n.text)}</p>${n.reply ? `<div class="re">${esc(n.reply)}</div>` : ''}${n.status === 'open' ? `<button class="mini row" data-unnote="${esc(n.id)}">Remove</button>` : ''}</div>`).join('');
    h += `<button class="b go full" data-a="approve" ${D.status === 'approved' ? 'disabled' : ''}>${D.status === 'approved' ? 'Approved' : 'Approve this design'}</button><p>${D.status === 'approved' ? (sent === 'unheard' ? 'Saved. Tell Claude Code “approved”.' : 'This exact model is saved for the website. Changing anything takes the approval back.') : `Saves “${esc(e.name)}” with every position, view, journey and scroll you see here, ready to build the website from.`}</p>`; }
  P.innerHTML = h; P.dataset.k = key; P.scrollTop = was === key ? y : 0; ask(); strip();
}
function ask() { $('#ask').style.display = D.environments.length ? '' : 'none'; $('#ask-to').innerHTML = sel ? `Change <b>${esc(nameOf(sel))}</b>` : `Change <b>${esc(env().name)}</b>`; $('#ask-t').placeholder = sel ? 'Make this bigger and easier to notice' : 'Make it feel warmer, like early evening'; const n = openNotes().length; $('#ask-send').disabled = !n && !$('#ask-t').value.trim(); $('#ask-send').textContent = n > 1 ? `Send ${n} notes to Claude` : 'Send to Claude'; $('#ask-add').disabled = !$('#ask-t').value.trim(); live(); }
function live() { const l = $('#live'); l.classList.toggle('on', listening); const t = sent === 'notes' ? 'Sent. Claude is changing the model.' : sent === 'world' ? 'Sent. Claude is building your world.' : sent === 'unheard' && asked().length ? 'Saved. Tell Claude Code “build my world”.' : sent === 'unheard' ? 'Saved. Tell Claude Code “check my notes”.' : listening ? 'Claude is listening' : 'Claude is not listening. Your changes are still saved.'; if (l.textContent !== t) l.textContent = t; }
function addNote() { const t = $('#ask-t').value.trim(); if (!t) return; D.notes.push({ id: uid('n'), env: D.env, target: sel ? { ...sel } : null, about: sel ? nameOf(sel) : env().name, text: t, status: 'open' }); $('#ask-t').value = ''; commit(); ask(); }
// A described world: sent to Claude, who adds it to blueprint.json. The model then opens it.
let ownText = ''; const asked = () => D.notes.filter(n => n.target?.type === 'world' && n.status === 'sent');
async function askWorld() { const text = ownText.trim(); if (!text) return; const n = { id: uid('w'), env: null, target: { type: 'world' }, about: 'New world', text, status: 'sent' }; D.notes.push(n); ownText = ''; commit(true); await flush();
  try { const r = await (await fetch('/api/send', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'world', notes: [{ id: n.id, about: n.about, text }], existingWorlds: D.environments.map(e => ({ id: e.id, name: e.name })) }) })).json(); sent = r.heard ? 'world' : 'unheard'; } catch { sent = 'unheard'; } panel(); toast(sent === 'world' ? 'Sent. Claude is building your world.' : 'Saved, but Claude is not listening right now.'); }
function delWorld() { const e = env(); D.environments = D.environments.filter(x => x !== e); D.env = D.environments[0].id; commit(true); rebuild(true); overview(); panel(); toast(`${e.name} deleted.`, 'Undo', back); }
async function send(type) { addNote(); const notes = openNotes(); if (type === 'notes') { if (!notes.length) return; notes.forEach(n => n.status = 'sent'); } else { D.status = 'approved'; }
  const e = env(), edited = [...(e.scroll?.mine || Object.values(e.places).some(p => p.scroll?.mine) || Object.values(e.trips || {}).some(t => t.mine) ? ['The scroll'] : []), ...placed().filter(s => e.places[s.id].edited).map(s => s.name), ...[...e.scenery, ...e.hills].filter(x => x.edited).map(x => x.name)]; last = JSON.stringify(D); save(); await flush();
  try { const r = await (await fetch('/api/send', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type, world: { id: e.id, name: e.name }, notes: notes.map(({ id, target, about, text }) => ({ id, target, about, text })), movedByPerson: edited, openChecks: checks().filter(c => c.bad).map(c => c.t) }) })).json(); sent = r.heard ? type : 'unheard'; } catch { sent = 'unheard'; } panel(); toast(r_msg(type)); }
const r_msg = t => sent === 'unheard' ? 'Saved, but Claude is not listening right now.' : t === 'approve' ? 'Approved and saved.' : 'Sent to Claude.';
let tt; function toast(m, a, f) { const t = $('#toast'); t.innerHTML = `<span>${esc(m)}</span>` + (a ? `<button>${a}</button>` : ''); t.style.display = 'flex'; if (a) t.querySelector('button').onclick = () => { t.style.display = 'none'; f(); }; clearTimeout(tt); tt = setTimeout(() => t.style.display = 'none', 6000); }

$('#steps').onclick = e => { const b = e.target.closest('[data-step]'); if (b) setStep(b.dataset.step); };
$('#lk-b').onclick = () => { look = 'blueprint'; applyLook(); }; $('#lk-p').onclick = () => { look = 'preview'; applyLook(); }; $('#undo').onclick = back; $('#redo').onclick = fwd;
$('#ask-t').oninput = ask; $('#ask-add').onclick = addNote; $('#ask-send').onclick = () => send('notes');
$('#panel').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset, v = D.visitors.find(v => v.id === visitor);
  if (d.goleg) setLeg(d.goleg); if (d.way) bend(d.way); if (d.env) openWorld(d.env); if (d.shape) addShape(d.shape); if (d.sel) select({ type: 'place', id: d.sel }, true);
  if (d.vis) { visitor = visitor === d.vis ? null : d.vis; routes(); labels(); panel(); } if (d.up) { const r = v.route.filter(id => env().places[id]), i = +d.up;[r[i - 1], r[i]] = [r[i], r[i - 1]]; v.route = r; commit(); routes(); labels(); } if (d.rm) { const r = v.route.filter(id => env().places[id]); r.splice(+d.rm, 1); v.route = r; commit(); routes(); labels(); }
  if (d.chk) { const c = checks()[d.chk]; if (c.step) { setStep(c.step); if (c.leg) setLeg(c.leg); } else if (c.go) { step = 'places'; labels(); routes(); select(c.go, true); } } if (d.unnote) { D.notes = D.notes.filter(n => n.id !== d.unnote); commit(); }
  const it = sel && itemOf(sel); if (d.unworld) { D.notes = D.notes.filter(n => n.id !== d.unworld); commit(); } ({ unsel: () => select(null), own: askWorld, delworld: delWorld, del: remove, hill: addHill, place: addPlace, all: () => overview(), walk: () => startWalk(v.route), ...ACT, approve: () => send('approve'), main: () => { D.site.main = sel.id; commit(); labels(); },
    see: () => { const s = shot(sel.id); flyTo(s.q, s.t, 1.2); }, usecam: () => { const o = V(it.x, groundY(it), it.z), l = v => v.clone().sub(o).applyAxisAngle(V(0, 1, 0), -rad(it.rot || 0)).toArray().map(n => +n.toFixed(2)); it.cam = { pos: l(cam.position), look: l(orbit.target) }; touched(it); commit(); labels(); toast(`Visitors now see ${nameOf(sel)} from here.`); } })[d.a]?.(); });
$('#panel').addEventListener('input', e => { const t = e.target, d = t.dataset, L = env().look; if (t.id === 'own-t') { ownText = t.value; $('#own-go').disabled = !ownText.trim(); return; } if (d.k?.includes(':')) { const [w, k] = d.k.split(':'); setRule(w === 'l' ? leg : null, k, +t.value); t.nextElementSibling.textContent = said(k, +t.value); strip(); return; } if (d.k) { const v = +t.value, it = sel && itemOf(sel); let out = v; if (d.k === 'time' || d.k === 'haze') { L[d.k] = v; out = d.k === 'time' ? timeName(v) : Math.round(v * 100) + '%'; if (look !== 'preview') look = 'preview'; applyLook(); } else { it[d.k] = v; it.edited = true; if (d.k === 'rot') out = v + '°'; if (d.k === 'scale') out = v.toFixed(1) + '×'; moved(sel.type); } t.nextElementSibling.textContent = out; } if (d.c) { (L.colors ||= {})[d.c] = t.value; if (look !== 'preview') look = 'preview'; applyLook(); } });
$('#panel').addEventListener('change', e => { const t = e.target, d = t.dataset; if (t.id === 'own-t') return; if (d.snap !== undefined) { setRule(null, 'snap', t.value); commit(); return; } if (d.ease) { if (d.ease === 'g') setRule(null, 'ease', t.value); else if (t.value) setRule(leg, 'ease', t.value); else if (env().places[leg].scroll) delete env().places[leg].scroll.ease; commit(); return; } if (d.light !== undefined) { env().look.light = t.value; look = 'preview'; applyLook(); commit(); return; } if (d.finish !== undefined) { env().look.finish = t.value; look = 'preview'; applyLook(); } if (d.addstop !== undefined && t.value) { D.visitors.find(v => v.id === visitor).route.push(t.value); commit(); routes(); labels(); return; }
  if (d.f) { const s = sel.type === 'place' ? stop(sel.id) : itemOf(sel), lines = () => t.value.split('\n').map(x => x.trim()).filter(Boolean); if (d.f === 'shows' || d.f === 'pages') s[d.f] = lines(); else if (d.f === 'label') (s.action ||= {}).label = t.value; else s[d.f] = t.value.trim() || s[d.f]; touched(); } commit(true); labels(); buttons(); ask(); });

/* ---------- run ---------- */
function size() {
  const vw = view.clientWidth, vh = view.clientHeight; if (!vw || !vh) return; const p = walking && phone, room = vh - BAR - 20, k = p ? clamp(Math.min(room / PHONE.h, (vw - 24) / PHONE.w), .3, 1) : 1, w = p ? Math.round(PHONE.w * k) : vw, h = p ? Math.round(PHONE.h * k) : vh; frame = { x: p ? Math.round((vw - w) / 2) : 0, y: p ? Math.max(10, Math.round((room - h) / 2) + 10) : 0, w, h, k };
  view.classList.toggle('phone', p); gl.setSize(w, h); gl.domElement.style.left = frame.x + 'px'; gl.domElement.style.top = frame.y + 'px'; composer?.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); if (D && document.body.classList.contains('timed') && !hold) strip();
}
new ResizeObserver(size).observe(view);
function rise(now) { const t = now - born; if (t > 3000 || calm) return; let n = 0; terrain.scale.y = Math.max(.001, ease(clamp(t / 900, 0, 1))); items.forEach(i => { const wait = i.type === 'scenery' ? 350 : i.type === 'place' ? 900 + 110 * n++ : 200, k = ease(clamp((t - wait) / 500, 0, 1)), s = i.g.userData.s || 1; if (i.type !== 'hill') i.g.scale.set(s, Math.max(.001, s * k), s); }); paths.visible = !walking && step !== 'scroll' && t > 1700; }
let settled = false;
gl.setAnimationLoop(now => { if (!D) return; rise(now); if (now - born > 3000 && !settled) { terrain.scale.y = 1; items.forEach(i => { if (i.type !== 'hill') i.g.scale.setScalar(i.g.userData.s || 1); }); settled = true; } if (now - born < 3000) settled = false;
  if (walking) { if (!busy) tickWalk(now); } else { if (fly) { const k = clamp((now - fly.t0) / 1000 / fly.s, 0, 1), e = ease(k); cam.position.lerpVectors(fly.a, fly.b, e); orbit.target.lerpVectors(fly.c, fly.d, e); if (k === 1) fly = null; } orbit.update(); }
  walkers.forEach(w => { const k = calm ? w.o : (now / 1000 / Math.max(6, w.curve.getLength() / 8) + w.o) % 1; w.b.position.copy(w.curve.getPointAt(k)); }); if (!isReal() || look !== 'preview' || walking || fly || now < awake || !cam.matrixWorld.equals(seenCam)) { draw(); seenCam.copy(cam.matrixWorld); } placeLabels(); });
gl.domElement.addEventListener('pointerdown', () => fly = null);
addEventListener('pagehide', () => { if (dirty) flush(); });
await load(); if (isReal()) look = 'preview'; size(); rebuild(true); overview(true); panel(); buttons(); document.fonts?.ready.then(labels);
window.__bp = { get D() { return D; }, cam, orbit, items: () => items, checks, setStep, select, startWalk, endWalk, setLook: l => { look = l; applyLook(); }, get walking() { return walking; } };
