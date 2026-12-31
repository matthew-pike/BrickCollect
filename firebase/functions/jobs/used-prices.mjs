// Used prices for the brands BrickLink doesn't cover (LumiBricks, Pantasy, Mould King and the rest), from real sales:
// members say what they paid for, or sold, a used set ("Bought or sold one used?" on set pages, or the tick box when
// they mark copies sold in My collection). Reached at /api/market/used, used-list and used-set (see market.mjs).
//
// private/used-sales/r/<id> = { u, n, brand, nm, kind: 'bought' | 'sold', raw, cur, p (AUD), m: 'YYYY-MM', ok, at, st }
//   u  = a one-way hash of the account id (no name, email or account id is kept)
//   ok = complete (and working). Incomplete copies are kept but never count towards the price.
//   st = 'ok' counts · 'check' waits for the owner on the Admin page · 'no' removed by the owner
//   id = one report per person, set and side (bought or sold): sending it again replaces the first, so the
//        three sales a price needs always come from at least two people.
// The result goes where every other price is (iteminfo): used = the middle price, usedN = how many sales,
// usedSrc = 'members', usedAt. Fewer than NEED sales: usedN only, no price. A price typed by the owner is left alone.
import { createHash } from 'node:crypto';
import { fs, bucketOf, readBuckets, savePrices, getUser, can } from '../lib/common.mjs';

export const NEED = 3;    // sales before a price shows
export const MONTHS = 12; // how far back sales count
const PER_DAY = 30;       // reports one person can send in a day
const col = () => fs.collection('private/used-sales/r');
const hash = (s, n) => createHash('sha256').update(s).digest('hex').slice(0, n);
class Bad extends Error { constructor(status, code, message) { super(message); this.status = status; this.code = code; } }

export const monthNow = (now = Date.now()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit' }).format(new Date(now)).slice(0, 7);
export const monthsAgo = (m, now = Date.now()) => { const [y, k] = m.split('-').map(Number), [Y, K] = monthNow(now).split('-').map(Number); return (Y - y) * 12 + K - k; };
export const middle = list => { const v = [...list].sort((a, b) => a - b), h = v.length >> 1; return !v.length ? null : Math.round((v.length % 2 ? v[h] : (v[h - 1] + v[h]) / 2) * 100) / 100; };
// Does a price look right? Compared with the sales so far (three or more), else the RRP. Nothing to compare with: check it.
export function looksRight(aud, { mid = null, rrp = null } = {}) {
  if (mid) return aud >= mid * 0.5 && aud <= mid * 2;
  if (rrp) return aud >= rrp * 0.25 && aud <= rrp * 1.5;
  return false;
}
const counts = (r, now) => { const a = monthsAgo(r.m, now); return r.st === 'ok' && r.ok && a >= 0 && a < MONTHS; };
export function priceFrom(reports, now = Date.now()) {
  const v = reports.filter(r => counts(r, now)).map(r => r.p);
  return { usedN: v.length, used: v.length >= NEED ? middle(v) : null };
}
const entryFor = (reports, old = {}) => {
  const r = priceFrom(reports);
  if (old.manualPrice) return { usedN: r.usedN };
  return { usedN: r.usedN, used: r.used, usedSrc: r.used != null ? 'members' : null, usedAt: r.used != null ? new Date().toISOString() : null };
};
const infoOf = async n => (await readBuckets([bucketOf(n)])).get(bucketOf(n))?.[n] || {};
const reportsOf = async n => (await col().where('n', '==', n).get()).docs.map(d => ({ id: d.id, ...d.data() }));
async function recount(n) {
  const [reports, old] = await Promise.all([reportsOf(n), infoOf(n)]);
  const e = entryFor(reports, old); await savePrices(new Map([[n, e]])); return e;
}

/* Daily: sales older than a year stop counting. Only writes sets whose numbers changed. */
export default async function usedPrices() {
  const by = new Map();
  for (const d of (await col().get()).docs) { const r = d.data(); if (!by.has(r.n)) by.set(r.n, []); by.get(r.n).push(r); }
  if (!by.size) return;
  const buckets = await readBuckets([...new Set([...by.keys()].map(bucketOf))]), up = new Map();
  for (const [n, list] of by) {
    const old = buckets.get(bucketOf(n))?.[n] || {}, e = entryFor(list, old);
    if ((old.usedN || 0) !== e.usedN || ('used' in e && (old.used ?? null) !== e.used)) up.set(n, e);
  }
  if (up.size) await savePrices(up);
  console.log(`used prices: ${by.size} sets with reports, ${up.size} changed`);
}

const signedIn = async req => {
  const u = await getUser(String(req.headers.authorization || '').replace(/^Bearer\s+/i, ''));
  if (!u) throw new Bad(401, 'signed_out', 'Sign in first.');
  return u;
};

/* A member's report. */
async function report(user, b) {
  if (!user.email) throw new Bad(403, 'email', 'Confirm your email address first.');
  const n = String(b.n || ''), at = n.indexOf(':'), brand = n.slice(0, at), num = n.slice(at + 1);
  if (at < 1 || !num || n.length > 120 || brand.includes('/')) throw new Bad(400, 'set', 'Unknown set.');
  const kind = b.kind === 'sold' ? 'sold' : b.kind === 'bought' ? 'bought' : null;
  if (!kind) throw new Bad(400, 'kind', 'Choose Bought or Sold.');
  const raw = Math.round(Number(b.p) * 100) / 100;
  if (!(raw > 0 && raw < 1e7)) throw new Bad(400, 'price', 'Enter the price.');
  const m = String(b.m || ''), ago = /^\d{4}-(0[1-9]|1[0-2])$/.test(m) ? monthsAgo(m) : -1;
  if (ago < 0 || ago >= MONTHS) throw new Bad(400, 'month', 'Choose a month in the last year.');
  const [cat, rates] = await Promise.all([fs.doc(`catalog/${brand}`).get(), fs.doc('meta/rates').get()]);
  const it = cat.exists ? (cat.data().items || {})[num] : null;
  if (!it) throw new Bad(404, 'set', 'Unknown set.');
  const cur = String(b.cur || 'AUD'), rate = cur === 'AUD' ? 1 : Number((rates.data()?.rates || {})[cur]);
  if (!(rate > 0)) throw new Bad(400, 'currency', 'We can’t convert that currency yet.');
  const p = Math.round(raw / rate * 100) / 100, u = hash(user.id, 24), id = `${u}_${kind}_${hash(n, 16)}`;
  const mine = await col().where('u', '==', u).get();
  if (mine.docs.filter(d => d.id !== id && Date.now() - d.data().at < 864e5).length >= PER_DAY) throw new Bad(429, 'slow', 'That’s a lot for one day. Please try again tomorrow.');
  const [all, old] = await Promise.all([reportsOf(n), infoOf(n)]), others = all.filter(r => r.id !== id), was = all.find(r => r.id === id);
  // Removed by the owner before: goes back to the owner rather than straight in.
  const st = was?.st !== 'no' && looksRight(p, { mid: priceFrom(others).used, rrp: old.rrp ?? null }) ? 'ok' : 'check';
  await col().doc(id).set({ u, n, brand, nm: it.name || num, kind, raw, cur, p, m, ok: b.ok === true, at: Date.now(), st });
  const e = await recount(n);
  return { ok: true, counted: st === 'ok' && b.ok === true, check: st === 'check', usedN: e.usedN, used: e.used ?? null, need: NEED };
}

/* The Admin page: what's waiting, and the latest ones that count. Needs the shared-prices permission. */
const strip = d => { const { u, ...r } = d.data(); return { key: d.id, ...r }; };
async function adminList() {
  const [wait, last] = await Promise.all([col().where('st', '==', 'check').get(), col().orderBy('at', 'desc').limit(60).get()]);
  const check = wait.docs.map(strip).sort((a, b) => b.at - a.at), ns = [...new Set([...check, ...last.docs.map(strip)].map(r => r.n))];
  const buckets = await readBuckets([...new Set(ns.map(bucketOf))]);
  const add = r => { const i = buckets.get(bucketOf(r.n))?.[r.n] || {}; return { ...r, rrp: i.rrp ?? null, used: i.used ?? null, usedN: i.usedN || 0 }; };
  return { check: check.slice(0, 200).map(add), done: last.docs.map(strip).filter(r => r.st === 'ok').map(add) };
}
async function adminSet(b) {
  const key = String(b.key || ''), st = b.st === 'ok' ? 'ok' : b.st === 'no' ? 'no' : null;
  if (!/^[a-f0-9]{24}_(bought|sold)_[a-f0-9]{16}$/.test(key) || !st) throw new Bad(400, 'bad_id', 'Unknown sale.');
  const ref = col().doc(key), d = await ref.get();
  if (!d.exists) throw new Bad(404, 'bad_id', 'Unknown sale.');
  await ref.set({ st, by: Date.now() }, { merge: true });
  await recount(d.data().n);
  return { ok: true };
}

/* Routes used by market.mjs: returns null when it isn't one of these. */
export async function usedRoute(route, req, body) {
  if (!['used', 'used-list', 'used-set'].includes(route)) return null;
  const user = await signedIn(req);
  if (route === 'used') return report(user, body);
  if (!(await can(user.email, 'items'))) throw new Bad(403, 'no_access', 'You don’t have access to this.');
  return route === 'used-list' ? adminList() : adminSet(body);
}
