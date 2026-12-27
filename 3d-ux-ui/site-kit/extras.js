// The things that move or react, and your own 3D models. main.js calls this file. Change it freely.

// Pieces that need to move on their own. "in" is a stop's or scenery's id, "pick" chooses its parts, "pivot" is the hinge.
//   { name: 'lid', in: 'menu', pick: p => p.tilt === -12, pivot: [0, 7, -2] }
export const moving = [];

// Models from the models folder. "height" is how tall it becomes, in the world's units.
//   { in: 'home', file: 'models/ring.glb', at: [0, 4, 0], height: 6, turn: 20, hides: p => p.s === 'ring' }
export const models = [];

// Called while the page is awake. near(id) goes from 0 (far away) to 1 (standing there).
// Move things here and return true while something is still moving, so the page keeps drawing.
//   const v = (1 - near('menu')) * -.6, o = movers.lid; o.rotation.x += (v - o.rotation.x) * Math.min(1, dt * 8); return Math.abs(v - o.rotation.x) > .002;
export function frame({ movers, items, near, hover, dt, calm }) { return false; }
