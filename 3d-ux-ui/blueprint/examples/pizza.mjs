import { put, part, turned } from '../props.mjs'
const R = Math.PI / 180
/** Pizza with radius r. arc [start, sweep] for a slice. */
export function pie(r = 4, { arc, pep = true, seed = 1, top = 9 } = {}) {
  const k = r / 10, A = arc ? { arc } : {}, A2 = arc ? { arc: [arc[0] - .25, arc[1] + .5] } : {}, A3 = arc ? { arc: [arc[0] - .5, arc[1] + 1] } : {}, inside = a => !arc || (a - arc[0] + 720) % 360 > 14 * Math.min(1, arc[1] / 45) && (a - arc[0] + 720) % 360 < arc[1] - 12, out = [
    ...turned([[0, 0], [9.6, 0], [10.2, .35], [10.35, .9], [10.1, 1.45], [9.5, 1.65], [8.95, 1.35], [8.7, .85], [0, .75]].map(p => [p[0] * k, p[1] * k]), { c: '#C98A45', k: 'cork', ...A }),
    ...turned([[0, .7], [8.95, .7], [9, .98], [8.6, 1.06], [0, 1.02]].map(p => [p[0] * k, p[1] * k]), { c: '#C5391F', k: 'ceramic', ...A2 }),
    ...turned([[0, 1], [8.45, 1], [8.5, 1.12], [8, 1.2], [0, 1.17]].map(p => [p[0] * k, p[1] * k]), { c: '#F0C566', k: 'ceramic', ...A3 })]
  for (let i = 0; i < top * 4; i++) { const a = (i * 137.5 + seed * 31) % 360, q = (1.6 + 6.3 * Math.sqrt(((i * 7 + seed) % 23) / 23)); if (!inside(a) || (arc && q < 3)) continue; out.push(part('sphere', [Math.sin(a * R) * q * k, 1.02 * k, Math.cos(a * R) * q * k], [(.9 + i % 3 * .3) * k, .26 * k, (.7 + i % 2 * .4) * k], { c: i % 3 ? '#F7DB94' : '#DE9A3E', k: 'ceramic', turn: a })) }
  if (pep) for (let i = 0; i < 22; i++) { const ring = i < 7 ? 3.4 : 6.7, n = i < 7 ? 7 : 15, a = (i < 7 ? i : i - 7) * 360 / n + (ring > 4 ? 11 : 24); if (!inside(a)) continue; out.push(...pepperoni([Math.sin(a * R) * ring * k, 1.2 * k, Math.cos(a * R) * ring * k], .95 * k)) }
  return out
}
export const pepperoni = (at, r) => turned([[0, 0], [r, .02 * r], [r * 1.04, .2 * r], [r * .93, .26 * r], [r * .82, .17 * r], [0, .13 * r]], { c: '#A92B1C', k: 'ceramic' }, at)
export const basil = (at, s = 1, turn = 0) => put([0, 1, 2].flatMap(i => put([part('sphere', [0, 0, .75], [.8, .12, 1.5], { m: 'leaf', k: 'leaf', tilt: -12 })], { turn: i * 120 })), { x: at[0], y: at[1], z: at[2], scale: s, turn })
/** A whole pie on a metal tray */
export const tray = (r, o) => [...turned([[0, 0], [r * 1.12, 0], [r * 1.16, .12], [r * 1.12, .14], [0, .08]], { k: 'alu', m: 'trim' }), ...put(pie(r, o), { y: .1 })]
