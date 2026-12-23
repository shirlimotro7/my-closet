import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { decide, status, cleanRequest, LIMITS } = createRequire(import.meta.url)('../functions/lib.js');
const T = Date.UTC(2026, 11, 23, 10);

test('new accounts get 20 pictures until 100 accounts have them', () => {
  const a = decide(null, { users: 0 }, 'none', T);
  assert.equal(a.rec.granted, 20); assert.equal(a.meta.users, 1); assert.ok(a.metaChanged);
  const last = decide(null, { users: 99 }, 'none', T);
  assert.equal(last.rec.granted, 20); assert.equal(last.meta.users, 100);
  const late = decide(null, { users: 100 }, 'none', T);
  assert.equal(late.rec.granted, 0); assert.equal(late.metaChanged, false);
  const again = decide(a.rec, { users: 100 }, 'none', T);
  assert.equal(again.rec.granted, 20, 'an existing account keeps its credits'); assert.equal(again.metaChanged, false);
});

test('each picture uses one credit, and the 21st is refused', () => {
  let r = decide(null, { users: 0 }, 'none', T).rec, t = T;
  for (let i = 0; i < LIMITS.images; i++) { t += LIMITS.minGapMs; const d = decide(r, { users: 1 }, 'image', t); assert.ok(d.ok, 'picture ' + (i + 1)); r = d.rec; }
  assert.deepEqual(status(r), { granted: 20, used: 20, left: 0 });
  const d = decide(r, { users: 1 }, 'image', t + 99999);
  assert.equal(d.ok, false); assert.equal(d.msg, 'NO_CREDITS');
});

test('pictures requested too fast are refused without using a credit', () => {
  const r = decide(decide(null, {}, 'none', T).rec, {}, 'image', T + 5000).rec;
  const d = decide(r, {}, 'image', T + 5500);
  assert.equal(d.ok, false); assert.equal(d.msg, 'TOO_FAST'); assert.equal(d.rec.used, 1);
});

test('text calls are limited per day and reset the next day; accounts without credits get none', () => {
  let r = decide(null, {}, 'none', T).rec;
  for (let i = 0; i < LIMITS.textPerDay; i++) r = decide(r, {}, 'text', T).rec;
  assert.equal(decide(r, {}, 'text', T).msg, 'TEXT_LIMIT');
  assert.ok(decide(r, {}, 'text', T + 86400000).ok, 'a new day');
  const none = decide(null, { users: 100 }, 'none', T).rec;
  assert.equal(decide(none, {}, 'text', T).ok, false);
});

test('requests are cleaned: only allowed fields, models and tools', () => {
  const q = cleanRequest({ kind: 'text', model: 'gemini-3-pro', body: { contents: [{ parts: [{ text: 'hi' }] }], tools: [{ google_search: {} }, { code_execution: {} }], safetySettings: [1], x: 1 } });
  assert.equal(q.model, null, 'pro models are not allowed');
  assert.deepEqual(q.body.tools, [{ google_search: {} }]);
  assert.equal(q.body.x, undefined); assert.equal(q.body.safetySettings, undefined);
  assert.equal(cleanRequest({ kind: 'text', model: 'gemini-3-flash', body: { contents: [{}] } }).model, 'gemini-3-flash');
  assert.equal(cleanRequest({ kind: 'image', model: 'gemini-3-pro-image', body: { contents: [{}] } }).model, null, 'the server picks the picture model');
  assert.throws(() => cleanRequest({ kind: 'text', body: {} }));
  assert.throws(() => cleanRequest({ kind: 'image', body: { contents: [{ parts: [{ text: 'x'.repeat(9.5e6) }] }] } }), /too big/);
});
