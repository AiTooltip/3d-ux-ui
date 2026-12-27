// Downloads the main pictures of a website, so you can see the brand and not only read about it.
//   node blueprint/brand.mjs https://example.com https://example.com/about     (1 to 4 pages)
// They go in blueprint/assets/ as brand-1, brand-2, ... Open them, keep the 2 or 3 that show the brand best, delete the rest.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'assets'), pages = process.argv.slice(2).filter(a => /^https?:/.test(a)).slice(0, 4), MAX = 8;
if (!pages.length) { console.error('Which website? node blueprint/brand.mjs https://example.com'); process.exit(1); }
const get = (u, ms) => fetch(u, { signal: AbortSignal.timeout(ms), headers: { 'user-agent': 'Mozilla/5.0', accept: '*/*' } }), un = s => s.replace(/&amp;/g, '&').replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"');
const lists = await Promise.all(pages.map(async page => {
  try {
    const r = await get(page, 15000), html = await r.text(); if (!r.ok) { console.log(`${page}: ${r.status}`); return []; } const found = [], add = u => { try { const x = new URL(un(u.trim()), r.url); if (/^https?:$/.test(x.protocol) && !/\.(svg|ico|gif)(\?|$)|favicon|sprite|icon|pixel/i.test(x.href)) found.push(x.href); } catch { /* not an address */ } };
    // from a list of sizes take the one closest to 1200 wide
    const best = set => set.split(/,\s+/).map(s => s.trim().split(/\s+/)).filter(s => s[0]).sort((a, b) => Math.abs((parseInt(a[1]) || 1200) - 1200) - Math.abs((parseInt(b[1]) || 1200) - 1200))[0]?.[0];
    for (const [tag] of html.matchAll(/<(?:img|source|link|meta|video)\b[^>]*>/gi)) { const at = n => tag.match(new RegExp(`\\s${n}=["']([^"']+)["']`, 'i'))?.[1], set = at('srcset') || at('imagesrcset') || at('data-srcset'); if (/^<meta/i.test(tag)) { if (/og:image["']/i.test(tag)) add(at('content') || ''); } else if (/^<link/i.test(tag)) { if (/as=["']image/i.test(tag)) add(set ? best(un(set)) : at('href') || ''); } else if (/^<video/i.test(tag)) { if (at('poster')) add(at('poster')); } else if (set) add(best(un(set)) || ''); else if (at('src') && !at('src').startsWith('data:')) add(at('src')); }
    for (const m of html.matchAll(/url\((["']?|&quot;)([^)"']+\.(?:jpe?g|png|webp|avif)[^)"']*?)\1\)/gi)) add(m[2]); return found;
  } catch (e) { console.log(`${page}: couldn't read it (${e.cause?.code || e.name})`); return []; }
}));
const urls = [], seen = new Set(); for (let i = 0; i < 40; i++) for (const l of lists) { const u = l[i], k = u?.split('?')[0]; if (u && !seen.has(k)) { seen.add(k); urls.push(u); } }
const got = (await Promise.all(urls.slice(0, 24).map(async u => { try { const r = await get(u, 12000), type = r.headers.get('content-type') || '', b = Buffer.from(await r.arrayBuffer()), ext = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/avif': 'avif' }[type.split(';')[0]]; return r.ok && ext && b.length > 15000 && b.length < 9e6 ? { u, b, ext } : null; } catch { return null; } }))).filter(Boolean).slice(0, MAX);
fs.mkdirSync(OUT, { recursive: true }); got.forEach((g, i) => { g.name = `brand-${i + 1}.${g.ext}`; fs.writeFileSync(path.join(OUT, g.name), g.b); });
console.log(got.length ? got.map(g => `blueprint/assets/${g.name}  ${Math.round(g.b.length / 1024)} KB`).join('\n') + '\nNow open them and look: empty space, colors, light, materials, type.' : 'No pictures found. Take screenshots with a browser, or ask the user for one, and save them in blueprint/assets/.');
