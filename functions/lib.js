'use strict';
/* Free credits for the first users: the rules, kept apart from Firebase so they can be tested. */
const LIMITS = {
  users: 100,          // how many accounts get free credits
  images: 20,          // free generated pictures per account
  textPerDay: 150,     // AI text calls (tags, stylist, search) per account per day
  minGapMs: 3000,      // at least this long between two picture requests of one account
  maxBytes: 9e6,       // biggest request accepted
};
const day = t => new Date(t).toISOString().slice(0, 10);

// what the account may do now; `meta` counts accounts that got credits
function decide(rec, meta, kind, now, L = LIMITS) {
  let r = rec ? { ...rec } : null, m = { users: 0, ...(meta || {}) }, metaChanged = false;
  if (!r) {
    const granted = m.users < L.users ? L.images : 0;
    if (granted) { m.users++; metaChanged = true; }
    r = { granted, used: 0, created: now, textDay: day(now), text: 0, lastImg: 0 };
  }
  if (r.textDay !== day(now)) { r.textDay = day(now); r.text = 0; }
  if (kind === 'image') {
    if (r.used >= r.granted) return { ok: false, code: 'resource-exhausted', msg: 'NO_CREDITS', rec: r, meta: m, metaChanged };
    if (now - (r.lastImg || 0) < L.minGapMs) return { ok: false, code: 'resource-exhausted', msg: 'TOO_FAST', rec: r, meta: m, metaChanged };
    r.used++; r.lastImg = now;
  } else if (kind === 'text') {
    if (!r.granted) return { ok: false, code: 'permission-denied', msg: 'NO_CREDITS', rec: r, meta: m, metaChanged };
    if (r.text >= L.textPerDay) return { ok: false, code: 'resource-exhausted', msg: 'TEXT_LIMIT', rec: r, meta: m, metaChanged };
    r.text++;
  }
  return { ok: true, rec: r, meta: m, metaChanged };
}

const status = r => ({ granted: r?.granted || 0, used: r?.used || 0, left: Math.max(0, (r?.granted || 0) - (r?.used || 0)) });

// keep only what generateContent needs, and pick a model the server allows
const TEXT_MODEL = /^gemini-[\w.-]*flash(?!-image)[\w.-]*$/;
function cleanRequest(data, L = LIMITS) {
  const kind = data?.kind === 'image' ? 'image' : 'text';
  const b = data?.body;
  if (!b || !Array.isArray(b.contents) || !b.contents.length) throw new Error('bad request');
  const size = JSON.stringify(b).length;
  if (size > L.maxBytes) throw new Error('request too big');
  const body = { contents: b.contents };
  if (b.generationConfig && typeof b.generationConfig === 'object') body.generationConfig = b.generationConfig;
  if (kind === 'text' && Array.isArray(b.tools)) body.tools = b.tools.filter(t => t && (t.google_search || t.googleSearch || t.url_context || t.urlContext));
  const model = kind === 'text' && TEXT_MODEL.test(String(data.model || '')) && !/pro|image/.test(data.model) ? data.model : null;
  return { kind, body, model };
}

module.exports = { LIMITS, decide, status, cleanRequest, day };
