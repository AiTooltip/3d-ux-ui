// How the visitor moves: the scroll and the way of the camera.
// The design space and the finished website both use this file, so what you feel while designing is what gets built.
// Everything is measured in screens: 1 = scrolling by the height of the window.
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, soft = t => t * t * (3 - 2 * t);

export const SCROLL = { length: 1, pause: .65, smooth: .35, snap: 'settle', ease: 'soft' };
export const LIMITS = { length: [.4, 4], pause: [.1, 3], smooth: [0, 1] };
export const EASES = { soft, steady: t => t, landing: t => 1 - (1 - t) ** 3, dramatic: t => t < .5 ? 8 * t ** 4 : 1 - 8 * (1 - t) ** 4 };

/* ---------- the scroll ---------- */
// The rules for one stop: its own (places.ID.scroll), or the ones of the whole world (scroll).
export function rulesOf(env, id) {
  const all = { ...SCROLL, ...env.scroll }, own = (id && env.places?.[id]?.scroll) || {}, num = (k, v) => Number.isFinite(v) ? clamp(v, ...LIMITS[k]) : SCROLL[k];
  return { length: num('length', own.length ?? all.length), pause: num('pause', own.pause ?? all.pause), smooth: num('smooth', all.smooth), snap: all.snap === 'free' ? 'free' : 'settle', ease: EASES[own.ease] ? own.ease : EASES[all.ease] ? all.ease : 'soft' };
}
// Where every stop begins (a) and ends (b), in screens from the top. "length" is the way to a stop, "pause" is how long it stays.
export function planOf(env, ids) { let y = 0; return ids.map((id, i) => { const r = rulesOf(env, id), a = i ? y + r.length : 0, b = a + r.pause; y = b; return { id, a, b, e: r.ease }; }); }
// From how far someone scrolled to where they are: 2 is at the third stop, 2.5 is halfway to the next one.
export function where(tops, y) { const N = tops.length; for (let i = 0; i < N; i++) { if (y <= tops[i].b || i === N - 1) return i; if (y < tops[i + 1].a) return i + (EASES[tops[i + 1].e] || soft)((y - tops[i].b) / (tops[i + 1].a - tops[i].b)); } return Math.max(0, N - 1); }
// How much of the remaining way the camera makes up in one frame. smooth 0 sticks to the scroll, 1 glides far behind it.
export const follow = (smooth, dt) => 1 - Math.exp(-dt * 20 * Math.exp(-3 * smooth));

/* ---------- the order ---------- */
// The website scrolls through every stop: the first visitor's first stop, then site.order, or the order of the stops.
export function orderOf(D, env) {
  const have = D.stops.map(s => s.id).filter(id => env.places[id]), o = (D.site.order || []).filter((id, i, l) => have.includes(id) && l.indexOf(id) === i); have.forEach(id => { if (!o.includes(id)) o.push(id); });
  const first = D.visitors[0]?.route?.[0]; return o.includes(first) ? [first, ...o.filter(id => id !== first)] : o;
}

/* ---------- the way of the camera ---------- */
// trips: { 'home>shop': { via: [x, y, z] } } bends the way between two stops through that point, in both directions.
export function viaOf(env, from, to) { const t = env.trips?.[`${from}>${to}`] || env.trips?.[`${to}>${from}`], v = t?.via; return Array.isArray(v) && v.length === 3 && v.every(Number.isFinite) ? v : null; }
export function tripLength(A, B, via) { const d = (p, q) => Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z); if (!via) return d(A.q, B.q); const m = { x: via[0], y: via[1], z: via[2] }; return d(A.q, m) + d(m, B.q); }
const short = d => { while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
function facing({ q, t }) { const x = t.x - q.x, y = t.y - q.y, z = t.z - q.z, far = Math.hypot(x, y, z) || 1; return { yaw: Math.atan2(x, z), up: Math.asin(clamp(y / far, -1, 1)), far }; }
// The eye (q) and what it looks at (t), k of the way from view A to view B. height(x, z) is the ground.
export function travel(env, height, A, B, k, via) {
  const a = A.q, b = B.q, q = a.clone(), t = A.t.clone().lerp(B.t, k);
  if (via) {                                    // through a point somebody chose: turn the head evenly, so it never flips when the eye flies past an object
    const n = 1 - k; ['x', 'y', 'z'].forEach((c, i) => { q[c] = n * n * a[c] + 2 * n * k * (2 * via[i] - (a[c] + b[c]) / 2) + k * k * b[c]; }); q.y = Math.max(q.y, height(q.x, q.z) + 1.2);
    const f = facing(A), g = facing(B), yaw = f.yaw + short(g.yaw - f.yaw) * k, up = lerp(f.up, g.up, k), far = lerp(f.far, g.far, k); t.set(q.x + Math.sin(yaw) * Math.cos(up) * far, q.y + Math.sin(up) * far, q.z + Math.cos(yaw) * Math.cos(up) * far); return { q, t };
  }
  if (env.path === 'spiral') { const ra = Math.hypot(a.x, a.z), rb = Math.hypot(b.x, b.z), aa = Math.atan2(a.x, a.z), d = short(Math.atan2(b.x, b.z) - aa), r = Math.max(lerp(ra, rb, k), Math.min(ra, rb, 11)), g = aa + d * k; q.set(Math.sin(g) * r, lerp(a.y, b.y, k), Math.cos(g) * r); }
  else { const dx = b.x - a.x, dz = b.z - a.z, bow = Math.sin(Math.PI * k) * .1; q.set(a.x + dx * k - dz * bow, lerp(a.y, b.y, k) + Math.sin(Math.PI * k) * Math.min(5, a.distanceTo(b) * .14), a.z + dz * k + dx * bow); }
  q.y = Math.max(q.y, height(q.x, q.z) + 1.6); return { q, t };
}
