'use strict';
/* Lookli server: makes AI requests with the app owner's Gemini key for accounts that have free credits.
   The key lives in Secret Manager (GEMINI_KEY); counts live in Firestore credits/{uid}, which only this code writes. */
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { decide, status, cleanRequest, gone, withFallbacks, publicError } = require('./lib');

initializeApp();
const db = getFirestore();
const GEMINI_KEY = defineSecret('GEMINI_KEY');
// the owner's Google Apps Script web app that e-mails her about each new account (see README)
const NOTIFY_URL = defineSecret('NOTIFY_URL');
const API = 'https://generativelanguage.googleapis.com/v1beta';
// cheapest first; the next one is tried only if Google says a model does not exist any more
const IMAGE_MODELS = (process.env.IMAGE_MODELS || 'gemini-2.5-flash-image,gemini-3.1-flash-lite-image,gemini-3.1-flash-image').split(',');
const TEXT_DEFAULT = process.env.TEXT_MODEL || 'gemini-flash-latest';
const OPTS = { secrets: [GEMINI_KEY, NOTIFY_URL], region: 'us-central1', timeoutSeconds: 180, memory: '512MiB', maxInstances: 10, cors: true };

const ref = uid => db.collection('credits').doc(uid);
const META = db.collection('credits').doc('_meta');

async function charge(uid, kind) {
  return db.runTransaction(async tx => {
    const [s, m] = await Promise.all([tx.get(ref(uid)), tx.get(META)]);
    const d = decide(s.exists ? s.data() : null, m.exists ? m.data() : null, kind, Date.now());
    tx.set(ref(uid), d.rec);
    if (d.metaChanged) tx.set(META, d.meta);
    return { ...d, isNew: !s.exists };
  });
}
// tell the owner that someone new arrived: only a number and a time, nothing about who it is
async function notifyNew(d) {
  const url = NOTIFY_URL.value();
  if (!/^https:\/\/script\.google\.com\//.test(url || '')) return;
  const at = new Date().toLocaleString('he-IL', { timeZone: 'Asia/Jerusalem' });
  await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ n: d.meta.users, gift: d.rec.granted > 0, at }), signal: AbortSignal.timeout(8000) }).catch(() => {});
}
// a picture request that made no picture gives the credit back; failures are counted, so they cannot be repeated without end
const refund = uid => db.runTransaction(async tx => {
  const s = await tx.get(ref(uid)); if (!s.exists) return;
  const r = s.data(); tx.update(ref(uid), { used: Math.max(0, (r.used || 0) - 1), fails: (r.fails || 0) + 1 });
});
// free credits are for real Google accounts only (not anonymous or e-mail accounts made in bulk)
const who = req => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'SIGN_IN');
  if (req.auth.token?.firebase?.sign_in_provider !== 'google.com') throw new HttpsError('permission-denied', 'SIGN_IN');
  return req.auth.uid;
};

async function callGemini(model, body) {
  const r = await fetch(`${API}/models/${model}:generateContent`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_KEY.value() }, body: JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error?.message || 'HTTP ' + r.status); e.status = r.status; throw e; }
  return j;
}

exports.credits = onCall(OPTS, async req => {
  const uid = who(req);
  const d = await charge(uid, 'none');   // creates the account's record (and its credits, while places last)
  if (d.isNew) await notifyNew(d);
  return status(d.rec);
});

exports.ai = onCall(OPTS, async req => {
  const uid = who(req);
  let q; try { q = cleanRequest(req.data); } catch (e) { throw new HttpsError('invalid-argument', e.message); }
  const d = await charge(uid, q.kind);
  if (d.isNew) notifyNew(d);
  if (!d.ok) throw new HttpsError(d.code, d.msg, status(d.rec));
  try {
    let out, rec = d.rec;
    if (q.kind === 'image') {
      let last;
      for (const m of IMAGE_MODELS) { try { out = await withFallbacks(callGemini, m, q.body); break; } catch (e) { last = e; if (!gone(e)) break; } }
      if (!out) throw last;
      const hasImg = (out.candidates?.[0]?.content?.parts || []).some(p => p.inlineData || p.inline_data);
      if (!hasImg) { await refund(uid); rec = { ...rec, used: rec.used - 1 }; }   // no picture, no charge
    } else {
      out = await withFallbacks(callGemini, q.model || TEXT_DEFAULT, q.body, TEXT_DEFAULT);
    }
    return { res: out, credits: status(rec) };
  } catch (e) {
    if (q.kind === 'image') await refund(uid).catch(() => {});
    console.error('ai failed', e.status || '', String(e.message || e).slice(0, 300));
    throw new HttpsError('internal', publicError(e));
  }
});
