// The 3D website: scrolling moves the camera through the approved world, and every panel stays attached to its object.
// The order of the stops is the order of the <section class="stop"> blocks in index.html.
import * as THREE from 'three';
import { EffectComposer } from './vendor/addons/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/addons/postprocessing/RenderPass.js';
import { GTAOPass } from './vendor/addons/postprocessing/GTAOPass.js';
import { OutputPass } from './vendor/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from './vendor/addons/environments/RoomEnvironment.js';
import { world, dayAt, rad, clamp, lerp, ease } from './world.js';
import { mood, flatWords, fadeWords } from './real.js';
import { rulesOf, where, follow, viaOf, tripLength } from './journey.js';
import * as extras from './extras.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], V = (...a) => new THREE.Vector3(...a);
const data = await (await fetch('blueprint.json')).json(), env = data.world, stops = Object.fromEntries(data.stops.map(s => [s.id, s]));
const secs = $$('section.stop').filter(s => env.places[s.id]), ids = secs.map(s => s.id), N = ids.length, panels = secs.map(s => s.querySelector('.panel')), name = id => $('#' + id)?.getAttribute('aria-label') || stops[id]?.name || id;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]calm/.test(location.search), small = () => innerWidth <= 800, rules = ids.map(id => rulesOf(env, id)), feel = rulesOf(env), lite = small() || matchMedia('(pointer: coarse)').matches || (navigator.deviceMemory || 8) < 4;

// how far people scroll to each stop and how long they stay: set in the design space, saved in blueprint.json
secs.forEach((s, i) => { s.style.setProperty('--tall', 1 + rules[i].pause); s.style.setProperty('--way', i ? rules[i].length - 1 : 0); });

/* ---------- scene ---------- */
const stage = $('#stage'), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .3, 600), gl = new THREE.WebGLRenderer({ antialias: lite, powerPreference: 'high-performance' }), cv = gl.domElement;
gl.shadowMap.enabled = true; gl.toneMapping = THREE.ACESFilmicToneMapping; stage.prepend(cv); cv.addEventListener('webglcontextlost', () => document.documentElement.classList.remove('is3d'));
const models = extras.models || [], W3 = world(env, { site: data.site, lite, moving: [...(extras.moving || []), ...models.flatMap((m, i) => m.hides ? [{ name: 'model' + i, in: m.in, pick: m.hides }] : [])] }); scene.add(W3.root);
const L = env.look, S = env.size, day = dayAt(L.time ?? .4), sun = new THREE.DirectionalLight(day.sun, day.power * lerp(1.05, .45, day.night)), hemi = new THREE.HemisphereLight(day.sky, L.colors?.ground || '#7d8a6a', lerp(.3, .22, day.night)), f = S * .66, az = rad(38), el = rad(day.el);
sun.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(100); sun.castShadow = true; sun.shadow.mapSize.setScalar(lite ? 2048 : 4096); Object.assign(sun.shadow.camera, { left: -f, right: f, top: f, bottom: -f, far: 220 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .05; sun.shadow.autoUpdate = false; scene.add(sun, sun.target, hemi);
mood(L, day, { gl, scene, sun, hemi, lite }); scene.background = day.sky; scene.fog = new THREE.Fog(day.sky, S * lerp(2.2, .35, L.haze ?? .2), S * lerp(7, 1.7, L.haze ?? .2)); W3.setNight(day.night); document.documentElement.style.setProperty('--sky', '#' + day.sky.getHexString());
const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose();
let composer = null, quick = null, ao = null, still = 1, quickRatio = 1.25, slow = 0, seen = 0, draws = 3, shade = true; export const redraw = (n = 2) => { draws = Math.max(draws, n); };
if (!lite) {                                    // the full picture when the camera rests, a lighter one while it moves
  const target = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
  composer = new EffectComposer(gl, target()); composer.addPass(new RenderPass(scene, cam)); ao = new GTAOPass(scene, cam, 4, 4); flatWords(ao); ao.updateGtaoMaterial({ radius: 1.7, distanceExponent: 1.4, thickness: 1.6, scale: 1.15, samples: 16 }); ao.updatePdMaterial({ radius: 6, samples: 12, rings: 2, lumaPhi: 10, depthPhi: 2, normalPhi: 3 }); composer.addPass(ao); composer.addPass(new OutputPass());
  quick = new EffectComposer(gl, target()); quick.addPass(new RenderPass(scene, cam)); quick.addPass(new OutputPass());
}
let drawn; const full = new Promise(ok => drawn = ok); addEventListener('page-ready', () => { shade = true; redraw(); });
if (models.length) full.then(async () => {      // models load after the first picture, so the page opens fast
  const { GLTFLoader } = await import('./vendor/addons/loaders/GLTFLoader.js'), loader = new GLTFLoader();
  models.forEach(async (m, i) => { try { const o = (await loader.loadAsync(m.file)).scene, b = new THREE.Box3().setFromObject(o), s = b.getSize(V()), c = b.getCenter(V()), g = new THREE.Group(); o.position.set(-c.x, -b.min.y, -c.z); g.add(o); g.scale.setScalar(m.height / s.y); g.position.set(...m.at); g.rotation.y = rad(m.turn || 0); o.traverse(x => { if (x.isMesh) x.castShadow = x.receiveShadow = true; }); W3.items[m.in].add(g); W3.movers[m.name || 'model:' + m.in] = g; if (W3.movers['model' + i]) W3.movers['model' + i].visible = false; shade = true; redraw(6); } catch (e) { console.error(`Could not load ${m.file}`, e); } });
});

/* ---------- where each stop's view, panel and pointer line go ---------- */
W3.root.updateMatrixWorld(true);
const shots = ids.map(W3.shot), middle = id => W3.boxes[id].getCenter(V()), anchors = ids.map((id, i) => secs[i].dataset.at ? W3.items[id].localToWorld(V(...secs[i].dataset.at.split(',').map(Number))) : middle(id));
let W = 0, H = 0, tops = [], frames = [], phone = false;
// data-side: where the panel goes (left, right, low). data-wide: how much room the object gets. Bigger shows more around it.
function frameOf(i) {
  const side = secs[i].dataset.side || 'left', wide = +secs[i].dataset.wide || (i ? 1.4 : 1.6), p = panels[i];
  if (phone) { const y = 54, h = Math.max(140, H - y - 70 - Math.min(H * .47, p.offsetHeight || H * .47)); return { x: 0, y, w: W, h, z: clamp(wide / (W / h), 1, 2.4) }; }
  if (side === 'low') return { x: 0, y: -H * .06, w: W, h: H, z: clamp(wide / (W / H), 1, 1.6) };
  const pw = p.offsetWidth + 24; return { x: side === 'left' ? pw : 0, y: 60, w: W - pw, h: H - 128, z: clamp(wide / ((W - pw) / (H - 128)), 1, 1.8) };
}
function aim(q, t, r) { cam.fov = 2 * Math.atan(Math.tan(rad(21)) * r.z) * 180 / Math.PI; cam.aspect = r.w / r.h; cam.position.copy(q); cam.up.set(0, 1, 0); cam.lookAt(t); cam.setViewOffset(r.w, r.h, -r.x, -r.y, W, H); cam.updateMatrixWorld(); }
const tmp = V(), toScreen = v => { tmp.copy(v).project(cam); return { x: (tmp.x + 1) / 2 * W, y: (1 - tmp.y) / 2 * H, ok: tmp.z < 1 }; };
let rest = []; const aimRay = new THREE.Raycaster();
function edge(i) {                              // where the pointer line ends: just inside the object, on the panel's side
  const b = W3.boxes[ids[i]], f = frames[i], xs = [], ys = []; for (let c = 0; c < 8; c++) { const s = toScreen(V(c & 1 ? b.max.x : b.min.x, c & 2 ? b.max.y : b.min.y, c & 4 ? b.max.z : b.min.z)); if (s.ok) { xs.push(s.x); ys.push(s.y); } } if (!xs.length) return middle(ids[i]);
  const l = Math.max(f.x, Math.min(...xs)), r = Math.min(f.x + f.w, Math.max(...xs)), t = Math.max(f.y, Math.min(...ys)), d = Math.min(f.y + f.h, Math.max(...ys)), left = secs[i].dataset.side !== 'right';
  for (const k of [.05, .1, .16, .24, .34, .5]) for (const v of [.5, .35, .65, .2, .8]) { const x = left ? lerp(l, r, k) : lerp(r, l, k), y = lerp(t, d, v); aimRay.setFromCamera(new THREE.Vector2(x / W * 2 - 1, 1 - y / H * 2), cam); const h = aimRay.intersectObject(W3.root, true)[0]; let o = h?.object; while (o && !o.userData.stop) o = o.parent; if (o?.userData.stop === ids[i]) return h.point.clone(); } return middle(ids[i]);
}
function layout() {
  phone = small(); W = document.documentElement.clientWidth; H = phone ? stage.clientHeight : innerHeight; const dpr = Math.min(devicePixelRatio, lite ? 1.5 : 1.6), vh = innerHeight; quickRatio = Math.min(quickRatio, Math.max(.8, Math.sqrt(2.4e6 / (W * H)))); gl.setPixelRatio(dpr); gl.setSize(W, H); composer?.setPixelRatio(dpr); composer?.setSize(W, H); quick?.setPixelRatio(Math.min(dpr, quickRatio)); quick?.setSize(W, H);
  tops = secs.map((s, i) => ({ a: s.offsetTop, b: s.offsetTop + s.offsetHeight - vh, e: rules[i].ease })); measure();
}
export function measure() {                     // call this after a panel's content changes
  const vh = innerHeight; frames = ids.map((_, i) => frameOf(i));
  rest = ids.map((id, i) => { aim(shots[i].q, shots[i].t, frames[i]); if (!secs[i].dataset.at && !phone) anchors[i] = edge(i); const p = panels[i], w = p.offsetWidth, h = p.offsetHeight, side = secs[i].dataset.side, a = toScreen(anchors[i]); if (phone) return { x: (W - w) / 2, y: vh - 66 - h, a }; const low = Math.max(72, vh - 78 - h); return { x: side === 'right' ? W - w - 24 : 24, y: side === 'low' ? low : clamp(a.y - h * .42, 72, low), a }; }); redraw();
}

/* ---------- moving through it ---------- */
let pos = 0, flight = null, now = 0, last = null; const here = () => clamp(Math.round(pos), 0, N - 1);
const wanted = () => where(tops, scrollY);
const blend = (a, b, k) => Object.fromEntries(['x', 'y', 'w', 'h', 'z'].map(n => [n, lerp(a[n], b[n], k)]));
function pose(p) { const i = clamp(Math.floor(p), 0, N - 1), j = Math.min(N - 1, i + 1), k = p - i; return { ...(k ? W3.between(shots[i], shots[j], k, viaOf(env, ids[i], ids[j])) : { q: shots[i].q.clone(), t: shots[i].t.clone() }), r: blend(frames[i], frames[j], k) }; }
export function go(i, o = {}) {
  i = clamp(i, 0, N - 1); const from = here(), via = i !== from && Math.abs(pos - from) < .05 ? viaOf(env, ids[from], ids[i]) : null, y = i ? tops[i].a + (tops[i].b - tops[i].a) * .4 : 0; if (!o.now && !calm && last && i !== pos) flight = { t0: performance.now(), from: { q: last.q.clone(), t: last.t.clone(), r: { ...last.r } }, via, s: clamp(tripLength(last, shots[i], via) / 22, .8, 2.2) * 1000, i };
  scrollTo({ top: y, behavior: 'instant' }); pos = i; redraw(4); mark(); if (o.focus) { const h = panels[i].querySelector('h1,h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); h.style.outline = 'none'; } }
}
const show = i => { if (flight) { const k = clamp((performance.now() - flight.t0) / flight.s, 0, 1); return i === flight.i ? clamp((k - .55) / .35, 0, 1) : 0; } return clamp((.42 - Math.abs(pos - i)) / .24, 0, 1); };
const lines = ids.map(() => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = '<path/><circle r="5"/>'; $('#leads').append(g); return g; });
const tags = ids.slice(1).map(id => { const a = document.createElement('a'), b = W3.boxes[id], p = b.getCenter(V()); p.y = b.max.y + .3; a.className = 'tag' + (id === data.site.main ? ' main' : ''); a.href = '#' + id; a.textContent = name(id); $('#tags').append(a); return { id, a, p }; }), tip = document.createElement('div'); tip.className = 'tag tip'; tip.hidden = true; $('#tags').append(tip);
const place = (e, x, y, o) => { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; e.style.opacity = o; e.style.visibility = o > .01 ? 'visible' : 'hidden'; e.style.pointerEvents = o > .6 ? '' : 'none'; };
function attach() {
  ids.forEach((id, i) => {
    const o = show(i), p = panels[i], g = lines[i]; if (o <= 0) { p.style.opacity = 0; p.style.pointerEvents = 'none'; p.style.transform = 'translate(-9999px,0)'; g.style.display = 'none'; return; }
    const s = toScreen(anchors[i]), r = rest[i], x = r.x + (phone ? 0 : clamp(s.x - r.a.x, -420, 420)), y = r.y + (phone ? (1 - o) * 60 : clamp(s.y - r.a.y, -260, 260)), w = p.offsetWidth, h = p.offsetHeight, low = secs[i].dataset.side === 'low'; place(p, x, y, o); p.style.visibility = '';   // never hidden: the keyboard and screen readers can reach every panel
    const inside = s.x > x - 8 && s.x < x + w + 8 && s.y > y - 8 && s.y < y + h + 8; g.style.display = phone || inside || (low && !secs[i].dataset.at) ? 'none' : ''; g.style.opacity = o; const ex = low ? clamp(s.x, x + 40, x + w - 30) : s.x > x + w / 2 ? x + w : x, ey = low ? y : clamp(s.y, y + 26, y + h - 26);
    g.firstChild.setAttribute('d', low ? `M${ex} ${ey}V${(ey + s.y) / 2}L${s.x} ${s.y}` : `M${ex} ${ey}H${(ex + s.x) / 2}L${s.x} ${s.y}`); g.lastChild.setAttribute('cx', s.x); g.lastChild.setAttribute('cy', s.y);
  });
  const o = show(0), r = rest[0], b = panels[0], th = phone ? 30 : 36, done = [];
  tags.forEach(t => { const s = toScreen(t.p), w = t.w ||= t.a.offsetWidth; t.x = clamp(s.x - w / 2, 6, W - w - 6); t.y = Math.max(66, s.y - 40); t.o = s.ok && s.x > -30 && s.x < W + 30 ? o : 0; });
  if (o > 0) for (const t of tags.filter(t => t.o > 0).sort((a, b) => a.y - b.y)) { for (const d of done) if (t.x < d.x + d.w + 4 && t.x + t.w + 4 > d.x && t.y < d.y + th) t.y = d.y + th; done.push(t); if (t.x < r.x + b.offsetWidth && t.x + t.w > r.x && t.y + th > r.y && t.y < r.y + b.offsetHeight) t.o = 0; }
  tags.forEach(t => place(t.a, t.x, t.y, t.o));
}
const list = $('#route ol'); list.innerHTML = ids.map(i => `<li><a href="#${i}"></a></li>`).join('');
let marked = -1; function mark() { const i = here(); if (i === marked) return; marked = i; [...list.children].forEach((l, k) => { const a = l.firstChild; k === i ? a.setAttribute('aria-current', 'step') : a.removeAttribute('aria-current'); a.textContent = phone && k === i ? `${i + 1} of ${N}: ${name(ids[i])}` : name(ids[k]); }); if (!phone) list.children[i].scrollIntoView?.({ block: 'nearest', inline: 'nearest', behavior: 'instant' }); $('[data-go="-1"]').disabled = i === 0; $('[data-go="1"]').disabled = i === N - 1; history.replaceState(null, '', i ? '#' + ids[i] : location.pathname + location.search); hover(null); }

/* ---------- objects react ---------- */
// An object of another stop takes you there. A sign, book or card with the same words as a link's data-part opens that link.
let hot = null; const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
function pick(x, y) { mouse.set(x / W * 2 - 1, 1 - y / H * 2); ray.setFromCamera(mouse, cam); const hit = ray.intersectObject(W3.root, true)[0]; if (!hit) return null; const title = hit.object.userData.title; let o = hit.object; while (o && !o.userData.stop) o = o.parent; const stop = o?.userData.stop; return ids.includes(stop) ? { stop, title, p: hit.point } : null; }
const partOf = h => h?.title ? [...$('#' + h.stop).querySelectorAll('[data-part]')].find(e => e.dataset.part === h.title) : null;
function hover(h) { hot = h; const id = ids[here()], own = h?.stop === id, link = own ? partOf(h) : null, on = h && (!own || link); document.body.style.cursor = on ? 'pointer' : ''; tags.forEach(t => t.a.classList.toggle('on', h?.stop === t.id)); $$('[data-part]').forEach(e => e.classList.toggle('on', e === link)); const text = !on || here() === 0 && !link ? '' : own ? link.textContent.trim() : name(h.stop); tip.hidden = !text; if (text) { tip.textContent = text; const s = toScreen(h.p); tip.style.transform = `translate(${s.x - tip.offsetWidth / 2}px,${s.y - 52}px)`; } redraw(); }
let raf = 0; cv.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { if (!flight && Math.abs(pos - here()) < .1) hover(pick(e.clientX, e.clientY)); }); }); cv.addEventListener('pointerleave', () => hover(null));
cv.addEventListener('click', e => { const h = pick(e.clientX, e.clientY); if (!h) return; if (h.stop !== ids[here()]) return go(ids.indexOf(h.stop), { focus: true }); partOf(h)?.click(); });
let sway = { x: 0, y: 0 }, swayTo = { x: 0, y: 0 }; if (!calm && !lite) addEventListener('pointermove', e => { swayTo = { x: e.clientX / innerWidth - .5, y: e.clientY / innerHeight - .5 }; });

/* ---------- navigation ---------- */
const find = h => ids.indexOf(decodeURIComponent(h.replace('#', '')));
document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const i = find(a.getAttribute('href')); if (i < 0) return; e.preventDefault(); go(i, { focus: true }); });
$$('.step').forEach(b => b.onclick = () => go(here() + +b.dataset.go)); addEventListener('hashchange', () => { const i = find(location.hash); if (i >= 0 && i !== here()) go(i); });
secs.forEach((s, i) => s.addEventListener('focusin', () => { if (here() !== i && !flight) go(i); }));
addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest('input,textarea,select,[role=tab]')) return; const free = !e.target.closest('a,button'), d = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key] || (e.key === ' ' && free ? (e.shiftKey ? -1 : 1) : 0); if (d) { e.preventDefault(); go(here() + d); } else if (e.key === 'Home') { e.preventDefault(); go(0); } else if (e.key === 'End') { e.preventDefault(); go(N - 1); } });
let idle = 0, touching = false; const settle = () => { clearTimeout(idle); idle = setTimeout(() => { if (feel.snap === 'free' || touching || flight || busy) return; const w = wanted(), i = Math.round(w); if (Math.abs(w - i) > .004) scrollTo({ top: i > w ? tops[i].a + 2 : tops[i].b - 2, behavior: calm ? 'instant' : 'smooth' }); }, 420); };
let scrolled = -1e4; addEventListener('scroll', () => { scrolled = performance.now(); redraw(); settle(); }, { passive: true }); addEventListener('touchstart', () => touching = true, { passive: true }); addEventListener('touchend', () => { touching = false; settle(); }, { passive: true }); addEventListener('wheel', () => { if (flight && performance.now() - flight.t0 > 500) flight = null; }, { passive: true });

/* ---------- run ---------- */
let busy = false; history.scrollRestoration = 'manual'; layout(); document.fonts.ready.then(() => { tags.forEach(t => t.w = 0); measure(); }); let lw = innerWidth, lh = innerHeight;
addEventListener('resize', () => { if (small() && innerWidth === lw && Math.abs(innerHeight - lh) < 140) return; lw = innerWidth; lh = innerHeight; const i = here(); tags.forEach(t => t.w = 0); layout(); marked = -1; go(i, { now: true }); });
new ResizeObserver(() => { if (!busy) measure(); }).observe(panels[0]); panels.slice(1).forEach(p => new ResizeObserver(() => { if (!busy) measure(); }).observe(p));
{ const i = find(location.hash); go(i > 0 ? i : 0, { now: true }); }
const near = id => clamp(1.25 - Math.abs(pos - ids.indexOf(id)), 0, 1); let count = 0;
function paint(P) { aim(P.q, P.t, P.r); fadeWords(W3.words, P.q); if (shade && (still > 0 || ++seen % 3 === 0)) { sun.shadow.needsUpdate = true; W3.lamps.forEach(l => { if (l.castShadow) l.shadow.needsUpdate = true; }); shade = false; } if (composer && still > 0) { ao.blendIntensity = still; composer.render(); } else if (quick) quick.render(); else gl.render(scene, cam); }
gl.setAnimationLoop(t => {
  if (busy) return; const dt = Math.min(.05, (t - now) / 1000 || .016); now = t; const w = wanted();
  if (flight) { if (performance.now() - flight.t0 >= flight.s) flight = null; redraw(); } else if (Math.abs(w - pos) > .0004) { pos = calm ? Math.round(w) : pos + (w - pos) * follow(feel.smooth, dt); redraw(); mark(); } else pos = w;
  if (extras.frame?.({ THREE, movers: W3.movers, items: W3.items, near, hover: hot, dt, calm })) { shade = true; redraw(); }
  if (Math.abs(swayTo.x - sway.x) + Math.abs(swayTo.y - sway.y) > .002) { const k = 1 - Math.exp(-dt * 4); sway.x += (swayTo.x - sway.x) * k; sway.y += (swayTo.y - sway.y) * k; redraw(); }
  const moving = flight || Math.abs(w - pos) > .002 || performance.now() - scrolled < 180; still = moving ? Math.max(0, still - dt / .1) : Math.min(1, still + dt / .35); if (composer && ((moving && still > 0) || (!moving && still < 1))) redraw(2);
  if (moving && still === 0 && dt < .049) { slow = Math.max(0, slow + (dt > .0195 ? 1 : -1)); if (slow > 18 && quickRatio > .8) { slow = 0; quickRatio -= .25; quick?.setPixelRatio(Math.min(devicePixelRatio, quickRatio)); } }   // too slow? draw fewer pixels
  if (draws <= 0) return; draws--; let P = pose(pos); if (flight) { const k = ease(clamp((performance.now() - flight.t0) / flight.s, 0, 1)); P = { ...W3.between(flight.from, P, k, flight.via), r: blend(flight.from.r, P.r, k) }; } last = { q: P.q.clone(), t: P.t.clone(), r: P.r };
  const d = P.q.distanceTo(P.t) * .035, side = V(P.t.z - P.q.z, 0, P.q.x - P.t.x).normalize(); P.q.addScaledVector(side, -sway.x * d); P.q.y -= sway.y * d * .6; paint(P); attach(); if (++count === 2) { cv.classList.add('on'); document.documentElement.classList.add('ready'); drawn(); }
});

// Only while you build: lets Claude take pictures of the page and check it. See check.js.
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) import('./check.js').then(c => c.start({ THREE, data, env, ids, secs, panels, W3, cam, cv, gl, name, small, go, paint, attach, pick, toScreen, wide: i => ({ ...shots[i], q: shots[i].q.clone(), t: shots[i].t.clone(), r: { x: 0, y: 0, w: W, h: H, z: clamp(1.6 / (W / H), 1, 2.4) } }), stand: i => { pos = i; still = 1; shade = true; return pose(i); }, hold: v => { busy = v; flight = null; if (!v) redraw(4); }, size: () => ({ W, H }), wanted })).catch(() => {});
