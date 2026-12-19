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
