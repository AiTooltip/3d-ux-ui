// Takes a picture of every stop as visitors see it, and lists problems. Only runs on this computer:
//   curl -s localhost:5220/api/look            as a computer (keep http://localhost:5220 open)
//   curl -s 'localhost:5220/api/look?phone=1'  as a phone (keep http://localhost:5220/phone.html open)
// Delete this file and phone.html before you put the site online, or leave them: they do nothing there.
export function start(o) {
  const phone = o.small(), nap = ms => new Promise(r => setTimeout(r, ms)), frame = () => new Promise(r => { let d = 0; const k = () => { if (!d++) r(); }; requestAnimationFrame(k); setTimeout(k, 60); });
  let working = false; setInterval(async () => { if (working) return; try { const j = await (await fetch(`/api/job?phone=${phone ? 1 : 0}`)).json(); if (j.id) { working = true; await run(j.id).finally(() => working = false); } } catch { } }, 1500);
  async function speed() {                      // scroll through the first trips like a visitor and count the pictures
    if (document.visibilityState !== 'visible') return null; o.go(0, { now: true }); await nap(500); const from = 0, to = Math.min(document.documentElement.scrollHeight - innerHeight, innerHeight * 5), t0 = performance.now(); let n = 0, worst = 0, p = t0;
    await new Promise(ok => { const step = t => { const k = (performance.now() - t0) / 5000; scrollTo({ top: from + (to - from) * Math.min(1, k), behavior: 'instant' }); if (n++) worst = Math.max(worst, t - p); p = t; k < 1 ? requestAnimationFrame(step) : ok(); }; requestAnimationFrame(step); }); return { fps: Math.round(n / ((performance.now() - t0) / 1000)), slowestFrameMs: Math.round(worst) };
  }
  async function run(id) {
    const problems = [], out = { id, phone }; let sheet;
    try {
      await document.fonts.ready; const scroll = await speed(); const { W, H } = o.size(), w = phone ? 390 : 800, h = Math.round(w * innerHeight / W), cols = phone ? 4 : 2, rows = Math.ceil(o.ids.length / cols), c = document.createElement('canvas'), x = c.getContext('2d'), k = w / W; c.width = cols * w; c.height = rows * (h + 34); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); const plain = {};
      for (const [i, id] of o.ids.entries()) {
        o.go(i, { now: true }); await nap(250); o.hold(true); const P = o.stand(i), p = o.panels[i], n = o.name(id);
        if (!phone) { o.paint(o.wide(i)); const s = document.createElement('canvas'); s.width = 1280; s.height = 800; const r = Math.min(o.cv.width / 1.6, o.cv.height), rw = r * 1.6; s.getContext('2d').drawImage(o.cv, (o.cv.width - rw) / 2, (o.cv.height - r) / 2, rw, r, 0, 0, 1280, 800); plain[id] = s.toDataURL('image/jpeg', .84); }
        o.paint(P); o.attach(); const X = i % cols * w, Y = Math.floor(i / cols) * (h + 34) + 34; x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.drawImage(o.cv, X, Y, w, H * k);
        const b = p.getBoundingClientRect(), box = (r, fill) => { x.fillStyle = fill; x.beginPath(); x.roundRect(X + r.left * k, Y + r.top * k, r.width * k, r.height * k, 8 * k); x.fill(); };
        box(b, getComputedStyle(p).backgroundColor); x.fillStyle = getComputedStyle(p).color; for (const e of p.querySelectorAll('h1,h2,h3,p,li,label,a.btn,button,dt,dd')) { const r = e.getBoundingClientRect(), z = parseFloat(getComputedStyle(e).fontSize) * k; if (!r.height || r.bottom > b.bottom + 4) continue; const g = getComputedStyle(e); if (g.backgroundColor !== 'rgba(0, 0, 0, 0)') box(r, g.backgroundColor); x.fillStyle = g.color; x.font = `${g.fontWeight} ${z}px ${g.fontFamily}`; const words = e.textContent.replace(/\s+/g, ' ').trim().split(' '); let l = '', y = Y + r.top * k + z * 1.1; for (const q of words) { if (l && x.measureText(l + ' ' + q).width > r.width * k) { x.fillText(l, X + r.left * k, y); y += z * 1.35; l = q; } else l = l ? l + ' ' + q : q; } x.fillText(l, X + r.left * k + (g.backgroundColor !== 'rgba(0, 0, 0, 0)' ? 12 * k : 0), y + (g.backgroundColor !== 'rgba(0, 0, 0, 0)' ? 8 * k : 0)); }
        for (const e of document.querySelectorAll('#tags a,header')) { if (+getComputedStyle(e).opacity < .3 || getComputedStyle(e).visibility === 'hidden') continue; const r = e.getBoundingClientRect(), g = getComputedStyle(e); box(r, g.backgroundColor); if (e.tagName === 'A') { x.fillStyle = g.color; x.font = `600 ${13 * k}px sans-serif`; x.fillText(e.textContent, X + (r.left + 8) * k, Y + (r.top + 19) * k); } }
        x.restore(); x.fillStyle = '#111'; x.font = '600 20px sans-serif'; x.fillText(`${i + 1}. ${n}`, X + 10, Y - 10);
        let all = 0, under = 0; for (let a = .5; a < 32; a++) for (let d = .5; d < 20; d++) { const sx = a / 32 * W, sy = d / 20 * innerHeight, q = o.pick(sx, sy); if (q && (q.stop === id || o.env.places[q.stop]?.within === id)) { all++; if (sx > b.left && sx < b.right && sy > b.top && sy < b.bottom) under++; } }
        if (i && all < 12) problems.push(`${n}: the object is hardly in the picture`); if (i && all && under / all > .35) problems.push(`${n}: the panel covers ${Math.round(under / all * 100)}% of the object. Try another data-side, a bigger data-wide, or a shorter panel`);
        if (p.scrollHeight > p.clientHeight + 6) problems.push(`${n}: the text is longer than the panel (${p.scrollHeight} of ${p.clientHeight}), so people have to scroll inside it`); if (b.left < 0 || b.right > W + 1) problems.push(`${n}: the panel runs off the screen`);
        for (const e of p.querySelectorAll('a,button,input,select')) { const r = e.getBoundingClientRect(); if (phone && r.height && r.height < 36 && !e.closest('p') && !/radio|checkbox/.test(e.type)) problems.push(`${n}: “${(e.textContent || e.name).trim().slice(0, 30)}” is small to tap (${Math.round(r.height)} px)`); }
        o.hold(false);
      }
      const html = await (await fetch('index.html')).text(), todo = (html.match(/TODO/g) || []).length; if (todo) problems.push(`${todo} TODO ${todo === 1 ? 'is' : 'are'} left in index.html`);
      document.querySelectorAll('a').forEach(a => { const h = a.getAttribute('href'); if (!h || h === '#') problems.push(`The link “${a.textContent.trim()}” goes nowhere`); else if (h[0] === '#' && !document.getElementById(h.slice(1))) problems.push(`The link “${a.textContent.trim()}” goes to ${h}, which doesn't exist`); });
      const main = o.data.site.main; if (!document.querySelector(`header a.main`)) problems.push('The main action is missing from the header'); Object.keys(o.env.places).filter(p => !o.ids.includes(p)).forEach(p => problems.push(`The stop “${p}” has no section in index.html`));
      const has = new Set([...document.querySelectorAll('[href]')].map(a => { try { return new URL(a.getAttribute('href'), o.data.site.url).pathname.replace(/\/$/, ''); } catch { return ''; } })), pages = (o.data.site.pages || []).filter(p => p !== '/' && !has.has(p.replace(/\/$/, '')));
      if (scroll && scroll.fps < 45) problems.push(`Scrolling runs at ${scroll.fps} pictures a second. Aim for 55 or more`);
      sheet = c.toDataURL('image/jpeg', .86); Object.assign(out, { image: sheet, plain, report: { size: `${W} x ${innerHeight}`, problems: [...new Set(problems)], scroll: scroll || 'not measured, because the page is in the background', pagesWithoutALink: pages } }); o.go(0, { now: true });
    } catch (e) { out.error = String(e.stack || e); o.hold(false); }
    await fetch('/api/look', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(out) });
  }
}
