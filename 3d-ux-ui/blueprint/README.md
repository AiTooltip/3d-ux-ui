# 3D design space

A page where a person picks, changes and approves the 3D world of their website, before the website is built. The page is the same for every website. Only `blueprint.json` changes, and only through `add.mjs` or the page itself.

## The steps

1. Start it in the background: `node blueprint/server.js`, then open http://localhost:5210 (another port: `node blueprint/server.js 5211`). Open it early: worlds show up as they are added.
2. Write `site.mjs` and add it: `node blueprint/add.mjs site.mjs`
3. Write each world in its own file and add it: `node blueprint/add.mjs worlds/NAME.mjs`. It lists mistakes and adds nothing until they're fixed.
4. Look at it: `curl -s 'localhost:5210/api/look?world=ID'`. The open page takes one picture with every view (`blueprint/looks/ID.jpg`) and prints problems. Open that picture and really look.
5. Fix and add again with `--replace`. Everything the person moved stays where they put it, and so do the scroll settings they chose. If they ask you to change the scroll itself, add `--scroll` too, or their old settings stay.
6. Listen: run `curl -s localhost:5210/api/wait` in the background. It ends when the person presses a button, and prints the message. **Start it again after every message.**

Messages (`type`):
- `world`: they described a new world. Make it as a new file with a new `id` and `kind: "Yours"`, for the same stops. Leave the others alone. Add it with `--done NOTE_ID "One sentence about it"`. If they ask for several, make several and put `--done` on the last one.
- `notes`: read `blueprint.json` for the current state, change only what they asked for in the world's file, add it with `--replace --done NOTE_ID "What changed"`.
- `approve`: the chosen world is `env` in `blueprint.json`, and a copy is in `blueprint/versions/`. The skill says what to do next.

## site.mjs

```js
export default {
  site: {
    name: 'example.com', url: 'https://example.com', goal: 'Book a table', main: 'book',   // main: the stop with the main action
    pages: ['/', '/menu', '/book'],                                                        // every page; each one must be in a stop
    planned: 3,                                                                            // how many worlds are coming
    example: 'A rooftop at sunset. The booking desk is a small bar with lights.',          // an idea that fits this business, shown in the "describe another world" box
    brand: {
      accent: '#D43D2A', dark: '#1D1B1A', ink: '#1D1B1A',                                   // from the site
      font: 'Archivo', weight: 800,                                                          // a Google font close to their headline font, and how heavy they set it (300 to 800)
      energy: 'lively',                                                                      // quiet, balanced or lively
      feel: 'How it looks and feels, and what it would never do.',
      images: ['assets/brand-1.jpg', 'assets/brand-2.jpg', 'assets/brand-3.jpg']             // the real site or its photos. Every check puts the world next to them
    }
  },
  visitors: [{ id: 'regular', name: 'Regular', wants: 'Book fast', color: '#FF8A5C', route: ['home', 'book'] }],  // all start at the same stop
  stops: [{ id: 'home', name: 'Start', pages: ['/'], question: 'What is this?', headline: 'Real headline from the site', shows: ['Real content'], action: { label: 'Real button', href: '/book' } }]
}
```

## worlds/NAME.mjs

```js
import { put, row, part, page, sign, room, table, chair, pendant } from '../blueprint/props.mjs'
export default {
  id: 'dining-room', name: 'The dining room', kind: 'The place', idea: 'One sentence: why this world fits this business.',
  real: true, size: 60, path: 'ground',                       // size: ground width, 50 to 90. path: 'spiral' to climb around the center
  look: { time: .4, haze: .1, finish: 'matte', ground: 'planks', colors: { ground: '#A87C57', wall: '#EFE6D8', roof: '#4A3A32', accent: '#D43D2A', wood: '#A97B50', stone: '#9A948A', trim: '#F4F0E8', leaf: '#4E7A5B', dark: '#23211F', light: '#FFD9A0', glass: '#DCEBF7' } },
  scroll: { length: 1, pause: .65, smooth: .35, snap: 'settle', ease: 'soft' },   // how it scrolls, see below
  trips: { 'home>book': { via: [12, 8, 20] } },               // optional: bend the camera's way between two stops
  hills: [],                                                  // outdoors: { id, name, x, z, h, r }
  places: { home: { x: 0, z: 14, rot: 0, scale: 1, cam: { pos: [0, 9, 26], look: [0, 6, 0] }, parts: [ ...sign('Example', { y: 12 }) ] } },   // one for every stop
  scenery: [{ id: 'room', name: 'Room', x: 0, z: 0, parts: room({ w: 60, d: 50 }) }]
}
```

- **Directions:** x right, y up, z toward the viewer. `rot` in degrees, 0 faces the viewer, 90 faces right. The first view comes from the front.
- **Scale:** a room is 50 to 70 units wide, so 1 unit is about 10 cm: table 7.5 high, chair 9, person 17, door 20. For streets and landscapes make 1 unit about half a meter: door 4.5, person 3.5, house 14 to 20, tree 12 to 18. Keep one scale in a world, unless the idea is to play with size.
- **Stops** are 10 to 25 apart. A trip takes its length / 8 in seconds, and about 4 is the most people will sit through.
- **`cam`** is relative to the place and turns with it: `pos` is the visitor's eye, `look` is what they look at. Fill about two thirds of the picture with the object. For a quiet brand a third is enough: put it to one side and leave the rest empty. A 10-unit object needs a distance of about 16.
- **`within: 'otherStop'`** on a place says it's built into that one on purpose, like a counter in a shop. Otherwise overlapping stops are a problem.
- **`time`:** 0 dawn, .4 day, .72 dusk, 1 night. Lamps and glowing signs get stronger in the evening. Indoors, keep `haze` under .1.
- **`light`:** `soft` is a photo studio: soft shadows, and the brand's colors stay exactly as they are. Leave it out for clear sun.
- **`colors.sky`:** the background color. Without it the background is a sky that follows `time`, which is blue by day and purple at dusk.
- **`ground: 'plain'`** with the same color as `colors.sky` is a seamless studio floor that fades out: no edges, no texture. Things near the edge fade too, so keep them within a third of `size` from the center.
- **`scroll`:** how the website moves. The page in step 4 (Scroll) uses the same code as the finished site, so what people feel there is what gets built. `length`: how far they scroll to the next stop, in screens (.4 to 4). `pause`: how long they stay at a stop (.1 to 3). `smooth`: 0 sticks to the scroll, 1 glides far behind it. `snap`: `settle` moves on to the nearest stop when they stop scrolling, `free` doesn't. `ease`: `soft`, `steady`, `landing` (quick start, soft landing) or `dramatic` (slow, fast, slow). One stop can have its own `length`, `pause` and `ease`: `places: { book: { scroll: { pause: 1.2 } } }`. `length` there is the way *to* that stop.
- **`trips`:** `via` is a point in the world (not relative to a place) that the camera flies through, halfway between two stops: around an object, over a wall, or through a ring or a door. Use it for one or two moments, not everywhere. Keep it clear of walls and objects.
- **The order** of the website is the first visitor's first stop, then the stops in the order of `site.mjs`, or `site.order: ['home', 'book']`. The person can change it in the Scroll step.
- **`ground`:** `plain`, `planks`, `tiles`, `paving`, `grass`, `sand`, `asphalt`, `snow`, `stone`, `rug`, `water`. It takes the `ground` color.
- `room()` makes walls and a ceiling you can see through from outside. Making your own? Use a `sheet` with `oneSide: true` that faces into the room.

- **What usually goes wrong:** an object of one stop standing in the view of another, signs behind lamps or cables, things sunk into the ground, and views that show the end of a wall. The picture shows all of these. The list of problems doesn't catch every one.

Two finished worlds, for two opposite brands. **Open both pictures first**, then read the one that is closer to your brand's energy. They show how finished a world has to be, not what goes in it: if your world has the same main objects as an example (a boat, a lighthouse, a lamp on a plinth, a big arc), start over with an idea from this business.

- `examples/pizza-boat.jpg` and `.mjs`: a loud pizzeria. Full, colorful, signs everywhere.
- `examples/quiet-lamp.jpg` and `.mjs`: a quiet product brand. Three materials, one color family, words without boards, a lot of empty space.

### Ready-made objects (`props.mjs`)

Rooms: `room` `window_` `door` · Furniture: `table` `roundTable` `chair` `stool` `bench` `counter` `shelf` `rug` · Light and signs: `pendant` `streetLamp` `stringLights(a, b, n, sag)` `sign(title, {...})` `standSign(page)` `screen(page)` · Small: `mug` `plate` `bottle` `book` `crate` `barrel` `box_` · Outdoors: `pot` `tree` `pine` `bush` `rock` `fence` `stairs` `shopfront` · `person`
Helpers: `put(parts, { x, y, z, turn, scale })`, `row(n, step, f)`, `around(n, radius, f)`, `part(shape, at, size, options)`, `turned(points, options, at)`, `pipe(points, radius, options)`, `page(at, w, h, page, options)`.
The options and defaults are at the top of each function. They cover the background. **Make the object of each stop yourself**, from parts, so it belongs to this business.

### A part

`{ s, at: [x, bottom, z], size: [w, h, d], m }`, optional `turn`, `tilt`, `lean` in degrees.
- `s`: `box`, `cyl`, `cone`, `pyramid`, `sphere`, `rock`, `ring`, `roof`, `arch`, `lathe` (`points` `[radius, height]`; `arc: [start, sweep]` in degrees cuts a wedge, like a slice of cake), `tube` (`points`, `radius`; `flat: 3` makes it a ribbon 3 wide, `twist` in degrees turns it along the way), `grid` (`cols`, `rows`), `curtain`, `plant` (`leaves`, `leaf`), `sheet` (flat page)
- `m`: a color name from the world, so the person can change it. `c`: a fixed color instead.
- `k`: the material: `plain` (smooth and matte, no texture), `wood`, `plaster`, `bricks`, `fabric`, `linen`, `leather`, `rug`, `cork`, `paper`, `ceramic`, `metal`, `brass`, `alu`, `black`, `glass`, `stone`, `grass`, `tiles`, `water`, `neon` (glows), `light` (glows), `soil`
- `r`: how round the edges are. `lamp: { power, dist }`: gives light. `noShadow: true`.
- `page` on a `sheet`: real words on it. `type`: `lettering` (`title`, `text`, `ink`, `align`, `spacing`: words only, no board. They fade in when the visitor arrives at that stop; `always: true` keeps them on. `\n` starts a new line), `sign` (`title`, `text`, `color`, `ink`, `glow`, `hand`), `list` (`title`, `lines`, `color`, `hand`: menus, boards), `poster`, `photo` (`image`; `clear: true` for a logo or cut-out with a transparent background), `web` (`title`, `text`, `buttons`, `nav`, `cards`), `phone`, `note`, `card`, `sticky`, `letter`, `journey`, `code`, `review`, `view`, `spine`, `palette`. `glow` for things that shine.

Pictures go in `blueprint/assets/` and are used as `image: 'assets/name.jpg'`.
