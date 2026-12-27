// A worked example for a made-up pizzeria, to show the level of detail. Don't reuse the idea.
import { put, row, part, page, turned, pipe, stringLights, person, box_, rock, bench } from '../props.mjs'
import { tray, pie } from './pizza.mjs'
// 1 unit is about 25 cm: person 7. The boat points right.
const RED = '#C8232C', R = Math.PI / 180, box = (at, size, o) => part('box', at, size, o), cyl = (at, size, o) => part('cyl', at, size, o)
const bulbs = (a, b, n) => stringLights(a, b, n, 1.2).map(p => p.s === 'sphere' ? { ...p, size: [.5, .5, .5] } : p)
const deck = (y, h, grow, o) => [box([-3, y, 0], [30, h, 14 + grow], o), cyl([12, y, 0], [22 + grow, h, 14 + grow], o)]
const post = (x, z, h = 2.6) => cyl([x, 4.7, z], [.22, h, .22], { m: 'trim', k: 'metal' })
const rim = [[7, 6.7], [11, 6.7], [15.5, 6.2], [20.4, 4], [22.2, 0]]
const boat = [...deck(-1.4, 2.4, -.8, { c: '#3A1417', k: 'plastic', r: .1 }), ...deck(.9, 2.7, 0, { m: 'accent', k: 'plastic', r: .1 }), ...deck(3.5, .7, .6, { m: 'trim', k: 'plastic', r: .2 }), ...deck(4.15, .55, -.6, { m: 'wood', k: 'wood', r: .05 }),
  ...page([-3.4, 1.1, 7.06], 25, 2.4, { type: 'sign', title: 'Harbor Pizza', color: RED, ink: '#FFFFFF', glow: .4 }),
  ...rim.flatMap(([x, z]) => z ? [post(x, z), post(x, -z)] : [post(x, z)]), ...[[-17.6, 6.7], [-14, 6.7], [-17.6, -6.7], [-9, -6.7], [0, -6.7]].map(([x, z]) => post(x, z)), ...[6.2, 7.3].flatMap(y => [...pipe([...rim.map(([x, z]) => [x, y, z]), ...rim.slice(0, -1).reverse().map(([x, z]) => [x, y, -z]), [0, y, -6.7], [-17.6, y, -6.7]], .1, { m: 'trim', k: 'metal' }), ...pipe([[-17.6, y, -6.7], [-17.6, y, 6.7]], .1, { m: 'trim', k: 'metal' }), ...pipe([[-17.6, y, 6.7], [-14, y, 6.7]], .1, { m: 'trim', k: 'metal' })]),
  ...[-15, 8, 14.6].map((x, i) => part('ring', [x, .5, i === 2 ? 6.7 : 7.4], [2.6, 2.6, 2.6], { m: 'dark', k: 'black', radius: .3 })),
  // mast with lights to the bow and the stern, and a flag
  cyl([9.4, 4.6, 0], [.5, 21, .5], { m: 'wood', k: 'wood' }), ...bulbs([9.4, 25, 0], [22, 7.6, 0], 12), ...bulbs([9.4, 25, 0], [-17.6, 11, 0], 18), box([12, 22, 0], [4.8, 2.8, .1], { m: 'accent', k: 'linen' }), ...page([12, 22, .07], 4.8, 2.8, { type: 'sign', title: 'Harbor', color: RED, ink: '#FFFFFF', hand: true, glow: .3 }),
  ...put(bench({ w: 6, h: 3.8 }), { x: 14, y: 4.7, z: -1.6 }), ...put(person({ h: 6.8, m: 'glass' }), { x: 12.2, y: 4.7, z: 3.2, turn: -60 }), ...put(person({ h: 6.4, m: 'leaf' }), { x: 14.6, y: 4.7, z: 2.8, turn: -80 }), ...[0, 1].flatMap(i => cyl([18.4, 4.7 + i * .3, 0], [2.4 - i * .5, .3, 2.4 - i * .5], { c: '#CBB083', k: 'linen' })) ]
const cabin = [
  // counter below, window above, warm room inside
  box([0, 0, 0], [18, 4.2, 9], { m: 'trim', k: 'plastic', r: .15 }), box([0, 4.2, -4.2], [18, 6.4, .5], { c: '#F3E3C4', k: 'tiles', r: 0 }), ...[-8.7, 8.7].map(x => box([x, 4.2, 0], [.6, 6.4, 9], { m: 'trim', k: 'plastic', r: .05 })), box([0, 10.4, 0], [20, .8, 11], { m: 'accent', k: 'plastic', r: .3 }),
  box([0, 4.1, 4.4], [18.6, .4, 2.6], { m: 'wood', k: 'wood', r: .12 }), box([0, .5, 4.5], [15.4, 3, .3], { m: 'dark', k: 'black', r: .1 }), ...page([0, .7, 4.68], 14.8, 2.6, { type: 'sign', title: 'ORDER NOW', color: '#22090B', ink: '#FF6A58', glow: 1.6 }),
  ...put(tray(1.6, { seed: 2 }), { x: -5.4, y: 4.5, z: 4.4 }), ...put(tray(1.6, { pep: false, seed: 5 }), { x: -1.6, y: 4.5, z: 4.4 }), ...[0, 1, 2, 3].flatMap(i => put(box_({ w: 3, h: .4, d: 2.4, title: 'Harbor PIZZA', color: '#FFFFFF', ink: RED }), { x: 6, y: 4.5 + i * .41, z: 4.3, turn: i * 4 - 6 })), ...put(person({ h: 7, m: 'trim' }), { x: 2.4, y: 2.4, z: .4 }),
  box([-4.8, 4.2, -2.6], [5.6, 4.6, 2.4], { k: 'alu', m: 'trim' }), box([-4.8, 6.4, -1.35], [4.4, 1.1, .2], { c: '#FF8A2A', k: 'neon', r: 0 }), ...[-4, 4].map(x => part('sphere', [x, 9.3, .8], [.9, .9, .9], { m: 'light', k: 'light', noShadow: true, lamp: { power: 70, dist: 26 } })),
  ...row(13, 1.5, i => [box([0, 9.1, 6], [1.5, .12, 3.4], { m: i % 2 ? 'trim' : 'accent', k: 'fabric', r: 0, tilt: 24 })]),
  // the smokestack is a tomato can
  ...put([...turned([[0, 0], [1.7, 0], [1.7, .25], [1.6, .35], [1.6, 5.6], [1.7, 5.7], [1.7, 6], [1.4, 6], [1.4, 5.4], [0, 5.4]], { k: 'alu', m: 'trim' }), ...turned([[1.63, .6], [1.64, 5.3]], { m: 'accent', k: 'paper' }), ...page([0, 1.7, 1.68], 2.2, 2.2, { type: 'sign', title: 'Tomato', color: '#FFFFFF', ink: RED })], { x: -5.6, y: 11.2, z: -.6 }) ]
const float = [box([0, .1, 0], [13, 1, 9], { m: 'wood', k: 'wood', r: .1 }), ...row(6, 2.16, () => [box([0, 1.08, 0], [2, .14, 9], { m: 'wood', k: 'wood', r: .03 })]), ...[[-6, -4], [6, -4], [-6, 4], [6, 4]].map(([x, z]) => cyl([x, -.6, z], [1, 3.4, 1], { m: 'stone', k: 'wood' })), box([0, 2, -.8], [9.6, 9.4, .5], { m: 'wood', k: 'wood', r: .12 }), ...[-3.6, 3.6].map(x => box([x, 1.2, -1.3], [.5, 9.6, .5], { m: 'wood', k: 'wood' })), ...page([0, 2.4, -.5], 8.8, 8.6, { type: 'list', title: 'Menu', lines: ['Cheese', 'Pepperoni', 'Mushroom', 'Square'], color: '#1F2421', hand: true, glow: .5 }),
  part('sphere', [5.4, 1.2, 1.8], [1.1, 1.3, 1.1], { m: 'light', k: 'light', noShadow: true, lamp: { power: 34, dist: 16 } }), ...put(pie(1.5, { seed: 7 }), { x: -4, y: 1.3, z: 2.2 }) ]
const names = ['Old Town', 'Station', 'Market', 'North Side', 'Park', 'East End', 'Harbor', 'Mill', 'Beach', 'Airport', 'Campus']
const piers = [box([0, 0, -5], [34, 2, 4], { m: 'stone', k: 'stone', r: .1 }), ...names.flatMap((n, i) => { const x = (i - 5) * 2.8, up = i % 2; return [box([x, 1.2, 1], [1.7, .35, 9], { m: 'wood', k: 'wood', r: .05 }), ...[1, 5].flatMap(z => [-.8, .8].map(o => cyl([x + o, -.4, z], [.35, 2.4, .35], { m: 'wood', k: 'wood' }))), cyl([x, 1.5, up ? -2 : 3.6], [.26, up ? 9 : 4.6, .26], { m: 'dark', k: 'black' }), box([x, up ? 8.8 : 4.5, up ? -1.9 : 3.7], [5.4, 1.8, .24], { m: 'dark', r: .08 }), ...page([x, up ? 8.9 : 4.6, up ? -1.76 : 3.84], 5.2, 1.6, { type: 'sign', title: n, color: RED, ink: '#FFFFFF', glow: .6 }), part('sphere', [x, up ? 10.7 : 6.4, up ? -2 : 3.6], [.7, .7, .7], { m: 'light', k: 'light', noShadow: true })] })]
const lighthouse = [...rock({ h: 2, w: 17, seed: 4 }), ...put(rock({ h: 2, w: 8, seed: 9 }), { x: 6, z: 3 }), ...turned([[0, 1.6], [4.6, 1.6], [4.3, 4], [3.2, 19], [0, 19]], { m: 'trim', k: 'plaster' }), ...[[11, 3.82], [15, 3.54]].flatMap(([y, r]) => turned([[r, 0], [r - .16, 2.2]], { m: 'accent', k: 'plaster' }, [0, y, 0])), cyl([0, 19, 0], [8.4, .5, 8.4], { m: 'dark', k: 'black', r: .1 }), part('ring', [0, 16.7, 0], [8.2, 8.2, 8.2], { tilt: 90, radius: .1, m: 'dark', k: 'black' }), cyl([0, 19.5, 0], [3.6, 3.4, 3.6], { m: 'light', k: 'light', noShadow: true, lamp: { power: 160, dist: 50 } }), part('cone', [0, 22.9, 0], [5.4, 2.6, 5.4], { m: 'accent', k: 'metal' }),
  box([0, 5.2, 4.3], [8, 6.2, .5], { m: 'wood', k: 'wood', r: .12 }), ...page([0, 5.6, 4.58], 7.2, 5.4, { type: 'photo', title: 'The family', glow: .45 }), box([0, 2.6, 5.2], [8, 2.2, .4], { m: 'dark', r: .1 }), ...page([0, 2.7, 5.42], 7.7, 2, { type: 'sign', title: 'Our story', text: 'Three generations', color: '#F6EEDC', ink: '#5B1A20', glow: .5 })]
const tower = (x, w, h, d, c, i) => [box([x, 0, 0], [w, h, d], { c, k: 'plaster', r: 0 }), ...Array.from({ length: Math.floor(h / 3) }, (_, f) => Array.from({ length: Math.floor(w / 1.6) }, (_, k) => (f * 7 + k * 5 + i * 3) % 4 ? [] : [box([x - w / 2 + 1.1 + k * 1.6, 1.4 + f * 3, d / 2], [.8, 1.4, .1], { m: 'light', k: 'light', r: 0, noShadow: true })]).flat()).flat()]
export default {
  id: 'pizza-boat', name: 'The pizza boat', kind: 'Yours', idea: 'A pizza boat on the river at sunset. You order at the lit cabin, and every shop is a pier.',
  real: true, size: 90, path: 'ground', hills: [],
  look: { time: .72, haze: .16, finish: 'satin', ground: 'water', colors: { ground: '#3F6A86', wall: '#F4EDE0', roof: '#5B1A20', accent: RED, wood: '#A8733F', stone: '#77706C', trim: '#FBF6EC', leaf: '#3E7A5A', dark: '#1F2228', light: '#FFCB85', glass: '#4F86B8' } },
  places: {
    home: { x: 5, z: 14, rot: 0, scale: 1, parts: boat, cam: { pos: [-9, 13, 40], look: [0, 9, 0] } },
    order: { x: 1, y: 4.6, z: 13.4, rot: 0, scale: 1, within: 'home', parts: cabin, cam: { pos: [-4, 7, 20], look: [0, 5, 0] } },
    menu: { x: -24, z: 18, rot: 18, scale: 1, parts: float, cam: { pos: [1, 8.4, 17], look: [0, 6, 0] } },
    shops: { x: 20, z: -14, rot: 0, scale: .88, parts: piers, cam: { pos: [0, 13, 26], look: [0, 4.6, 0] } },
    story: { x: -13, z: -14, rot: -12, scale: 1, parts: lighthouse, cam: { pos: [-1, 8.6, 21], look: [0, 7.6, 0] } } },
  scenery: [
    { id: 'skyline', name: 'Skyline', x: 0, z: -40, parts: [box([0, 0, 0], [90, 1.4, 9], { m: 'stone', k: 'stone' }), ...[[-40, 7, 15], [-32, 6, 22], [-25, 7, 17], [-17, 6, 28], [-9, 8, 20], [-1, 6, 34], [7, 7, 24], [15, 6, 30], [23, 8, 19], [31, 6, 26], [39, 8, 16]].flatMap(([x, w, h], i) => tower(x, w, h, 6, ['#4A4257', '#5A4A5E', '#3F3A50', '#66505E'][i % 4], i))] },
    { id: 'buoy', name: 'Buoy', x: 30, z: 26, parts: [...turned([[0, -.4], [1.7, -.4], [1.9, .8], [1.2, 1.4], [.5, 4.4], [0, 4.4]], { m: 'accent', k: 'plastic' }), part('sphere', [0, 4.3, 0], [.9, .9, .9], { m: 'light', k: 'light', noShadow: true })] } ]
}
