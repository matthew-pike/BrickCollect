// BrickCollect Market: buy from collectors' shared sale lists (shops/<id>) with PayPal, posted with Australia Post.
//
// Phase 1: only sellers named in private/market can sell (the site can't read or change /private):
//   private/market = { sellers: { <shopId>: { from: '2444', email: 'where requests go' } }, flat: 15 } (all optional)
// The Market lists every shared store with items for sale in AUD unless shops/<id>.mk is false.
//   from  = the seller's sending postcode. payee = whose PayPal gets the money (live only; blank = the PayPal app's own account).
//   flat  = postage when Australia Post can't be reached (AUD, default 15).
//   email = where buyers' requests go (default brickcollectapp@gmail.com).
// Buyers send the seller a request with an estimated total; the seller replies with a PayPal request.
// The PayPal checkout routes (order, capture) are kept but not used by the page.
// Secrets/params: PAYPAL_CLIENT_ID, PAYPAL_SECRET, PAYPAL_ENV ('sandbox' | 'live'), AUSPOST_KEY.
//
// Sold copies: the seller's list is republished from their collection, so a sale can't just edit shops/<id>.
// private/market-ledger keeps holds (20 minutes while a buyer pays) and sales. A sale stops counting once the
// seller's list has dropped by those copies (they marked them sold in My collection), so nothing is taken off twice.
import { picture } from '../lib/picture.mjs';
import { usedRoute } from './used-prices.mjs';
import { fs } from '../lib/common.mjs';
import { getAuth } from 'firebase-admin/auth';
import nodemailer from 'nodemailer';

const HOLD_MS = 20 * 60e3;
const MAX_LINES = 40;
const env = () => (process.env.PAYPAL_ENV === 'live' ? 'live' : 'sandbox');
const ppBase = () => (env() === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com');
const cents = v => Math.round(Number(v) * 100);
const money = c => (c / 100).toFixed(2);
const keyOf = (x, c) => `${x}|${c}`;
class Oops extends Error { constructor(status, code, message) { super(message); this.status = status; this.code = code; } }

async function config() {
  const d = (await fs.doc('private/market').get()).data() || {};
  return { sellers: d.sellers || {}, flat: Number(d.flat) > 0 ? Number(d.flat) : 15 };
}

/* ---------- what's available: listed copies less holds and unresolved sales ---------- */
const totals = items => { const t = new Map(); for (const r of items || []) { const k = keyOf(r.x || r.n, r.c); t.set(k, (t.get(k) || 0) + (r.q || 1)); } return t; };
// Ledger entries: { id, s, k, q, at, st: 'hold' | 'sold', qAt (sold only: copies listed, less earlier unresolved sales) }
function live(entries, now = Date.now()) { return (entries || []).filter(e => e.st === 'sold' || now - e.at < HOLD_MS); }
function usedBy(entries, sid, tot, skip) {
  const used = new Map();
  for (const e of entries) {
    if (e.s !== sid || e.id === skip) continue;
    const now = tot.get(e.k) || 0;
    if (e.st === 'sold' && now <= e.qAt - e.q) continue; // the seller has taken these off their list already
    used.set(e.k, (used.get(e.k) || 0) + e.q);
  }
  return used;
}
// The seller's rows with how many of each can still be bought (rows of the same set and condition share what's left).
export function available(shop, sid, entries, skip) {
  const items = Array.isArray(shop?.items) ? shop.items : [];
  const left = usedBy(entries, sid, totals(items), skip);
  return items.map(r => {
    const k = keyOf(r.x || r.n, r.c), q = r.q || 1, take = Math.min(q, left.get(k) || 0);
    if (take) left.set(k, left.get(k) - take);
    return { ...r, avail: q - take };
  });
}

/* ---------- parcel size and weight from what's in the cart ---------- */
// Weight: a boxed set is about 0.2 kg + 1.3 g per piece; a minifigure 30 g; plus 200 g of packing.
// Size (only matters over 5 kg): rough box per set from its piece count, stacked.
export function parcel(lines) {
  let L = 0, W = 0, H = 0, kg = 0.2;
  for (const l of lines) for (let i = 0; i < l.q; i++) {
    const pc = l.pc || 0;
    if (l.k === 'm') { kg += 0.03; L = Math.max(L, 12); W = Math.max(W, 8); H += 2; continue; }
    kg += 0.2 + pc * 0.0013;
    const [bl, bw, bh] = pc < 150 ? [19, 14, 5] : pc < 500 ? [28, 19, 6] : pc < 1200 ? [38, 26, 7] : pc < 2500 ? [48, 38, 9] : [58, 48, 14];
    L = Math.max(L, bl); W = Math.max(W, bw); H += bh;
  }
  return { length: L + 4, width: W + 4, height: Math.min(H + 4, 105), weight: Math.round(kg * 100) / 100 };
}
// Australia Post's fixed national prices up to 5 kg (cents): [max kg, Parcel Post, Express Post].
// Matt's figures, 8 Dec 2026. Change here when Australia Post changes its prices.
export const TIERS = [[0.25, 1020, 1320], [0.5, 1170, 1520], [1, 1600, 2000], [3, 2025, 2475], [5, 2445, 3295]];
export const tierFor = kg => TIERS.find(t => kg <= t[0]) || null;

/* ---------- Australia Post (Postage Assessment Calculator) ---------- */
const SERVICES = { AUS_PARCEL_REGULAR: 'Parcel Post', AUS_PARCEL_EXPRESS: 'Express Post' };
async function auspost(from, to, p) {
  const key = process.env.AUSPOST_KEY;
  if (!key || p.weight > 22) return null;
  const u = new URL('https://digitalapi.auspost.com.au/postage/parcel/domestic/service.json');
  for (const [k, v] of Object.entries({ from_postcode: from, to_postcode: to, length: p.length, width: p.width, height: p.height, weight: p.weight })) u.searchParams.set(k, String(v));
  try {
    const r = await fetch(u, { headers: { 'AUTH-KEY': key }, signal: AbortSignal.timeout(6000) });
    if (!r.ok) { console.log('auspost', r.status, (await r.text()).slice(0, 200)); return null; }
    let svc = (await r.json())?.services?.service;
    if (!svc) return null;
    if (!Array.isArray(svc)) svc = [svc];
    const out = svc.filter(s => SERVICES[s.code] && Number(s.price) > 0).map(s => ({ code: s.code, name: SERVICES[s.code], price: cents(s.price) }));
    return out.length ? out : null;
  } catch (e) { console.log('auspost failed', e.message); return null; }
}
async function postageOptions(seller, flat, to, lines) {
  const p = parcel(lines), t = tierFor(p.weight);
  // Up to 5 kg: the fixed national prices. Over 5 kg: Australia Post's live price by distance and size.
  if (t) return [{ code: 'AUS_PARCEL_REGULAR', name: 'Parcel Post', price: t[1] }, { code: 'AUS_PARCEL_EXPRESS', name: 'Express Post', price: t[2] }];
  if (!seller.from) return [{ code: 'TBC', name: 'Over 5 kg: the seller will confirm postage', price: 0 }];
  const ap = await auspost(seller.from, to, p);
  return ap || [{ code: 'FLAT', name: 'Standard post', price: cents(flat) }];
}

/* ---------- PayPal ---------- */
async function ppToken() {
  const id = process.env.PAYPAL_CLIENT_ID, sec = process.env.PAYPAL_SECRET;
  if (!id || !sec) throw new Oops(503, 'paypal_setup', 'Payments aren’t set up yet.');
  const r = await fetch(`${ppBase()}/v1/oauth2/token`, {
    method: 'POST', body: 'grant_type=client_credentials',
    headers: { Authorization: 'Basic ' + Buffer.from(`${id}:${sec}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
  });
  if (!r.ok) { console.log('paypal token', r.status, (await r.text()).slice(0, 200)); throw new Oops(503, 'paypal_setup', 'Payments aren’t available right now.'); }
  return (await r.json()).access_token;
}
async function pp(path, body) {
  const r = await fetch(ppBase() + path, {
    method: 'POST', body: body ? JSON.stringify(body) : undefined,
    headers: { Authorization: 'Bearer ' + await ppToken(), 'Content-Type': 'application/json' },
  });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, j };
}

/* ---------- reading the request ---------- */
function cartOf(body) {
  const cart = Array.isArray(body?.cart) ? body.cart : [];
  if (!cart.length) throw new Oops(400, 'empty', 'Your cart is empty.');
  if (cart.length > MAX_LINES) throw new Oops(400, 'too_many', `Up to ${MAX_LINES} lines per order.`);
  const out = cart.map(l => ({ s: String(l.s || ''), x: String(l.x || ''), c: String(l.c || ''), p: cents(l.p), q: Math.floor(Number(l.q)) }));
  if (out.some(l => !/^[a-z0-9]{6,24}$/.test(l.s) || !l.x || !l.c || !(l.p > 0) || !(l.q >= 1 && l.q <= 20))) throw new Oops(400, 'bad_cart', 'Something in your cart isn’t right. Refresh and try again.');
  if (new Set(out.map(l => l.s)).size > 1) throw new Oops(400, 'one_seller', 'Please check out one seller at a time.');
  return out;
}
const postcodeOf = body => { const p = String(body?.postcode || '').trim(); if (!/^\d{4}$/.test(p)) throw new Oops(400, 'postcode', 'Enter a 4-digit Australian postcode.'); return p; };

// Matches cart lines to the seller's rows (same set, condition and price) and checks there are enough copies.
function priced(cart, rows) {
  return cart.map(l => {
    const match = rows.filter(r => String(r.x || r.n) === l.x && r.c === l.c && cents(r.p) === l.p);
    if (!match.length) throw new Oops(409, 'changed', 'A set in your cart has changed price or been sold. Refresh to see what’s available.');
    const avail = match.reduce((t, r) => t + r.avail, 0);
    if (avail < l.q) throw new Oops(409, 'sold', `${match[0].nm || l.x}: only ${avail} left.`);
    const r = match[0];
    return { ...l, n: r.n || l.x, nm: r.nm || '', k: r.k, pc: r.pc || 0 };
  });
}
async function sellerShop(cfg, sid) {
  const seller = cfg.sellers[sid];
  if (!seller) throw new Oops(404, 'seller', 'This seller isn’t on BrickCollect Market.');
  const shop = (await fs.doc(`shops/${sid}`).get()).data();
  if (!shop) throw new Oops(404, 'seller', 'This seller’s list isn’t shared any more.');
  if ((shop.cur || 'AUD') !== 'AUD') throw new Oops(409, 'currency', 'This seller’s prices aren’t in AUD.');
  return { seller, shop };
}

/* ---------- routes ---------- */
// How buyers send a request: an email if we have one (seller settings, or an email the seller shows), else their Instagram or link.
const isMail = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v || '');
function contactOf(sid, shop, cfg) {
  const c = String(shop.contact || '').trim();
  return { store: shop.store || '', name: shop.name || '', email: cfg.sellers[sid]?.email || (isMail(c) ? c : ''), ig: shop.ig || '', link: /^https?:\/\//i.test(c) ? c : '', text: !isMail(c) && !/^https?:\/\//i.test(c) ? c : '' };
}
const forSale = r => r.p > 0 && (r.q || 1) > 0;
const onMarket = shop => shop && shop.mk !== false && (shop.items || []).some(forSale);
// Each store sells within its own country: the seller's Country (Share box), else a guess from the store's currency.
const CUR_CTY = { AUD: 'AU', NZD: 'NZ', USD: 'US', CAD: 'CA', GBP: 'GB', EUR: 'EU', SGD: 'SG', JPY: 'JP', HKD: 'HK', MYR: 'MY' };
const shareOf = async shop => { try { return (await fs.doc(`data/users/${shop.owner}/share`).get()).data() || {}; } catch { return {}; } };
async function countryOf(shop, sh) {
  const c = (sh || await shareOf(shop)).cty;
  return c && c !== 'ZZ' ? c : CUR_CTY[shop.cur || 'AUD'] || '';
}

// Every shared store with items for sale (any country and currency), unless the seller turned off "List my stall on BrickCollect Market".
let cache = null;
async function list() {
  if (cache && Date.now() - cache.at < 60e3) return cache.v;
  const cfg = await config();
  const entries = live((await fs.doc('private/market-ledger').get()).data()?.e);
  const sellers = [], items = [];
  for (const d of (await fs.collection('shops').get()).docs) {
    const sid = d.id, shop = d.data();
    if (!onMarket(shop)) continue;
    const mine = available(shop, sid, entries).filter(r => r.avail > 0 && r.p > 0);
    if (!mine.length) continue;
    const sh = await shareOf(shop);
    sellers.push({ id: sid, cty: await countryOf(shop, sh), reg: String(sh.reg || '').slice(0, 40), cur: shop.cur || 'AUD', ...contactOf(sid, shop, cfg), count: mine.reduce((t, r) => t + r.avail, 0), ims: mine.filter(r => r.im).slice(0, 4).map(r => r.im), updatedAt: shop.updatedAt || 0 });
    for (const r of mine) items.push({ s: sid, x: String(r.x || r.n), n: r.n, k: r.k, b: r.b, nm: r.nm, y: r.y, pc: r.pc, th: r.th, im: r.im, c: r.c, d: r.d, p: r.p, avail: r.avail });
  }
  sellers.sort((a, b) => b.count - a.count);
  cache = { at: Date.now(), v: { sellers, items } };
  return cache.v;
}
// One store's contact, for the cart on its own page (/sale/<id>), listed on the Market or not.
async function store(id) {
  if (!/^[a-z0-9]{6,24}$/.test(id)) throw new Oops(400, 'bad_id', 'Unknown stall.');
  const shop = (await fs.doc(`shops/${id}`).get()).data();
  if (!shop) throw new Oops(404, 'bad_id', 'Unknown stall.');
  return { id, cur: shop.cur || 'AUD', cty: await countryOf(shop), ...contactOf(id, shop, await config()) };
}

const auStore = async shop => (shop.cur || 'AUD') === 'AUD' && ['AU', ''].includes(await countryOf(shop));

async function postage(body) {
  const cart = cartOf(body), cfg = await config();
  const shop = (await fs.doc(`shops/${cart[0].s}`).get()).data();
  if (!shop) throw new Oops(404, 'seller', 'This stall isn’t shared any more.');
  if (!await auStore(shop)) return { options: [{ code: 'TBC', name: 'Postage confirmed by the seller', price: 0 }] };
  const to = postcodeOf(body);
  const entries = live((await fs.doc('private/market-ledger').get()).data()?.e);
  const lines = priced(cart, available(shop, cart[0].s, entries));
  return { options: (await postageOptions(cfg.sellers[cart[0].s] || {}, cfg.flat, to, lines)).map(o => ({ ...o, price: Number(money(o.price)) })) };
}

async function order(body) {
  const cart = cartOf(body), to = postcodeOf(body), cfg = await config(), sid = cart[0].s;
  const { seller, shop } = await sellerShop(cfg, sid);
  const ledger = fs.doc('private/market-ledger');
  const entries = live((await ledger.get()).data()?.e);
  const lines = priced(cart, available(shop, sid, entries));
  const opts = await postageOptions(seller, cfg.flat, to, lines);
  const ship = opts.find(o => o.code === body.service) || opts[0];
  const itemTotal = lines.reduce((t, l) => t + l.p * l.q, 0), total = itemTotal + ship.price;
  const unit = { reference_id: sid, description: 'BrickCollect Market', custom_id: sid,
    items: lines.map(l => ({ name: `${l.n} ${l.nm}`.trim().slice(0, 127), sku: String(l.n).slice(0, 127), quantity: String(l.q), category: 'PHYSICAL_GOODS', unit_amount: { currency_code: 'AUD', value: money(l.p) } })),
    amount: { currency_code: 'AUD', value: money(total), breakdown: { item_total: { currency_code: 'AUD', value: money(itemTotal) }, shipping: { currency_code: 'AUD', value: money(ship.price) } } } };
  if (env() === 'live' && seller.payee) unit.payee = { email_address: seller.payee };
  const r = await pp('/v2/checkout/orders', { intent: 'CAPTURE', purchase_units: [unit],
    application_context: { brand_name: 'BrickCollect Market', shipping_preference: 'GET_FROM_FILE', user_action: 'PAY_NOW', locale: 'en-AU' } });
  if (!r.ok || !r.j.id) { console.log('paypal order', r.status, JSON.stringify(r.j).slice(0, 400)); throw new Oops(502, 'paypal', 'PayPal couldn’t start the payment. Try again.'); }
  const id = r.j.id, now = Date.now();
  // Hold the copies while the buyer pays; check again inside the transaction in case someone else just bought them.
  await fs.runTransaction(async tx => {
    const cur = live((await tx.get(ledger)).data()?.e, now);
    priced(cart, available(shop, sid, cur));
    const holds = lines.map(l => ({ id, s: sid, k: keyOf(l.x, l.c), q: l.q, at: now, st: 'hold' }));
    tx.set(ledger, { e: [...cur, ...holds] });
  });
  await fs.doc(`private/market-orders/o/${id}`).set({ at: now, env: env(), s: sid, postcode: to, service: ship.code, postage: ship.price, items: itemTotal, total,
    lines: lines.map(l => ({ x: l.x, n: l.n, nm: l.nm, c: l.c, p: l.p, q: l.q })), status: 'created' });
  return { id };
}

async function capture(body) {
  const id = String(body?.id || '');
  if (!/^[A-Z0-9]{10,40}$/.test(id)) throw new Oops(400, 'bad_id', 'Unknown order.');
  const ref = fs.doc(`private/market-orders/o/${id}`), o = (await ref.get()).data();
  if (!o) throw new Oops(404, 'bad_id', 'Unknown order.');
  if (o.status === 'paid') return { ok: true, order: summary(id, o) };
  const r = await pp(`/v2/checkout/orders/${id}/capture`);
  const issue = r.j?.details?.[0]?.issue;
  if (issue === 'INSTRUMENT_DECLINED') return { retry: true };
  const cap = r.j?.purchase_units?.[0]?.payments?.captures?.[0];
  if (!r.ok || r.j.status !== 'COMPLETED' || !cap) { console.log('paypal capture', r.status, JSON.stringify(r.j).slice(0, 400)); throw new Oops(502, 'paypal', 'The payment didn’t go through. You haven’t been charged.'); }
  const addr = r.j.purchase_units[0].shipping?.address || {};
  // Holds become sales. qAt = copies listed now, less earlier sales the seller hasn't taken off yet.
  const shop = (await fs.doc(`shops/${o.s}`).get()).data();
  const tot = totals(shop?.items);
  const ledger = fs.doc('private/market-ledger');
  await fs.runTransaction(async tx => {
    const cur = live((await tx.get(ledger)).data()?.e);
    const sold = usedBy(cur.filter(e => e.st === 'sold'), o.s, tot, id);
    const rest = cur.filter(e => e.id !== id);
    const mine = o.lines.map(l => { const k = keyOf(l.x, l.c); return { id, s: o.s, k, q: l.q, at: Date.now(), st: 'sold', qAt: (tot.get(k) || 0) - (sold.get(k) || 0) }; });
    tx.set(ledger, { e: [...rest, ...mine] });
  });
  const upd = { status: 'paid', paidAt: Date.now(), capture: cap.id, buyerPostcode: addr.postal_code || '', postcodeChanged: !!addr.postal_code && addr.postal_code !== o.postcode };
  await ref.set(upd, { merge: true });
  return { ok: true, order: summary(id, { ...o, ...upd }) };
}
const summary = (id, o) => ({ id, total: Number(money(o.total)), postage: Number(money(o.postage)), lines: o.lines.map(l => ({ n: l.n, nm: l.nm, c: l.c, q: l.q, p: Number(money(l.p)) })) });

/* ---------- buyer's request, emailed to the seller ---------- */
// Sent from brickcollectapp@gmail.com (secret GMAIL_APP_PASSWORD, a Google app password), Reply-To the buyer, with a copy to the buyer.
// The seller's address: private/market seller email, else an email shown on their store, else their account email (never shown to buyers).
const FROM = 'brickcollectapp@gmail.com';
let mailer = null;
const mail = () => mailer || (mailer = nodemailer.createTransport({ service: 'gmail', auth: { user: FROM, pass: process.env.GMAIL_APP_PASSWORD } }));
const hits = new Map(); // simple per-instance limit: 5 requests an hour per buyer email or IP
function limited(k) { const now = Date.now(), a = (hits.get(k) || []).filter(t => now - t < 3600e3); a.push(now); hits.set(k, a); return a.length > 5; }
const clean = (v, n) => String(v || '').replace(/[\u0000-\u0008\u000b-\u001f]/g, '').trim().slice(0, n);
const htmlEsc = v => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function sellerEmail(sid, shop, cfg) {
  const c = String(shop.contact || '').trim();
  if (cfg.sellers[sid]?.email) return cfg.sellers[sid].email;
  if (isMail(c)) return c;
  try { return (await getAuth().getUser(shop.owner)).email || ''; } catch { return ''; }
}

async function request(body, ip) {
  const cart = cartOf(body), cfg = await config(), sid = cart[0].s;
  const b = body.buyer || {};
  const buyer = { name: clean(b.name, 80), email: clean(b.email, 120).toLowerCase(), address: clean(b.address, 300), message: clean(b.message, 1000) };
  if (!buyer.name) throw new Oops(400, 'name', 'Please add your name.');
  if (!isMail(buyer.email)) throw new Oops(400, 'email', 'Please add a valid email so the seller can reply.');
  if (limited(buyer.email) || limited(ip || '?')) throw new Oops(429, 'slow', 'You’ve sent a few requests already. Please wait a while and try again.');
  const shop = (await fs.doc(`shops/${sid}`).get()).data();
  if (!shop) throw new Oops(404, 'seller', 'This stall isn’t shared any more.');
  const au = await auStore(shop), to = au ? postcodeOf(body) : clean(body.postcode, 12), cur = shop.cur || 'AUD';
  const entries = live((await fs.doc('private/market-ledger').get()).data()?.e);
  const lines = priced(cart, available(shop, sid, entries));
  const opts = au ? await postageOptions(cfg.sellers[sid] || {}, cfg.flat, to, lines) : [{ code: 'TBC', name: 'Postage confirmed by the seller', price: 0 }];
  const ship = opts.find(o => o.code === body.service) || opts[0], tbc = ship.code === 'TBC';
  const items = lines.reduce((t, l) => t + l.p * l.q, 0);
  const storeName = shop.store || (shop.name ? `${shop.name}’s stall` : 'your BrickCollect stall');
  const COND = { new: 'New', used: 'Used', 'used-inc': 'Used, incomplete' };
  const m = c => new Intl.NumberFormat('en-AU', { style: 'currency', currency: cur }).format(c / 100);
  const rows = lines.map(l => `${l.q} × ${l.n} ${l.nm} (${COND[l.c] || l.c}) at ${m(l.p)}`);
  const sum = [`Items: ${m(items)}`, tbc ? `Postage${to ? ` to ${to}` : ''}: to be confirmed by you` : `Postage estimate (${ship.name} to ${to}): ${m(ship.price)}`, tbc ? '' : `Estimated total: ${m(items + ship.price)}`].filter(Boolean);
  // The seller sees it in BrickCollect: data/users/<owner>/requests (newest first, last 100), with a bell and count in the top bar.
  const id = fs.collection('x').doc().id, at = Date.now();
  const rec = { id, at, s: sid, cur, buyer, postcode: to, service: ship.code, ship: ship.name, postage: ship.price, tbc, items, lines: lines.map(l => ({ n: l.n, nm: l.nm, c: l.c, p: l.p, q: l.q })) };
  const inbox = fs.doc(`data/users/${shop.owner}/requests`);
  await fs.runTransaction(async tx => { const r = (await tx.get(inbox)).data()?.r || []; tx.set(inbox, { r: [rec, ...r].slice(0, 100), updatedAt: at }); });
  await fs.collection('private/market-requests/r').doc(id).set({ ...rec, owner: shop.owner });
  // Email as well, only once the Gmail app password is set up.
  let emailed = false;
  const sellerTo = process.env.GMAIL_APP_PASSWORD ? await sellerEmail(sid, shop, cfg) : '';
  if (sellerTo) {
    const text = [`New request from BrickCollect Market for ${storeName}.`, '', ...rows, '', ...sum, '', `From: ${buyer.name} <${buyer.email}>`, buyer.address ? `Postal address: ${buyer.address}` : '', buyer.message ? `Message: ${buyer.message}` : '', '',
      'Reply to this email to answer the buyer. Confirm what’s available and the final postage, then send them a payment request.', '', `Your stall: https://brickcollect.app/stall/${sid}`].join('\n');
    const html = t => `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#111">${t.split('\n').map(l => l ? htmlEsc(l) : '&nbsp;').join('<br>')}</div>`;
    try {
      await mail().sendMail({ from: `BrickCollect Market <${FROM}>`, to: sellerTo, replyTo: `${buyer.name} <${buyer.email}>`, subject: `BrickCollect Market request: ${rows.length === 1 ? `${lines[0].n} ${lines[0].nm}` : `${rows.length} items`} from ${buyer.name}`, text, html: html(text) });
      emailed = true;
      const copy = [`Thanks ${buyer.name}, your request has been sent to ${storeName}.`, '', ...rows, '', ...sum, '', 'The seller will reply to this email address to confirm what’s available and the final postage, then send you a payment request. Nothing is paid until then.', '', 'BrickCollect Market · https://brickcollect.app/market'].join('\n');
      await mail().sendMail({ from: `BrickCollect Market <${FROM}>`, to: buyer.email, subject: `Your request to ${storeName}`, text: copy, html: html(copy) }).catch(e => console.log('buyer copy failed', e.message));
    } catch (e) { console.log('request email failed', e.message); }
  }
  return { ok: true, emailed };
}

// Firebase onRequest handler (Express-style req/res), reached at /api/market/<route>.
export default async function market(req, res) {
  res.set('Cache-Control', 'no-store');
  const route = String(req.path || '').replace(/\/+$/, '').split('/').pop();
  try {
    if (route === 'list' && req.method === 'GET') return res.json(await list());
    if (route === 'pic' && req.method === 'GET') return await picture(req, res);
    if (route === 'store' && req.method === 'GET') return res.json(await store(String(req.query.id || '')));
    if (req.method !== 'POST') return res.status(405).json({ code: 'method', message: 'Not allowed.' });
    const body = typeof req.body === 'object' && req.body ? req.body : JSON.parse(req.rawBody || '{}');
    // Used prices for other brands: members' reported sales, and the owner's checks (jobs/used-prices.mjs).
    { const r = await usedRoute(route, req, body); if (r) return res.json(r); }
    if (route === 'postage') return res.json(await postage(body));
    if (route === 'order') return res.json(await order(body));
    if (route === 'capture') return res.json(await capture(body));
    if (route === 'request') return res.json(await request(body, String(req.headers['x-forwarded-for'] || req.ip || '').split(',')[0].trim()));
    return res.status(404).json({ code: 'route', message: 'Not found.' });
  } catch (e) {
    if (e instanceof Oops || (e.status && e.code)) return res.status(e.status).json({ code: e.code, message: e.message });
    console.log('market error', e);
    return res.status(500).json({ code: 'error', message: 'Something went wrong. Try again.' });
  }
}
