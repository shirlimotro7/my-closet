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
  assert.equal(cleanRequest({ kind: 'text', model: 'gemini-3-flash', body: { contents: [{ parts: [{ text: 'x' }] }] } }).model, 'gemini-3-flash');
  assert.equal(cleanRequest({ kind: 'image', model: 'gemini-3-pro-image', body: { contents: [{ parts: [{ text: 'x' }] }] } }).model, null, 'the server picks the picture model');
  assert.throws(() => cleanRequest({ kind: 'text', body: {} }));
  assert.throws(() => cleanRequest({ kind: 'image', body: { contents: [{ parts: [{ text: 'x'.repeat(9.5e6) }] }] } }), /too big/);
});

test('server hardening: one answer per request, limits on text and on refunded failures', () => {
  const q = cleanRequest({ kind: 'image', body: { contents: [{ parts: [{ text: 'x' }] }], generationConfig: { candidateCount: 8, responseModalities: ['IMAGE'] }, tools: [{ google_search: {} }] } });
  assert.equal(q.body.generationConfig.candidateCount, 1, 'never several pictures for one credit');
  assert.deepEqual(q.body.generationConfig.responseModalities, ['IMAGE']);
  assert.equal(q.body.tools, undefined, 'no tools on picture requests');
  const t = cleanRequest({ kind: 'text', model: 'gemini-2.5-pro', body: { contents: [{ parts: [{ text: 'x' }] }], generationConfig: { maxOutputTokens: 99999 } } });
  assert.equal(t.model, null, 'no expensive models'); assert.equal(t.body.generationConfig.maxOutputTokens, 8192);
  let r = decide(null, { users: 0 }, 'none', T).rec;
  const full = decide(r, { users: 1, textDay: '2026-12-23', textAll: LIMITS.textAllPerDay }, 'text', T);
  assert.equal(full.ok, false); assert.equal(full.msg, 'TEXT_LIMIT', 'all free accounts together have a daily ceiling');
  const next = decide(r, { users: 1, textDay: '2026-12-22', textAll: LIMITS.textAllPerDay }, 'text', T);
  assert.ok(next.ok, 'the ceiling starts again each day'); assert.equal(next.meta.textAll, 1);
  const failing = decide({ ...r, fails: LIMITS.failsPerDay, textDay: '2026-12-23' }, {}, 'image', T + 99999);
  assert.equal(failing.ok, false, 'refunded failures cannot repeat without end');
});

test('server hardening: only text and photos are passed on, in limited amounts', () => {
  const q = cleanRequest({ kind: 'text', model: 'gemini-2.5-flash-preview-tts', body: { contents: [{ role: 'system', parts: [
    { text: 'hi' }, { fileData: { fileUri: 'https://www.youtube.com/watch?v=x' } }, { inlineData: { mimeType: 'video/mp4', data: 'AAAA' } }, { inlineData: { mimeType: 'image/jpeg', data: 'AAAA' } }] }],
    generationConfig: { thinkingConfig: { thinkingBudget: 24576 } } } });
  assert.deepEqual(q.body.contents, [{ role: 'user', parts: [{ text: 'hi' }, { inlineData: { mimeType: 'image/jpeg', data: 'AAAA' } }] }], 'no videos, files or links');
  assert.equal(q.body.generationConfig.thinkingConfig, undefined, 'no extra thinking');
  assert.equal(q.model, null, 'no audio models');
  assert.deepEqual(cleanRequest({ body: { contents: [{ parts: [{ text: 'x' }] }], generationConfig: { thinkingConfig: { thinkingLevel: 'low' } } } }).body.generationConfig.thinkingConfig, { thinkingLevel: 'low' });
  const many = Array.from({ length: LIMITS.maxImages + 1 }, () => ({ inlineData: { mimeType: 'image/png', data: 'A' } }));
  assert.throws(() => cleanRequest({ kind: 'image', body: { contents: [{ parts: many }] } }), /too big/);
  assert.throws(() => cleanRequest({ body: { contents: [{ parts: [{ text: 'x'.repeat(LIMITS.maxChars + 1) }] }] } }), /too big/);
  assert.throws(() => cleanRequest({ body: { contents: [{ parts: [{ fileData: {} }] }] } }), /bad request/);
});

test('the server retries without settings a model refuses (the app cannot see the error any more)', async () => {
  const { withFallbacks, publicError } = createRequire(import.meta.url)('../functions/lib.js');
  const calls = [];
  const call = async (m, b) => { calls.push([m, JSON.stringify(b.generationConfig)]);
    if (b.generationConfig.thinkingConfig) throw new Error('Thinking level is not supported for this model.');
    if (m === 'gemini-old-flash') throw new Error('models/gemini-old-flash is not found for API version v1beta');
    return { ok: m }; };
  const out = await withFallbacks(call, 'gemini-old-flash', { contents: [], generationConfig: { temperature: 0.4, thinkingConfig: { thinkingLevel: 'low' } } }, 'gemini-flash-latest');
  assert.deepEqual(out, { ok: 'gemini-flash-latest' });
  assert.equal(calls.length, 3, 'without thinking, then the default model');
  await assert.rejects(withFallbacks(async () => { throw new Error('API key not valid'); }, 'm', { generationConfig: {} }), /API key/);
  assert.equal(publicError(new Error('API key not valid')), 'SERVER_KEY', 'a short code, never Google\'s text'); assert.equal(publicError(new Error('something odd')), 'AI_FAILED');
  assert.equal(publicError(new Error('Candidate was blocked due to SAFETY')), 'blocked');
});
