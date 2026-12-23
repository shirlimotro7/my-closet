'use strict';
/* Free credits for the first users: the rules, kept apart from Firebase so they can be tested. */
const LIMITS = {
  users: 100,          // how many accounts get free credits
  images: 20,          // free generated pictures per account
  textPerDay: 60,      // AI text calls (tags, stylist, search) per account per day
  textAllPerDay: 1500, // AI text calls of all free accounts together per day (a ceiling on the owner's bill)
  failsPerDay: 10,     // picture requests that made no picture (refunded) per account per day
  minGapMs: 3000,      // at least this long between two picture requests of one account
  maxBytes: 9e6,       // biggest request accepted
  maxImages: 8,        // photos in one request
  maxChars: 60000,     // text in one request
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
  if (r.textDay !== day(now)) { r.textDay = day(now); r.text = 0; r.fails = 0; }
  if (m.textDay !== day(now)) { m.textDay = day(now); m.textAll = 0; }
  if (kind === 'image') {
    if (r.used >= r.granted) return { ok: false, code: 'resource-exhausted', msg: 'NO_CREDITS', rec: r, meta: m, metaChanged };
    if ((r.fails || 0) >= L.failsPerDay) return { ok: false, code: 'resource-exhausted', msg: 'TOO_FAST', rec: r, meta: m, metaChanged };
    if (now - (r.lastImg || 0) < L.minGapMs) return { ok: false, code: 'resource-exhausted', msg: 'TOO_FAST', rec: r, meta: m, metaChanged };
    r.used++; r.lastImg = now;
  } else if (kind === 'text') {
    if (!r.granted) return { ok: false, code: 'permission-denied', msg: 'NO_CREDITS', rec: r, meta: m, metaChanged };
    if (r.text >= L.textPerDay || (m.textAll || 0) >= L.textAllPerDay) return { ok: false, code: 'resource-exhausted', msg: 'TEXT_LIMIT', rec: r, meta: m, metaChanged };
    r.text++; m.textAll = (m.textAll || 0) + 1; metaChanged = true;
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
  // only text and photos: no links to videos or files (a long video would cost a lot), nothing else
  let images = 0, chars = 0;
  const contents = b.contents.slice(0, 20).map(c => ({
    role: c?.role === 'model' ? 'model' : 'user',
    parts: (Array.isArray(c?.parts) ? c.parts : []).map(p => {
      if (typeof p?.text === 'string') { chars += p.text.length; return { text: p.text }; }
      const d = p?.inlineData || p?.inline_data;
      if (d && typeof d.data === 'string' && /^image\/(png|jpeg|webp|heic|heif)$/.test(d.mimeType || d.mime_type || '')) { images++; return { inlineData: { mimeType: d.mimeType || d.mime_type, data: d.data } }; }
      return null;
    }).filter(Boolean),
  })).filter(c => c.parts.length);
  if (!contents.length) throw new Error('bad request');
  if (images > L.maxImages || chars > L.maxChars) throw new Error('request too big');
  const body = { contents };
  // only the settings the app uses; never more than one answer (one answer = one picture = one credit)
  const g = b.generationConfig && typeof b.generationConfig === 'object' ? b.generationConfig : {};
  const gc = {};
  for (const k of ['responseModalities', 'imageConfig', 'temperature', 'topP', 'responseMimeType', 'responseSchema']) if (g[k] !== undefined) gc[k] = g[k];
  // the app only ever asks for less thinking; never allow more (thinking is paid like output)
  const th = g.thinkingConfig;
  if (th && (th.thinkingLevel === 'low' || th.thinkingLevel === 'minimal')) gc.thinkingConfig = { thinkingLevel: th.thinkingLevel };
  else if (th && Number(th.thinkingBudget) >= 0 && Number(th.thinkingBudget) <= 1024) gc.thinkingConfig = { thinkingBudget: Number(th.thinkingBudget) };
  gc.candidateCount = 1;
  if (kind === 'text') gc.maxOutputTokens = Math.min(Number(g.maxOutputTokens) || 8192, 8192);
  body.generationConfig = gc;
  if (kind === 'text' && Array.isArray(b.tools)) body.tools = b.tools.slice(0, 2).filter(t => t && (t.google_search || t.googleSearch || t.url_context || t.urlContext));
  const model = kind === 'text' && TEXT_MODEL.test(String(data.model || '')) && !/pro|image|tts|live|audio|native/.test(data.model) ? data.model : null;
  return { kind, body, model };
}

// Gemini refuses some settings on some models; the app used to retry without them after reading the error,
// but the server no longer sends error details, so the retries happen here
const gone = e => /no longer available|not found|not supported for generateContent|deprecated|retired/i.test(e.message);
async function withFallbacks(call, model, body, fallbackModel) {
  try { return await call(model, body); } catch (e) {
    const g = body.generationConfig || {};
    if (g.thinkingConfig && /think/i.test(e.message)) { const { thinkingConfig, ...rest } = g; return withFallbacks(call, model, { ...body, generationConfig: rest }, fallbackModel); }
    if (g.imageConfig && /imageConfig|aspect/i.test(e.message)) { const { imageConfig, ...rest } = g; return withFallbacks(call, model, { ...body, generationConfig: rest }, fallbackModel); }
    if (g.responseMimeType && body.tools && /mime|json|tool/i.test(e.message)) { const { responseMimeType, responseSchema, ...rest } = g; return withFallbacks(call, model, { ...body, generationConfig: rest }, fallbackModel); }
    if (fallbackModel && model !== fallbackModel && gone(e)) return withFallbacks(call, fallbackModel, body, null);
    throw e;
  }
}
// what the app may learn about a failure: a short code, never Google's own text
const publicError = e => { const m = String(e.message || e);
  if (/API key|API_KEY|referer|referrer|SERVICE_DISABLED|has not been used|PERMISSION_DENIED|403/i.test(m)) return 'SERVER_KEY';
  if (/billing|prepa|credit|balance|payment|FAILED_PRECONDITION/i.test(m)) return 'SERVER_BILLING';
  if (/SAFETY|blocked|PROHIBITED|RECITATION/i.test(m)) return 'blocked';
  if (/quota|429|exhausted/i.test(m)) return 'BUSY';
  return 'AI_FAILED'; };

module.exports = { LIMITS, decide, status, cleanRequest, day, gone, withFallbacks, publicError };
