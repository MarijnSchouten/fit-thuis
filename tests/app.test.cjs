// Tests voor Fit Thuis in een echte browser. De synchronisatieserver is nagebootst; er gaat niets naar buiten.
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..'), TODAY = '2026-12-22';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.mp3': 'audio/mpeg' };
const SUPA = 'https://sngawnnuullakhijmcte.supabase.co';
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
let server, browser, URL0;

before(async () => {
  server = http.createServer((q, a) => {
    let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f)) { a.writeHead(404); return a.end(); }
    a.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'text/plain' }); a.end(fs.readFileSync(f));
  });
  await new Promise(r => server.listen(0, r));
  URL0 = `http://localhost:${server.address().port}/`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

const NO = { hart: false, borst: false, ritme: false, duizel: false, medicijn: false, chronisch: false, gewricht: false, toezicht: false };
const health = (o = {}, rest = {}) => ({ a: { ...NO, ...o }, date: '2026-12-10', cleared: false, ...rest });
const prof = (o = {}) => ({ name: 'Test', presenter: 'man', age: '50', length: '180', weight: '80', updated: 1000,
  answers: { act: 3, run: 3, push: 3, squat: 3, leg: 5, flex: 3, goals: ['fit'] },
  levels: { kracht: 3, conditie: 3, balans: 5, souplesse: 3 }, bonus: { kracht: 0, conditie: 0, balans: 0, souplesse: 0 },
  rpeLog: {}, weights: [], levelLog: [], health: health(), terms: { v: 1, date: '2026-12-10', t: 1 }, ...o });
const hist = n => Array.from({ length: n }, (_, i) => ({ date: `2026-12-${10 + i}`, t: `2026-12-${10 + i}T08:00:00`, focus: 'Test', minutes: 30, rpe: 5,
  work: { kracht: 600, conditie: 0, balans: 0, souplesse: 0 }, complete: true, ex: ['squat'], kcal: 150 }));
const session = id => ({ access_token: 'T-' + id, refresh_token: 'R', expires_at: 4e9, email: id + '@voorbeeld.nl', id });

// Opent de app met deze gegevens in de browser. cloud = inhoud van de nagebootste database; linkUser = account achter een inloglink.
async function open(t, data = {}, { cloud = null, linkUser = null, refreshFails = false, invited = true, hash = '', date = TODAY } = {}) {
  const c = await browser.newContext({ serviceWorkers: 'block', timezoneId: 'Europe/Amsterdam', locale: 'nl-NL' });
  t.after(() => c.close());
  const net = { uploads: [], calls: [], cloud };
  await c.route(u => !u.href.startsWith(URL0), async r => {
    const q = r.request(), u = q.url();
    if (!u.startsWith(SUPA)) return r.abort();
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    net.calls.push(u.slice(SUPA.length));
    const json = (status, j) => r.fulfill({ status, headers: CORS, contentType: 'application/json', body: j === undefined ? '' : JSON.stringify(j) });
    if (u.includes('/token')) return refreshFails ? json(400, { msg: 'Invalid Refresh Token' }) : json(200, {});
    if (u.includes('/otp')) { net.otp = JSON.parse(q.postData()); return invited ? json(200, {}) : json(422, { code: 422, error_code: 'otp_disabled', msg: 'Signups not allowed for otp' }); }
    if (u.includes('/user')) return json(200, { id: linkUser, email: linkUser + '@voorbeeld.nl' });
    if (u.includes('/verify')) return json(200, { access_token: 'T', refresh_token: 'R', expires_in: 3600, user: { id: linkUser, email: linkUser + '@voorbeeld.nl' } });
    if (u.includes('fit_data')) {
      if (q.method() === 'GET') return json(200, net.cloud ? [{ data: net.cloud }] : []);
      const b = JSON.parse(q.postData()); net.uploads.push(b); net.cloud = b.data; return json(201);
    }
    return json(200, {});
  });
  const p = await c.newPage(); p.errors = []; p.on('pageerror', e => p.errors.push(e.message));
  await p.clock.install({ time: new Date(date + 'T08:00:00Z') });
  await p.goto(URL0 + 'manifest.webmanifest');
  await p.evaluate(d => { for (const k in d) localStorage.setItem('fit60.' + k, JSON.stringify(d[k])); }, { anim: false, music: false, voice: false, ...data });
  await p.goto(URL0 + hash);
  return { p, net, get: k => p.evaluate(x => JSON.parse(localStorage.getItem('fit60.' + x)), k) };
}
const settle = p => p.evaluate(() => new Promise(r => { const c = new MessageChannel(); let n = 0; c.port1.onmessage = () => ++n > 200 ? r() : c.port2.postMessage(0); c.port2.postMessage(0); }));
const begin = async (p, v = 'goed') => { await p.click('#start'); await p.click(`[data-v="${v}"]`); };
const wait = (p, fn, arg) => p.waitForFunction(fn, arg, { polling: 50 });

test('een hele training loopt door en wordt opgeslagen', async t => {
  const { p, get } = await open(t, { profile: prof(), history: hist(8) });
  await begin(p);
  await p.evaluate(() => { for (let n = 0; player && n < 500; n++) enterPhase(player.i + 1); });
  await p.click('input[name=sym][value="0"]'); await p.click('[data-rpe="5"]'); await p.click('#save');
  assert.equal((await get('history')).length, 9);
  assert.equal(await get('finish'), null);
  assert.deepEqual(p.errors, []);
});

test('lichter gemaakte training blijft lichter na hervatten', async t => {
  const { p } = await open(t, { profile: prof(), history: hist(8) });
  await begin(p);
  const rest = () => p.evaluate(() => player.phases.slice(player.i).map(x => [x.type, x.dur, x.step.ex.id]));
  await p.evaluate(() => { while (player.phases[player.i].step.ex.c !== 'cardio' || player.phases[player.i].type !== 'work' || player.i < 16) enterPhase(player.i + 1); });
  const before = await rest();
  await p.click('#p-hard'); await p.click('#h-light');
  const lighter = await rest();
  assert.notDeepEqual(lighter, before);
  assert.equal(lighter.some(x => ['burpee', 'mountain', 'jack', 'schaats'].includes(x[2])), false);
  await p.reload(); await p.click('#resume');
  assert.deepEqual(await rest(), lighter);
});

test('klachtmelding en gezondheidscheck overleven synchroniseren met een nieuwer profiel', async t => {
  const alert = { date: '2026-12-21', t: 5, when: 'x' };
  const mine = prof({ updated: 5000, alert, levels: { kracht: 2, conditie: 2, balans: 5, souplesse: 3 }, health: health({ hart: true }, { date: '2026-12-21', t: 6 }) });
  const { p, net, get } = await open(t, { profile: mine, history: hist(8), lastSync: 1, session: session('ik') }, { cloud: { profile: prof({ updated: 9000, name: 'Nieuwer' }) } });
  await wait(p, () => localStorage.getItem('fit60.dataOwner'));
  const r = await get('profile');
  assert.equal(r.name, 'Nieuwer');
  assert.equal(r.alert.date, '2026-12-21');
  assert.equal(r.health.a.hart, true);
  assert.equal(r.levels.kracht, 2);
  assert.equal(net.uploads.at(-1).data.profile.alert.date, '2026-12-21');
});

test('zonder akkoord van de arts blijft de app na 14 dagen vragen en rustig', async t => {
  const { p } = await open(t, { profile: prof({ alert: { date: '2026-12-01', when: 'x' } }), history: hist(8) });
  assert.equal(await p.evaluate(() => SAFE.cap), 2);
  await p.click('#start');
  assert.ok(await p.$('#al-ok'));
});

test('met akkoord eindigt de rustige periode na 14 dagen', async t => {
  const { p } = await open(t, { profile: prof({ alert: { date: '2026-12-01', when: 'x', ok: true } }), history: hist(8) });
  assert.equal(await p.evaluate(() => SAFE.cap), 5);
});

test('balans wordt begrensd bij duizeligheid en klachten', async t => {
  const levels = async pr => { const { p } = await open(t, { profile: pr, history: hist(8) }, { date: '2026-12-24' }); return p.evaluate(() => buildWorkout(new Date()).parts.flatMap(x => x.steps).filter(s => s.ex.c === 'balans').map(s => s.L)); };
  for (const [pr, max] of [[prof({ health: health({ duizel: true }) }), 1], [prof({ health: health({ duizel: true }, { cleared: true }) }), 2], [prof({ alert: { date: TODAY, when: 'x', ok: true } }), 1], [prof({ health: health({ gewricht: true }) }), 2], [prof(), 5]]) {
    const l = await levels(pr); assert.ok(l.length); assert.equal(Math.max(...l), max);
  }
});

test('zonder profiel komt eerst de gezondheidscheck en werkt een klachtmelding', async t => {
  const { p, get } = await open(t);
  await p.click('#start');
  await p.check('#tf-ok'); await p.click('#tf button[type=submit]');
  for (const k of Object.keys(NO)) await p.check(`input[name="h-${k}"][value="0"]`);
  await p.click('#hf button[type=submit]');
  await p.click('[data-v="klacht"]'); await p.click('#al-home');
  assert.equal((await get('profile')).alert.date, TODAY);
  assert.match(await p.innerText('#view'), /Profiel aanmaken/);
  await p.click('#start');
  assert.ok(await p.$('#al-ok'));
});

test('klachten vooraf verlagen de niveaus, maar niet twee keer op een dag', async t => {
  const { p, get } = await open(t, { profile: prof(), history: hist(8) });
  await p.click('#start'); await p.click('[data-v="klacht"]');
  assert.deepEqual((await get('profile')).levels, { kracht: 2, conditie: 2, balans: 5, souplesse: 3 });
  await p.click('#al-home'); await p.click('#start'); await p.click('#al-ok'); await p.click('[data-v="klacht"]');
  assert.equal((await get('profile')).levels.kracht, 2);
  assert.ok(!(await get('profile')).alert.ok);
});

const LINK = '#access_token=X&refresh_token=Y&expires_in=3600';
test('een vreemde inloglink vraagt eerst en stuurt niets weg', async t => {
  const { p, net, get } = await open(t, { profile: prof(), history: hist(3), lastSync: 1, dataOwner: 'ik', session: session('ik') }, { linkUser: 'ander', hash: LINK });
  await p.waitForSelector('#link-no');
  assert.equal(net.uploads.length, 0);
  assert.equal((await get('session')).id, 'ik');
  await p.click('#link-yes'); await p.waitForSelector('#link-err');
  assert.match(await p.innerText('#link-err'), /ander account/);
  assert.ok(!net.uploads.some(u => u.user_id === 'ander'));
});

test('een zelf aangevraagde inloglink werkt meteen', async t => {
  const { p, net, get } = await open(t, { profile: prof(), syncAsk: { email: 'IK@voorbeeld.nl', t: Date.parse(TODAY + 'T07:50:00Z') } }, { linkUser: 'ik', hash: LINK });
  await wait(p, () => localStorage.getItem('fit60.dataOwner'));
  assert.equal((await get('session')).id, 'ik');
  assert.equal(net.uploads[0].user_id, 'ik');
});

test('een geplakte link van een ander e-mailadres wordt geweigerd', async t => {
  const { p, net, get } = await open(t, { profile: prof(), syncEmail: 'ik@voorbeeld.nl' }, { linkUser: 'ander' });
  await p.click('#nav-profile'); await p.fill('#sync-code', 'https://x/verify?token=abc&type=magiclink'); await p.click('#sync-go');
  await wait(p, () => /ander e-mailadres/.test(document.querySelector('#sync-msg').textContent));
  assert.equal(await get('session'), null); assert.equal(net.uploads.length, 0);
});

test('een gemanipuleerde back-up voert geen code uit', async t => {
  const x = '<img src=x onerror="window.PWN=1">';
  const { p } = await open(t, { profile: prof(), history: hist(2) });
  await p.click('#nav-progress');
  const evil = { history: [{ date: '2026-12-15', t: x, focus: x, minutes: x, rpe: x, kcal: x, ex: [x], work: { kracht: x } }], remind: '"' + x, weekgoal: x, deleted: [x], usage: { [x]: 1 },
    profile: { updated: 9e12, name: x, age: x, levels: { kracht: x }, bonus: { kracht: x }, weights: [{ date: x, kg: x }, { date: '2026-12-01', kg: x }], levelLog: [{ date: '2026-12-01', k: x, from: x, to: x, why: x }, { date: '2026-12-01', k: 'kracht', from: x, to: x, why: x }], alert: { date: x }, health: { date: '2026-12-01', a: x }, offer: { k: x, to: x }, answers: { goals: [x] } } };
  await p.setInputFiles('#imp-file', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'fit-thuis', data: evil })) });
  await wait(p, () => { const m = document.querySelector('#imp-msg'); return m && !m.hidden; });
  assert.match(await p.innerText('#imp-msg'), /ingelezen/);
  for (const b of ['.brand', '#nav-progress', '#nav-profile']) { await p.click(b); await settle(p); assert.equal(await p.locator('#view img').count(), 0); }
  assert.equal(await p.evaluate(() => window.PWN), undefined);
  assert.deepEqual(p.errors, []);
});

test('een eigen back-up komt ongewijzigd terug', async t => {
  const profile = prof({ weights: [{ date: '2026-12-01', kg: 80.5 }], levelLog: [{ date: '2026-12-01', k: 'kracht', from: 2, to: 3, why: 'automatisch' }], lastUp: { kracht: '2026-12-01' }, rpeLog: { kracht: [4, 4] }, alert: { date: '2026-12-20', t: 7, when: 'x', ok: true }, health: health({ hart: true }, { t: 3, cleared: true }) });
  const { p } = await open(t);
  const r = await p.evaluate(d => { mergeData(d); return { profile, history }; }, { profile, history: hist(3) });
  assert.deepEqual(r.profile, profile); assert.deepEqual(r.history, hist(3));
});

test('cloudgegevens wissen maakt de cloud leeg en houdt het apparaat', async t => {
  const { p, net, get } = await open(t, { profile: prof(), history: hist(3), lastSync: 1, dataOwner: 'ik', session: session('ik') });
  await wait(p, () => JSON.parse(localStorage.getItem('fit60.lastSync')) > 1);
  await p.click('#nav-profile'); await p.click('#sync-wipe'); await p.click('#sync-wipe');
  await wait(p, () => JSON.parse(localStorage.getItem('fit60.session')) === null);
  await p.waitForSelector('#sync-send');
  assert.deepEqual(net.uploads.at(-1).data, {});
  assert.ok(net.calls.some(u => u.includes('/logout')));
  assert.equal((await get('history')).length, 3);
});

test('alles op dit apparaat wissen', async t => {
  const { p } = await open(t, { profile: prof(), history: hist(3) });
  await p.click('#nav-progress'); await p.click('#wipe'); await p.click('#wipe');
  await wait(p, () => !localStorage.getItem('fit60.profile') && document.querySelector('#start'));
  assert.match(await p.innerText('#view'), /Profiel aanmaken/);
});

test('training blijft bewaard als de app op het eindscherm sluit', async t => {
  const { p, get } = await open(t, { profile: prof(), history: hist(8) });
  await begin(p); await p.clock.runFor(120000); await p.click('#p-stop'); await p.click('#c-save');
  await p.reload(); await p.click('#fin-go');
  await p.click('input[name=sym][value="0"]'); await p.click('[data-rpe="5"]'); await p.click('#save');
  const h = await get('history');
  assert.equal(h.length, 9); assert.equal(h.at(-1).minutes, 2);
});

test('pauzes tellen niet mee als trainingstijd', async t => {
  const { p } = await open(t, { profile: prof(), history: hist(8) });
  await begin(p); await p.clock.runFor(60000);
  await p.click('#p-pause'); await p.clock.fastForward(90 * 60000); await p.click('#p-pause');
  await p.clock.runFor(60000); await p.click('#p-stop'); await p.clock.fastForward(10 * 60000); await p.click('#c-save');
  assert.match(await p.innerText('.stats'), /^2\s+minuten/);
});

test('meldingen bij verlopen login en volle opslag', async t => {
  const { p } = await open(t, { profile: prof(), lastSync: 1, session: { ...session('ik'), expires_at: 1 } }, { refreshFails: true });
  await p.waitForSelector('#sync-login');
  await p.evaluate(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'fit60.history') throw new Error('quota'); o.call(this, k, v); }; store.set('history', []); store.set('voice', true); });
  assert.ok(await p.isVisible('#storage-warn'));
});

test('inloggen kan alleen op uitnodiging', async t => {
  const { p, net } = await open(t, { profile: prof() }, { invited: false });
  await p.click('#nav-profile'); await p.fill('#sync-email', 'vreemd@voorbeeld.nl'); await p.click('#sync-send');
  await wait(p, () => /nog niet uitgenodigd/.test(document.querySelector('#sync-msg').textContent));
  assert.equal(net.otp.create_user, false);
});

test('3D werkt met eigen bestanden en de beveiligingsregel blokkeert vreemde adressen', async t => {
  const { p } = await open(t, { profile: prof() });
  const blocked = await p.evaluate(async () => {
    const seen = []; document.addEventListener('securitypolicyviolation', e => seen.push(e.blockedURI));
    await import('./3d/viewer3d.js');
    const own = seen.length;
    await fetch('https://vreemd.example/x').catch(() => {});
    await new Promise(r => { const s = document.createElement('script'); s.src = 'https://vreemd.example/x.js'; s.onerror = r; document.head.append(s); });
    return { own, seen };
  });
  assert.equal(blocked.own, 0); assert.equal(blocked.seen.length, 2);
});

test('trainingsprogramma: 3 dagen kracht, 3 dagen balans en matige conditie, niets uit OFF', async t => {
  const run = async pr => { const { p } = await open(t, { profile: pr, history: hist(8) }); return p.evaluate(() => {
    const out = [];
    for (let d = 0; d < 28; d++) {
      const w = buildWorkout(new Date(2026, 11, 21 + d % 7, 12)); store.set('shuffle.' + w.key, 1 + Math.floor(d / 7));
      const core = w.parts.filter(x => x.label !== 'Warming-up' && x.label !== 'Cooling-down').flatMap(x => x.steps), all = w.parts.flatMap(x => x.steps);
      out.push({ day: new Date(2026, 11, 21 + d % 7).getDay(), min: w.total / 60, off: all.some(s => OFF.has(s.ex.id)),
        kracht: new Set(core.filter(s => CATKEY[s.ex.c] === 'kracht').map(s => s.ex.id)).size, balans: core.filter(s => s.ex.c === 'balans').length,
        cardio: core.filter(s => s.ex.c === 'cardio').reduce((a, s) => a + s.dur + s.rest, 0) / 60, maxL: Math.max(0, ...core.filter(s => s.ex.c === 'cardio').map(s => s.L)),
        zelfde: all.some((s, i) => i && fam(s.ex) === fam(all[i - 1].ex)) });
    }
    return out; }); };
  const grens = { 1: [8, 12], 2: [10, 14], 3: [16, 22], 4: [22, 27], 5: [27, 33] };
  for (const L of [1, 2, 3, 4, 5]) {
    for (const x of await run(prof({ levels: { kracht: L, conditie: L, balans: L, souplesse: L }, answers: { goals: ['soepel'] } }))) {
      const m = JSON.stringify({ L, ...x });
      assert.equal(x.off, false, m); assert.equal(x.zelfde, false, m); assert.ok(x.min <= 50, m);
      if ([1, 3, 5].includes(x.day)) { assert.equal(x.kracht, 8, m); assert.equal(x.cardio, 0, m); }
      if ([2, 4, 6].includes(x.day)) { assert.equal(x.balans, 4, m); assert.ok(x.cardio >= grens[L][0] && x.cardio <= grens[L][1], m); assert.ok(x.maxL <= 3, m); }
    }
  }
});

test('veilige modus begrenst ook de duur van de conditietraining', async t => {
  const { p } = await open(t, { profile: prof({ levels: { kracht: 5, conditie: 5, balans: 5, souplesse: 5 }, health: health({ ritme: true }) }), history: hist(8) });
  const r = await p.evaluate(() => { const s = buildWorkout(new Date()).parts.filter(x => x.label.startsWith('Kern')).flatMap(x => x.steps); return [Math.max(...s.map(x => x.L)), s.reduce((a, x) => a + x.dur, 0) / 60]; });
  assert.ok(r[0] <= 2); assert.ok(r[1] <= 12);
});

test('Over deze app toont versie, releasedatum en tijd; de versie is gelijk aan het cachenummer', async t => {
  const { p } = await open(t, { profile: prof(), history: hist(8) });
  const r = await p.evaluate(() => RELEASES);
  assert.equal(r[0].v, Number(fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8').match(/fit-thuis-v(\d+)/)[1]));
  r.forEach((x, i) => { assert.match(x.at, /^\d{4}-\d\d-\d\dT\d\d:\d\d$/); if (i) assert.ok(r[i - 1].v > x.v && r[i - 1].at > x.at); });
  await p.click('#go-about');
  const txt = await p.innerText('#about');
  assert.ok(txt.includes('Versie ' + r[0].v)); assert.match(txt, /Uitgebracht op \d+ [a-z]+ \d{4}, \d\d:\d\d uur/);
  await p.click('#about-back'); await p.waitForSelector('#start'); assert.deepEqual(p.errors, []);
});

// Nagebootste hartslagmeter: window.pols(n) stuurt een meting, window.weg() verbreekt de verbinding.
const fakeHR = p => p.evaluate(() => {
  const c = new EventTarget(); c.startNotifications = async () => {};
  const d = new EventTarget(); let down = false;
  d.gatt = { connect: async () => { if (down) throw new Error('weg'); return { getPrimaryService: async () => ({ getCharacteristic: async () => c }) }; }, disconnect() { d.dispatchEvent(new Event('gattserverdisconnected')); } };
  Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { requestDevice: async () => d } });
  window.pols = (n, wide) => { const v = new DataView(new ArrayBuffer(3)); v.setUint8(0, wide ? 1 : 0); wide ? v.setUint16(1, n, true) : v.setUint8(1, n); c.value = v; c.dispatchEvent(new Event('characteristicvaluechanged')); };
  window.weg = x => { down = x; if (x) d.dispatchEvent(new Event('gattserverdisconnected')); };
  renderHome();
});
const beat = async (p, n, secs) => { for (let i = 0; i < secs; i++) { await p.evaluate(x => pols(x), n); await p.clock.runFor(1000); } };
const toWork = p => p.evaluate(() => { while (player.phases[player.i].type !== 'work') enterPhase(player.i + 1); });

test('live hartslag: waarschuwt na 3 s en pauzeert na 30 s boven de grens; verder kan pas eronder', async t => {
  const { p, get } = await open(t, { profile: prof(), history: hist(8) }); // 50 jaar: grens 135
  await fakeHR(p); await p.click('#hr-btn'); await p.waitForFunction(() => HR.state === 'aan');
  await p.evaluate(() => pols(300, true)); assert.equal(await p.evaluate(() => HR.bpm), 300);
  await p.evaluate(() => { pols(90); window.gezegd = []; const o = say; say = (x, i) => { gezegd.push(typeof x === 'string' ? x : ''); o(x, i); }; startPlayer(buildWorkout(new Date())); });
  await toWork(p); await beat(p, 135, 3); // precies op de grens is nog goed
  assert.match(await p.innerText('#hr-badge'), /135/); assert.equal(await p.evaluate(() => hrHigh()), false);
  await toWork(p); await p.evaluate(() => { player.end += 600000; });
  await beat(p, 140, 2); assert.equal(await p.evaluate(() => gezegd.some(x => /te hoog/.test(x))), false);
  await beat(p, 140, 4); assert.ok(await p.evaluate(() => gezegd.some(x => /Doe rustiger aan/.test(x)))); assert.equal(await p.evaluate(() => player.paused), false);
  await beat(p, 140, 27); assert.equal(await p.evaluate(() => player.paused), true);
  assert.equal(await p.isDisabled('#hr-go'), true);
  await beat(p, 120, 2); await p.click('#hr-go');
  assert.equal(await p.evaluate(() => player.paused), false); assert.equal(await p.locator('#hr-card').count(), 0);
  // meting klopt niet: geen nieuwe pauze meer in deze training
  await beat(p, 150, 32); await p.click('#hr-wrong'); await beat(p, 150, 35);
  assert.equal(await p.evaluate(() => player.paused), false);
  await p.evaluate(() => finishWorkout(false));
  assert.match(await p.innerText('#view'), /Hartslag: gemiddeld \d+, hoogste 150/);
  await p.click('input[name="sym"][value="0"]'); await p.click('[data-rpe="5"]'); await p.click('#save');
  assert.equal((await get('history')).at(-1).hr, undefined); assert.deepEqual(p.errors, []);
});

test('live hartslag: stil signaal telt niet, verbinding komt terug, en zonder Bluetooth staat er uitleg', async t => {
  const { p } = await open(t, { profile: prof(), history: hist(8) });
  await p.evaluate(() => { Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: undefined }); renderHome(); });
  assert.match(await p.innerText('#hr-home'), /Google Chrome/); assert.equal(await p.locator('#hr-btn').count(), 0);
  await fakeHR(p); await p.click('#hr-btn'); await p.waitForFunction(() => HR.state === 'aan');
  await p.evaluate(() => { startPlayer(buildWorkout(new Date())); pols(180); }); await toWork(p); await p.evaluate(() => { player.end += 600000; });
  await p.clock.runFor(45000); // één hoge meting en daarna stilte: geen pauze
  assert.equal(await p.evaluate(() => player.paused), false); assert.match(await p.innerText('#hr-badge'), /--/);
  await p.evaluate(() => weg(true)); await p.clock.runFor(7000); assert.equal(await p.evaluate(() => HR.state), 'kwijt');
  await p.evaluate(() => weg(false)); await p.clock.runFor(7000); assert.equal(await p.evaluate(() => HR.state), 'aan');
  await p.evaluate(() => { pols(100); }); assert.match(await p.innerText('#hr-badge'), /100/);
  await p.evaluate(() => { stopPlayer(); renderHome(); }); await p.click('#hr-btn'); await p.clock.runFor(7000);
  assert.equal(await p.evaluate(() => HR.state), 'uit'); assert.deepEqual(p.errors, []);
});

test('eigen hartslaggrens: instelbaar, bevestigen boven het advies, blijft bewaard en geldt niet hoger na klachten', async t => {
  const { p, get } = await open(t, { profile: prof(), history: hist(8) });
  await fakeHR(p); assert.equal(await p.inputValue('#hr-lim'), '135');
  await p.click('#hr-min'); assert.equal((await get('profile')).hrMax, 130);
  await p.click('#hr-plus'); await p.click('#hr-plus'); assert.equal((await get('profile')).hrMax, 135); // 140: eerst bevestigen
  await p.click('#hr-no'); assert.equal(await p.inputValue('#hr-lim'), '135');
  await p.fill('#hr-lim', '142'); await p.press('#hr-lim', 'Tab'); await p.click('#hr-yes');
  assert.equal(await p.evaluate(() => hrLimit().bpm), 142);
  await p.fill('#hr-lim', '400'); await p.press('#hr-lim', 'Tab'); assert.match(await p.innerText('#hr-lim-msg'), /tussen 80 en 170/); assert.equal(await p.evaluate(() => hrLimit().bpm), 142);
  assert.equal(await p.evaluate(() => cleanProfile(profile).hrMax), 142);
  await p.click('#nav-profile'); await p.click('#pf button[type=submit]'); assert.equal((await get('profile')).hrMax, 142);
  assert.equal(await p.evaluate(() => { profile.alert = { date: dayKey(new Date()), t: Date.now(), when: 'x' }; return hrLimit().bpm; }), 120); // 70% van 170
  assert.equal(await p.evaluate(() => { profile.hrMax = 100; return hrLimit().bpm; }), 100);
  await p.evaluate(() => { delete profile.alert; renderHome(); }); await p.click('#hr-adv');
  assert.equal(await p.evaluate(() => hrLimit().bpm), 135); assert.deepEqual(p.errors, []);
});

test('oefeningen: tekst, wisselen, beeld en stemlijst horen bij elkaar', async t => {
  const { p } = await open(t, { profile: prof() });
  const r = await p.evaluate(async () => {
    const { EX3D } = await import('./3d/oefeningen3d.js'); const fout = [];
    for (const e of EX) {
      for (let L = 1; L <= 5; L++) {
        const id = anim3D(e, L); if (!EX3D[id] && id !== 'squat') fout.push('geen beweging ' + id);
        if (isSide(e, L) && / om en om/.test(sideText(e, L))) fout.push('dubbel ' + e.id);
      }
      if (OFF.has(e.id)) continue;
      if (/[Hh]alverwege (wissel|neem)/.test(e.h) !== (e.side === true || (Array.isArray(e.side) && e.side.includes(2)))) fout.push('uitleg en wisselen verschillen: ' + e.id);
      if (e.l.some(x => /halverwege wissel/i.test(x))) fout.push('dubbele wisseltekst: ' + e.id);
    }
    for (const id in LEVEL3D) if (!EXBY[id]) fout.push('onbekend ' + id);
    return { fout, ex: EX.map(e => ({ id: e.id, n: e.n, h: e.h, h1: e.h1 })), aanm: AANM.map(x => x[1]) };
  });
  assert.deepEqual(r.fout, []); assert.ok(!r.aanm.some(x => /halverwege/i.test(x)));
  const W = { 2: 'twee', 3: 'drie', 4: 'vier', 5: 'vijf', 6: 'zes' }, woord = s => s.replace(/\d+/g, d => W[d]);
  const lijst = Object.fromEntries(fs.readFileSync(path.join(ROOT, 'tools/stem-teksten.csv'), 'utf8').split(/\r?\n/).map(x => x.split(';')).filter(x => x[1]).map(x => [x[1].replace('.mp3', ''), x[2]]));
  const stem = JSON.parse(fs.readFileSync(path.join(ROOT, 'stem/stem.json'), 'utf8'));
  for (const e of r.ex) {
    assert.equal(lijst['oef-' + e.id], e.n + '.'); assert.equal(lijst['uitleg-' + e.id], woord(e.h));
    if (e.h1) assert.equal(lijst['uitleg-' + e.id + '-1'], woord(e.h1));
  }
  for (const k of ['man', 'vrouw']) for (const f of stem[k]) assert.ok(fs.existsSync(path.join(ROOT, 'stem', k, f + '.mp3')), k + '/' + f);
  assert.deepEqual(p.errors, []);
});

test('halverwege klinkt "Wissel van kant" en spiegelt de figuur, alleen bij oefeningen met een kant', async t => {
  const { p } = await open(t, { profile: prof({ levels: { kracht: 3, conditie: 3, balans: 3, souplesse: 3 } }), history: hist(8) });
  await begin(p);
  const r = await p.evaluate(() => {
    const out = {}, echt = say, gezegd = []; say = x => gezegd.push(...x.map(y => y[0]));
    for (const [id, L] of [['zijbeen', 1], ['achterbeen', 2], ['step', 1], ['kuit', 2], ['kuit', 3], ['brug', 1], ['brug', 4], ['muurzit', 3], ['binnenbeen', 1], ['binnenbeen', 2], ['uitval', 1], ['vogelhond', 2]]) {
      const i = player.phases.findIndex(x => x.type === 'work'), step = { ex: EXBY[id], L, dur: 60, part: 'Kern' };
      player.phases[i] = { type: 'work', step, dur: 60, idx: 0 }; player.i = i; player.paused = false; player.said = {}; gezegd.length = 0;
      player.end = Date.now() + 40000; const voor = wantMirror(); tick(); player.end = Date.now() + 29900; tick();
      out[id + L] = [voor, gezegd.includes('vast-wissel') && wantMirror()];
    }
    say = echt; return out; });
  for (const [k, [voor, na]] of Object.entries(r)) { assert.equal(voor, false, k); assert.equal(na, ['zijbeen1', 'achterbeen2', 'step1', 'kuit3', 'brug4', 'binnenbeen2'].includes(k), k); }
});

test('trainen op eigen risico: ook bestaande gebruikers gaan eerst en eenmalig akkoord', async t => {
  const { p, get } = await open(t, { profile: prof({ terms: undefined }), history: hist(8) });
  await p.click('#start');
  assert.match(await p.innerText('#view'), /Trainen op eigen risico/);
  await p.click('#tf button[type=submit]'); // zonder vinkje
  assert.ok(await p.$('#tf')); assert.equal((await get('profile')).terms, undefined);
  await p.click('#tf-back'); await p.click('#start');
  await p.check('#tf-ok'); await p.click('#tf button[type=submit]');
  assert.ok(await p.$('[data-v="goed"]'));
  assert.equal((await get('profile')).terms.date, TODAY);
  await p.click('#nav-profile'); await p.click('#pf button[type=submit]');
  assert.equal((await get('profile')).terms.date, TODAY);
  await p.reload(); await p.click('#start');
  assert.ok(await p.$('[data-v="goed"]'));
  await p.click('#pc-back'); await p.click('#go-about');
  assert.match(await p.innerText('#about'), /niet aansprakelijk[\s\S]*akkoord op 22 december 2026/);
  assert.deepEqual(p.errors, []);
});

test('akkoord op eigen risico overleeft synchroniseren met een nieuwer profiel, in beide richtingen', async t => {
  const terms = { v: 1, date: '2026-12-21', t: 5 };
  for (const [mine, cloud] of [[terms, undefined], [undefined, terms]]) {
    const { p, net, get } = await open(t, { profile: prof({ updated: 5000, terms: mine }), history: hist(8), lastSync: 1, session: session('ik') }, { cloud: { profile: prof({ updated: mine ? 9000 : 1000, terms: cloud }) } });
    await wait(p, () => localStorage.getItem('fit60.dataOwner'));
    assert.deepEqual((await get('profile')).terms, terms);
    assert.deepEqual(net.uploads.at(-1).data.profile.terms, terms);
  }
});
