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
