// Runs the website on this computer: node site/server.js, then open http://localhost:5220 (another port: node site/server.js 5221)
// On a phone on the same Wi-Fi: HOST=0.0.0.0 node site/server.js, then http://<this computer's address>:5220
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url)), port = +process.argv[2] || +process.env.PORT || 5220, host = process.env.HOST || '127.0.0.1', LOCAL = [`localhost:${port}`, `127.0.0.1:${port}`];
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.txt': 'text/plain', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.glb': 'model/gltf-binary', '.woff2': 'font/woff2' };
const json = (res, code, o) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(o, null, 1) + '\n'); }, picture = (f, s) => fs.writeFileSync(f, Buffer.from(String(s).split(',')[1] || '', 'base64'));
let jobs = [], count = 0;
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x'), mine = LOCAL.includes(req.headers.host) && (!req.headers.origin || LOCAL.includes(req.headers.origin.replace(/^http:\/\//, '')));
  if (url.pathname.startsWith('/api/')) {       // pictures for Claude, only from this computer
    if (!mine) return json(res, 403, { error: 'host' });
    if (url.pathname === '/api/job') { const j = jobs.find(j => !j.taken && j.phone === +url.searchParams.get('phone')); if (j) j.taken = true; return json(res, 200, j ? { id: j.id } : {}); }
    if (url.pathname === '/api/look' && req.method === 'GET') { const phone = +url.searchParams.get('phone') || 0, j = { id: ++count, phone, res }; jobs.push(j); const end = () => { jobs = jobs.filter(x => x !== j); clearTimeout(j.t); }; j.end = end; req.on('close', end); j.t = setTimeout(() => { end(); json(res, 504, { error: `Open http://localhost:${port}/${phone ? 'phone.html' : ''} in a browser and keep it in front, then try again.` }); }, 90000); return; }
    if (url.pathname === '/api/look') { let s = ''; req.on('data', d => { s += d; if (s.length > 6e7) req.destroy(); }); return req.on('end', () => { try { const b = JSON.parse(s), j = jobs.find(j => j.id === b.id); json(res, 200, {}); if (!j) return; j.end(); if (b.error) return json(j.res, 500, { error: b.error });
      const dir = path.join(root, 'looks'), f = path.join(dir, b.phone ? 'phone.jpg' : 'computer.jpg'); fs.mkdirSync(dir, { recursive: true }); picture(f, b.image); if (b.plain && Object.keys(b.plain).length) { fs.mkdirSync(path.join(root, 'stops'), { recursive: true }); for (const [id, p] of Object.entries(b.plain)) picture(path.join(root, 'stops', id.replace(/[^\w-]/g, '_') + '.jpg'), p); } json(j.res, 200, { picture: f, ...b.report }); } catch (e) { if (!res.headersSent) json(res, 400, { error: String(e.message) }); } }); }
    return json(res, 404, { error: 'not found' });
  }
  let f; try { f = path.join(root, decodeURIComponent(url.pathname)); } catch { res.writeHead(400); return res.end(); }
  if (f.endsWith(path.sep)) f += 'index.html'; if (!f.startsWith(root + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end('Not found'); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-cache' }); fs.createReadStream(f).pipe(res);
}).on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${port} is taken by something else. Start it on another one: node site/server.js ${port + 1}` : e.message); process.exit(1); })
  .listen(port, host, () => console.log(`The website is open at http://localhost:${port}`));
