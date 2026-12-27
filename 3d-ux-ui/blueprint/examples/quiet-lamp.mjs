// A worked example for a made-up, quiet product brand: a bedside lamp that wakes you with light. Don't reuse the idea.
// What makes it quiet: 3 materials, one color family, no boards behind words, big empty space, one lit object, thin type.
import { put, part, turned, pipe, page } from '../props.mjs'
const cyl = (at, size, o) => part('cyl', at, size, o), STONE = { m: 'stone', k: 'plain' }, CLAY = { m: 'wall', k: 'plain' }, STEEL = { m: 'trim', k: 'metal' }
const words = (at, w, h, title, o = {}) => page(at, w, h, { type: 'lettering', title, ...o })
const plinth = (d, h, o = {}) => cyl([0, 0, 0], [d, h, d], { ...STONE, r: .12, ...o })
// The product, drawn as one profile: a low dome on a thin stem. `on` is how bright it is.
const curve = (r, k) => Array.from({ length: 15 }, (_, i) => { const a = Math.PI / 2 * i / 14; return [Math.max(.02, Math.cos(a) * r * k), Math.sin(a) * r * .72 * k]; })
const dome = (r, o = CLAY) => turned([...curve(r, 1), ...curve(r, .965).reverse()], o)
const lamp = (r, on = 0, o = CLAY) => [cyl([0, 0, 0], [r * 1.05, .34, r * 1.05], { ...o, r: .14 }), cyl([0, .3, 0], [.3, r * 1.75, .3], STEEL), ...put(dome(r, o), { y: r * 1.6 }), ...(on ? [part('sphere', [0, r * 1.62, 0], [r * .7, r * .5, r * .7], { m: 'light', k: 'light', noShadow: true, lamp: { power: on, dist: 34, color: '#FFD3A1' } })] : [])]
// The sun it copies: a large thin arc behind everything, the only big gesture in the world.
const arc = [...pipe(Array.from({ length: 41 }, (_, i) => { const a = Math.PI * i / 40; return [Math.cos(a) * 24, Math.sin(a) * 24, 0] }), .07, STEEL)]
export default {
  id: 'quiet-lamp', name: 'First light', kind: 'The big idea', idea: 'A still room just before the alarm. One lamp is on, and everything else waits for it.',
  real: true, size: 76, path: 'ground', hills: [],
  look: { time: .4, haze: .1, light: 'soft', finish: 'matte', ground: 'plain', colors: { sky: '#E9E1D6', ground: '#E9E1D6', wall: '#F3EDE4', stone: '#D9CDBE', trim: '#CFCAC3', accent: '#B8643C', wood: '#C9B49A', roof: '#8C8176', leaf: '#8B8F7A', dark: '#35302B', light: '#FFE3BF', glass: '#EFEAE2' } },
  places: {
    // home and buy: the same lamp, first from far away, then up close
    home: { x: 0, z: 2, rot: 0, scale: 1, cam: { pos: [-7, 7, 31], look: [-7, 7.4, 0] }, parts: [plinth(13, 1.1), ...put(lamp(4.4, 90), { y: 1.1 })] },
    how: { x: -19, z: -5, rot: 22, scale: 1, cam: { pos: [3.4, 6.6, 21], look: [3.4, 6.4, 0] }, parts: [plinth(8.4, .8), cyl([0, .8, 0], [.16, 12.4, .16], STEEL), cyl([0, 1.1, 0], [4.2, .4, 4.2], { ...CLAY, r: .14 }), cyl([0, 3, 0], [3, .22, 3], { m: 'dark', k: 'plain', r: .05 }), part('ring', [0, 3.2, 0], [4.6, 4.6, 4.6], { ...STEEL, tilt: 90, radius: .1 }), cyl([0, 7, 0], [4.4, .16, 4.4], { m: 'light', k: 'light', r: .06 }), ...put(dome(3.6), { y: 9 }), ...[['Dome', 10.2], ['Light', 6.75], ['Motion sensor', 5.2], ['Battery', 2.8]].flatMap(([t, y]) => [...pipe([[3.9, y + .35, 0], [5.6, y + .35, 0]], .025, { m: 'dark', k: 'plain' }), ...words([8.3, y, 0], 5, .75, t, { align: 'left' })])] },
    finishes: { x: 19, z: -4, rot: -22, scale: 1, cam: { pos: [0, 6.4, 23], look: [0, 4.4, 0] }, parts: [part('box', [0, 0, 0], [19, .8, 6.6], { ...STONE, r: .12 }), ...[['Chalk', '#F1ECE4'], ['Clay', '#B98468'], ['Slate', '#5A5B5C']].flatMap(([t, c], i) => [...put(lamp(2.3, 0, { c, k: 'plain' }), { x: (i - 1) * 6.1, y: .8 }), ...words([(i - 1) * 6.1, .02, 4.6], 4, .8, t)])] },
    buy: { x: 0, y: 1.1, z: 2, rot: 0, scale: 1, within: 'home', cam: { pos: [3.6, 6.6, 15], look: [3.6, 6.2, 0] }, parts: [...words([8.4, 6.4, 0], 6.4, 2.6, 'Wake up\nwith the sun', { align: 'left' }), ...words([8.4, 5.1, 0], 6.4, .8, 'Order a lamp', { align: 'left', ink: '#B8643C' })] },
    help: { x: 13, z: 14, rot: -30, scale: 1, cam: { pos: [-1.8, 5, 15], look: [-1.8, 2.2, 0] }, parts: [part('box', [0, 0, 0], [6.4, 2.6, 6.4], { ...CLAY, r: .1 }), part('box', [.5, 2.62, .3], [6.5, .8, 6.5], { ...CLAY, r: .1, turn: 9 }), ...page([0, .7, 3.215], 4, 1, { type: 'lettering', title: 'sola' }), ...words([-6.2, .02, 1.6], 4.4, .8, '100 nights to try it')] } },
  scenery: [{ id: 'sun', name: 'Sun line', x: 0, z: -14, parts: arc }]
}
