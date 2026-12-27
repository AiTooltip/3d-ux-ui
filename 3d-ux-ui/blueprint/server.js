// Blueprint server. No packages. Serves the 3D model, saves blueprint.json,
// and passes messages from the model to Claude Code.
//   node server.js            start (http://localhost:5210)
//   node server.js 5211 ChatGPT   another port, and the name on the buttons ("Send to ChatGPT")
//   curl -s localhost:5210/api/wait            waits until the person presses a button in the model
//   curl -s 'localhost:5210/api/wait?s=50'     the same, but gives up after 50 seconds with { type: "nothing yet" }
//   curl -s 'localhost:5210/api/look?world=ID' saves one picture with every view of a world, and prints the checks
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const DIR = __dirname, FILE = path.join(DIR, 'blueprint.json'), ARGS = process.argv.slice(2), PORT = +ARGS.find(a => /^\d+$/.test(a)) || +process.env.PORT || 5210, WHO = (ARGS.find(a => /^[A-Za-z][\w ]{1,20}$/.test(a)) || 'Claude');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.txt': 'text/plain', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const HOSTS = [`localhost:${PORT}`, `127.0.0.1:${PORT}`];
const EMPTY = { status: 'draft', site: { name: '', url: '', goal: '', main: '', pages: [] }, visitors: [], stops: [], env: '', environments: [], notes: [] };
if (!fs.existsSync(FILE)) fs.writeFileSync(FILE, JSON.stringify(EMPTY, null, 1));
const queue = []; let waiting = [], looks = [], lookId = 0, heardAt = 0; const listening = () => waiting.length > 0 || Date.now() - heardAt < 15000;
const rev = () => crypto.createHash('sha1').update(fs.readFileSync(FILE)).digest('hex').slice(0, 12);
const json = (res, code, o) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(o)); };
const body = req => new Promise((ok, no) => { let s = ''; req.on('data', d => { s += d; if (s.length > 12e6) { no(new Error('too big')); req.destroy(); } }); req.on('end', () => { try { ok(JSON.parse(s)); } catch (e) { no(e); } }); });
const save = data => { const t = FILE + '.tmp'; fs.writeFileSync(t, JSON.stringify(data, null, 1)); fs.renameSync(t, FILE); };
const deliver = () => { while (queue.length && waiting.length) { const r = waiting.shift(); r.end(JSON.stringify(queue.shift(), null, 1) + '\n'); } };

http.createServer(async (req, res) => {
  // Only this computer, and only this page: other websites can't write here or talk to Claude.
  if (!HOSTS.includes(req.headers.host)) return json(res, 403, { error: 'host' });
  const o = req.headers.origin; if (o && !HOSTS.includes(o.replace(/^http:\/\//, ''))) return json(res, 403, { error: 'origin' });
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname === '/api/state') { const l = looks.find(l => !l.taken || Date.now() - l.taken > 20000); if (l && url.searchParams.has('page')) l.taken = Date.now(); return json(res, 200, { rev: rev(), listening: listening(), look: l && url.searchParams.has('page') ? { id: l.id, world: l.world } : null }); }
    if (url.pathname === '/api/blueprint' && req.method === 'GET') return json(res, 200, { rev: rev(), data: JSON.parse(fs.readFileSync(FILE, 'utf8')) });
    if (url.pathname === '/api/blueprint' && req.method === 'PUT') {
      const b = await body(req);
      if (b.rev !== rev()) return json(res, 409, { error: 'changed', rev: rev() });
      if (!Array.isArray(b.data?.environments) || !Array.isArray(b.data?.stops)) return json(res, 400, { error: 'shape' });
      save(b.data); return json(res, 200, { rev: rev() });
    }
    if (url.pathname === '/api/send' && req.method === 'POST') {
      const m = await body(req); m.at = new Date().toISOString();
      fs.mkdirSync(path.join(DIR, 'versions'), { recursive: true });
      fs.copyFileSync(FILE, path.join(DIR, 'versions', `${m.at.replace(/[:.]/g, '-')}-${m.type === 'approve' ? 'approved' : 'notes'}.json`));
      const heard = listening(); queue.push(m); deliver(); return json(res, 200, { heard });
    }
    if (url.pathname === '/api/look' && req.method === 'GET') {        // the open page takes the pictures, so no browser tool is needed
      const world = url.searchParams.get('world'), all = JSON.parse(fs.readFileSync(FILE, 'utf8')).environments.map(e => e.id); if (!all.includes(world)) return json(res, 404, { error: `No world "${world}". There are: ${all.join(', ') || 'none yet'}` });
      const l = { id: ++lookId, world, res }; looks.push(l); const end = () => { looks = looks.filter(x => x !== l); clearTimeout(l.t); }; l.end = end; req.on('close', end);
      l.t = setTimeout(() => { end(); json(res, 504, { error: `Open http://localhost:${PORT} in a browser and keep it open, then try again.` }); }, 60000); return;
    }
    if (url.pathname === '/api/look' && req.method === 'POST') {
      const b = await body(req), l = looks.find(l => l.id === b.id); if (!l) return json(res, 200, {}); l.end(); if (b.error) { json(l.res, 500, { error: b.error }); return json(res, 200, {}); }
      const dir = path.join(DIR, 'looks'); fs.mkdirSync(dir, { recursive: true }); const f = path.join(dir, l.world.replace(/[^\w-]/g, '_') + '.jpg'); fs.writeFileSync(f, Buffer.from(String(b.image).split(',')[1] || '', 'base64'));
      l.res.writeHead(200, { 'content-type': 'application/json' }); l.res.end(JSON.stringify({ picture: f, ...b.report }, null, 1) + '\n'); return json(res, 200, {});
    }
    if (url.pathname === '/api/wait') {
      res.writeHead(200, { 'content-type': 'application/json' }); res.flushHeaders();
      const s = Math.min(600, +url.searchParams.get('s') || 0), t = s && setTimeout(() => { if (!waiting.includes(res)) return; waiting = waiting.filter(r => r !== res); heardAt = Date.now(); res.end('{ "type": "nothing yet" }\n'); }, s * 1000);
      waiting.push(res); res.on('close', () => { clearTimeout(t); waiting = waiting.filter(r => r !== res); });
      return deliver();
    }
    const f = path.normalize(path.join(DIR, url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname)));
    if (!f.startsWith(DIR + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return json(res, 404, { error: 'not found' });
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-cache' });
    if (WHO !== 'Claude' && /[/\\](index\.html|editor\.js)$/.test(f)) return res.end(fs.readFileSync(f, 'utf8').replace(/\bClaude( Code)?\b/g, WHO));
    fs.createReadStream(f).pipe(res);
  } catch (e) { json(res, 500, { error: String(e.message || e) }); }
}).on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is taken by something else. Start it on another one: node blueprint/server.js ${PORT + 1}${WHO === 'Claude' ? '' : ' ' + WHO}` : e.message); process.exit(1); })
  .listen(PORT, '127.0.0.1', () => console.log(`Blueprint: http://localhost:${PORT}`));
