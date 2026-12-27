// Starts the real website from the approved world. Run it in the project folder: node <this folder>/make.mjs
// It makes ./site with the world, the camera, the menu, the phone version and the page without 3D already working.
// The text in site/index.html is only a start: it gets the full, real content after this.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const KIT = path.dirname(fileURLToPath(import.meta.url)), BP = path.resolve('blueprint'), OUT = path.resolve('site'), stop = m => { console.error(m); process.exit(1); };
const file = path.join(BP, 'blueprint.json'); if (!fs.existsSync(file)) stop('No blueprint/blueprint.json here. Run this in the folder that holds the blueprint folder.');
const D = JSON.parse(fs.readFileSync(file, 'utf8')), env = D.environments.find(e => e.id === D.env);
if (D.status !== 'approved') stop('This design isn\'t approved yet. The person has to press "Approve this design" first.'); if (!env) stop('No world is chosen.');
const data = { site: D.site, visitors: D.visitors, stops: D.stops.filter(s => env.places[s.id]), world: env };
if (fs.existsSync(OUT)) {                       // the design changed after the site was started: bring only the world over
  if (!process.argv.includes('--world')) stop('There is a site folder already. To bring over a design that was approved again, add --world. It only replaces site/blueprint.json and the pictures.');
  fs.writeFileSync(path.join(OUT, 'blueprint.json'), JSON.stringify(data)); copy(path.join(BP, 'assets'), path.join(OUT, 'assets')); console.log(`site now uses the approved world "${env.name}". Scroll lengths, pauses and camera ways came over too. Check that every stop still has its <section>, in this order: ${line().join(', ')}`); process.exit(0);
}
function line() { const have = data.stops.map(s => s.id), set = (D.site.order || []).filter(id => have.includes(id)), all = [...set, ...have.filter(id => !set.includes(id))], one = D.visitors[0]?.route?.[0]; return all.includes(one) ? [one, ...all.filter(id => id !== one)] : all; }   // the same order as orderOf in journey.js
function copy(a, b) { if (!fs.existsSync(a)) return; fs.mkdirSync(b, { recursive: true }); for (const f of fs.readdirSync(a, { withFileTypes: true })) { if (f.name.startsWith('.')) continue; f.isDirectory() ? copy(path.join(a, f.name), path.join(b, f.name)) : fs.copyFileSync(path.join(a, f.name), path.join(b, f.name)); } }
fs.mkdirSync(OUT); copy(path.join(BP, 'vendor'), path.join(OUT, 'vendor')); copy(path.join(BP, 'assets'), path.join(OUT, 'assets')); fs.copyFileSync(path.join(BP, 'real.js'), path.join(OUT, 'real.js')); const mine = path.join(BP, 'journey.js'); fs.copyFileSync(fs.existsSync(mine) ? mine : path.join(KIT, '../blueprint/journey.js'), path.join(OUT, 'journey.js'));
for (const f of ['world.js', 'main.js', 'extras.js', 'check.js', 'server.js', 'phone.html']) fs.copyFileSync(path.join(KIT, f), path.join(OUT, f));
fs.mkdirSync(path.join(OUT, 'vendor/addons/loaders'), { recursive: true }); fs.copyFileSync(path.join(KIT, 'loaders/GLTFLoader.js'), path.join(OUT, 'vendor/addons/loaders/GLTFLoader.js')); fs.copyFileSync(path.join(KIT, 'loaders/SkeletonUtils.js'), path.join(OUT, 'vendor/addons/utils/SkeletonUtils.js'));
copy(path.resolve('models'), path.join(OUT, 'models')); fs.writeFileSync(path.join(OUT, 'package.json'), '{ "type": "module", "private": true }\n'); fs.writeFileSync(path.join(OUT, 'blueprint.json'), JSON.stringify(data));

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), b = D.site.brand || {}, hex = (c, d) => /^#[0-9a-f]{6}$/i.test(c || '') ? c : d;
const light = c => { const [r, g, l] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * l; };
const accent = hex(b.accent, '#8B7CFF'), dark = hex(b.dark, '#12162A'), ink = hex(b.ink, '#14182B'), on = light(accent) > .18 ? '#14110F' : '#FFFFFF', font = /^[\w ]+$/.test(b.font || '') ? b.font : '';
let css = fs.readFileSync(path.join(KIT, 'style.css'), 'utf8').replace(/--accent:[^;]+/, `--accent:${accent}`).replace(/--on-accent:[^;]+/, `--on-accent:${on}`).replace(/--dark:[^;]+/, `--dark:${light(dark) < .2 ? dark : '#14161C'}`).replace(/--ink:[^;]+/, `--ink:${light(ink) < .2 ? ink : '#14161C'}`); if (font) css = css.replace(/--head:[^;]+/, `--head:"${font}",system-ui,sans-serif`); css = css.replace(/--weight:[^;]+/, `--weight:${Math.min(900, Math.max(200, +b.weight || 800))}`); if (b.energy === 'quiet') css += quiet(hex(env.look?.colors?.sky, '#F2F0EC')); fs.writeFileSync(path.join(OUT, 'style.css'), css);
// a quiet brand gets light bars, lighter type and no heavy boxes. A function, so it can be used above.
function quiet(sky) { const bright = light(sky) > .35, text = bright ? 'var(--ink)' : '#fff', glass = bright ? `color-mix(in srgb,${sky} 45%,#fff)` : `color-mix(in srgb,${sky} 82%,#fff)`; return `
/* ---------- a quiet brand ---------- */
:root{--card:${glass}${bright ? `;--soft:color-mix(in srgb,var(--ink) 72%,${sky})` : ';--ink:#fff;--soft:#D5D5D8;--line:#ffffff2e;--tint:#ffffff1a'}}
header{background:none;color:${text}}.btn{border-radius:99px;font-weight:500;padding:9px 22px}
.panel{border-radius:10px;padding:28px}.panel .hint{font-weight:400;color:var(--soft)}.panel ul{list-style:none;padding:0}.links a{font-weight:500}
html:not(.is3d){background:${sky}}html:not(.is3d) header{background:${sky}}
.is3d .panel{box-shadow:0 14px 40px #0000001f}
.tag{background:var(--card);color:${text};font-weight:500;border-radius:99px;padding:6px 14px}.tag:after{display:none}.tag:hover,.tag.on,.tag.tip{color:#14161C}
.is3d #route{background:var(--card);color:${text};border-radius:99px}#route a,#route a:hover{color:${text}}#route a,.step{border-radius:99px}#route a[aria-current]{background:${bright ? 'var(--ink)' : '#fff'};color:${bright ? '#fff' : '#14161C'};font-weight:500}.step{color:${text}}
@media (max-width:800px){.panel{padding:18px}#route a[aria-current]{background:none;color:${text}}}
`; }
const clean = p => String(p).replace(/^https?:\/\/[^/]+/, '').replace(/[?#].*$/, '').replace(/\/$/, '') || '/', real = h => { try { return new URL(h, D.site.url).href; } catch { return h; } };
const link = (h, me) => { const there = data.stops.find(s => s.id !== me && (s.pages || []).some(p => clean(p) === clean(h))), out = /^https?:/.test(h) && new URL(h).host !== new URL(D.site.url).host; return there && !out ? '#' + there.id : real(h || '/'); };
const main = data.stops.find(s => s.id === D.site.main) || data.stops[0], route = D.visitors[0]?.route || [], sorted = [...(D.site.order || []).map(id => data.stops.find(s => s.id === id)).filter(Boolean), ...data.stops.filter(s => !(D.site.order || []).includes(s.id))], first = sorted.find(s => s.id === route[0]) || sorted[0], order = [first, ...sorted.filter(s => s !== first)];
const section = (s, i) => `<section class="stop" id="${esc(s.id)}" data-side="${i === 0 ? 'low' : i % 2 ? 'left' : 'right'}" aria-label="${esc(s.name)}">
<img class="shot" src="stops/${esc(s.id)}.jpg" alt="" loading="lazy" width="1280" height="800">
<div class="panel"><h${i ? 2 : 1}>${esc(s.headline || s.name)}</h${i ? 2 : 1}>
<!-- TODO: the full, real content of ${esc((s.pages || []).join(', ') || 'this stop')}. It answers: ${esc(s.question)} -->
${s.shows?.length ? `<ul>${s.shows.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
${s.action?.label ? `<a class="btn" href="${esc(link(s.action.href || '/', s.id))}">${esc(s.action.label)}</a>` : ''}${i ? '' : '\n<p class="hint">Scroll to move through it, or pick an object.</p>'}
${i === order.length - 1 ? `<footer><a href="${esc(D.site.url)}">${esc(D.site.name)}</a><a href="?simple">View without 3D</a></footer>` : ''}</div>
</section>`;
fs.writeFileSync(path.join(OUT, 'index.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(first.headline || D.site.name)} | ${esc(D.site.name)}</title>
<meta name="description" content="${esc((first.shows || []).join('. '))}">
<meta name="theme-color" content="${dark}">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${font && font !== 'Archivo' ? ['', `:wght@${b.weight || 800}`].map(q => `<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${font.replace(/ /g, '+')}${q}&display=swap">\n`).join('') : ''}<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,500..800&family=Instrument+Sans:wght@400..600&family=JetBrains+Mono:wght@500;600&family=Caveat:wght@600;700&display=swap">
<link rel="stylesheet" href="style.css">
<script type="importmap">{"imports":{"three":"./vendor/three.module.js"}}</script>
<script>if(!/[?&]simple/.test(location.search)){try{var c=document.createElement('canvas').getContext('webgl2');if(c){document.documentElement.classList.add('is3d');(c.getExtension('WEBGL_lose_context')||{loseContext:function(){}}).loseContext()}}catch(e){}}</script>
</head><body>
<a class="skip" href="#${esc(main.id)}">Skip to: ${esc(main.name)}</a>
<div id="stage" aria-hidden="true"><svg id="leads"></svg></div>
<header><a class="logo" href="#${esc(first.id)}">${esc(D.site.name)}</a><a class="btn main" href="#${esc(main.id)}">${esc(main.action?.label || main.name)}</a></header>
<main>
${order.map(section).join('\n')}
</main>
<div id="tags"></div>
<nav id="route" aria-label="Places"><button type="button" class="step" data-go="-1" aria-label="Previous place">‹</button><ol></ol><button type="button" class="step" data-go="1" aria-label="Next place">›</button></nav>
<script type="module">if(document.documentElement.classList.contains('is3d'))import('./main.js').catch(e=>{console.error(e);document.documentElement.classList.remove('is3d')})</script>
</body></html>
`);
console.log(`Made ./site from "${env.name}", with ${order.length} stops: ${order.map(s => s.id).join(', ')}.\nStart it: node site/server.js (http://localhost:5220). Then fill in the TODOs in site/index.html with the real content.`);
