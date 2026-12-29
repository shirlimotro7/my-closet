'use strict';
// End-to-end tests of the app in a real browser (Chromium), with Gemini and Firebase mocked.
// Run: npm test
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startServer, makeImages, launch, newApp, seed, read, item } = require('./helpers');

let srv, browser, img;
before(async () => { srv = await startServer(); browser = await launch(); img = await makeImages(browser); });
after(async () => { await browser?.close(); srv?.server.close(); });

const app = (opts) => newApp(browser, srv.url, img, opts);
const KEY = ['kv', 'settings', { key: 'test-key' }];
const blob = (b64, type) => ({ __b64: b64, type });

// an app with a key, one garment in the closet and a person to try on
async function readyApp(opts) {
  const a = await app(opts);
  await a.open('closet');
  await seed(a.page, a.dbName, [KEY, ['blobs', 'garm0001x', blob(img.resultB64, 'image/png')], ['items', 'itm00001', item('itm00001', 'garm0001x')]]);
  await a.open('tryon');
  await a.page.setInputFiles('#meFile', img.person);
  await a.page.waitForTimeout(500);
  return a;
}

test('every tab opens without errors', async () => {
  const a = await app();
  for (const tab of ['closet', 'add', 'today', 'stylist', 'boards', 'tryon', 'shop', 'settings']) await a.open(tab);
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('fitting room: the two choices open and close their panels', async () => {
  const a = await app();
  await a.open('tryon');
  const state = () => a.page.evaluate(() => ['closet', 'look'].map(k => !document.getElementById('mode-' + k).hidden));
  assert.deepEqual(await state(), [false, false]);
  await a.page.click('[data-mode=closet]');
  assert.deepEqual(await state(), [true, false]);
  await a.page.click('[data-mode=look]');
  assert.deepEqual(await state(), [false, true], 'opening one closes the other');
  await a.page.click('[data-mode=look]');
  assert.deepEqual(await state(), [false, false], 'a second tap closes it');
  await a.page.setInputFiles('#lookFile', img.look);
  await a.page.waitForFunction(() => document.querySelector('#lookBox img'));
  assert.deepEqual(await state(), [false, true], 'uploading a reference opens its panel');
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('try-on from a reference: look page opens, saves to the album, images survive a reload', async () => {
  const a = await readyApp();
  const p = a.page;
  await p.setInputFiles('#lookFile', img.look);
  await p.waitForFunction(() => document.querySelector('#lookBox img'));
  await p.click('#lookGo');
  await p.waitForSelector('.lookpage', { timeout: 8000 });
  assert.equal(a.gemini.images, 1);
  await p.click('[data-lcat="ערב ואירועים"]');
  await p.click('[data-lseason="קיץ"]');
  await p.click('[data-tsaveconfirm]');
  await p.waitForTimeout(300);
  assert.equal(await p.locator('.lthumb').count(), 1, 'saved look is in the album');
  await a.open('tryon');
  const widths = await p.$$eval('#tryRes img', x => x.map(e => e.naturalWidth));
  assert.ok(widths.length && widths.every(w => w > 0), 'album images load after reload');
  const saved = await read(p, a.dbName, 'kv', 'tryons');
  assert.equal(saved[0].cat, 'ערב ואירועים');
  assert.deepEqual(saved[0].seasons, ['קיץ']);
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('stylist "try on me" runs the try-on with the look\'s items', async () => {
  const a = await readyApp();
  await a.open('stylist');
  await a.page.click('#go');
  await a.page.waitForSelector('[data-tryon]', { timeout: 8000 });
  await a.page.click('[data-tryon]');
  await a.page.waitForSelector('.lookpage', { timeout: 8000 });
  assert.equal(await a.page.evaluate(() => location.hash), '#tryon');
  assert.equal(await a.page.$eval('#mode-closet', e => e.hidden), false);
  assert.equal(a.gemini.images, 1);
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('look page: pick items, search only those, save to the shopping list with a site-search fallback', async () => {
  const a = await readyApp();
  const p = a.page;
  await a.open('stylist');
  await p.click('#go');
  await p.waitForSelector('[data-tryon]', { timeout: 8000 });
  await p.click('[data-tryon]');
  await p.waitForSelector('.lookpage', { timeout: 8000 });
  await p.click('.lookpage [data-tfind]');
  await p.waitForSelector('.lookpage [data-fsel]', { timeout: 8000 });
  assert.equal(await p.locator('.lookpage [data-fpick]').count(), 2);
  assert.equal(a.gemini.searches.length, 0, 'nothing is searched before choosing');
  await p.check('.lookpage [data-fpick] >> nth=1');
  await p.click('.lookpage [data-fsel]');
  await p.waitForSelector('.lookpage .prod[data-w]', { timeout: 8000 });
  await p.waitForTimeout(800);
  assert.ok(a.gemini.searches.some(t => t.includes('blue pants')), 'the chosen item is searched');
  assert.ok(!a.gemini.searches.some(t => t.includes('white shirt')), 'the other item is not');
  assert.match(await p.getAttribute('.lookpage .psite >> nth=0', 'data-site'), /site%3Azara\.com/);
  await p.click('.lookpage .prod[data-w] [data-wish] >> nth=0');
  await p.click('[data-close]');
  await a.open('shop');
  const btns = await p.$$eval('#wishList .btn', x => x.map(e => e.textContent));
  assert.ok(btns.includes('לקנייה'));
  assert.ok(btns.some(t => t.startsWith('חיפוש באתר')));
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('recover lost photos back to the album and the closet', async () => {
  const a = await app();
  await a.open('settings');
  await seed(a.page, a.dbName, ['orph1aaaa', 'orph2bbbb', 'orph3cccc'].map(id => ['blobs', id, blob(img.lookB64, 'image/jpeg')]));
  await a.page.click('#recover');
  await a.page.waitForSelector('.reccard');
  assert.equal(await a.page.locator('.reccard').count(), 3);
  await a.page.click('.reccard >> nth=0');
  await a.page.click('[data-recto=album]');
  await a.page.waitForTimeout(300);
  await a.page.click('[data-recall]');
  await a.page.click('[data-recto=closet]');
  await a.page.waitForTimeout(300);
  assert.equal(await a.page.locator('.reccard').count(), 0);
  assert.equal((await read(a.page, a.dbName, 'kv', 'tryons')).length, 1);
  assert.equal((await read(a.page, a.dbName, 'items')).length, 2);
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('sync never deletes device data: lists merge and device-only data is uploaded', async () => {
  const cloud = { kv: { tryons: { json: JSON.stringify([{ id: 'cloudlook', img: 'cimg00001', saved: true, at: 1 }]) } }, blobs: { cimg00001: { type: 'image/jpeg', data: img.lookB64 } } };
  const a = await app({ cloud });
  // first visit: the device has its own data that never reached the account
  await a.page.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.FIREBASE_CONFIG=null' }));
  await a.open('closet');
  await seed(a.page, a.dbName, [['items', 'localitem', item('localitem', '')], ['kv', 'tryons', [{ id: 'locallook', img: '', saved: true, at: 9 }]]]);
  await a.page.unroute('**/firebase-config.js*');
  await a.open('tryon');
  await a.page.waitForTimeout(1500);
  const items = (await read(a.page, a.dbName, 'items')).map(x => x.id);
  const looks = (await read(a.page, a.dbName, 'kv', 'tryons')).map(x => x.id).sort();
  assert.deepEqual(items, ['localitem'], 'device-only item kept');
  assert.deepEqual(looks, ['cloudlook', 'locallook'], 'look lists merged');
  const sets = await a.page.evaluate(() => window.__sets);
  assert.ok(sets.includes('users/u1/items/localitem'), 'device-only item uploaded');
  assert.ok(sets.includes('users/u1/kv/tryons'), 'merged list uploaded');
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('an image missing on the device is fetched from the account when shown', async () => {
  const cloud = { kv: { tryons: { json: JSON.stringify([{ id: 'look00001', img: 'cimg00002', saved: true, at: 1 }]) } }, blobs: { cimg00002: { type: 'image/jpeg', data: img.lookB64 } } };
  const a = await app({ cloud });
  // pretend an earlier sync already gave up on this picture
  await a.ctx.addInitScript(() => localStorage.setItem('closet-noblob2-u1', JSON.stringify({ cimg00002: Date.now() })));
  await a.open('tryon');
  await a.page.waitForTimeout(1500);
  const widths = await a.page.$$eval('#tryRes img', x => x.map(e => e.naturalWidth));
  assert.ok(widths.length === 1 && widths[0] > 0, 'image shown');
  assert.ok((await a.page.evaluate(() => window.__gets)).includes('users/u1/blobs/cimg00002'));
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

// a search from the stylist tab's "find from a screenshot" box
async function searchFromScreenshot(a) {
  await a.open('stylist');
  await a.page.setInputFiles('#findFile', img.look);
  await a.page.click('#findGo');
  await a.page.waitForSelector('#out [data-fsel]', { timeout: 8000 });
  await a.page.check('#out [data-fpick] >> nth=0');
  await a.page.click('#out [data-fsel]');
  await a.page.waitForSelector('#out .prod[data-w]', { timeout: 8000 });
  await a.page.waitForTimeout(1500);
}

test('search: at most one Zara product, and broken product links become a store search', async () => {
  const products = t => /Search ONLY Zara/.test(t)
    ? { products: [1, 2, 3].map(i => ({ title: 'מכנסי זארה ' + i, store: 'Zara', price: '₪149', url: 'https://www.zara.com/il/he/item-p0000000' + i + '.html', image: '' })) }
    : { products: [
        { title: 'מכנסיים מגולף', store: 'גולף', price: '₪199', url: 'https://www.golf-il.co.il/broken-jacket', image: '' },
        { title: 'מכנסיים מקסטרו', store: 'קסטרו', price: '₪179', url: 'https://www.castro.com/good-pants', image: '' }] };
  const a = await app({ gemini: { products, detect: { dept: 'women', items: [{ name: 'מכנסיים', description: '', category: '', query: 'blue pants', brand: '', color: 'blue' }] } } });
  await a.open('closet');
  await seed(a.page, a.dbName, [KEY]);
  await searchFromScreenshot(a);
  const cards = await a.page.$$eval('#out .prod[data-w]', x => x.map(e => ({ ...JSON.parse(e.dataset.w), href: e.href })));
  assert.equal(cards.filter(c => /zara/i.test(c.store + c.url) && !/search/.test(c.url)).length, 1, 'one Zara product');
  assert.equal(await a.page.locator('#out .zcard').count(), 0, 'no second Zara card when a product is shown');
  const golf = cards.find(c => c.store === 'גולף');
  assert.ok(golf, 'golf card shown');
  assert.match(golf.href, /google\.com\/search\?q=site%3Agolf-il\.co\.il/, 'broken link replaced with a site search');
  assert.equal(cards.find(c => c.store === 'קסטרו').href, 'https://www.castro.com/good-pants', 'working link kept');
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('shopping list: "check links" replaces saved links that no longer work', async () => {
  const a = await app();
  await a.open('closet');
  await seed(a.page, a.dbName, [KEY, ['kv', 'wishlist', [
    { id: 'w1', title: 'ג׳קט', store: 'גולף', price: '₪299', url: 'https://www.golf-il.co.il/broken-jacket', region: 'il', at: 2 },
    { id: 'w2', title: 'שמלה', store: 'זארה', price: '₪199', url: 'https://www.zara.com/il/he/broken-dress-p1.html', region: 'il', at: 1 }]]]);
  await a.open('shop');
  await a.page.click('#wishCheck');
  await a.page.waitForFunction(() => !document.querySelector('#wishCheck').disabled);
  const list = await read(a.page, a.dbName, 'kv', 'wishlist');
  assert.match(list[0].url, /google\.com\/search\?q=site%3Agolf-il\.co\.il/);
  assert.match(list[1].url, /^https:\/\/www\.zara\.com\/il\/he\/search\?searchTerm=/, 'Zara goes to Zara\'s own search');
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('every look page shows "find the items online" near the top, for any kind of try-on', async () => {
  const a = await app();
  await a.open('closet');
  await seed(a.page, a.dbName, [KEY, ['blobs', 'res00001x', blob(img.resultB64, 'image/png')], ['blobs', 'ref00001x', blob(img.lookB64, 'image/jpeg')],
    ['kv', 'tryons', [
      { id: 'fromref', img: 'res00001x', look: 'ref00001x', saved: true, at: 3 },
      { id: 'fromcloset', img: 'res00001x', itemIds: ['x'], saved: true, at: 2 },
      { id: 'oldone', img: 'res00001x', at: 1 }]]]);
  await a.open('tryon');
  for (const id of ['fromref', 'fromcloset', 'oldone']) {
    await a.page.click(`.lthumb[data-topen="${id}"]`);
    await a.page.waitForSelector('.lookpage');
    const btn = a.page.locator(`.lookpage [data-tfind="${id}"]`);
    assert.equal(await btn.count(), 1, id + ': button present');
    const box = await btn.boundingBox();
    assert.ok(box && box.y < 844 * 1.6, id + ': button near the top');
    await a.page.click('[data-close]');
  }
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('a Zara product that the check could not open is hidden; the Zara search card stays', async () => {
  const products = t => /Search ONLY Zara/.test(t)
    ? { products: [{ title: 'מכנסי זארה', store: 'Zara', price: '₪149', url: 'https://www.zara.com/il/he/broken-pants-p01234567.html', image: '' }] }
    : { products: [] };
  const a = await app({ gemini: { products, detect: { dept: 'women', items: [{ name: 'מכנסיים', description: '', category: '', query: 'blue pants', brand: '', color: 'blue' }] } } });
  await a.open('closet');
  await seed(a.page, a.dbName, [KEY]);
  await a.open('stylist');
  await a.page.setInputFiles('#findFile', img.look);
  await a.page.click('#findGo');
  await a.page.waitForSelector('#out [data-fsel]', { timeout: 8000 });
  await a.page.check('#out [data-fpick] >> nth=0');
  await a.page.click('#out [data-fsel]');
  await a.page.waitForSelector('#out .zcard', { timeout: 8000 });
  await a.page.waitForTimeout(1500);
  assert.equal(await a.page.locator('#out a.prod[href*="broken-pants"]').count(), 0, 'unconfirmed Zara product removed');
  assert.match(await a.page.getAttribute('#out .zcard', 'href'), /^https:\/\/www\.zara\.com\/il\/he\/search\?searchTerm=/);
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('screenshot search: items are picked first, and more can be searched afterwards', async () => {
  const a = await app();
  await a.open('closet');
  await seed(a.page, a.dbName, [KEY]);
  await a.open('stylist');
  await a.page.setInputFiles('#findFile', img.look);
  await a.page.click('#findGo');
  await a.page.waitForSelector('#out [data-fsel]', { timeout: 8000 });
  await a.page.waitForTimeout(300);
  assert.equal(await a.page.locator('#out [data-fpick]').count(), 2);
  assert.equal(a.gemini.searches.length, 0, 'nothing searched before choosing');
  await a.page.check('#out [data-fpick] >> nth=0');
  await a.page.click('#out [data-fsel]');
  await a.page.waitForSelector('#out .prod[data-w]', { timeout: 8000 });
  await a.page.waitForTimeout(800);
  assert.ok(a.gemini.searches.some(t => t.includes('white shirt')) && !a.gemini.searches.some(t => t.includes('blue pants')));
  assert.equal(await a.page.locator('#out [data-fsel]').count(), 1, 'the pick bar stays');
  await a.page.check('#out [data-fpick] >> nth=1');
  await a.page.click('#out [data-fsel]');
  await a.page.waitForTimeout(1500);
  assert.ok(a.gemini.searches.some(t => t.includes('blue pants')), 'second item searched later');
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('coming back from a store link returns to the same page and results, even after a reload', async () => {
  const a = await app();
  const p = a.page;
  await a.open('closet');
  await seed(p, a.dbName, [KEY, ['blobs', 'res00001x', blob(img.resultB64, 'image/png')], ['kv', 'tryons', [{ id: 'look1', img: 'res00001x', saved: true, at: 1 }]]]);
  // look page with results
  await a.open('tryon');
  await p.click('.lthumb[data-topen="look1"]');
  await p.click('.lookpage [data-tfind]');
  await p.waitForSelector('.lookpage [data-fsel]', { timeout: 8000 });
  await p.check('.lookpage [data-fpick] >> nth=0');
  await p.click('.lookpage [data-fsel]');
  await p.waitForSelector('.lookpage .prod[data-w]', { timeout: 8000 });
  await a.ctx.route('https://www.zara.com/**', r => r.fulfill({ body: 'zara' }));
  const [tab] = await Promise.all([a.ctx.waitForEvent('page'), p.click('.lookpage .prod[data-w] .ptxt b >> nth=0')]);
  await tab.close();
  // iOS reopens the app at its start address (no #tryon)
  await a.open('');
  await p.waitForSelector('.lookpage', { timeout: 5000 });
  assert.equal(await p.evaluate(() => location.hash), '#tryon');
  assert.ok(await p.locator('.lookpage .prod[data-w]').count() > 0, 'results still there');
  await p.click('[data-close]');
  // stylist screenshot search results
  await a.open('stylist');
  await p.setInputFiles('#findFile', img.look);
  await p.click('#findGo');
  await p.waitForSelector('#out [data-fsel]', { timeout: 8000 });
  await p.check('#out [data-fpick] >> nth=0');
  await p.click('#out [data-fsel]');
  await p.waitForSelector('#out .prod[data-w]', { timeout: 8000 });
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await p.evaluate(() => window.dispatchEvent(new Event('pagehide')));
  await a.open('');
  assert.equal(await p.evaluate(() => location.hash), '#stylist');
  assert.ok(await p.locator('#out .prod[data-w]').count() > 0, 'stylist results restored');
  await p.check('#out [data-fpick] >> nth=1');
  await p.click('#out [data-fsel]');
  await p.waitForTimeout(1200);
  assert.ok(a.gemini.searches.some(t => t.includes('blue pants')), 'restored results still work');
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('accessibility menu: options apply, are remembered after a reload, and reset', async () => {
  const a = await app();
  const p = a.page;
  await a.open('closet');
  await p.click('#a11yBtn');
  assert.equal(await p.getAttribute('#a11yBtn', 'aria-expanded'), 'true');
  await p.click('[data-a11y=big]');
  await p.click('[data-a11y=big]');
  await p.click('[data-a11y=contrast]');
  const cls = () => p.evaluate(() => document.documentElement.className);
  assert.match(await cls(), /a11y-big2/);
  assert.match(await cls(), /a11y-contrast/);
  assert.equal(await p.getAttribute('[data-a11y=contrast]', 'aria-pressed'), 'true');
  await p.keyboard.press('Escape');
  assert.equal(await p.isHidden('#a11yPanel'), true, 'Escape closes the menu');
  await a.open('closet');
  assert.match(await cls(), /a11y-big2.*a11y-contrast|a11y-contrast.*a11y-big2/, 'remembered after reload');
  await p.click('#a11yBtn');
  await p.click('[data-a11y=reset]');
  assert.doesNotMatch(await cls(), /a11y-/);
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('delete everything: a guest\'s device data is removed', async () => {
  const a = await app();
  await a.open('closet');
  await seed(a.page, a.dbName, [KEY, ['items', 'it1', item('it1', '')]]);
  await a.open('settings');
  a.page.removeAllListeners('dialog');
  a.page.on('dialog', d => d.accept(d.type() === 'prompt' ? 'מחיקה' : undefined));
  await Promise.all([a.page.waitForNavigation(), a.page.click('#deleteAll')]);
  await a.page.waitForTimeout(500);
  assert.equal((await read(a.page, a.dbName, 'items')).length, 0);
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('delete account: every document in the account is deleted', async () => {
  const cloud = { items: { it1: { json: '{"id":"it1"}' } }, kv: { tryons: { json: '[]' } }, blobs: { b1: { type: 'image/jpeg', data: img.lookB64 } } };
  const a = await app({ cloud });
  await a.open('settings');
  await a.page.waitForTimeout(1200);
  a.page.removeAllListeners('dialog');
  a.page.on('dialog', d => d.accept(d.type() === 'prompt' ? 'מחיקה' : undefined));
  let snapshot = null;
  await a.page.exposeFunction('__report', s => { snapshot = s; });
  // the app says "everything was deleted" right before it reloads: read the account then
  await a.page.evaluate(() => { window.alert = () => window.__report(JSON.stringify(window.__FS)); });
  await a.page.click('#deleteAll');
  await a.page.waitForFunction(() => false, null, { timeout: 3000 }).catch(() => {});
  assert.ok(snapshot, 'deletion finished');
  const fs = JSON.parse(snapshot);
  assert.deepEqual(['items', 'kv', 'blobs'].map(s => Object.keys(fs[s] || {}).length), [0, 0, 0]);
  await a.ctx.close();
});

test('no automatic accessibility violations (WCAG 2.1 AA) on the main screens and the legal pages', async () => {
  const AXE = require('fs').readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
  const a = await app();
  const p = a.page;
  const found = [];
  const audit = async where => {
    await p.addScriptTag({ content: AXE });
    const v = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] })).violations.map(x => x.id + ': ' + x.nodes.slice(0, 2).map(n => n.target.join(' ')).join(', ')));
    for (const x of v) found.push(where + ' → ' + x);
  };
  await a.open('closet');
  await seed(p, a.dbName, [KEY, ['kv', 'wishlist', [{ id: 'w1', title: 'ג׳קט', store: 'גולף', price: '₪1', url: 'https://golf.co.il/x', region: 'il', at: 1 }]]]);
  for (const tab of ['closet', 'add', 'today', 'stylist', 'boards', 'tryon', 'shop', 'settings']) { await a.open(tab); await audit(tab); }
  await p.click('#a11yBtn'); await audit('accessibility menu');
  for (const page of ['privacy', 'terms', 'accessibility']) { await p.goto(srv.url + 'legal/' + page + '.html'); await audit(page); }
  assert.deepEqual(found, []);
  await a.ctx.close();
});

test('pictures from the account: the closet shows at once and pictures download in parallel', async () => {
  const looks = [], blobs = {};
  for (let i = 0; i < 24; i++) { const id = 'pic' + String(i).padStart(6, '0'); looks.push({ id: 'look' + i, img: id, saved: true, at: 100 - i }); blobs[id] = { type: 'image/jpeg', data: img.lookB64 }; }
  const a = await app({ cloud: { kv: { tryons: { json: JSON.stringify(looks) } }, blobs } });
  await a.ctx.addInitScript(() => { window.__delay = 250; });
  const t0 = Date.now();
  await a.open('tryon');
  await a.page.waitForFunction(() => document.querySelectorAll('.lthumb').length === 24, null, { timeout: 4000 });
  const shownAfter = Date.now() - t0;
  await a.page.waitForFunction(() => [...document.querySelectorAll('.lthumb img')].every(i => i.naturalWidth > 0), null, { timeout: 8000 });
  const max = await a.page.evaluate(() => window.__maxConc);
  assert.ok(max >= 4, 'downloads run in parallel (max at once: ' + max + ')');
  assert.ok(shownAfter < 24 * 250, 'the album appeared before all pictures were downloaded one by one');
  const stored = await read(a.page, a.dbName, 'blobs');
  assert.equal(stored.length, 24, 'all pictures saved on the device');
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('the Gemini key follows the account to a new device, and a device-only key is uploaded', async () => {
  // new device: the key is in the account
  const a = await app({ cloud: { kv: { settings: { json: JSON.stringify({ key: 'account-key' }) } } } });
  await a.open('settings');
  await a.page.waitForFunction(() => document.querySelector('#key').value === 'account-key', null, { timeout: 5000 });
  assert.equal((await read(a.page, a.dbName, 'kv', 'settings')).key, 'account-key');
  await a.ctx.close();
  // the phone has the key, the account does not yet
  const b = await app({ cloud: { kv: { settings: { json: JSON.stringify({ images: 1 }) } } } });
  await b.page.route('**/firebase-config.js*', r => r.fulfill({ contentType: 'text/javascript', body: 'window.FIREBASE_CONFIG=null' }));
  await b.open('closet');
  await seed(b.page, b.dbName, [['kv', 'settings', { key: 'phone-key' }]]);
  await b.page.unroute('**/firebase-config.js*');
  await b.open('settings');
  await b.page.waitForTimeout(1500);
  const cloudKey = await b.page.evaluate(() => JSON.parse(window.__FS.kv.settings.json).key);
  assert.equal(cloudKey, 'phone-key');
  assert.deepEqual([...a.errors, ...b.errors], []);
  await b.ctx.close();
});

test('a device already signed in with Google goes straight in, without the welcome sheet', async () => {
  const a = await app({ cloud: { kv: {} }, noUid: true });
  await a.open('closet');
  await a.page.waitForFunction(() => localStorage.getItem('closet-uid') === 'u1', null, { timeout: 5000 });
  await a.page.waitForTimeout(1200);
  assert.equal(await a.page.locator('.sheet.open h2:has-text("ברוכה הבאה")').count(), 0, 'no welcome sheet');
  assert.equal(await a.page.evaluate(() => CLOUD.uid), 'u1', 'the app opened with the account');
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('economical / quality picks the image model', async () => {
  const a = await app();
  const models = ['gemini-2.5-flash-image', 'gemini-3.1-flash-image', 'gemini-3.1-flash-lite-image', 'gemini-3-pro-image-preview', 'gemini-3-flash']
    .map(id => ({ name: 'models/' + id, displayName: id, supportedGenerationMethods: ['generateContent'] }));
  await a.ctx.route(/\/v1beta\/models(\?|$)/, r => r.fulfill({ json: { models } }));
  await a.open('settings');
  await seed(a.page, a.dbName, [['kv', 'settings', { key: 'k1' }]]);
  await a.open('settings');
  await a.page.waitForFunction(() => document.querySelector('#mImage').options.length > 1);
  assert.equal(await a.page.inputValue('#mImage'), 'gemini-3.1-flash-image', 'quality by default');
  assert.equal(await a.page.getAttribute('[data-tier="quality"]', 'aria-pressed'), 'true');
  await a.page.click('[data-tier="eco"]');
  assert.equal(await a.page.inputValue('#mImage'), 'gemini-3.1-flash-lite-image');
  await a.page.waitForTimeout(300);
  await a.open('settings');
  await a.page.waitForFunction(() => document.querySelector('#mImage').options.length > 1);
  assert.equal(await a.page.getAttribute('[data-tier="eco"]', 'aria-pressed'), 'true', 'the choice is remembered');
  assert.equal(await a.page.inputValue('#mImage'), 'gemini-3.1-flash-lite-image');
  await a.page.click('[data-tier="quality"]');
  assert.equal(await a.page.inputValue('#mImage'), 'gemini-3.1-flash-image');
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('security: unsafe links and saved HTML from storage are neutralized', async () => {
  const a = await app();
  await a.open('closet');
  const evil = '<img src="x" onerror="window.__pwned=1"><a href="javascript:window.__pwned=2" class="bad">x</a><img src="https://ok.example/p.jpg" onerror="this.remove()"><script>window.__pwned=3</script>';
  await seed(a.page, a.dbName, [
    ['kv', 'wishlist', [{ id: 'w1', title: 'Dress', url: 'javascript:window.__pwned=4', image: 'javascript:1', store: 'X', at: 1 }]],
    ['kv', 'tryons', [{ id: 'r1', img: 'b1', saved: true, at: 1 }]],
    ['kv', 'tryfinds', { r1: { html: evil, store: {} } }],
  ]);
  await a.page.evaluate(h => localStorage.setItem('closet-ui', JSON.stringify({ at: Date.now(), hash: '#stylist', out: { html: h, keys: {} } })), evil);
  await a.open('');
  await a.page.waitForTimeout(600);
  assert.equal(await a.page.locator('#out a.bad[href^="javascript"]').count(), 0, 'stylist restore is cleaned');
  await a.open('shop');
  const hrefs = await a.page.$$eval('.witem a', l => l.map(x => x.getAttribute('href')));
  assert.ok(hrefs.length && hrefs.every(h => !/^javascript/i.test(h)), 'wishlist has no javascript: links ' + hrefs);
  await a.open('tryon');
  await a.page.evaluate(() => openLook('r1'));
  await a.page.waitForTimeout(500);
  assert.ok(await a.page.locator('.tfound').count() > 0, 'saved results shown');
  const kept = await a.page.evaluate(() => [...document.querySelectorAll('.tfound img')].map(i => i.getAttribute('onerror')));
  assert.ok(kept.every(v => v === null || v === 'this.remove()'), 'only the app\'s own onerror is kept');
  assert.equal(await a.page.evaluate(() => window.__pwned), undefined, 'no injected code ran');
  const intent = await a.page.evaluate(() => { const u = amzAppUrl('https://www.amazon.com/dp/X#Intent;S.x=1;end'); return u; });
  assert.ok(!/dp\/X#Intent;S\.x/.test(intent), 'amazon path cannot inject intent parameters');
  await a.ctx.close();
});

test('free pictures: a signed-in account without a key uses the server and its credits', async () => {
  const a = await app({ cloud: { kv: {} } });
  await a.ctx.addInitScript(() => { window.__CR = { granted: 20, used: 18 }; });
  await a.open('closet');
  await seed(a.page, a.dbName, [['blobs', 'garm0001x', blob(img.resultB64, 'image/png')], ['items', 'itm00001', item('itm00001', 'garm0001x')]]);
  await a.open('settings');
  await a.page.waitForFunction(() => /נשארו 2 מתוך 20/.test(document.querySelector('#freeBox')?.textContent || ''), null, { timeout: 6000 });
  assert.equal(await a.page.evaluate(() => location.hash), '#settings');
  await a.open('tryon');
  await a.page.setInputFiles('#meFile', img.person);
  await a.page.waitForTimeout(500);
  const tryOnce = async () => { await a.page.evaluate(() => goTry(['itm00001'])); };
  await tryOnce();
  await a.page.waitForFunction(() => window.__CR.used === 19, null, { timeout: 8000 });
  await a.page.waitForSelector('.lookpage', { timeout: 8000 });
  assert.equal(a.gemini.images, 1, 'the picture was made through the server');
  assert.equal(await a.page.evaluate(() => FREE.left), 1);
  await a.page.evaluate(() => closeSheet?.());
  await tryOnce();
  await a.page.waitForFunction(() => window.__CR.used === 20, null, { timeout: 8000 });
  await a.page.waitForTimeout(800);
  await a.page.evaluate(() => closeSheet?.());
  await tryOnce();
  await a.page.waitForFunction(() => /נגמרו התמונות החינמיות/.test(document.body.innerText), null, { timeout: 8000 });
  assert.equal(a.gemini.images, 2, 'no picture without credits');
  assert.equal(await a.page.evaluate(() => FREE.left), 0);
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('free pictures: a guest is invited to sign in instead of being sent to paste a key', async () => {
  const a = await app();
  await a.open('settings');
  assert.match(await a.page.textContent('#freeBox'), /20 תמונות AI בחינם/);
  assert.match(await a.page.textContent('#banner'), /20 תמונות AI בחינם/);
  await a.ctx.close();
});

test('home page: a first visit shows what Lookli is, and "peek without an account" opens the closet', async () => {
  const a = await app({ noUid: true });
  await a.page.goto(srv.url + '?fresh=1');
  await a.page.waitForSelector('#v-home:not([hidden])', { timeout: 8000 });
  assert.equal(await a.page.evaluate(() => location.hash), '#home');
  assert.equal(await a.page.$eval('#tabs', e => getComputedStyle(e).display), 'none');
  assert.equal(await a.page.locator('#v-home [data-login]').count(), 2);
  assert.ok(await a.page.locator('#v-home .hero [data-demo]').isVisible(), 'try it without signing up, right in the first screen');
  await a.page.click('#v-home [data-guest]');
  await a.page.waitForSelector('#v-closet:not([hidden])', { timeout: 8000 });
  assert.equal(await a.page.evaluate(() => location.hash), '#closet');
  assert.equal(await a.page.evaluate(() => localStorage.getItem('closet-guest')), '1');
  await a.page.reload();
  await a.page.waitForTimeout(800);
  assert.equal(await a.page.evaluate(() => location.hash), '#closet', 'returning guests are not sent to the home page');
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('holiday planner: weather for every city and day, one look per day, a packing list', async () => {
  const a = await app();
  await a.open('closet');
  await seed(a.page, a.dbName, [KEY, ['blobs', 'garm0001x', blob(img.resultB64, 'image/png')], ['blobs', 'garm0002x', blob(img.resultB64, 'image/png')],
    ['items', 'itm00001', item('itm00001', 'garm0001x', { name: 'ג׳ינס' })], ['items', 'itm00002', item('itm00002', 'garm0002x', { name: 'חולצה לבנה' })]]);
  const day = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const asked = [];
  await a.page.route(/geocoding-api\.open-meteo\.com/, r => { const n = new URL(r.request().url()).searchParams.get('name'); r.fulfill({ json: { results: [{ name: n, latitude: n === 'מלאגה' ? 36.7 : 40.4, longitude: -4 }] } }); });
  await a.page.route(/(api|archive-api)\.open-meteo\.com\/v1\/(forecast|archive)/, r => { const u = new URL(r.request().url()); asked.push(u.hostname);
    const s = u.searchParams.get('start_date'), e = u.searchParams.get('end_date'), time = [];
    for (let d = new Date(s + 'T12:00:00'); d <= new Date(e + 'T12:00:00'); d.setDate(d.getDate() + 1)) time.push(d.toISOString().slice(0, 10));
    const hot = u.searchParams.get('latitude') === '36.7';
    r.fulfill({ json: { daily: { time, temperature_2m_max: time.map(() => hot ? 24 : 15), temperature_2m_min: time.map(() => hot ? 16 : 6), weather_code: time.map(() => hot ? 0 : 61), precipitation_probability_max: time.map(() => hot ? 5 : 70) } } }); });
  let prompt = '';
  await a.page.route('https://generativelanguage.googleapis.com/**', r => { const t = r.request().postDataJSON()?.contents?.[0]?.parts?.at(-1)?.text || '';
    if (!/TRIP PLAN/.test(t)) return r.fallback();
    prompt = t; const n = [...t.matchAll(/^(\d+) \| \d{4}-/gm)].length;
    r.fulfill({ json: { candidates: [{ content: { parts: [{ text: JSON.stringify({ summary: 'חם במלאגה וגשום במדריד', days: Array.from({ length: n }, (_, k) => ({ day: k + 1, title: 'לוק ' + (k + 1), itemIds: ['itm00001', 'itm00002'], why: 'מתאים', tip: '', missing: null })) }) }] } }] } }); });
  await a.open('today');
  assert.equal(await a.page.$eval('#foldTrip', d => d.open), false, 'the holiday card starts closed when no trip is planned');
  await a.page.click('#foldTrip > summary');
  await a.page.fill('#tripStops [data-tf=city]', 'מלאגה');
  await a.page.fill('#tripStops [data-tf=from]', day(1));
  await a.page.fill('#tripStops [data-tf=to]', day(2));
  await a.page.click('#tripAdd');
  assert.equal(await a.page.inputValue('#tripStops .tripstop:nth-child(2) [data-tf=from]'), day(2), 'the next city starts where the last one ended');
  await a.page.fill('#tripStops .tripstop:nth-child(2) [data-tf=city]', 'מדריד');
  await a.page.fill('#tripStops .tripstop:nth-child(2) [data-tf=to]', day(20));
  await a.page.click('#tripGo');
  await a.page.waitForSelector('.tripday .look', { timeout: 15000 });
  assert.equal(await a.page.locator('.tripday').count(), 20, 'one day each, the shared travel day once');
  assert.match(prompt, /מלאגה -> מדריד \(travel day\)/);
  assert.match(prompt, /typical for the season/, 'days past the forecast use last year');
  assert.ok(asked.includes('archive-api.open-meteo.com') && asked.includes('api.open-meteo.com'));
  assert.match(await a.page.locator('.tripday').first().textContent(), /מלאגה[\s\S]*16°–24°/);
  assert.match(await a.page.textContent('.tripsum'), /רשימת אריזה · 2 פריטים/);
  // tidy results: only the first day is open, all can be opened and closed, and the results can be closed
  assert.equal(await a.page.locator('.tripday[open]').count(), 1);
  assert.equal(await a.page.isVisible('#tripForm'), false, 'the form folds away under the results');
  await a.page.click('#tripAll');
  assert.equal(await a.page.locator('.tripday[open]').count(), 20);
  await a.page.click('#tripAll');
  assert.equal(await a.page.locator('.tripday[open]').count(), 0);
  await a.page.click('#tripClose');
  assert.equal(await a.page.locator('.tripday').count(), 0);
  assert.equal(await a.page.isVisible('#tripForm'), true);
  await a.open('today');
  assert.equal(await a.page.$eval('#foldTrip', d => d.open), true, 'a planned trip opens its card');
  assert.match(await a.page.textContent('#tripHint'), /מלאגה ← מדריד/);
  assert.equal(await a.page.inputValue('#tripStops .tripstop:nth-child(2) [data-tf=city]'), 'מדריד', 'the plan is remembered');
  assert.deepEqual(a.errors, []);
});

test('language: Hebrew in Israel, English elsewhere, and the visitor can switch', async () => {
  const heb = page => page.evaluate(() => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) if (/[\u0590-\u05FF]/.test(n.nodeValue) && !n.parentElement.closest('[translate=no],script,style,textarea')) out.push(n.nodeValue.trim());
    document.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(e => ['placeholder', 'aria-label', 'title', 'alt'].forEach(k => { const v = e.getAttribute(k); if (v && /[\u0590-\u05FF]/.test(v)) out.push(k + ': ' + v); }));
    return out; });
  // in Israel (Israeli time zone) the site is in Hebrew, even with an English browser
  const il = await app({ lang: 'auto', timezoneId: 'Asia/Jerusalem', locale: 'en-US' });
  await il.open('home');
  assert.equal(await il.page.evaluate(() => [document.documentElement.lang, document.documentElement.dir].join()), 'he,rtl');
  assert.match(await il.page.textContent('#v-home'), /הארון שלך/);
  await il.open('today');
  assert.equal(await il.page.inputValue('#dCity'), '', 'no city guessed in Israel (one time zone for the whole country)');
  await il.ctx.close();
  // abroad: English, left to right, on every screen
  const a = await app({ lang: 'auto', timezoneId: 'Europe/London', locale: 'en-GB' });
  await a.open('closet');
  await seed(a.page, a.dbName, [KEY, ['blobs', 'garm0001x', blob(img.resultB64, 'image/png')], ['items', 'itm00001', item('itm00001', 'garm0001x', { name: 'Jeans' })]]);
  for (const tab of ['home', 'closet', 'add', 'today', 'stylist', 'boards', 'tryon', 'shop', 'settings']) {
    await a.open(tab);
    assert.deepEqual(await heb(a.page), [], 'no Hebrew left on ' + tab);
  }
  assert.equal(await a.page.evaluate(() => [document.documentElement.lang, document.documentElement.dir].join()), 'en,ltr');
  assert.match(await a.page.getAttribute('.legallinks a', 'href'), /privacy-en\.html/, 'the English legal pages');
  // a message made in code is translated too
  await a.page.evaluate(() => toast('נשמר'));
  assert.equal(await a.page.textContent('#toast'), 'Saved');
  // the AI is asked to answer in English
  await a.open('stylist');
  await a.page.click('#go');
  await a.page.waitForSelector('#out .look');
  assert.match(a.gemini.prompts.at(-1), /LANGUAGE: write every free-text field[^]*in English/);
  // the city comes from the time zone
  await a.open('today');
  assert.equal(await a.page.inputValue('#dCity'), 'London');
  // switching to Hebrew in Settings is remembered
  await a.open('settings');
  assert.equal(await a.page.getAttribute('[data-lang="en"]', 'aria-pressed'), 'true');
  await a.page.click('[data-lang="he"]');
  await a.page.waitForTimeout(800);
  await a.open('home');
  assert.equal(await a.page.evaluate(() => document.documentElement.dir), 'rtl');
  assert.equal(await a.page.getAttribute('[data-lang="he"]', 'aria-pressed'), 'true');
  assert.deepEqual(a.errors, []);
});

test('usage events are anonymous: the feature name only, never names, photos or text', async () => {
  const a = await app();
  await a.ctx.addInitScript(() => { window.__ev = []; window.gtag = (...x) => window.__ev.push(x); });
  await a.open('closet');
  await seed(a.page, a.dbName, [KEY, ['blobs', 'garm0001x', blob(img.resultB64, 'image/png')], ['items', 'itm00001', item('itm00001', 'garm0001x', { name: 'מעיל סודי' })]]);
  await a.open('stylist');
  await a.page.fill('#sNotes', 'טקסט פרטי');
  await a.page.click('#go');
  await a.page.waitForSelector('#out .look');
  await a.page.click('[data-worelook]');
  const ev = await a.page.evaluate(() => window.__ev);
  const names = ev.filter(x => x[0] === 'event').map(x => x[1]);
  assert.ok(names.includes('view_tab') && names.includes('stylist_looks') && names.includes('wore_today'), names.join());
  const all = JSON.stringify(ev);
  assert.ok(!/מעיל סודי|טקסט פרטי|itm00001|data:image/.test(all), 'no content in the events');
  assert.deepEqual(a.errors, []);
});

test('language: Hindi in India, with English for anything not yet translated, and no Hebrew', async () => {
  const a = await app({ lang: 'auto', timezoneId: 'Asia/Kolkata', locale: 'en-IN' });
  await a.open('home');
  assert.equal(await a.page.evaluate(() => [window.LANG, document.documentElement.lang, document.documentElement.dir].join()), 'hi,hi,ltr');
  assert.match(await a.page.textContent('#v-home'), /[\u0900-\u097F]/, 'Hindi text on the home page');
  for (const tab of ['home', 'closet', 'add', 'today', 'stylist', 'tryon', 'settings']) {
    await a.open(tab);
    const left = await a.page.evaluate(() => { const out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) if (/[\u0590-\u05FF]/.test(n.nodeValue) && !n.parentElement.closest('[translate=no],script,style,textarea')) out.push(n.nodeValue.trim());
      document.querySelectorAll('[placeholder],[aria-label],[title],[alt]').forEach(e => ['placeholder', 'aria-label', 'title', 'alt'].forEach(k => { const v = e.getAttribute(k); if (v && /[\u0590-\u05FF]/.test(v)) out.push(k + ': ' + v); }));
      return out; });
    assert.deepEqual(left, [], 'no Hebrew left on ' + tab);
  }
  assert.equal(await a.page.getAttribute('[data-lang="hi"]', 'aria-pressed'), 'true');
  assert.doesNotMatch(await a.page.textContent('#v-settings'), /Version \d/, 'patterns with numbers are in Hindi too');
  await a.page.click('[data-lang="en"]');
  await a.page.waitForFunction(() => window.LANG === 'en');
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('try-it-now demo on the home page: ready looks with no account and no AI call', async () => {
  const a = await app({ noUid: true });
  await a.open('home');
  await a.page.click('[data-demo-occ]');
  await a.page.waitForSelector('#demoOut .look');
  assert.equal(await a.page.locator('#demoOut .look').count(), 2);
  assert.ok(await a.page.locator('#demoOut [data-login]').isVisible(), 'sign-in invitation under the looks');
  assert.equal(a.calls ? a.calls.length : 0, 0, 'no AI call');
  await a.open('closet');
  await a.page.click('#v-closet [data-demo]');
  await a.page.waitForFunction(() => location.hash === '#home');
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('new closets: progress to the first look, one tap to get it, measured once', async () => {
  const a = await app();
  await a.ctx.addInitScript(() => { window.__ev = []; window.gtag = (...x) => window.__ev.push(x); });
  await a.open('add');
  assert.match(await a.page.textContent('#v-add .firstlook'), /עוד 3 בגדים/);
  await seed(a.page, a.dbName, [KEY, ['blobs', 'garm0001x', blob(img.resultB64, 'image/png')], ['items', 'itm00001', item('itm00001', 'garm0001x')]]);
  await a.open('closet');
  assert.match(await a.page.textContent('#v-closet .firstlook'), /עוד 2 בגדים/);
  await seed(a.page, a.dbName, [KEY, ['blobs', 'garm0001x', blob(img.resultB64, 'image/png')], ['items', 'itm00001', item('itm00001', 'garm0001x')], ['items', 'itm00002', item('itm00002', 'garm0001x')], ['items', 'itm00003', item('itm00003', 'garm0001x')]]);
  await a.open('closet');
  await a.page.click('#v-closet [data-firstgo]');
  await a.page.waitForSelector('#out .look');
  const names = (await a.page.evaluate(() => window.__ev)).filter(x => x[0] === 'event').map(x => x[1]);
  assert.ok(names.includes('first_look_ready') && names.filter(n => n === 'first_look').length === 1, names.join());
  await a.open('closet');
  assert.equal((await a.page.textContent('#v-closet .firstlook')).trim(), '', 'the card is gone after the first look');
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('variety: the stylist sees how often each item was suggested and the recent outfits, in a new order', async () => {
  const a = await app();
  await a.open('closet');
  await seed(a.page, a.dbName, [KEY, ['blobs', 'garm0001x', blob(img.resultB64, 'image/png')], ['items', 'itm00001', item('itm00001', 'garm0001x')], ['items', 'itm00002', item('itm00002', 'garm0001x')]]);
  await a.open('stylist');
  await a.page.click('#go');
  await a.page.waitForSelector('#out .look');
  await a.page.click('#go');
  await a.page.waitForSelector('#out .look');
  const p = a.gemini.prompts.filter(t => /WARDROBE \(id/.test(t));
  assert.ok(p.length >= 2);
  assert.match(p[0], /\| suggested\)/);
  assert.doesNotMatch(p[0], /RECENTLY SHOWN OUTFITS/, 'nothing to avoid the first time');
  assert.match(p[1], /RECENTLY SHOWN OUTFITS \(do not repeat[^\n]*\[itm0000/);
  assert.match(p[1], /itm00001 \|[^\n]*\| [1-9]\d*\n|itm00001 \|[^\n]*\| [1-9]\d*$/m, 'the count went up');
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('variety: a look already shown is replaced by a new one when the stylist offered more', async () => {
  const a = await app();
  await a.open('stylist');
  const r = await a.page.evaluate(() => {
    localStorage.setItem('lookli-sugg', JSON.stringify({ recent: [['a', 'b'], ['a', 'b'], ['a', 'b']] }));
    const L = (...ids) => ({ title: ids.join(''), items: ids.map(id => ({ id })) });
    const out = pickFresh([L('a', 'b'), L('a', 'c'), L('d', 'e'), L('f', 'g'), L('d', 'e', 'h')]);
    return out.map(x => x.title);
  });
  assert.equal(r.length, 3);
  assert.ok(!r.includes('ab'), 'the look shown last time is not shown again: ' + r);
  assert.ok(!(r.includes('de') && r.includes('deh')), 'two almost identical looks are not shown together: ' + r);
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('variety: a good look may come back, but only after a few other requests', async () => {
  const a = await app();
  await a.open('stylist');
  const r = await a.page.evaluate(() => {
    const L = (...ids) => ({ title: ids.join(''), items: ids.map(id => ({ id })) });
    const fill = n => Array.from({ length: n }, (_, i) => ['x' + i, 'y' + i]);
    localStorage.setItem('lookli-sugg', JSON.stringify({ recent: [...fill(5), ['a', 'b']] }));
    const soon = pickFresh([L('a', 'b'), L('c', 'd'), L('e', 'f'), L('g', 'h')]).map(x => x.title);
    localStorage.setItem('lookli-sugg', JSON.stringify({ recent: [...fill(13), ['a', 'b']] }));
    const later = pickFresh([L('a', 'b'), L('c', 'd'), L('e', 'f')], 3).map(x => x.title);
    rememberLooks(Array.from({ length: 40 }, (_, i) => L('z' + i)));
    return { soon, later, kept: JSON.parse(localStorage.getItem('lookli-sugg')).recent.length };
  });
  assert.ok(!r.soon.includes('ab'), 'shown a moment ago: not again ' + r.soon);
  assert.ok(r.later.includes('ab'), 'shown long ago: may come back ' + r.later);
  assert.equal(r.kept, 30, 'only the last 30 looks are remembered');
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('body shape from tape measurements: result, flattering pieces, and the stylist takes it into account', async () => {
  const a = await app();
  await a.open('closet');
  await seed(a.page, a.dbName, [KEY, ['blobs', 'garm0001x', blob(img.resultB64, 'image/png')], ['items', 'itm00001', item('itm00001', 'garm0001x')], ['items', 'itm00002', item('itm00002', 'garm0001x')]]);
  await a.open('stylist');
  await a.page.click('[data-bodytab="tape"]');
  await a.page.fill('#bB', '88'); await a.page.fill('#bW', '68'); await a.page.fill('#bJ', '84'); await a.page.fill('#bH', '104');
  await a.page.click('#bodyCalc');
  await a.page.waitForSelector('.bodyres');
  assert.match(await a.page.textContent('.bodyres'), /מבנה הגוף שלך: אגס/);
  assert.match(await a.page.textContent('.bodyres'), /חצאית בגזרת A/);
  const sz = await a.page.textContent('.bodysizes');
  assert.match(sz, /חולצות ועליוניות: S/); assert.match(sz, /מכנסיים וחצאיות: L/); assert.match(sz, /W32/);
  await a.page.click('#go');
  await a.page.waitForSelector('#out .look');
  const p = a.gemini.prompts.filter(t => /WARDROBE \(id/.test(t)).pop();
  assert.match(p, /CLIENT BODY SHAPE: pear/);
  assert.match(p, /hips 104 cm/);
  assert.match(p, /Never mention weight/);
  // kept after a reload, and can be deleted
  await a.page.reload(); await a.open('stylist');
  assert.match(await a.page.textContent('.bodyres'), /אגס/);
  await a.page.click('[data-bodydel]');
  await a.page.waitForSelector('#bodyCalc', { state: 'attached' });
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('body shape rules from measurements', async () => {
  const a = await app();
  await a.open('stylist');
  const r = await a.page.evaluate(() => [
    bodyFromTape({ b: 92, w: 68, j: 84, h: 94 }),
    bodyFromTape({ b: 88, w: 68, j: 84, h: 104 }),
    bodyFromTape({ b: 104, w: 80, j: 88, h: 92 }),
    bodyFromTape({ b: 90, w: 80, j: 86, h: 92 }),
    bodyFromTape({ b: 104, w: 98, j: 100, h: 100 })]);
  assert.deepEqual(r, ['hourglass', 'pear', 'inverted', 'rectangle', 'apple']);
  await a.ctx.close();
});

test('tinder for clothes: swipe looks (some with a new piece), learn a style DNA, recommend buys, and teach the stylist', async () => {
  const a = await app();
  await a.ctx.addInitScript(() => { window.__ev = []; window.gtag = (...x) => window.__ev.push(x); });
  await a.open('closet');
  await seed(a.page, a.dbName, [KEY, ['blobs', 'garm0001x', blob(img.resultB64, 'image/png')], ['items', 'itm00001', item('itm00001', 'garm0001x')], ['items', 'itm00002', item('itm00002', 'garm0001x')]]);
  await a.open('stylist');
  await a.page.click('[data-swstart]');
  await a.page.waitForSelector('.swcard');
  assert.match(await a.page.textContent('#swCount'), /1 \/ 3/);
  await a.page.click('[data-swno]');
  await a.page.waitForFunction(() => /2 \/ 3/.test(document.querySelector('#swCount').textContent));
  assert.ok(await a.page.locator('.swcard .newtile').isVisible(), 'a new piece she does not own is on the card');
  await a.page.click('[data-swyes]');
  await a.page.waitForFunction(() => /3 \/ 3/.test(document.querySelector('#swCount').textContent));
  // a real swipe gesture to the right
  const box = await a.page.locator('.swcard').boundingBox();
  await a.page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await a.page.mouse.down();
  await a.page.mouse.move(box.x + box.width / 2 + 160, box.y + box.height / 2, { steps: 8 }); await a.page.mouse.up();
  await a.page.waitForSelector('.dna');
  assert.match(await a.page.textContent('.dna'), /רומנטית/);
  assert.match(await a.page.textContent('.dna'), /חצאית סאטן ורודה/);
  assert.doesNotMatch(await a.page.textContent('.dna'), /itm0000/, 'no item ids in the text');
  const dnaPrompt = a.gemini.prompts.find(t => /describe the client's style DNA/.test(t));
  assert.match(dnaPrompt, /LIKED: [^\n]*לוק עם חדש \(romantic\) \+ new: חצאית סאטן ורודה/);
  assert.match(dnaPrompt, /DISLIKED: [^\n]*לוק מהארון/);
  await a.page.click('#panel .dna [data-close]');
  // the taste stays on the stylist page and goes into every stylist request
  assert.match(await a.page.textContent('#swTaste'), /ה-DNA הסגנוני שלך/);
  await a.page.click('#go');
  await a.page.waitForSelector('#out .look');
  const p = a.gemini.prompts.filter(t => /WARDROBE \(id/.test(t) && /Create \d+ distinct/.test(t)).pop();
  assert.match(p, /CLIENT TASTE \(learned from her swipes\): loves soft romantic pieces/);
  const names = (await a.page.evaluate(() => window.__ev)).filter(x => x[0] === 'event').map(x => x[1]);
  assert.ok(names.includes('swipe_round') && names.includes('taste_dna'), names.join());
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('tinder for clothes with an empty closet plays on the sample closet of real catalog photos', async () => {
  const a = await app();
  await a.open('closet');
  await seed(a.page, a.dbName, [KEY]);
  await a.open('stylist');
  await a.page.click('[data-swstart]');
  await a.page.waitForSelector('.swcard');
  assert.match(await a.page.textContent('.swsample'), /ארון לדוגמה/);
  const src = await a.page.getAttribute('.swcard .tile img', 'src');
  assert.match(src, /^demo\/\w+\.jpg$/);
  const p = a.gemini.prompts.find(t => /running a "swipe" game/.test(t));
  assert.match(p, /SAMPLE closet/);
  assert.match(p, /smpshirt \| חולצה מכופתרת לבנה/);
  for (let i = 0; i < 3; i++) { await a.page.click('[data-swyes]'); await a.page.waitForTimeout(300); }
  await a.page.waitForSelector('.dna');
  assert.match(a.gemini.prompts.find(t => /style DNA/.test(t)), /starter pieces for a capsule wardrobe/);
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('tinder for clothes: a new piece she swiped left on is never recommended', async () => {
  const a = await app({ gemini: {} });
  await a.open('closet');
  await seed(a.page, a.dbName, [KEY, ['blobs', 'garm0001x', blob(img.resultB64, 'image/png')], ['items', 'itm00001', item('itm00001', 'garm0001x')], ['items', 'itm00002', item('itm00002', 'garm0001x')]]);
  await a.open('stylist');
  await a.page.click('[data-swstart]');
  await a.page.waitForSelector('.swcard');
  await a.page.click('[data-swyes]'); await a.page.waitForTimeout(300);
  await a.page.click('[data-swno]'); await a.page.waitForTimeout(300);   // the look with the pink satin skirt
  await a.page.click('[data-swyes]');
  await a.page.waitForSelector('.dna');
  // the mock recommends the pink satin skirt: it is filtered out, and the stylist was told never to suggest it
  assert.doesNotMatch(await a.page.textContent('.dna'), /חצאית סאטן ורודה/);
  assert.match(a.gemini.prompts.find(t => /style DNA/.test(t)), /NEVER recommend[^\n]*חצאית סאטן ורודה/);
  await a.page.click('#panel .dna [data-close]');
  assert.doesNotMatch(await a.page.textContent('#swTaste'), /חצאית סאטן ורודה/);
  // every stylist request knows it, and the next swipe round does not bring it back
  await a.page.click('#go'); await a.page.waitForSelector('#out .look');
  assert.match(a.gemini.prompts.filter(t => /Create \d+ distinct/.test(t)).pop(), /NEVER recommend[^\n]*חצאית סאטן ורודה/);
  await a.page.click('[data-swstart]'); await a.page.waitForSelector('.swcard');
  assert.equal(await a.page.evaluate(() => SW.deck.some(L => L.new && /סאטן/.test(L.new.name))), false);
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('usage counting: a device can opt out, first_look_ready is counted once, and an empty closet offers the swipe game', async () => {
  const a = await app();
  await a.ctx.addInitScript(() => { window.__ev = []; window.gtag = (...x) => window.__ev.push(x); });
  await a.open('closet');
  await seed(a.page, a.dbName, [KEY]);
  await a.page.reload(); await a.open('closet');
  await a.page.click('[data-emptyswipe]');
  await a.page.waitForSelector('.swcard');
  assert.match(await a.page.textContent('.swsample'), /ארון לדוגמה/);
  await a.page.click('#panel [data-close]');
  // three items: the ready card is counted once per device, even after reloads
  await seed(a.page, a.dbName, [['blobs', 'garm0001x', blob(img.resultB64, 'image/png')], ...['itm00001', 'itm00002', 'itm00003'].map(id => ['items', id, item(id, 'garm0001x')])]);
  for (let i = 0; i < 2; i++) { await a.page.reload(); await a.open('closet'); await a.page.waitForSelector('.firstbox.ready'); }
  assert.equal(await a.page.evaluate(() => localStorage.getItem('lookli-first-ready')), '1');
  // opting out in settings
  await a.open('settings');
  await a.page.check('#noStats');
  assert.equal(await a.page.evaluate(() => localStorage.getItem('lookli-noanalytics')), '1');
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('several items found in a photo: catalog photos are made, then she taps the ones that go into the closet', async () => {
  const found = ['חולצה לבנה', 'ג׳ינס כחול', 'מגפונים'].map(name => ({ name, description: 'תיאור', category: 'חולצה', colors: [], style: [], seasons: [], occasions: [] }));
  const a = await app({ gemini: { found } });
  await a.open('closet');
  await seed(a.page, a.dbName, [KEY]);
  await a.page.reload(); await a.open('add');
  await a.page.setInputFiles('#files', img.person);
  await a.page.click('#pending .go1');
  await a.page.waitForSelector('.pickgrid');
  assert.equal(await a.page.locator('.pickitem img').count(), 3, 'a catalog photo for every item found');
  assert.equal(a.gemini.images, 3);
  assert.equal(await a.page.isDisabled('[data-pickgo]'), true, 'nothing picked yet');
  await a.page.locator('.pickitem').nth(0).click();
  await a.page.locator('.pickitem').nth(2).click();
  assert.equal(await a.page.getAttribute('.pickitem >> nth=0', 'aria-pressed'), 'true');
  assert.equal(await a.page.getAttribute('.pickitem >> nth=1', 'aria-pressed'), 'false');
  assert.match(await a.page.textContent('[data-pickgo]'), /\(2\)/);
  await a.page.click('[data-pickgo]');
  await a.page.waitForFunction(() => /הושלם: 2/.test(document.querySelector('#jobs .st').textContent));
  await a.open('closet');
  assert.match(await a.page.textContent('#count'), /2/);
  // the add tab is not in the bottom bar any more
  assert.equal(await a.page.locator('#tabs a[href="#add"]').count(), 0);
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('inside the Facebook / Instagram built-in browser, sign-in explains how to open the site in a real browser', async () => {
  const ctx = await browser.newContext({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [FBAN/FBIOS;FBAV/480.0]', viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Jerusalem' });
  await ctx.addInitScript(() => { window.__ev = []; window.gtag = (...x) => window.__ev.push(x); });
  const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.goto(srv.url + '?fresh=1');
  await page.waitForSelector('#v-home:not([hidden])', { timeout: 8000 });
  assert.match(await page.textContent('.inappbar'), /פתחי את האתר בדפדפן/);
  await page.click('#v-home .hero [data-login]');
  await page.waitForSelector('#panel [data-copylink]');
  assert.match(await page.textContent('#panel'), /Facebook[\s\S]*פתיחה בספארי/);
  const ev = (await page.evaluate(() => window.__ev)).filter(x => x[0] === 'event').map(x => x[1]);
  assert.ok(ev.includes('inapp_login') && ev.includes('inapp_visit'), ev.join());
  assert.deepEqual(errors, []);
  await ctx.close();
});

test('stylist quality: one patterned piece per look, patterns are in the wardrobe list, and a clashing look is never shown', async () => {
  const a = await app();
  await a.open('closet');
  await seed(a.page, a.dbName, [KEY, ['blobs', 'garm0001x', blob(img.resultB64, 'image/png')],
    ['items', 'itm00001', item('itm00001', 'garm0001x', { name: 'מכנסי פסים אדום לבן', pattern: 'פסים' })],
    ['items', 'itm00002', item('itm00002', 'garm0001x', { name: 'חולצת פסים שחור אפור', pattern: 'פסים' })],
    ['items', 'itm00003', item('itm00003', 'garm0001x', { name: 'חולצה לבנה', pattern: 'חלק' })]]);
  await a.open('stylist');
  await a.page.click('#go'); await a.page.waitForSelector('#out .look');
  const p = a.gemini.prompts.filter(t => /Create \d+ distinct/.test(t)).pop();
  assert.match(p, /QUALITY BAR/); assert.match(p, /At most ONE patterned piece/);
  assert.match(p, /itm00001 \| מכנסי פסים אדום לבן \| [^|]* \| [^|]* \| פסים/);
  const r = await a.page.evaluate(() => clashFree([
    { title: 'clash', items: [S.items.find(i => i.id === 'itm00001'), S.items.find(i => i.id === 'itm00002')] },
    { title: 'fine', items: [S.items.find(i => i.id === 'itm00001'), S.items.find(i => i.id === 'itm00003')] }]).map(L => L.title));
  assert.deepEqual(r, ['fine']);
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('what I wore today: picked items are marked, and the save button stays in view with the count', async () => {
  const a = await app();
  await a.open('closet');
  await seed(a.page, a.dbName, [KEY, ['blobs', 'garm0001x', blob(img.resultB64, 'image/png')], ...Array.from({ length: 14 }, (_, k) => { const id = 'itm000' + String(k).padStart(2, '0'); return ['items', id, item(id, 'garm0001x')]; })]);
  await a.open('today');
  await a.page.click('#logToday');
  await a.page.waitForSelector('#logSave');
  assert.equal(await a.page.isDisabled('#logSave'), true);
  await a.page.locator('#panel .pick .card').nth(0).click();
  await a.page.locator('#panel .pick .card').nth(3).click();
  assert.match(await a.page.textContent('#logSave'), /\(2\)/);
  const box = await a.page.locator('#logSave').boundingBox();
  assert.ok(box && box.y + box.height <= 844, 'the save button is on the screen without scrolling');
  await a.page.click('#logSave');
  await a.page.waitForFunction(() => document.querySelector('#log .entry'));
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('security: a backup file from someone else brings only photos and plain ids', async () => {
  const a = await app();
  await a.open('settings');
  const bad = { app: 'my-closet', v: 1, blobs: { 'goodimg1': { type: 'image/svg+xml', data: img.resultB64 }, '"><img src=x onerror=alert(1)>': { type: 'image/png', data: img.resultB64 } },
    items: [{ id: 'itm00009', name: '<img src=x onerror=window.__pwned=1>', category: 'חולצה', img: 'goodimg1', cut: 'goodimg1', colors: [{ name: 'x', hex: 'red;background:url(https://evil.example/)' }] }, { id: '../../x', name: 'bad id' }],
    wishlist: [{ id: 'w1', url: 'javascript:alert(1)', title: 't' }] };
  const p = require('path').join(require('os').tmpdir(), 'evil-backup.json');
  require('fs').writeFileSync(p, JSON.stringify(bad));
  await a.page.setInputFiles('#restore', p);
  await a.page.waitForFunction(() => /השחזור הושלם/.test(document.querySelector('#bkMsg').textContent));
  const r = await a.page.evaluate(async () => ({ types: await Promise.all((await dkeys('blobs')).map(async k => [k, (await dget('blobs', k)).type])), ids: S.items.map(i => i.id), hex: S.items[0]?.colors?.[0]?.hex, wl: arr(await dget('kv', 'wishlist')).map(w => w.url) }));
  assert.deepEqual(r.types, [['goodimg1', 'image/jpeg']]);
  assert.deepEqual(r.ids, ['itm00009']);
  assert.equal(r.hex, '#999999');
  assert.deepEqual(r.wl, ['']);
  await a.open('closet');
  assert.equal(await a.page.evaluate(() => window.__pwned), undefined, 'an item name is never run as code');
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('language: the United States sees English, India Hindi, Israel Hebrew', async () => {
  const cases = [['America/New_York', 'en-US', 'en'], ['America/Los_Angeles', 'en-US', 'en'], ['Asia/Kolkata', 'en-IN', 'hi'], ['Asia/Kolkata', 'hi-IN', 'hi'], ['Asia/Jerusalem', 'he-IL', 'he'], ['Asia/Jerusalem', 'en-US', 'he'], ['Europe/London', 'en-GB', 'en']];
  for (const [tz, loc, want] of cases) {
    const a = await app({ lang: 'auto', timezoneId: tz, locale: loc, noUid: true });
    await a.page.goto(srv.url + '?fresh=1');
    await a.page.waitForSelector('#v-home:not([hidden])', { timeout: 8000 });
    await a.page.waitForTimeout(400);
    const r = await a.page.evaluate(() => [window.LANG, document.documentElement.lang || 'he', document.querySelector('#v-home .hero h2').textContent]);
    assert.equal(r[0], want, `${tz} ${loc}`);
    if (want === 'he') assert.match(r[2], /הארון שלך/); else assert.doesNotMatch(r[2], /[\u0590-\u05FF]/, `${tz}: no Hebrew left`);
    if (want === 'hi') assert.match(r[2], /[\u0900-\u097F]/);
    await a.ctx.close();
  }
});

test('feedback question: from the second visit, in the site language, once per device, the answer counted anonymously', async () => {
  for (const [lang, rx] of [['he', /מה עצר אותך מלהעלות בגדים/], ['en', /What stopped you from adding clothes/], ['hi', /कपड़े जोड़ने से/]]) {
    const a = await app({ lang });
    await a.ctx.addInitScript(() => { window.__SURVEY_DELAY = 0; window.__ev = []; window.gtag = (...x) => window.__ev.push(x); localStorage.setItem('lookli-visits', '1'); });
    await a.open('closet');
    await seed(a.page, a.dbName, [KEY]);
    await a.page.evaluate(() => sessionStorage.clear());
    await a.page.reload();
    await a.page.waitForSelector('.survey', { timeout: 8000 });
    assert.match(await a.page.textContent('.survey'), rx);
    if (lang !== 'he') assert.doesNotMatch(await a.page.textContent('.survey'), /[\u0590-\u05FF]/);
    await a.page.click('[data-survey="time"]');
    const ev = (await a.page.evaluate(() => window.__ev)).filter(x => x[0] === 'event' && x[1] === 'survey_answer');
    assert.deepEqual(ev[0][2], { kind: 'empty', reason: 'time' });
    await a.page.evaluate(() => sessionStorage.clear()); await a.page.reload(); await a.page.waitForTimeout(800);
    assert.equal(await a.page.locator('.survey').count(), 0, 'asked only once');
    assert.deepEqual(a.errors, []);
    await a.ctx.close();
  }
});

test('feedback question for a guest who came back: why she did not sign up', async () => {
  const a = await app();
  await a.ctx.addInitScript(() => { window.__SURVEY_DELAY = 1e9; localStorage.setItem('lookli-visits', '2'); });
  await a.open('home');
  await a.page.evaluate(() => { window.CLOUD = { ...CLOUD, enabled: true, uid: '' }; lookliSurvey(); });
  await a.page.waitForSelector('.survey');
  assert.match(await a.page.textContent('.survey'), /מה עצר אותך מלהירשם/);
  await a.page.click('[data-survey-x]');
  assert.equal(await a.page.locator('.survey').count(), 0);
  assert.equal(await a.page.evaluate(() => localStorage.getItem('lookli-survey')), 'closed');
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});

test('swipe: a closet photo the browser cannot show is left out of the card (no broken-image box)', async () => {
  const a = await app();
  await a.open('closet');
  await seed(a.page, a.dbName, [KEY, ['blobs', 'garm0001x', blob(img.resultB64, 'image/png')], ['blobs', 'brokenx1', blob(Buffer.from('not a picture').toString('base64'), 'image/jpeg')],
    ['items', 'itm00001', item('itm00001', 'brokenx1')], ['items', 'itm00002', item('itm00002', 'garm0001x')], ['items', 'itm00003', item('itm00003', 'garm0001x')]]);
  await a.open('stylist');
  await a.page.click('[data-swstart]');
  await a.page.waitForSelector('.swcard');
  await a.page.waitForTimeout(1000);
  const r = await a.page.evaluate(() => [...document.querySelectorAll('.swcard .collage img')].map(im => [im.getAttribute('src') ? 1 : 0, im.naturalWidth]));
  assert.ok(r.length >= 1, 'the good photos stay');
  assert.ok(r.every(([s, w]) => s && w > 0), 'no broken image left: ' + JSON.stringify(r));
  assert.deepEqual(a.errors, []);
  await a.ctx.close();
});
