// Builds the public set pages into firebase/hosting/ (run after build-hosting.mjs):
//   /set/<number>      one page per set (LEGO from catalog.json; other brands from Firestore)
//   /theme/<name>      every LEGO set in a theme, by subtheme
//   /brand/<name>      every set of another brand, by theme
//   /sets              the directory: brands and LEGO themes
//   sitemap.xml        index of sitemap-pages.xml and sitemap-sets.xml
// Plain HTML that search engines can read, with an "I own it" / "I want it" link into the app.
// With GOOGLE_APPLICATION_CREDENTIALS set it also reads Firestore (other brands, retired status, BrickLink numbers);
// without it (or if that fails) it builds the LEGO pages only.
import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import vm from 'node:vm';
import { createHash } from 'node:crypto';

const SITE = 'https://brickcollect.app';
const OUT = new URL('./hosting/', import.meta.url);
const PUB = new URL('../public/', import.meta.url);
const RET_AGE = 5;
const THEME_NAMES = { 'LEGO Ideas and CUUSOO': 'Ideas' };
const CUUSOO_SETS = new Set(['21100-1', '21101-1', '21102-1', '21103-1', '21104-1', '21108-1']);
const now = new Date();

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Link arrows (Matt, 14 Nov): ARR is the thin line arrow used after links; ARR_RING puts it in a thin ring (like the BC badge) for each blog card's Read more.
const ARR_PATH = '<path d="M2.5 8h11M9 3.5 13.5 8 9 12.5"/>';
const ARR = "";
const ARR_RING = ""; // no arrows on on-site buttons (↗ is kept for links that leave the site)
const slug = s => String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'x';
const fmt = n => Number(n).toLocaleString('en-US');
const monthYear = d => { const t = Date.parse(d || ''); return Number.isFinite(t) ? new Date(t).toLocaleDateString('en-AU', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : ''; };
const write = (path, html) => { const u = new URL(path, OUT); mkdirSync(new URL('./', u), { recursive: true }); writeFileSync(u, html); };

// Ad slot (Google AdSense, settings in config.js; ads.js decides who sees it). Hidden until ads.js fills it.
// Set pages don't load config.js, so the ad settings travel with the slot.
const AD = slot => { const a = cfg.adsense || {}; if (!a.client) return '';
  return `<aside class="bc-ad" hidden aria-label="Advertisement" style="margin:32px auto 8px;text-align:center"><div style="font-size:11px;letter-spacing:.04em;text-transform:uppercase;color:var(--muted,#8693ae);margin-bottom:4px">Advertisement</div><ins class="adsbygoogle" data-bc-slot="${slot}" style="display:block" data-ad-format="auto" data-full-width-responsive="true"></ins></aside>
<script>window.BC_CONFIG=window.BC_CONFIG||{};window.BC_CONFIG.adsense=window.BC_CONFIG.adsense||${JSON.stringify(a).replace(/</g, '\\u003c')};</script><script src="/ads.js"></script>`; };
// Buy links, the same ones the app uses (config.js).
const cfg = (() => { const sb = { window: {} }; vm.runInNewContext(readFileSync(new URL('config.js', PUB), 'utf8'), sb); return sb.window.BC_CONFIG || {}; })();
const BUY = cfg.buyLinks || {};
// Where pages.js reads today's price and exchange rates (public by design; Firestore rules protect the data).
const FB_KEY = cfg.firebase ? `${cfg.firebase.projectId}|${cfg.firebase.apiKey}` : '';
// The shared style and script get a version from their content, so browsers never use an old copy after a release.
const ver = f => createHash('sha1').update(readFileSync(new URL(f, PUB))).digest('hex').slice(0, 10);
const CSS_V = ver('pages.css'), JS_V = ver('pages.js'), CLEAN = `<link rel="stylesheet" href="/clean.css?v=${ver('clean.css')}">`;
// The app's logo, taken from index.html so the pages keep matching it.
const MARK = (readFileSync(new URL('index.html', PUB), 'utf8').match(/class="brandmark[^>]*>(<svg[\s\S]*?<\/svg>)<\/a>/) || [])[1] || '';
if (!MARK) throw new Error('Logo not found in index.html; update build-pages.mjs');
// The app's ☰ menu is the template: same links; About opens it in My collection.
const MENU = (() => {
  const m = readFileSync(new URL('index.html', PUB), 'utf8').match(/<details class="hmenu"[\s\S]*?<nav aria-label="Menu">([\s\S]*?)<\/nav><\/details>/);
  if (!m) throw new Error('Menu not found in index.html; update build-pages.mjs');
  return m[1].replace('<a href="#" data-hm="signOutBtn"', '<a href="/collection#signout"').replace('<a href="#" data-hm="acctBtn"', '<a href="#signin"');
})();
// The notice bar under the header (e.g. BrickLink is offline) comes from the app too, shown by pages.js.
const NOTICE = (readFileSync(new URL('index.html', PUB), 'utf8').match(/<section class="notice" id="blNotice"[\s\S]*?<\/section>/) || [''])[0];
// The app's footer is the template too. What's new opens in My collection; Install app only works inside the app.
const FOOTER = (() => {
  const m = readFileSync(new URL('index.html', PUB), 'utf8').match(/<footer class="foot-site">[\s\S]*?<\/footer>/);
  if (!m) throw new Error('Footer not found in index.html; update build-pages.mjs');
  return m[0].replace(/\s*<a href="#" id="installLink"[^>]*>[\s\S]*?<\/a>/, '').replace('<a href="#" id="newsLink">', '<a href="/whats-new">').replace(/<span id="ratesNote"><\/span>/, '');
})();
const CURS = ['AUD', 'USD', 'EUR', 'GBP', 'CAD', 'NZD', 'JPY', 'CHF'];
const HEADER = `<header class="top"><div class="wrap">
<div class="brand"><a href="/" class="brandmark" aria-hidden="true" tabindex="-1">${MARK}</a><div><p class="bname"><a href="/">BrickCollect</a></p><p class="tagline">Collect. Track. Value. Export. In one place.</p></div></div>
<nav class="topnav" aria-label="Main"><a href="/sets">Bricks</a><a href="/collection">My collection</a><a href="/wanted">Wanted</a><a href="/reports">Reports</a><a href="/timeline">Timeline</a><a href="/manage-stall">Manage stall</a><a href="/market">Market</a><a href="/blog">Blog</a></nav>
<form class="search" action="/search" role="search"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input name="q" type="search" title="Search" placeholder="Search name, set #, subtheme or tag…" autocomplete="off" aria-label="Search by set name, number, subtheme or tag"></form>
<div class="top-actions">
<a class="icon-btn" id="collBtn" href="/collection" title="My collection" aria-label="My collection"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="9" width="18" height="11" rx="1.5"/><rect x="6" y="5.5" width="4.5" height="3.5" rx=".8"/><rect x="13.5" y="5.5" width="4.5" height="3.5" rx=".8"/></svg></a><a class="icon-btn" id="wantBtn" href="/wanted" title="Wanted" aria-label="Wanted"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/></svg></a>
<a class="icon-btn" id="mktBtn" href="/market" title="BrickCollect Market" aria-label="BrickCollect Market"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9l1.5-5h15L21 9"/><path d="M3 9h18v1.5a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0z"/><path d="M5 12.5V20h14v-7.5"/><path d="M10 20v-4h4v4"/></svg></a><a class="icon-btn" id="storeBtn" href="/manage-stall" title="Manage stall" aria-label="Manage stall" hidden><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/></svg></a><a class="icon-btn rq-btn" id="reqBtn" href="/orders" title="Orders" aria-label="Orders" hidden><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg><span class="rq-n" id="reqN" hidden></span></a>
<a class="btn acct" id="acctBtn" href="#signin" title="Sign in to save your collection to a free account">Sign in</a>
<details class="hmenu"><summary class="icon-btn" title="Menu" aria-label="Menu"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></summary>
<nav aria-label="Menu">${MENU.replace('<select id="curSel" class="cur" aria-label="Currency" title="Currency"></select>', `<select id="curSel" class="cur" aria-label="Currency" title="Currency">${CURS.map(c => `<option>${c}</option>`).join('')}</select>`)}</nav></details>
</div>
</div></header>`;

/* ---------- data ---------- */
const raw = JSON.parse(readFileSync(new URL('catalog.json', PUB), 'utf8'));
const bl = JSON.parse(readFileSync(new URL('bl-numbers.json', PUB), 'utf8'));
const themes = new Map(raw.themes.map(([id, name, parent]) => [id, { name: THEME_NAMES[name] || name, parent }]));
const place = new Map();
for (const id of themes.keys()) {
  const chain = []; let t = id, g = 0;
  while (t && themes.has(t) && g++ < 8) { chain.unshift(themes.get(t).name); t = themes.get(t).parent; }
  place.set(id, { theme: chain[0], sub: chain[1] || '' });
}
// pic: the picture's address when Rebrickable keeps it somewhere other than sets/<number>.jpg (catalog.json's pics).
const lego = raw.sets.map(([n, name, year, tid, pieces]) => {
  let p = place.get(tid) || { theme: 'Other', sub: '' };
  if (CUUSOO_SETS.has(n) && !p.sub) p = { theme: p.theme, sub: 'CUUSOO' };
  return { n, name, year, pieces, theme: p.theme, sub: p.sub, brand: 'LEGO', figs: [], pic: (raw.pics || {})[n] || '' };
});
// q: how many of this minifigure come in the set (catalog's optional 5th item, {set index: count} when more than one).
for (const [fn, name, , si, multi] of raw.figs) for (const i of si) if (lego[i]) lego[i].figs.push({ n: fn, name, q: (multi && multi[i]) || 1 });
// The larger-picture pop-up (opened by anything with data-zoom, see pages.js).
const ZOOM = `<dialog class="dlg zoomdlg" id="zoomDlg" aria-label="Larger picture"><div class="dhead"><div><b id="zoomCap"></b><span id="zoomMeta" class="cm"></span></div><button type="button" class="icon-btn" data-close aria-label="Close" title="Close"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="zoombody"><img id="zoomImg" alt=""></div></dialog>`;
// Minifigures of brand new sets, typed in until Rebrickable lists them (the catalog's own list then takes over).
const newFigs = JSON.parse(readFileSync(new URL('./data/new-figs.json', import.meta.url), 'utf8'));
const figCount = figs => figs.reduce((t, f) => t + (f.q || 1), 0);

const shared = new Map();   // n -> { ret, exit, bl, used, new, loc, pricedAt, priceSource, manualPrice, rrp, rrpSource, rrpAt, manualRrp }
const extras = [];
const movedPages = []; // [brand doc id, old number, new number]: sets whose number was corrected on the site
const subOv = new Map();   // n -> subtheme
const tagOv = new Map();   // n -> tags (collection tags and the older Film / Series value)
let mostOwned = {};       // n -> how many collectors own it (Admin page numbers)
if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  try {
    const { initializeApp, applicationDefault } = await import('firebase-admin/app');
    const { getFirestore } = await import('firebase-admin/firestore');
    initializeApp({ credential: applicationDefault(), projectId: 'brickcollect-app' });
    const db = getFirestore();
    const [info, cat, subs, usage] = await Promise.all([db.collection('iteminfo').get(), db.collection('catalog').get(), db.collection('subthemes').get(), db.doc('admin/usage').get()]);
    mostOwned = (usage.exists && usage.data().owned) || {};
    // Subthemes as the app shows them: the automatic layer, then the owner's hand edits.
    for (const d of subs.docs) { const v = d.data() || {}; for (const [k, sub] of Object.entries(v.brickset || {})) subOv.set(k, sub); for (const [k, sub] of Object.entries(v.manual || {})) subOv.set(k, sub);
      const tag = (k, t) => { if (t) tagOv.set(k, [...(tagOv.get(k) || []), t]); }; for (const [k, t] of Object.entries(v.films || {})) tag(k, t); for (const [k, l] of Object.entries(v.tags || {})) if (Array.isArray(l)) l.forEach(t => tag(k, t)); }
    for (const d of info.docs) for (const [n, v] of Object.entries((d.data() || {}).items || {})) shared.set(n, { ret: v.ret, exit: v.exit, bl: v.bl, used: v.used, new: v.new, loc: v.loc, pricedAt: v.pricedAt, priceSource: v.priceSource, manualPrice: v.manualPrice, rrp: v.rrp, rrpSource: v.rrpSource, rrpAt: v.rrpAt, manualRrp: v.manualRrp, usedN: v.usedN });
    for (const d of cat.docs) {
      const v = d.data() || {};
      for (const [from, to] of Object.entries(v.moved || {})) if (typeof to === 'string' && from !== to) movedPages.push([d.id, from, to]);
      for (const [num, it] of Object.entries(v.items || {})) extras.push({ n: `${d.id}:${num}`, disp: num, name: it.name || num, year: it.year ?? null, pieces: it.pieces ?? null, img: it.img || '', url: it.url || '', theme: it.theme || 'Unsorted', sub: it.sub || '', brand: v.brand || d.id, figs: [] });
    }
    console.log(`Firestore: ${shared.size} item records, ${subOv.size} subthemes, ${extras.length} sets of other brands`);
  } catch (e) { console.warn('::warning title=Set pages::Firestore not read, LEGO pages only:', e.message); }
} else console.log('No Firestore credentials: LEGO pages only');
for (const x of [...lego, ...extras]) if (subOv.has(x.n)) x.sub = subOv.get(x.n) || '';

// Pages for real sets: LEGO entries with pieces (leaves out gear, books and keyrings), every set of other brands.
// New and upcoming sets come from Rebrickable before their piece count does: keep those (normal set numbers,
// from last year on) so every new set has a page; the pieces show up once Rebrickable adds them.
const NEWER = now.getFullYear() - 1;
const sets = [...lego.filter(x => x.pieces > 0 || (x.year >= NEWER && /^\d{4,6}-\d+$/.test(x.n))), ...extras];
const used = new Set();
for (const x of sets) {
  let p = x.brand === 'LEGO' ? slug(x.n) : `${slug(x.brand)}-${slug(x.disp)}`;
  if (used.has(p)) { let i = 2; while (used.has(`${p}-${i}`)) i++; p = `${p}-${i}`; }
  used.add(p); x.path = `/set/${p}`;
}
{ const dup = sets.filter(x => /-\d+$/.test(x.path) && x.brand !== 'LEGO' && !x.path.endsWith(slug(x.disp))); if (dup.length) console.warn(`::warning title=Set pages::${dup.length} other-brand sets share an address with another set and got a -2 ending; My collection's link for them goes to the first one: ${dup.slice(0, 5).map(x => x.n).join(', ')}`); }
const shownNum = x => x.disp || (x.brand === 'LEGO' ? x.n.replace(/-1$/, '') : x.n);
const imgUrl = x => x.img || x.pic || (x.brand === 'LEGO' ? `https://cdn.rebrickable.com/media/sets/${encodeURIComponent(x.n.toLowerCase())}.jpg` : '');
const figImg = f => `https://cdn.rebrickable.com/media/sets/${encodeURIComponent(f.n.toLowerCase())}.jpg`;
function retState(x) {
  const sh = shared.get(x.n) || {};
  if (sh.ret === 'A') return null;
  if (sh.ret === 'S') return sh.exit && Date.parse(sh.exit) <= now ? { s: 'R', hand: true } : { s: 'S', exit: sh.exit };
  if (sh.ret === 'R') return { s: 'R', hand: true };
  return x.brand === 'LEGO' && x.year && x.year <= now.getFullYear() - RET_AGE ? { s: 'R' } : null;
}
function buyHref(x) {
  const b = BUY[x.brand]; if (!b || !(b.url || b.product)) return '';
  const num = x.brand === 'LEGO' ? x.n.replace(/-\d+$/, '') : (x.disp || x.n);
  const href = (x.url && b.product && /^\/products\/[A-Za-z0-9._~-]+$/.test(x.url)) ? b.product.replace('{path}', x.url)
    : (b.url || '').replace(/\{num\}/g, encodeURIComponent(num)).replace(/\{name\}/g, encodeURIComponent(x.name)).replace(/\{lego\}/g, 'en-us');
  // Affiliate networks (e.g. Awin) wrap the store address in their own tracking link (wrap in config.js).
  if (href && b.wrap) return b.wrap.replace('{url}', encodeURIComponent(href)).replace(/\{src\}/g, 'set-page').replace(/\{num\}/g, encodeURIComponent(num)).replace(/\{region\}/g, 'web');
  return href;
}
const themePath = t => `/theme/${slug(t)}`, brandPath = b => `/brand/${slug(b)}`;
const groupPath = x => x.brand === 'LEGO' ? themePath(x.theme) : brandPath(x.brand);
const groupName = x => x.brand === 'LEGO' ? `LEGO ${x.theme}` : x.brand;

/* ---------- page shell ---------- */
function shell({ path, title, desc, img, h1, crumbs, body, robots, head = '', notice = true }) {
  const url = SITE + path;
  const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ...crumbs].map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c[0], item: SITE + c[1] })) };
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="google-adsense-account" content="ca-pub-6431597134541206">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${robots ? `<meta name="robots" content="${robots}">\n` : ''}<link rel="canonical" href="${esc(url)}">
<meta property="og:site_name" content="BrickCollect">
<meta property="og:type" content="website">
<meta property="og:url" content="${esc(url)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${esc(img || SITE + '/og-image.png?v=4')}">
<meta name="twitter:card" content="${img ? 'summary' : 'summary_large_image'}">
<meta name="theme-color" content="#0a1120">
<link rel="icon" href="/favicon.svg?2" type="image/svg+xml">
<link rel="icon" href="/favicon.ico?2" sizes="32x32">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?2">
<script>try{const t=(JSON.parse(localStorage.getItem('bc-prefs')||'{}')||{}).theme;const d=document.documentElement;if(t==='midlight'){d.dataset.theme='light';d.dataset.shade='mid'}else if(t==='dark'||t==='mid'||t==='light')d.dataset.theme=t}catch{}</script>
<script src="/analytics.js"></script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&family=Roboto+Mono:wght@400;500&display=swap">
${head}<link rel="stylesheet" href="/pages.css?v=${CSS_V}">
${CLEAN}
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body>
${HEADER}
<main class="wrap">
${notice ? NOTICE : ''}
${h1 ? `<h1>${h1}</h1>\n` : ''}${body}
</main>
<div class="wrap">${FOOTER}</div>
<script src="/pages.js?v=${JS_V}"></script>
</body>
</html>
`;
}

const card = x => `<a class="card" href="${esc(x.path)}"${x.year ? ` data-y="${x.year}"` : ''}>${imgUrl(x) ? `<img src="${esc(imgUrl(x))}" alt="" loading="lazy" width="72" height="54">` : '<span class="noimg" title="No picture yet"></span>'}<span class="cb"><span class="cn">${esc(x.name)}</span><span class="cm">${esc(shownNum(x))}${x.year ? ` · ${x.year}` : ''}${x.pieces ? ` · ${fmt(x.pieces)} pcs` : ''}</span></span></a>`;
const byNewest = (a, b) => (b.year || 0) - (a.year || 0) || String(a.n).localeCompare(String(b.n), 'en', { numeric: true });

/* ---------- set pages ---------- */
const byGroup = new Map();
for (const x of sets) { const k = `${x.brand}|${x.theme}|${x.sub}`; if (!byGroup.has(k)) byGroup.set(k, []); byGroup.get(k).push(x); }
for (const a of byGroup.values()) a.sort(byNewest);
// Similar sets: same brand and theme, sharing distinctive name words (e.g. "Star Destroyer", "Privet Drive").
// Words are weighted by rarity within the theme, so common ones ("battle", "pack") count for little.
const STOP = new Set('the of and a an in at on to for with set pack kit edition mini microfighter battle collection bundle'.split(' '));
const words = x => [...new Set(String(x.name || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').split(' ').filter(w => w.length > 2 && !STOP.has(w) && !/^\d+$/.test(w)))];
const simIdx = new Map(); // brand|theme -> { df: Map(word -> count), list: [[x, words]] }
for (const x of sets) { const k = `${x.brand}|${x.theme}`; if (!simIdx.has(k)) simIdx.set(k, { df: new Map(), list: [] }); const g = simIdx.get(k), w = words(x); g.list.push([x, w]); for (const t of w) g.df.set(t, (g.df.get(t) || 0) + 1); }
function similarSets(x, max = 8) {
  const g = simIdx.get(`${x.brand}|${x.theme}`); if (!g) return [];
  const mine = words(x); if (!mine.length) return [];
  const n = g.list.length, idf = t => Math.log(n / (g.df.get(t) || 1));
  const total = mine.reduce((s, t) => s + idf(t), 0) || 1;
  const out = [];
  for (const [y, w] of g.list) {
    if (y === x) continue;
    const shared = w.filter(t => mine.includes(t)); if (!shared.length) continue;
    const score = shared.reduce((s, t) => s + idf(t), 0);
    // Need two shared words, a rare-ish one (in under 3% of the theme), or most of this name's weight matched.
    if (shared.length < 2 && !shared.some(t => (g.df.get(t) || 0) <= Math.max(3, n * 0.03)) && score / total < 0.6) continue;
    out.push([score, y]);
  }
  return out.sort((p, q) => q[0] - p[0] || (q[1].year || 0) - (p[1].year || 0)).slice(0, max).map(p => p[1]);
}

// Price on the set page, in AUD as of this build (pages.js updates it from Firestore and converts it to
// the visitor's currency, the same way My collection does). LEGO: BrickLink's average of recent sales,
// Australian sellers when known, else worldwide. Other brands: the price on the brand's own store.
const aud = n => new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' }).format(n).replace(/^\$/, 'A$');
const dayMonth = d => { const t = Date.parse(d || ''); return Number.isFinite(t) ? new Date(t).toLocaleDateString('en-AU', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Australia/Sydney' }) : ''; };
// RRP: LEGO's price on LEGO.com Australia (rrpSource 'LEGO'), or the price on the brand's own store. Older entries kept
// the store price in `new` with priceSource = the brand: read as RRP (same rule as My collection's rrpOf).
const legacyStore = sh => !!(sh && sh.rrp == null && sh.priceSource && sh.priceSource !== 'BrickLink');
function rrpOf(sh) {
  if (sh.rrp != null) return { rrp: sh.rrp, src: sh.rrpSource || 'LEGO', at: sh.rrpAt || null, manual: !!sh.manualRrp };
  if (legacyStore(sh) && sh.new != null) return { rrp: sh.new, src: sh.priceSource, at: sh.pricedAt || null, manual: !!sh.manualPrice };
  return { rrp: null };
}
function priceOf(x) {
  const sh = shared.get(x.n) || {}, r = rrpOf(sh);
  const rrp = { rrp: r.rrp, rrpSrc: r.src, rrpAt: r.at, rrpManual: r.manual };
  if (legacyStore(sh)) return { used: null, new: null, where: '', at: null, src: sh.priceSource, ...rrp };
  if (!sh.manualPrice) {
    const au = (sh.loc || {}).AU || {};
    const pick = f => au[f] != null ? au[f] : sh[f];
    // A used set is never shown as worth more than a new one costs today.
    const nw = pick('new'), us = pick('used');
    return { used: us != null && nw != null && x.brand === 'LEGO' && !x.n.startsWith('fig-') ? Math.min(us, nw) : us, new: nw, where: au.used != null || au.new != null ? 'AU' : 'world', at: (au.used != null || au.new != null) && au.at ? au.at : sh.pricedAt, src: 'BrickLink', ...rrp };
  }
  return { used: sh.used, new: sh.new, where: '', at: sh.pricedAt, src: 'BrickLink', manual: true, ...rrp };
}
const WHERE = { AU: 'sellers in Australia', US: 'sellers in the United States', CA: 'sellers in Canada', EU: 'sellers in Europe (EU)', UK: 'sellers in the United Kingdom', world: 'sellers worldwide' };
function priceNote(p) {
  const when = dayMonth(p.at) ? ` · ${dayMonth(p.at)}` : '';
  if (p.manual) return `Value set by BrickCollect${when}`;
  return `New: cheapest copy listed now · Used: average of the last 6 months’ sales, never more than New · by ${WHERE[p.where] || WHERE.world} on BrickLink${p.where === 'world' ? '' : ' (worldwide where few have sold)'}${when}`;
}
function rrpNote(p) {
  const when = dayMonth(p.rrpAt) ? ` · ${dayMonth(p.rrpAt)}` : '';
  if (p.rrpManual) return `RRP set by BrickCollect${when}`;
  return `RRP: price on ${p.rrpSrc === 'LEGO' ? 'LEGO.com Australia' : `the ${p.rrpSrc} store`}${when}`;
}
// Other brands' Used price: the middle of members' reported sales (functions/jobs/used-prices.mjs). Same words in pages.js.
const usedNote = (used, n, manual) => used != null && manual ? 'Used: set by BrickCollect' : used != null ? `Used: middle price of ${n || 3} sales by collectors in the last 12 months` : `Used price shows after 3 sales by collectors. ${n ? `${n} so far.` : 'None yet: be the first to add one.'}`;
// LEGO: New and Used (BrickLink), plus RRP when known. Other brands: the RRP (their store price) and Used (members' sales).
function priceBox(x, blNum) {
  const p = priceOf(x), store = x.brand !== 'LEGO';
  const rows = store ? [['RRP', 'rrp'], ['Used', 'used']] : [['New', 'new'], ['Used', 'used'], ...(p.rrp != null ? [['RRP', 'rrp']] : [])];
  const hasBL = !store && (p.new != null || p.used != null);
  const cell = f => p[f] != null ? aud(p[f]) : '—';
  return `<div class="pricebox" id="priceBox" data-n="${esc(x.n)}" data-brand="${esc(x.brand)}" data-fb="${esc(FB_KEY)}"${blNum ? ` data-bl="${esc(blNum)}"` : ''}>
<div class="phead"><b>${store ? 'Price' : 'Value'}</b><span class="cur-note muted" id="priceCur"></span></div>
<div class="pvals">${rows.map(([k, f]) => `<div class="pv"><span class="pk">${k}</span><span class="pn" data-f="${f}">${cell(f)}</span></div>`).join('')}</div>
<p class="sale" id="saleLine" hidden></p>
<p class="fine" id="priceNote"${store ? ' hidden' : ''}>${hasBL ? esc(priceNote(p)) : 'No price yet.'}</p>
<p class="fine" id="rrpNote"${p.rrp != null ? '' : ' hidden'}>${p.rrp != null ? esc(rrpNote(p)) : ''}</p>
${store ? `<div class="usedrow"><p class="fine" id="usedNote">${esc(usedNote(p.used, (shared.get(x.n) || {}).usedN, p.manual))}</p><button type="button" class="btn" id="usedAdd">Bought or sold one used?</button></div>
` : ''}</div>`;
}

// Minifigure values (BrickLink, same rule as the set: Australian sellers when known, else worldwide).
// Minifigures are priced once someone owns or wants them, so some show "No price yet". pages.js updates them live.
const figVal = f => {
  const p = priceOf({ n: f.n, brand: 'LEGO' });
  const cell = (k, fld) => `<span class="fvi"><i>${k}</i> <b data-f="${fld}">${p[fld] != null ? aud(p[fld]) : '—'}</b></span>`;
  return `<span class="fv"${p.new == null && p.used == null ? ' data-none' : ''}>${cell('New', 'new')}${cell('Used', 'used')}</span>`;
};
function figTotal(figs) {
  const ps = figs.map(f => priceOf({ n: f.n, brand: 'LEGO' }));
  // Counts each copy: a set with two Stormtroopers adds the Stormtrooper's price twice.
  const sum = fld => ps.reduce((t, p, i) => t + (p[fld] || 0) * (figs[i].q || 1), 0);
  const all = figCount(figs), priced = ps.reduce((t, p, i) => t + (p.new != null || p.used != null ? figs[i].q || 1 : 0), 0);
  const line = priced ? `Total value: <b data-t="new">${aud(sum('new'))}</b> new · <b data-t="used">${aud(sum('used'))}</b> used${priced < all ? ` <span class="muted">(${priced} of ${all} minifigures priced)</span>` : ''}` : 'No minifigure prices yet.';
  return `<div class="figtotal" id="figTotal" data-count="${all}"><p class="ftl" id="figTotalLine">${line}</p><p class="fine" id="figNote"><span id="figNoteWhere">Minifigure values: average of the last 6 months’ sales on BrickLink, from sellers in Australia where there are any, otherwise worldwide.</span><span id="figNoteMore"${priced < all ? '' : ' hidden'}> Minifigures get a price once a collector owns or wants them.</span></p></div>`;
}

/* ---------- "About this set": facts worked out from BrickCollect's own data, different on every page ----------
   Theme size rank, sets that year, price per piece against the theme, and BrickLink value against RRP.
   Only facts the data supports: a sentence is left out when its numbers are missing. */
const byTheme = new Map();
for (const x of sets) { const k = `${x.brand}|${x.theme}`; if (!byTheme.has(k)) byTheme.set(k, []); byTheme.get(k).push(x); }
const themeStats = new Map();
const median = a => { if (!a.length) return null; const b = [...a].sort((p, q) => p - q), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; };
for (const [k, list] of byTheme) {
  const bySize = list.filter(y => y.pieces > 0).sort((a, b) => b.pieces - a.pieces);
  const ppp = list.map(y => { const r = rrpOf(shared.get(y.n) || {}).rrp; return r > 0 && y.pieces > 0 ? r / y.pieces : null; }).filter(v => v != null);
  themeStats.set(k, { rank: new Map(bySize.map((y, i) => [y, i + 1])), sized: bySize.length, ppp: ppp.length >= 5 ? median(ppp) : null });
}
const ord = n => { const v = n % 100; return n + (v >= 11 && v <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th')); };
const cents = v => v >= 1 ? aud(v) : `${Math.round(v * 100)}¢`;
// A set counts as thin when it has no pieces and no price at all: kept for collectors, but out of Google (noindex, no sitemap).
const thinSet = x => { const p = priceOf(x); return !(x.pieces > 0) && p.rrp == null && p.new == null && p.used == null; };
function aboutSet(x, num) {
  const k = `${x.brand}|${x.theme}`, list = byTheme.get(k) || [], st = themeStats.get(k) || {}, p = priceOf(x);
  const tname = x.brand === 'LEGO' ? `LEGO ${x.theme}` : `${x.brand} ${x.theme}`;
  const out = [];
  if (x.year) {
    const same = list.filter(y => y.year === x.year).length;
    out.push(`${esc(x.name)} came out in ${x.year}${same > 1 ? `, one of ${fmt(same)} ${esc(tname)} sets released that year` : ''}.`);
  }
  const r = st.rank && st.rank.get(x);
  if (r && st.sized >= 5) out.push(r <= 10 ? `With ${fmt(x.pieces)} pieces it is the ${r === 1 ? '' : ord(r) + ' '}largest of the ${fmt(st.sized)} ${esc(tname)} sets in BrickCollect.` : `With ${fmt(x.pieces)} pieces it is larger than ${Math.round((st.sized - r) / st.sized * 100)}% of the ${fmt(st.sized)} ${esc(tname)} sets in BrickCollect.`);
  if (p.rrp > 0 && x.pieces > 0) {
    const v = p.rrp / x.pieces;
    out.push(`At its RRP of ${aud(p.rrp)} it works out at ${cents(v)} a piece${st.ppp ? `, ${Math.abs(v - st.ppp) / st.ppp < 0.05 ? 'about the same as' : v < st.ppp ? 'less than' : 'more than'} the ${esc(tname)} median of ${cents(st.ppp)}` : ''}.`);
  }
  if (x.brand === 'LEGO' && p.rrp > 0 && p.new > 0) {
    const d = Math.round((p.new / p.rrp - 1) * 100);
    out.push(Math.abs(d) < 3 ? `New copies sell on BrickLink for about its RRP.` : `New copies sell on BrickLink for about ${Math.abs(d)}% ${d > 0 ? 'more' : 'less'} than its RRP.`);
  }
  if (x.figs && x.figs.length) out.push(`It comes with ${figCount(x.figs)} minifigure${figCount(x.figs) === 1 ? ', listed below with its own value' : 's, listed below with their own values'}.`);
  return out.length >= 2 ? `<section class="about-set"><h2>About this set</h2><p>${out.join(' ')}</p></section>` : '';
}

for (const x of sets) {
  const num = shownNum(x), ret = retState(x), buy = buyHref(x);
  const blNum = (shared.get(x.n) || {}).bl || (x.brand === 'LEGO' ? (bl.sets[x.n] || x.n) : '');
  const statusTxt = !ret ? '' : ret.s === 'S' ? `Retiring soon${ret.exit ? `: LEGO plans to retire it by ${monthYear(ret.exit)}` : ''}` : ret.hand ? 'Retired' : `Retired (released ${RET_AGE}+ years ago)`;
  const figs = x.figs, soon = figs.length ? [] : newFigs[x.n] || [];
  const facts = [
    ['Brand', x.brand === 'LEGO' ? 'LEGO' : `<a href="${esc(brandPath(x.brand))}">${esc(x.brand)}</a>`],
    ['Set number', esc(num)],
    x.year ? ['Released', String(x.year)] : null,
    x.pieces ? ['Pieces', fmt(x.pieces)] : null,
    ['Theme', `<a href="${esc(groupPath(x))}">${esc(x.theme)}</a>${x.sub ? ` › ${esc(x.sub)}` : ''}`],
    figs.length ? ['Minifigures', `<a href="#minifigures">${figCount(figs)}</a>`] : soon.length ? ['Minifigures', `<a href="#minifigures">${figCount(soon)}</a>`] : null,
    statusTxt ? ['Status', `<span class="pill${ret.s === 'S' ? ' soon' : ''}">${esc(statusTxt)}</span>`] : null,
  ].filter(Boolean);
  const app = `/collection?set=${encodeURIComponent(x.n)}`;
  const versions = similarSets(x);
  const related = (byGroup.get(`${x.brand}|${x.theme}|${x.sub}`) || []).filter(y => y !== x && !versions.includes(y));
  const i = Math.max(0, related.findIndex(y => (y.year || 0) <= (x.year || 0)));
  const near = related.slice(Math.max(0, i - 4), Math.max(0, i - 4) + 8);
  const links = [
    buy && !(ret && ret.s === 'R' && x.brand === 'LEGO') ? `<a class="btn primary" href="${esc(buy)}" target="_blank" rel="sponsored noopener" data-cta="buy">${esc((BUY[x.brand] || {}).title || 'Buy')} ↗</a>` : '',
    blNum ? `<a class="btn" href="https://www.bricklink.com/v2/catalog/catalogitem.page?S=${encodeURIComponent(blNum)}" target="_blank" rel="noopener" data-cta="bricklink">BrickLink ↗</a>` : '',
    x.brand === 'LEGO' ? `<a class="btn" href="https://rebrickable.com/sets/${encodeURIComponent(x.n)}/" target="_blank" rel="noopener" data-cta="rebrickable">Parts on Rebrickable ↗</a>` : '',
  ].filter(Boolean).join('');
  const label = x.brand === 'LEGO' ? `LEGO ${x.theme} ${num}` : `${x.brand} ${num}`;
  const desc = `${label} ${x.name}${x.year ? ` (${x.year})` : ''}: ${x.pieces ? `${fmt(x.pieces)} pieces` : 'set details'}${figs.length ? `, ${figCount(figs)} minifigure${figCount(figs) === 1 ? '' : 's'}` : ''}${statusTxt ? `. ${statusTxt.replace(/:.*/, '')}` : ''}. Track it free in BrickCollect, the collection tracker for LEGO and other brick brands.`;
  const body = `<p class="sub">${esc(x.brand)} ${esc(num)}${x.year ? ` · ${x.year}` : ''}${x.pieces ? ` · ${fmt(x.pieces)} pieces` : ''}${statusTxt ? ` · <span class="pill${ret.s === 'S' ? ' soon' : ''}">${esc(ret.s === 'S' ? 'Retiring soon' : 'Retired')}</span>` : ''}</p>
<div class="setgrid">
<div class="pic">${imgUrl(x) ? `<button type="button" class="picbtn" data-zoom="${esc(imgUrl(x))}" data-cap="${esc(x.name)}" data-meta="${esc(`${x.brand} ${num}${x.year ? ` · ${x.year}` : ''}`)}" title="See a larger picture"><img src="${esc(imgUrl(x))}" alt="${esc(`${x.brand} ${num} ${x.name}`)}"></button>` : '<span class="noimg big"></span>'}</div>
<div class="side">
<div class="track" id="setBox" data-set="${esc(x.n)}"><b>Got this set?</b>
<div class="setticks">${['new', 'used'].map(c => `<label class="tick"><input type="checkbox" data-setown data-c="${c}" disabled> <span>${c === 'new' ? 'New' : 'Used'}</span></label>`).join('')}<button class="btn" type="button" id="setWant" aria-pressed="false" disabled>☆ I want it</button></div>
<p class="muted" id="setMsg" role="status">Tick New or Used to add it to your collection. It’s free.</p></div>
${priceBox(x, blNum)}
<dl class="facts">${facts.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
${links ? `<div class="row links">${links}</div>` : ''}
</div>
</div>
${aboutSet(x, num)}
${figs.length ? `<h2 id="minifigures">Minifigures in this set (${figCount(figs)})</h2>
${figTotal(figs)}
<div class="figbar" id="figBar" data-set="${esc(x.n)}"><span id="figMsg" role="status">Got some of these? Tick New or Used.</span><span class="figalls" id="figAlls"><button type="button" class="btn" data-figall="new">Add all as new</button><button type="button" class="btn" data-figall="used">Add all as used</button></span></div>
<div class="figs" id="figVals">${figs.map(f => `<div class="figc"><button type="button" class="fig" data-n="${esc(f.n)}"${f.q > 1 ? ` data-q="${f.q}"` : ''}${(shared.get(f.n) || {}).bl || bl.figs[f.n] ? ` data-bl="${esc((shared.get(f.n) || {}).bl || bl.figs[f.n])}"` : ''} data-zoom="${esc(figImg(f))}" data-cap="${esc(f.name)}" data-meta="${esc(bl.figs[f.n] || f.n)}" title="See a larger picture">${f.q > 1 ? `<span class="fq" title="${f.q} of this minifigure in the set">×${f.q}</span>` : ''}<img src="${esc(figImg(f))}" alt="" loading="lazy" width="160" height="160"><span class="cn">${esc(f.name)}</span><span class="cm">${esc(bl.figs[f.n] || f.n)}</span>${figVal(f)}</button><div class="figact"><span class="figset" hidden>With your set</span>${['new', 'used'].map(c => `<label class="tick"><input type="checkbox" data-figown="${esc(f.n)}" data-c="${c}" aria-label="I own ${esc(f.name)}, ${c}"> <span>${c === 'new' ? 'New' : 'Used'}</span></label>`).join('')}<button type="button" class="figstar" data-figwant="${esc(f.n)}" aria-pressed="false" title="Add to your Wanted list" aria-label="I want ${esc(f.name)}"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/></svg></button></div></div>`).join('')}</div>` : ''}
${soon.length ? `<h2 id="minifigures">Minifigures in this set (${figCount(soon)})</h2>
<div class="figs newfigs">${soon.map(f => `<button type="button" class="fig" data-zoom="${esc(f.img)}" data-cap="${esc(f.name)}" title="See a larger picture">${f.q > 1 ? `<span class="fq" title="${f.q} of this minifigure in the set">×${f.q}</span>` : ''}<img src="${esc(f.img)}" alt="" loading="lazy" width="160" height="160"><span class="cn">${esc(f.name)}</span></button>`).join('')}</div>
<p class="fine">This set is brand new, so its minifigures aren’t in the LEGO catalog yet. Once they are, you can add them one by one and see their prices. Pictures: the LEGO Group.</p>` : ''}
${ZOOM}
${AD('set')}
${versions.length ? `<section class="hsec" id="similar"><div class="hhead"><h2>Similar sets</h2></div>
<div class="cards">${versions.map(card).join('')}</div></section>` : ''}
${near.length ? `<section class="hsec"><div class="hhead"><h2>More ${esc(x.sub || x.theme)} sets</h2><a href="${esc(groupPath(x))}">All ${esc(groupName(x))} sets${ARR}</a></div>
<div class="cards">${near.map(card).join('')}</div></section>` : ''}`;
  write(`.${x.path}.html`, shell({
    path: x.path, img: imgUrl(x),
    title: `${label} ${x.name}${x.year ? ` (${x.year})` : ''} | BrickCollect`,
    desc, h1: esc(x.name),
    crumbs: [['Bricks', '/sets'], [groupName(x), groupPath(x)], [`${num} ${x.name}`, x.path]],
    body, ...(thinSet(x) ? { robots: 'noindex' } : {}),
  }));
}

/* ---------- theme and brand pages ---------- */
// Cards, Tiles or List: Bricks and every brand and theme page (pages.js remembers the choice).
const bricksView = `<div class="bview" id="bView" role="group" aria-label="View"><button type="button" data-bv="pic" aria-pressed="false" title="Cards"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/></svg><span>Cards</span></button><button type="button" data-bv="tile" aria-pressed="true" title="Tiles"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/></svg><span>Tiles</span></button><button type="button" data-bv="list" aria-pressed="false" title="List"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6h12M9 12h12M9 18h12M4 6h.01M4 12h.01M4 18h.01"/></svg><span>List</span></button></div>`;
// The Filters button and its side panel (opened by pages.js), shared by Bricks, the blog and Deals.
const filtBtn = (more = '') => `<button type="button" class="btn filtbtn" id="filtToggle" aria-expanded="false" aria-controls="filters"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg>Filters<span id="filtMore">${more}</span></button>`;
const filtPanel = (label, items) => `<div class="filtback" id="filtBack"></div><nav class="filters" id="filters" aria-label="${label}" tabindex="-1"><div class="filthead"><h2>Filters</h2><button type="button" class="icon-btn" id="filtX" aria-label="Close filters" title="Close"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="filtlist">${items}</div></nav>`;
const tagLink = (href, name, n, on) => `<a class="filtlink" href="${esc(href)}"${on ? ' aria-current="page"' : ''}><span>${esc(name)}</span><b>${n}</b></a>`;
function listPage(path, name, list, by, crumbName, intro) {
  const groups = new Map();
  for (const x of list) { const k = x[by] === 'Unsorted' ? '' : x[by] || ''; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); }
  const order = [...groups.keys()].sort((a, b) => (a === '') - (b === '') || groups.get(b).length - groups.get(a).length || a.localeCompare(b));
  const ret = list.filter(x => (retState(x) || {}).s === 'S');
  const years = list.map(x => x.year).filter(Boolean);
  // Year filter (pages.js): one option per year with its set count, newest first; ?year= in the address.
  const yc = new Map(); for (const y of years) yc.set(y, (yc.get(y) || 0) + 1);
  const yearSel = yc.size > 1 ? `<div class="filtyear"><label for="yrSel">Year</label><select id="yrSel" class="yrsel"><option value="">All years</option>${[...yc].sort((a, b) => b[0] - a[0]).map(([y, n]) => `<option value="${y}">${y} (${fmt(n)})</option>`).join('')}</select></div>` : '';
  const jump = order.length > 1 ? `<h3>${by === 'sub' ? 'Subthemes' : 'Themes'}</h3><nav class="jump">${order.map(k => `<a href="#${slug(k || 'other')}">${esc(k || 'Other')} <span class="muted">${groups.get(k).length}</span></a>`).join('')}</nav>` : '';
  const body = `<div class="titlerow bricks-head"><h1>${esc(crumbName)} sets</h1><p class="totals"><b id="yrCount" data-all="${fmt(list.length)} set${list.length === 1 ? '' : 's'}">${fmt(list.length)} set${list.length === 1 ? '' : 's'}</b>${years.length ? `<span id="yrRange"> · ${Math.min(...years)}–${Math.max(...years)}</span>` : ''}${ret.length ? ` · ${ret.length} retiring soon` : ''}</p>${by === 'theme' ? `<a class="btn mklink" href="/market?brand=${encodeURIComponent(name)}" data-cta="brand_market">Buy or sell</a>` : ''}${bricksView}${yearSel || jump ? filtBtn() : ''}</div>${yearSel || jump ? filtPanel('Filter sets', yearSel + jump) : ''}
${order.map(k => `${order.length > 1 ? `<h2 id="${slug(k || 'other')}">${esc(k || 'Other')}</h2>` : ''}<div class="cards">${groups.get(k).sort(byNewest).map(card).join('')}</div>`).join('\n')}`;
  write(`.${path}.html`, shell({
    path, title: `${crumbName} sets: all ${fmt(list.length)}, with pieces and minifigures | BrickCollect`,
    desc: `Every ${crumbName} set (${fmt(list.length)}) with year, pieces, minifigures and retired status. Tick New or Used to add them to your collection, free in BrickCollect.`,
    h1: '', crumbs: [['Bricks', '/sets'], [crumbName, path]], body,
  }));
}
const legoThemes = new Map(), brands = new Map();
for (const x of sets) {
  const m = x.brand === 'LEGO' ? legoThemes : brands, k = x.brand === 'LEGO' ? x.theme : x.brand;
  if (!m.has(k)) m.set(k, []); m.get(k).push(x);
}
for (const [t, list] of legoThemes) listPage(themePath(t), t, list, 'sub', `LEGO ${t}`, `Collect LEGO ${t}?`);
// Search suggestions for the static pages' search box (pages.js loads it the first time someone types).
// Sets: [number shown, name, year, pieces, page path without /set/, picture if not the usual LEGO one, heading (index in t)];
// A LEGO set's 8th value is its subtheme (index in u); other brands' is their theme and subtheme as text. u: [subtheme, sets].
// t: headings results are grouped under (LEGO themes, then the other brands; l is how many are LEGO); groups: [name, path, sets].
{ const brands = new Map(); for (const x of extras) brands.set(x.brand, (brands.get(x.brand) || 0) + 1);
  const lt = [...new Set(sets.filter(x => x.brand === 'LEGO').map(x => x.theme || 'Other'))], t = [...lt, ...brands.keys()], ti = new Map(t.map((v, i) => [v, i]));
  const sc = new Map(); for (const x of sets) if (x.sub && x.sub !== x.theme) sc.set(x.sub, (sc.get(x.sub) || 0) + 1);
  const u = [...sc], ui = new Map(u.map(([v], i) => [v, i]));
  write('search.json', JSON.stringify({ t, l: lt.length, u,
    s: sets.map(x => { const r = [shownNum(x), x.name, x.year || 0, x.pieces || 0, x.path.slice(5), x.brand !== 'LEGO' && x.img ? x.img : x.pic || '', x.brand === 'LEGO' ? ti.get(x.theme || 'Other') : lt.length + [...brands.keys()].indexOf(x.brand)]; if (x.brand !== 'LEGO') r.push([x.theme, x.sub].filter(Boolean).join(' ')); else if (ui.has(x.sub)) r.push(ui.get(x.sub)); return r; }),
    g: [...[...legoThemes].map(([t, l]) => [t, themePath(t), l.length]), ...[...brands].map(([b, c]) => [b, brandPath(b), c])] })); }
for (const [b, list] of brands) listPage(brandPath(b), b, list, 'theme', b, `Collect ${b}?`);

/* ---------- /timeline/<name>: movies and shows in order, one page per franchise ----------
   Written for people searching "Star Wars in chronological order". The lists are the app's own TIMELINES (public/index.html). */
const TL = (() => {
  const src = readFileSync(new URL('index.html', PUB), 'utf8'), cut = (a, z) => { const i = src.indexOf(a), j = src.indexOf(z, i); if (i < 0 || j < 0) throw new Error(`Timeline code not found in index.html: ${a}`); return src.slice(i, j + z.length); };
  return new Function(`${cut('const TIMELINES = [', '\n];')}\n${cut('const tlLow =', '\n')}\n${cut('function inFranchise(', '\n}')}\n${cut('function tlMatches(', '\n}')}\nreturn { TIMELINES, tlMatches };`)();
})();
const tlPath = f => `/timeline/${slug(f.name)}`;
// h: page heading; lead: the line under it.
const TL_TEXT = {
  'star-wars': ['Star Wars movies and shows in chronological order', 'From the High Republic to the days after the First Order. BBY and ABY count the years before and after the Battle of Yavin, the end of A New Hope.'],
  'harry-potter': ['Harry Potter and Fantastic Beasts movies in order', 'The three Fantastic Beasts films come first, set in the 1920s and 30s, followed by Harry’s seven years at Hogwarts and the new HBO series.'],
  'lord-of-the-rings': ['The Lord of the Rings and The Hobbit in chronological order', 'Start in the Second Age with The Rings of Power, then follow Bilbo and Frodo through the end of the Third Age.'],
  marvel: ['Marvel movies in chronological order', 'Every released Marvel Cinematic Universe film in story order, from the Second World War to Avengers: Doomsday. Guides differ by a place or two where films overlap.'],
  dc: ['DC movies and shows in release order', 'DC’s films don’t share one story, so this list follows release dates. It covers the ones with LEGO sets.'],
  jurassic: ['Jurassic Park and Jurassic World movies in order', 'All the films, plus the animated series that fit between them.'],
  'indiana-jones': ['Indiana Jones movies in chronological order', 'Temple of Doom was the second film made, but its story comes first.'],
  ninjago: ['Ninjago seasons in order', 'Every season from the pilot episodes to Dragons Rising.'],
  bionicle: ['The Bionicle story in order', 'The 2004 and 2005 waves are flashbacks, so they come first.'],
  'blade-runner': ['Blade Runner movies and shows in order', 'Two films and the 2026 series, spread across eighty years of the same Los Angeles.'],
  terminator: ['Terminator movies in order', 'The first two films, then the later sequels, which each tell their own version of what comes next.'],
  tron: ['Tron movies and shows in chronological order', 'Tron: Uprising came out after Tron: Legacy, but its story happens before it.'],
  dune: ['Dune movies and shows in chronological order', 'Dune: Prophecy is set about 10,000 years before Paul Atreides arrives on Arrakis.'],
};
// Marvel: the app groups films by hero, so the page also lists every film. [title, released, set in]
const MCU = [['Captain America: The First Avenger', 2011, '1943–45'], ['Captain Marvel', 2019, '1995'], ['Iron Man', 2008, '2010'], ['Iron Man 2', 2010, '2011'], ['The Incredible Hulk', 2008, '2011'], ['Thor', 2011, '2011'], ['The Avengers', 2012, '2012'], ['Iron Man 3', 2013, 'Late 2012'], ['Thor: The Dark World', 2013, '2013'], ['Captain America: The Winter Soldier', 2014, '2014'], ['Guardians of the Galaxy', 2014, '2014'], ['Guardians of the Galaxy Vol. 2', 2017, '2014'], ['Avengers: Age of Ultron', 2015, '2015'], ['Ant-Man', 2015, '2015'], ['Captain America: Civil War', 2016, '2016'], ['Black Widow', 2021, '2016'], ['Black Panther', 2018, '2016'], ['Spider-Man: Homecoming', 2017, '2016'], ['Doctor Strange', 2016, '2016–17'], ['Thor: Ragnarok', 2017, '2017'], ['Ant-Man and the Wasp', 2018, '2018'], ['Avengers: Infinity War', 2018, '2018'], ['Avengers: Endgame', 2019, '2018 and 2023'], ['Shang-Chi and the Legend of the Ten Rings', 2021, '2024'], ['Spider-Man: Far From Home', 2019, '2024'], ['Eternals', 2021, '2024'], ['Spider-Man: No Way Home', 2021, '2024'], ['Doctor Strange in the Multiverse of Madness', 2022, '2024'], ['Black Panther: Wakanda Forever', 2022, '2025'], ['Thor: Love and Thunder', 2022, '2025'], ['Ant-Man and the Wasp: Quantumania', 2023, 'About 2025'], ['Guardians of the Galaxy Vol. 3', 2023, '2026'], ['The Marvels', 2023, '2026'], ['Deadpool & Wolverine', 2024, 'Another universe, 2024'], ['Captain America: Brave New World', 2025, '2027'], ['Thunderbolts*', 2025, '2027'], ['The Fantastic Four: First Steps', 2025, 'Another universe, the 1960s'], ['Spider-Man: Brand New Day', 2026, 'About 2028'], ['Avengers: Doomsday', 2026, 'About 2028']];
{ const y0 = y => Number(String(y).match(/\d{4}/)[0]);
  const switcher = `<div class="tabs wo-sw" role="tablist" aria-label="Order"><button type="button" class="tab" role="tab" data-wo="story" aria-selected="true">Story order</button><button type="button" class="tab" role="tab" data-wo="release" aria-selected="false">Release order</button></div>`;
  for (const f of TL.TIMELINES) {
    const key = slug(f.name), [h, lead] = TL_TEXT[key] || [`${f.name} in order`, ''], app = i => `/timeline#${key}${i == null ? '' : `-${i + 1}`}`;
    const rows = f.entries.map((e, i) => ({ e, i, sets: sets.filter(x => TL.tlMatches(f, e, { ...x, tags: tagOv.get(x.n) || [] })).sort((a, b) => (b.pieces || 0) - (a.pieces || 0)) }));
    const all = new Set(rows.flatMap(r => r.sets.map(x => x.n))).size, mcu = key === 'marvel', byYear = f.order === 'In release order';
    const names = mcu ? MCU.map(m => ({ t: m[0], y: m[1] })) : rows.map(r => ({ t: r.e.t, y: r.e.y }));
    const pics = r => { const l = r.sets.filter(x => imgUrl(x)).slice(0, 5); return l.length ? `<div class="wo-sets">${l.map(x => `<a href="${esc(x.path)}" title="${esc(`${x.name} (${shownNum(x)})`)}"><img src="${esc(imgUrl(x))}" alt="${esc(`${x.brand} ${x.name}`)}" loading="lazy" width="96" height="72"></a>`).join('')}<a class="wo-all" href="${app(r.i)}">${r.sets.length === 1 ? 'See the set' : r.sets.length === 2 ? 'See both sets' : `All ${fmt(r.sets.length)} sets`}${ARR}</a></div>` : ''; };
    const item = (r, id) => `<li data-i="${r.i}" data-y="${y0(r.e.y)}"${id ? ` id="${slug(r.e.t)}"` : ''}><span class="wo-n">${r.i + 1}</span><div><h2>${esc(r.e.t)}</h2><p class="wo-m">${esc(r.e.k)} · ${r.e.soon ? `coming ${esc(r.e.soon)}` : esc(r.e.y)}${r.e.era ? ` · <b>${byYear || ['ninjago', 'bionicle'].includes(key) ? '' : 'Takes place '}${esc(byYear || ['ninjago', 'bionicle'].includes(key) ? r.e.era : r.e.era.replace(/^(About|After)/, m => m.toLowerCase()).replace(/^(Second|Third) Age/, m => 'in the ' + m).replace(/^Their own/, 'in their own'))}</b>` : ''}</p><p>${esc(r.e.d)}</p>${pics(r)}</div></li>`;
    const list = mcu
      ? `${switcher}<ol class="wo wo-s" id="wo">${MCU.map(([t, y, era], i) => `<li data-i="${i}" data-y="${y}"><span class="wo-n">${i + 1}</span><div><h2>${esc(t)}</h2><p class="wo-m">${y} · <b>Takes place ${esc(era.replace(/^(Late|About) /, m => m.toLowerCase()).replace(/^Another universe,/, 'in another universe,'))}</b></p></div></li>`).join('')}</ol><h2 class="wo-h">Marvel LEGO sets by film</h2><ol class="wo">${rows.map(r => item(r, true)).join('')}</ol>`
      : `${byYear || key === 'bionicle' && false ? '' : switcher}<ol class="wo" id="wo">${rows.map(r => item(r, true)).join('')}</ol>`;
    const rel = [...names].sort((a, b) => y0(a.y) - y0(b.y)), first = names[0], last = names[names.length - 1];
    const faq = byYear || ['ninjago', 'bionicle'].includes(key) ? '' : `<section class="wo-faq"><h2>Which order should you watch in?</h2><p>For the story from start to finish, begin with ${esc(first.t)} and end with ${esc(last.t)}. ${rel[0].t === first.t ? `${esc(first.t)} also came out first, in ${y0(first.y)}.` : `To see them as they came out, begin with ${esc(rel[0].t)} from ${y0(rel[0].y)}: choose Release order above.`}</p></section>`;
    const ld = { '@context': 'https://schema.org', '@type': 'ItemList', name: h, itemListOrder: 'https://schema.org/ItemListOrderAscending', numberOfItems: names.length, itemListElement: names.map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: x.t })) };
    write(`.${tlPath(f)}.html`, shell({ path: tlPath(f), title: `${h}${all ? ', with LEGO sets' : ''} | BrickCollect`, h1: '', crumbs: [['Timeline', '/timeline'], [f.name, tlPath(f)]],
      desc: `${h}: ${names.slice(0, 4).map(x => x.t).join(', ')} and more. ${names.length} titles${byYear ? '' : ' in story or release order'}${all ? `, with the ${fmt(all)} brick sets that go with them` : ''}.`,
      head: `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n`,
      body: `<div class="titlerow bricks-head"><h1>${esc(h)}</h1><a class="wo-back" href="${app()}" title="Back to the Timeline" aria-label="Back to the ${esc(f.name)} timeline"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 17h3.5M9.5 17h5M18.5 17H22"/><circle cx="7.5" cy="17" r="2"/><circle cx="16.5" cy="17" r="2"/><path d="M7.5 15v-2.5M16.5 15v-2.5"/><rect x="3.5" y="5" width="8" height="7" rx="1.5"/><rect x="13" y="5" width="8" height="7" rx="1.5"/></svg></a></div>
<nav class="wo-tabs" aria-label="Franchises">${TL.TIMELINES.map(g => `<a href="${tlPath(g)}"${g === f ? ' aria-current="page"' : ''}>${esc(g.name)}</a>`).join('')}</nav>
<p class="wo-lead">${esc(lead)}</p>${list}${faq}` }));
  }
}

/* ---------- directory ---------- */
// The set whose picture stands for a brand on Home and Bricks (a popular one); any other brand, or if it has no picture, its first set with one.
const BRAND_SET = { Pantasy: '85018' }; // Retro Phone
// Brand cards (Home and Bricks) sit on white: a photo with a white background when the brand's own set photos are dark.
// The box in the corner of this one is hidden in clean.css. The Home banner keeps the night photo (brandPic).
const BRAND_CARD = { LumiBricks: 'https://cdn.shopify.com/s/files/1/0631/7060/9388/files/1_18740fff-da92-4a1b-8f1c-c7a3acd7aa8a.jpg?v=1735781721&width=640' }; // Twilight Motel
const cardPic = (b, l) => BRAND_CARD[b] || brandPic(b, l);
const brandPic = (b, l) => ((BRAND_SET[b] && l.find(x => x.img && String(x.n).split(/[:-]/).includes(BRAND_SET[b]))) || l.find(x => x.img) || {}).img || '';
// Picture for a brand or theme: the biggest set with a picture.
const tilePic = l => { const x = l.filter(y => y.img || imgUrl(y)).sort((a, b) => (b.pieces || 0) - (a.pieces || 0))[0]; return x ? (x.img || imgUrl(x)) : ''; };
// A brand or theme on Bricks. Same Cards, Tiles and List as My collection (clean.css, .bts); the header row shows in List only.
const bt = (path, name, l, pic = tilePic(l)) => { const y = l.map(x => x.year).filter(Boolean), a = Math.min(...y), z = Math.max(...y);
  return `<a class="bt" href="${esc(path)}"><span class="bp">${pic ? `<img src="${esc(pic)}" alt="" loading="lazy">` : ''}</span><span class="bn">${esc(name)}</span><span class="bi"><span class="bs">${fmt(l.length)}<i> set${l.length === 1 ? '' : 's'}</i></span>${y.length ? `<span class="by">${a === z ? a : `${a}–${z}`}</span>` : ''}</span></a>`; };
const btList = (label, list) => `<div class="bts"><div class="bth" aria-hidden="true"><span></span><span>${label}</span><span>Sets</span><span>Years</span></div>${list.join('')}</div>`;
// Slim banner for the core pages (All sets, Blog, Deals, What's new): title, one line and tags, with the studs.
const slimHero = (h1, lead, tags) => `<section class="hero ab-hero slim-hero"><h1>${h1}</h1><p class="lead">${lead}</p><ul class="hl">${tags.map(t => `<li>${t}</li>`).join('')}</ul></section>\n`;
// LEGO is a brand like the others: its card goes to the LEGO themes on Bricks. Same picture as on Home (the first popular set).
const legoSets = sets.filter(x => x.brand === 'LEGO'), LEGO_PATH = '/sets#lego-themes';
// The Filters panel with every brand and theme, on Bricks and Home.
const brickPanel = filtPanel('Find a brand or theme', `<input class="filtfind" id="filtFind" type="search" placeholder="Find a brand or theme" aria-label="Find a brand or theme" autocomplete="off"><h3>Brands</h3>${[['LEGO', legoSets], ...[...brands].sort((a, b) => a[0].localeCompare(b[0]))].map(([b, l]) => tagLink(b === 'LEGO' ? LEGO_PATH : brandPath(b), b, fmt(l.length))).join('')}<h3>LEGO themes</h3>${[...legoThemes].sort((a, b) => a[0].localeCompare(b[0])).map(([t, l]) => tagLink(themePath(t), t, fmt(l.length))).join('')}`);
const brickTotals = `<p class="totals"><b>${brands.size + 1}</b> brand${brands.size ? 's' : ''} · <b>${legoThemes.size}</b> LEGO themes · <b>${fmt(sets.length)}</b> sets</p>`;

/* ---------- Brick updates (/updates): what the weekly catalog refresh added (public/updates.json) ---------- */
const byNum = new Map(sets.map(x => [x.n, x]));
const UPDATES = (() => { try { return JSON.parse(readFileSync(new URL('updates.json', PUB), 'utf8')); } catch { return []; } })()
  .map(u => {
    const list = u.sets.map(n => byNum.get(n)).filter(Boolean).sort((a, b) => (b.year || 0) - (a.year || 0) || (b.pieces || 0) - (a.pieces || 0));
    const d = new Date(u.date + 'T00:00:00Z'), day = d.toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
    const themesIn = [...new Set(list.map(x => x.theme))];
    const title = `${list.length} new set${list.length === 1 ? '' : 's'} · ${d.toLocaleDateString('en-AU', { day: 'numeric', month: 'long', timeZone: 'UTC' })}`;
    const c = new Map(); for (const x of list) c.set(x.theme, (c.get(x.theme) || 0) + 1);
    const tags = ['New sets', ...[...c].sort((a, b) => b[1] - a[1]).map(([t]) => t)];
    return { ...u, list, day, title, themesIn, tags, path: `/update/${u.date}` };
  }).filter(u => u.list.length).sort((a, b) => b.date.localeCompare(a.date));
const latestUpdate = UPDATES[0] || null;
// Blog style: each weekly update is a post with a date, a headline, a short intro, a lead picture and thumbnails.
// Headline: "New sets: Star Wars, Technic, Ninjago and more" (themes with the most new sets first).
const updThemes = u => { const c = new Map(); for (const x of u.list) c.set(x.theme, (c.get(x.theme) || 0) + 1); return [...c].sort((a, b) => b[1] - a[1]).map(([t]) => t); };
const updHead = u => { const t = updThemes(u); return `New sets: ${t.slice(0, 4).join(', ')}${t.length > 4 ? ' and more' : ''}`; };
const updIntro = u => `${u.list.length === 1 ? 'One new set' : `${u.list.length} new sets`} arrived in BrickCollect this week. The biggest is <a href="${esc(u.list[0].path)}">${esc(shownNum(u.list[0]))} ${esc(u.list[0].name)}</a>${u.list[0].pieces ? ` (${fmt(u.list[0].pieces)} pieces)` : ''}`;
const updCard = u => { const lead = u.list[0], pic = imgUrl(lead), more = u.list.slice(1, 11);
  return `<article class="post"><a class="post-pic" href="${esc(u.path)}" tabindex="-1" aria-hidden="true">${pic ? `<img src="${esc(pic)}" alt="" loading="lazy" width="360" height="270">` : '<span class="noimg"></span>'}</a>
<div class="post-body"><p class="post-date">${esc(u.day)}</p><h2><a href="${esc(u.path)}">${esc(updHead(u))}</a></h2><p class="post-intro">${updIntro(u)}</p>${tagList(u.tags, 6)}
${more.length ? `<div class="post-thumbs">${more.map(x => `<a href="${esc(x.path)}" title="${esc(`${shownNum(x)} ${x.name}`)}">${imgUrl(x) ? `<img src="${esc(imgUrl(x))}" alt="${esc(x.name)}" loading="lazy" width="64" height="48">` : `<span class="noimg"></span>`}</a>`).join('')}</div>` : ''}
<a class="btn post-more" href="${esc(u.path)}">Read more${u.list.length > 1 ? `: all ${u.list.length} sets` : ''}${ARR_RING}</a></div></article>`; };
// Written news posts (public/news.json): shown with the weekly updates on /blog, newest first, each with its own page at /news/<slug>.
const NEWS = (() => { try { return JSON.parse(readFileSync(new URL('news.json', PUB), 'utf8')); } catch { return []; } })()
  .map(a => { const d = new Date(a.date + 'T00:00:00Z'); return { ...a, day: d.toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }), path: `/news/${a.slug}`, tags: [...new Set(a.tags || [])], inCat: (a.sets || []).map(s => byNum.get(s.n)).filter(Boolean) }; })
  .sort((a, b) => b.date.localeCompare(a.date));
// Tags: weekly updates get "New sets" plus each theme in them (most sets first); news posts list theirs in news.json ("tags").
// Every tag has its own page at /blog/tag/<tag>, listing the posts with that tag, newest first.
const tagPath = t => `/blog/tag/${slug(t)}`;
const tagList = (tags, max = 99) => (tags || []).length ? `<p class="post-tags">${tags.slice(0, max).map(t => `<a class="tag" href="${esc(tagPath(t))}">${esc(t)}</a>`).join('')}${tags.length > max ? `<span class="tag more">+${tags.length - max}</span>` : ''}</p>` : '';
// News set pictures: the set's own "img" in news.json, else its catalog picture, else Rebrickable's picture address,
// which starts working as soon as Rebrickable adds the set (before our weekly catalog refresh). A missing picture falls back quietly.
const newsImg = s => s.img || (byNum.get(s.n) && imgUrl(byNum.get(s.n))) || `https://cdn.rebrickable.com/media/sets/${encodeURIComponent(s.n.toLowerCase())}.jpg`;
const NOIMG = `onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'noimg',title:'No picture yet'}))"`;
// A news post's button address (cta.url) becomes a link wherever its text names it, e.g. youtube.com/@BrickCollect
const ctaLink = (a, html) => { if (!a.cta || a.cta.url[0] === '/') return html; const bare = a.cta.url.replace(/^https?:\/\/(www\.)?/, ''); return html.split(esc(bare)).join(`<a href="${esc(a.cta.url)}" target="_blank" rel="noopener">${esc(bare)}</a>`); };
const leadImg = a => a.img || ((a.sets || []).length ? newsImg(a.sets[0]) : '');
// Article page picture: "video" (a YouTube id) → that video; one set → a single picture; several sets → a slideshow of every set's picture
// (swipe on phones, ‹ › buttons and dots elsewhere; a picture that fails to load drops out of the show).
const articlePics = a => { const sets = a.sets || []; if (a.video) return `<div class="article-pic video"><iframe src="https://www.youtube-nocookie.com/embed/${esc(a.video)}" title="${esc(a.videoTitle || a.title)}" loading="lazy" referrerpolicy="strict-origin-when-cross-origin" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`;
  if (a.img) return `<div class="article-pic${a.imgWide ? '' : ' own'}"><button type="button" class="zoompic" data-zoom="${esc(a.img)}" data-cap="${esc(a.title)}" title="See a larger picture"><img src="${esc(a.img)}" alt="${esc(a.imgAlt || '')}" width="640" height="${a.imgWide ? 480 : 960}"></button></div>${ZOOM}`; if (!sets.length) return '';
  if (sets.length === 1) return `<div class="article-pic"><button type="button" class="zoompic" data-zoom="${esc(newsImg(sets[0]))}" data-cap="${esc(sets[0].name)}" title="See a larger picture"><img src="${esc(newsImg(sets[0]))}" alt="${esc(sets[0].name)}" width="640" height="480" onerror="this.closest('.article-pic').remove()"></button></div>${ZOOM}`;
  return `<div class="slides" data-slides aria-roledescription="carousel" aria-label="Pictures of the sets"><div class="slides-track" tabindex="0">${sets.map((x, i) => `<figure class="slide" data-cap="${esc(`${x.name} (${x.n.replace(/-1$/, '')})`)}"><img data-zoom="${esc(newsImg(x))}" data-cap="${esc(x.name)}" title="See a larger picture" src="${esc(newsImg(x))}" alt="${esc(x.name)}" width="640" height="480"${i ? ' loading="lazy"' : ''} onerror="var s=this.closest('.slide'),w=s.closest('[data-slides]');s.remove();w&&w.dispatchEvent(new Event('slideschange'))"></figure>`).join('')}</div>
<button type="button" class="slides-btn prev" aria-label="Previous picture">‹</button><button type="button" class="slides-btn next" aria-label="Next picture">›</button>
<p class="slides-cap"><span class="slides-name"></span><span class="slides-dots"></span></p></div>${ZOOM}`; };
const newsCard = a => { const pic = leadImg(a);
  return `<article class="post${pic ? '' : ' nopic'}">${pic ? `<a class="post-pic${a.imgWide ? ' wide' : ''}" href="${esc(a.path)}" tabindex="-1" aria-hidden="true"><img src="${esc(pic)}" alt="" loading="lazy" width="360" height="270" ${NOIMG}></a>` : ''}
<div class="post-body"><p class="post-date">${esc(a.day)}${a.kicker ? ` · <span class="post-kicker">${esc(a.kicker)}</span>` : ''}</p><h2><a href="${esc(a.path)}">${esc(a.title)}</a></h2><p class="post-intro">${esc(a.intro.replace(/\.$/, ''))}</p>${tagList(a.tags, 6)}
${(a.sets || []).length > 1 ? `<div class="post-thumbs">${a.sets.slice(1, 11).map(x => `<a href="${esc(a.path)}" title="${esc(`${x.n.replace(/-1$/, '')} ${x.name}`)}"><img src="${esc(newsImg(x))}" alt="${esc(x.name)}" loading="lazy" width="64" height="48" ${NOIMG}></a>`).join('')}</div>` : ''}
<a class="btn post-more" href="${esc(a.path)}">Read more${ARR_RING}</a></div></article>`; };
const newsSet = s => { const x = byNum.get(s.n); const num = s.n.replace(/-1$/, ''), pic = `<img src="${esc(newsImg(s))}" alt="" loading="lazy" width="72" height="54" ${NOIMG}>`, text = `<span class="cb"><span class="cn">${esc(s.name)}</span><span class="cm">${esc(num)} · ${fmt(s.pieces)} pcs${s.price ? ` · ${esc(s.price)}` : ''} · out ${esc(s.out)}</span></span>`;
  return x ? `<a class="card" href="${esc(x.path)}">${pic}${text}</a>` : `<div class="card">${pic}${text}</div>`; };
// Deals ("on special"): approved on the Admin page and kept in Firestore meta/deals, so they change without a rebuild.
// pages.js fills these in from Firestore; they stay hidden when nothing is on special. On /blog each deal is a post in the feed instead (pages.js).
const dealsPeek = where => `<section class="hsec dealspeek" id="dealsPeek" data-fb="${esc(FB_KEY)}" data-where="${where}" hidden><div class="hhead"><h2>Deals</h2><a href="/deals" data-cta="more_deals" id="dealsPeekAll">All deals${ARR}</a></div><div class="tcards" id="dealsPeekList"></div></section>`;
/* ---------- home page (/) ---------- */
// The app moves to /collection (My collection); / becomes a page of sets you can tick straight away.
{
  const app = new URL('index.html', OUT);
  let a = readFileSync(app, 'utf8');
  if (!a.includes('<link rel="stylesheet" href="/clean.css">')) throw new Error('clean.css link not found in index.html; update build-pages.mjs');
  a = a.replace('<link rel="stylesheet" href="/clean.css">', CLEAN);
  a = a.replace('<link rel="canonical" href="https://brickcollect.app/">', '<link rel="canonical" href="https://brickcollect.app/collection">')
       .replace('<meta property="og:url" content="https://brickcollect.app/">', '<meta property="og:url" content="https://brickcollect.app/collection">');
  writeFileSync(new URL('collection.html', OUT), a);
  // /wanted: the same app, which opens locked to the Wanted list (see WANT_PAGE in index.html).
  // /reports: the same app, showing the summary, insights and Sell or trade (see REPORT_PAGE in index.html).
  // /timeline: the same app, opened on the Timeline (see TIMELINE_PAGE).
  writeFileSync(new URL('timeline.html', OUT), a.replace(/<title>[^<]*<\/title>/, '<title>Timeline: movies and shows in story order, with their LEGO sets | BrickCollect</title>').replaceAll('https://brickcollect.app/collection"', 'https://brickcollect.app/timeline"'));
  writeFileSync(new URL('reports.html', OUT), a.replace(/<title>[^<]*<\/title>/, '<title>Reports · BrickCollect</title>'));
  // /manage-stall: the same app, for what you're selling (see STALL_PAGE). /stall/<id> is the page buyers see.
  writeFileSync(new URL('manage-stall.html', OUT), a.replace(/<title>[^<]*<\/title>/, '<title>Manage stall · BrickCollect</title>\n<meta name="robots" content="noindex,follow">'));
  // /search?q=…: the same app showing results from the whole catalog (see SEARCH_PAGE). Kept out of Google: set and theme pages are what it should list.
  writeFileSync(new URL('search.html', OUT), a.replace(/<title>[^<]*<\/title>/, '<title>Search · BrickCollect</title>\n<meta name="robots" content="noindex,follow">'));
  writeFileSync(new URL('wanted.html', OUT), a.replace(/<title>[^<]*<\/title>/, '<title>Wanted · BrickCollect</title>'));
}
const POPULAR = (() => { const m = readFileSync(new URL('index.html', PUB), 'utf8').match(/const POPULAR = \[([^\]]*)\]/); return m ? [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]) : []; })();
const byN = new Map(sets.map(x => [x.n, x]));
const tcard = x => `<div class="tcard"><a href="${esc(x.path)}" class="tpic">${imgUrl(x) ? `<img src="${esc(imgUrl(x))}" alt="" loading="lazy" width="96" height="72">` : '<span class="noimg" title="No picture yet"></span>'}</a><div class="cb"><a class="cn" href="${esc(x.path)}">${esc(x.name)}</a><span class="cm">${esc(x.brand === 'LEGO' ? shownNum(x) : `${x.brand} ${shownNum(x)}`)}${x.year ? ` · ${x.year}` : ''}</span><span class="ticks">${['new', 'used'].map(c => `<label class="tick"><input type="checkbox" data-own="${esc(x.n)}" data-c="${c}" aria-label="I own ${esc(x.name)}, ${c}"> ${c === 'new' ? 'New' : 'Used'}</label>`).join('')}</span></div></div>`;
// Same themes and pictures as the theme row in My collection.
const THEME_TILES = (() => { const m = readFileSync(new URL('index.html', PUB), 'utf8').match(/const THEME_TILES = \[([\s\S]*?)\];/); return m ? [...m[1].matchAll(/\['([^']+)', '([^']+)', '([^']+)'\]/g)].map(x => ({ label: x[1], theme: x[2], pic: x[3] })) : []; })();
const bigTheme = THEME_TILES.filter(t => legoThemes.has(t.theme)).map(t => ({ ...t, list: legoThemes.get(t.theme) }));
// Popular sets: the ones most collectors own in BrickCollect (Admin numbers, 2+ collectors), topped up with
// the biggest recent sets from the favourite themes, one per theme, then the app's own POPULAR list.
const popular = (() => {
  const out = [], seen = new Set(), add = x => { if (x && !seen.has(x.n) && out.length < 12) { seen.add(x.n); out.push(x); } };
  Object.entries(mostOwned).filter(([n, c]) => c >= 2 && byN.has(n)).sort((a, b) => b[1] - a[1]).forEach(([n]) => add(byN.get(n)));
  const recent = now.getFullYear() - 2;
  for (const t of THEME_TILES) { const l = legoThemes.get(t.theme) || []; add(l.filter(x => x.year >= recent && /^\d{4,5}-1$/.test(x.n)).sort((a, b) => (b.pieces || 0) - (a.pieces || 0))[0]); }
  POPULAR.forEach(n => add(byN.get(n)));
  return out;
})();
// Bricks (/sets): every brand and LEGO theme. Here because LEGO's picture is the first popular set, as on Home.
const legoPic = imgUrl(popular.find(x => x.brand === 'LEGO' && imgUrl(x)) || {}) || tilePic(legoSets);
write('./sets.html', shell({
  path: '/sets', title: 'All LEGO and brick sets by theme and brand | BrickCollect',
  desc: `Browse ${fmt(sets.length)} sets from LEGO${brands.size ? `, ${[...brands.keys()].join(', ')}` : ''} by theme, with pieces, minifigures and retired status. Track your collection free.`,
  h1: '', crumbs: [['Bricks', '/sets']],
  body: `<div class="titlerow bricks-head"><h1>Bricks</h1>${brickTotals}${bricksView}${filtBtn()}</div>${brickPanel}
<h2 id="brands">Brands</h2>${btList('Brand', [bt(LEGO_PATH, 'LEGO', legoSets, legoPic), ...[...brands].sort((a, b) => b[1].length - a[1].length).map(([b, l]) => bt(brandPath(b), b, l, cardPic(b, l) || tilePic(l)))])}
<h2 id="lego-themes">LEGO themes</h2>${btList('Theme', [...legoThemes].sort((a, b) => a[0].localeCompare(b[0])).map(([t, l]) => bt(themePath(t), t, l)))}`,
}));
const thisYear = now.getFullYear();
const retiring = sets.filter(x => (retState(x) || {}).s === 'S').sort((a, b) => (Date.parse((shared.get(a.n) || {}).exit || '9999') - Date.parse((shared.get(b.n) || {}).exit || '9999')) || (b.pieces || 0) - (a.pieces || 0)).slice(0, 12);
const newest = sets.filter(x => x.brand === 'LEGO' && x.year >= thisYear).sort((a, b) => (b.pieces || 0) - (a.pieces || 0)).slice(0, 12);
const themeTile = t => { const pic = byN.get(t.pic) || t.list.slice().sort((a, b) => (b.pieces || 0) - (a.pieces || 0))[0]; return `<a class="ttile" href="${esc(themePath(t.theme))}">${pic ? `<img src="${esc(imgUrl(pic))}" alt="" loading="lazy" width="120" height="80">` : ''}<span class="cn">${esc(t.label)}</span><span class="cm">${fmt(t.list.length)} set${t.list.length === 1 ? '' : 's'}</span></a>`; };
const brandTile = ([b, l]) => { const pic = cardPic(b, l); return `<a class="ttile" href="${esc(brandPath(b))}">${pic ? `<img src="${esc(pic)}" alt="" loading="lazy" width="120" height="80">` : ''}<span class="cn">${esc(b)}</span><span class="cm">${fmt(l.length)}</span></a>`; };
const section = (title, more, list) => list.length ? `<section class="hsec"><div class="hhead"><h2>${title}</h2>${more || ''}</div><div class="tcards">${list.map(tcard).join('')}</div></section>` : '';
const REDIRECT = `<script>/* Collectors who already have sets (or are signed in) go straight to My collection, and old links like /?set=… keep working. Coming from another BrickCollect page (Home in the menu) stays here. */
(()=>{try{const qs=new URLSearchParams(location.search),r=document.referrer,same=!!r&&new URL(r).origin===location.origin;
const go=['set','carry','q','source'].some(k=>qs.has(k))&&!qs.has('oobCode')||location.hash==='#about'||location.hash==='#signin';
const has=!!localStorage.getItem('bc-acct')||Object.keys(JSON.parse(localStorage.getItem('bc-collection')||'{}')||{}).length>0;
if(go||(has&&!same&&!qs.has('home')))location.replace('/collection'+location.search+location.hash)}catch{}})();</script>\n`;
// Home's thin carousel: the announcement, a set of the day, one retiring soon and the Timeline. The page is built now and then, so the
// browser picks today's sets from these lists (public/pages.js draws the slides; the first one is ready in the page).
const strip = (() => {
  const card = x => ({ n: x.name, s: `${x.brand === 'LEGO' ? shownNum(x) : `${x.brand} ${shownNum(x)}`}${x.year ? ` · ${x.year}` : ''}${x.pieces ? ` · ${fmt(x.pieces)} pieces` : ''}`, u: x.path, i: imgUrl(x) });
  const day = [], seen = new Set(), add = x => { if (x && imgUrl(x) && !seen.has(x.n)) { seen.add(x.n); day.push(x); } };
  for (let i = 0; i < 4; i++) for (const t of bigTheme) add(t.list.filter(x => x.year >= thisYear - 6 && /^\d{4,5}-1$/.test(x.n)).sort((a, b) => (b.pieces || 0) - (a.pieces || 0))[i]);
  popular.forEach(add);
  const data = { day: day.map(card), ret: retiring.filter(x => imgUrl(x)).map(card),
    // One brand in the spotlight (the slide after the news). Set to '' to take it down, or to another brand's name.
    brand: (b => { const l = b && brands.get(b), i = l && brandPic(b, l); return i ? { n: `Track your ${b} sets`, s: 'The new home for selling or trading your LumiBricks sets.', u: brandPath(b), i } : null; })('LumiBricks'),
    post: NEWS[0] ? { n: NEWS[0].title, s: NEWS[0].intro.split(/(?<=[.!?]) /)[0], u: NEWS[0].path, i: NEWS[0].thumb || leadImg(NEWS[0]), d: NEWS[0].date } : null };
  return `<section class="homestrip" id="homeStrip" aria-roledescription="carousel" aria-label="What’s on at BrickCollect"><div class="hs-track"><a class="hs on hs-news" href="/whats-new" data-cta="strip_news"><span class="hs-in"><span class="hs-v" aria-hidden="true">1.0</span><span class="hs-t"><b>BrickCollect is out of beta</b><span>Thank you to everyone who tried it early.</span></span><span class="hs-go">See what’s new</span></span></a></div><div class="hs-nav" hidden><button type="button" data-hs="-1" aria-label="Previous"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg></button><span class="hs-dots"></span><button type="button" data-hs="1" aria-label="Next"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg></button><i class="hs-sep" aria-hidden="true"></i><button type="button" data-hs="0" aria-label="Pause"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="pa" d="M9 5v14M15 5v14"/><path class="pl" d="M8 5l11 7-11 7z"/></svg></button></div><script type="application/json" id="hsData">${JSON.stringify(data).replace(/</g, '\\u003c')}</script></section>`;
})();
write('./index.html', shell({
  path: '/', head: REDIRECT,
  title: 'BrickCollect: the free collection tracker for LEGO and other brick brands',
  desc: `Track your LEGO collection free: tick New or Used to add sets to your collection, see pieces, minifigures and what it's worth, keep a Wanted list and see what's retiring soon. ${fmt(sets.length)} sets from LEGO${brands.size ? `, ${[...brands.keys()].join(', ')}` : ''}.`,
  h1: '', crumbs: [],
  body: `<div class="titlerow bricks-head home-head"><h1>BrickCollect</h1><p class="home-tag">A home for <b>all</b> your bricks.</p>${brickTotals}${filtBtn()}</div>${brickPanel}
<section class="hsec"><div class="hhead"><h2>Brands</h2><a href="/sets#brands">All brands${ARR}</a></div><div class="ttiles brandrow">${(() => { const l = sets.filter(x => x.brand === 'LEGO'), pic = popular.find(x => x.brand === 'LEGO' && imgUrl(x)); return `<a class="ttile" href="${LEGO_PATH}">${pic ? `<img src="${esc(imgUrl(pic))}" alt="" loading="lazy" width="120" height="80">` : ''}<span class="cn">LEGO</span><span class="cm">${fmt(l.length)}</span></a>`; })()}${[...brands].sort((a, b) => b[1].length - a[1].length).map(brandTile).join('')}</div></section>
${section('Popular sets', `<a href="/sets" data-cta="more_popular">Find more sets${ARR}</a>`, popular)}
${dealsPeek('home')}
${section('Retiring soon', `<a href="/collection?ret=S" data-cta="more_retiring">All retiring soon${ARR}</a>`, retiring)}
${latestUpdate ? section(`Recently added sets`, '', latestUpdate.list.slice(0, 12)) : section(`New in ${thisYear}`, '', newest)}
<section class="hsec"><div class="hhead"><h2>Why BrickCollect</h2><a href="/about" data-cta="home_about">Everything it can do${ARR}</a></div><div class="feats four"><a class="feat f-b" href="/about"><span class="fi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg></span><h3>Track</h3><p>Tick the sets and minifigures you own, with condition and copies.</p></a><a class="feat f-g" href="/about"><span class="fi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg></span><h3>Value</h3><p>See what your collection is worth in your own currency.</p></a><a class="feat f-y" href="/about"><span class="fi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg></span><h3>Wanted list</h3><p>Star the sets you want and buy when you’re ready.</p></a><a class="feat f-r" href="/about"><span class="fi"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.6h9.7a2 2 0 0 0 2-1.6L23 6H6"/></svg></span><h3>Sell or trade</h3><p>List copies and share one link to your stall.</p></a></div></section>
<section class="hsec"><div class="hhead"><h2>Themes</h2><a href="/sets">All themes${ARR}</a></div><div class="ttiles">${bigTheme.map(themeTile).join('')}</div></section>
<div class="tickbar" id="tickBar" hidden><span>✓ <b id="tickN"></b> added to your collection</span><a class="btn primary" href="/collection" data-cta="tickbar">Open My collection${ARR}</a></div>`,
}).replace('<main', () => strip + '<main'));

// Every post on /blog (weekly updates and news), newest first, and the tags they use.
// Each post carries data-date, so pages.js can slot deal posts (from Firestore meta/deals) in by date.
const ALL_POSTS = [...UPDATES.map(u => ({ date: u.date, title: updHead(u), tags: u.tags, html: updCard(u) })), ...NEWS.map(a => ({ date: a.date, title: a.title, tags: a.tags, html: newsCard(a) }))]
  .map(p => ({ ...p, html: p.html.replace('<article ', `<article data-date="${esc(p.date)}" `) })).sort((a, b) => b.date.localeCompare(a.date));
const TAGS = new Map();
for (const p of ALL_POSTS) for (const t of p.tags || []) { const k = slug(t); if (!TAGS.has(k)) TAGS.set(k, { name: t, posts: [] }); TAGS.get(k).posts.push(p); }
// Filters on /blog and the tag pages: a button that opens a panel on the right (pages.js), like the lists in the app.
// All posts, Deals and New sets first, then every other tag A to Z.
const FIRST = ['deals', 'new-sets'], tagRank = k => { const i = FIRST.indexOf(k); return i < 0 ? 9 : i; };
const tagFilterBtn = cur => TAGS.size ? filtBtn(cur ? ' · 1' : '') : '';
const tagPanel = cur => TAGS.size ? filtPanel('Filter posts', tagLink('/blog', 'All posts', ALL_POSTS.length, !cur) + [...TAGS].sort((a, b) => tagRank(a[0]) - tagRank(b[0]) || a[1].name.localeCompare(b[1].name)).map(([k, { name, posts }]) => tagLink(tagPath(name), name, posts.length, k === cur)).join('')) : '';
if (UPDATES.length) {
  write('./blog.html', shell({ path: '/blog', title: 'Blog: LEGO and Brick news | BrickCollect', h1: '', crumbs: [['Blog', '/blog']],
    desc: `LEGO and brick news, and the new sets that arrive in BrickCollect every week. Latest: ${latestUpdate.title}.`,
    body: `<div class="titlerow bricks-head"><h1>Blog</h1><p class="totals"><b>${ALL_POSTS.length}</b> post${ALL_POSTS.length === 1 ? '' : 's'}</p>${tagFilterBtn()}</div>${tagPanel()}<div class="posts" id="dealsFeed" data-fb="${esc(FB_KEY)}">${ALL_POSTS.map(p => p.html).join('\n')}</div>` }));
  for (const [k, { name, posts }] of TAGS) {
    write(`.${tagPath(name)}.html`, shell({ path: tagPath(name), title: `${name}: BrickCollect blog`, crumbs: [['Blog', '/blog'], [name, tagPath(name)]],
      desc: `BrickCollect blog posts tagged ${name}: ${posts.slice(0, 3).map(p => p.title).join('; ')}.`,
      body: `<div class="titlerow bricks-head"><h1>${esc(name)}</h1><p class="totals"><b>${posts.length}</b> post${posts.length === 1 ? '' : 's'} · <a href="/blog">All posts</a></p>${tagFilterBtn(k)}</div>${tagPanel(k)}<div class="posts">${posts.map(p => p.html).join('\n')}</div>` }));
  }
  for (const a of NEWS) {
    const lead = leadImg(a);
    write(`.${a.path}.html`, shell({ path: a.path, title: `${a.title} | BrickCollect`, h1: esc(a.title), img: lead[0] === '/' ? `https://brickcollect.app${lead}` : lead, crumbs: [['Blog', '/blog'], [a.title, a.path]],
      desc: a.intro,
      body: `<article class="post-page"><p class="post-date">${esc(a.day)}${a.kicker ? ` · <span class="post-kicker">${esc(a.kicker)}</span>` : ''}</p><p class="post-lede">${ctaLink(a, esc(a.intro.replace(/\.$/, '')))}</p><div class="article-row">${articlePics(a)}<div class="article">${(a.body || []).map(p => `<p>${ctaLink(a, esc(p))}</p>`).join('')}${a.cta ? `<p><a class="btn primary" href="${esc(a.cta.url)}"${a.cta.url[0] === '/' ? '' : ' target="_blank" rel="noopener"'} data-cta="news">${esc(a.cta.text)}${a.cta.url[0] === '/' ? '' : ' ↗'}</a></p>` : ''}</div></div>
${(a.gallery || []).map(g => `<section class="hsec"><div class="hhead"><h2>${esc(g.title)}</h2></div><div class="extras">${g.items.map(x => `<a class="extra" href="${esc(byNum.get(x.n) ? byNum.get(x.n).path : `/search?q=${x.n.replace(/-1$/, '')}`)}"><img src="${esc(x.img)}" alt="${esc(x.name)}" loading="lazy" width="570" height="705"><b>${esc(x.name)}</b>${x.text ? `<span>${esc(x.text)}</span>` : ''}<span class="in">In ${esc(x.set)} (${esc(x.n.replace(/-1$/, ''))})</span></a>`).join('')}</div></section>`).join('\n')}
${a.guides ? `<section class="hsec"><div class="hhead"><h2>Watch in order</h2></div><ul class="guides">${TL.TIMELINES.map(f => `<li><a href="${tlPath(f)}"><b>${esc(f.name)}</b><span>Starts with ${esc(f.entries[0].t)}</span></a></li>`).join('')}</ul></section>` : ''}
${(a.sets || []).length ? `<section class="hsec"><div class="hhead"><h2>The sets</h2>${a.theme ? `<a href="${esc(themePath(a.theme))}">All LEGO ${esc(a.theme)} sets${ARR}</a>` : ''}</div><div class="cards">${a.sets.map(newsSet).join('')}</div></section>` : ''}
${tagList(a.tags)}
${(a.sources || []).length ? `<p class="fine post-src">Sources: ${a.sources.map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.title)}</a>`).join(', ')}${a.credit ? `<br>${esc(a.credit)}` : ''}</p>` : ''}</article>` }));
  }
  for (const u of UPDATES) {
    const groups = new Map(); for (const x of u.list) { const k = x.theme; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); }
    write(`.${u.path}.html`, shell({ path: u.path, title: `${u.title}: new LEGO sets | BrickCollect`, h1: esc(updHead(u)), crumbs: [['Blog', '/blog'], [u.day, u.path]],
      desc: `New LEGO sets in BrickCollect on ${u.day}: ${u.list.slice(0, 6).map(x => `${shownNum(x)} ${x.name}`).join(', ')}${u.list.length > 6 ? ' and more' : ''}.`,
      body: `<article class="post-page"><p class="post-date">${esc(u.day)}</p><p class="post-lede">${updIntro(u)}. Choose New, Used or “I want it” on any set page</p>${[...groups].map(([t, l]) => `<section class="hsec"><div class="hhead"><h2>${esc(t)}</h2><a href="${esc(themePath(t))}">All LEGO ${esc(t)} sets${ARR}</a></div><div class="cards">${l.map(card).join('')}</div></section>`).join('\n')}${tagList(u.tags)}</article>` }));
  }
}

/* ---------- /deals: Deals ---------- */
write('./deals.html', shell({ path: '/deals', title: 'LEGO deals: sets on special now in Australia, US, UK, Canada and Europe | BrickCollect', h1: '', crumbs: [['Deals', '/deals']],
  desc: 'LEGO and brick sets on special right now at stores in Australia, the US, the UK, Canada and Europe: the special price, the usual price, how much you save and until when.',
  body: `<section class="hero ab-hero slim-hero"><div class="titlerow"><h1>Deals</h1>${filtBtn()}</div></section>${filtPanel('Filter deals by country', '')}
<div class="deals" id="dealsAll" data-fb="${esc(FB_KEY)}"><p class="muted" id="dealsWait" style="text-align:center"><img src="/loader.svg?4" width="56" height="56" alt="Loading" style="display:block;margin:0 auto 10px"></p></div>
<p class="fine">Stores can change prices or sell out, so check the store’s page before you buy. Spotted a special we missed? Tell us on <a href="https://instagram.com/brickcollect.app" target="_blank" rel="noopener">Instagram</a>.</p>` }));

/* ---------- BrickCollect Market (/market): every store with items for sale, in the site's layout ----------
   The page's own styles, markup and script live in public/market.html (between the markers); this puts them in the shell. */
{
  const src = readFileSync(new URL('market.html', PUB), 'utf8');
  const css = src.slice(src.indexOf('/* market */'), src.indexOf('</style>'));
  let main = src.slice(src.indexOf('<!-- market:start -->'), src.indexOf('<!-- market:end -->'));
  const bar = (main.match(/<div class="mkbar">[\s\S]*?<\/div>/) || [''])[0]; main = main.replace(bar, '').replace('<!-- brands -->', ['LEGO', ...[...brands.keys()].sort((a, b) => a.localeCompare(b))].map(x => `<option value="${esc(x)}">${esc(x)}</option>`).join(''));
  const js = src.slice(src.indexOf('<script src="/market-cart.js">'), src.lastIndexOf('</script>') + 9);
  write('./market.html', shell({ path: '/market', title: 'Buy and sell used LumiBricks, Pantasy, Mould King and LEGO sets | BrickCollect Market', h1: '', crumbs: [['BrickCollect Market', '/market']],
    desc: 'Buy and sell new and used LumiBricks, Pantasy, Mould King, CaDA, LEGO and other brick sets, direct from collectors. Add sets to your cart and send the seller your request.',
    head: `<link rel="stylesheet" href="/market-cart.css">\n<style>\n${css}</style>\n`,
    body: `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="nowhite" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -1.2 -1.2 -1.2 0 3.4"/></filter></svg>\n${bar}\n${main}\n${js}` }));
}

/* ---------- About and Privacy: their text from public/about.html and public/privacy.html, in the site's page ---------- */
for (const [file, path, crumb] of [['about.html', '/about', 'About'], ['privacy.html', '/privacy', 'Privacy'], ['getting-started.html', '/getting-started', 'Getting started'], ['connectors.html', '/connectors', 'Connectors']]) {
  const src = readFileSync(new URL(file, PUB), 'utf8');
  const mm = src.match(/<main( data-layout="own")?>([\s\S]*?)<\/main>/) || [], own = !!mm[1], main = mm[2];
  if (!main) throw new Error(`No <main> in ${file}; update build-pages.mjs`);
  const title = (src.match(/<title>([^<]*)<\/title>/) || [])[1] || `${crumb} · BrickCollect`;
  const desc = (src.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  const h1 = own ? '' : (main.match(/<h1>([\s\S]*?)<\/h1>/) || [])[1] || crumb;
  const scripts = [...src.slice(src.indexOf('</main>')).matchAll(/<script>[\s\S]*?<\/script>/g)].map(m => m[0]).join('\n');
  // Each part (the intro, then every heading and its text) in its own white box, like the app.
  const inner = main.replace(/<a class="back"[^>]*>[\s\S]*?<\/a>/, '').replace(/<h1>[\s\S]*?<\/h1>/, '');
  const parts = inner.split(/(?=<h2>)/).map(x => x.trim()).filter(Boolean);
  // A page marked <main data-layout="own"> (About) lays itself out: no automatic boxes, and its h1 sits in its own banner.
  const body = own ? `<div class="about">${main.trim()}</div>\n${scripts}` : `<div class="prose">${parts.map(x => `<section class="box">${x}</section>`).join('\n')}</div>\n${scripts}`;
  write(`.${path}.html`, shell({ path, title, desc, h1, crumbs: [[crumb, path]], body, notice: false }));
}

/* ---------- What's new: the app's own release notes (RELEASES in index.html) ---------- */
{
  const src = readFileSync(new URL('index.html', PUB), 'utf8');
  const a = src.indexOf('const RELEASES = ['), b = src.indexOf('\n];', a);
  if (a < 0 || b < 0) throw new Error('RELEASES not found in index.html; update build-pages.mjs');
  const rel = vm.runInNewContext(`(${src.slice(a + 'const RELEASES = '.length, b + 2)})`);
  const isBeta = r => r.v.startsWith('0.'); // 0.x: folded together under the current releases
  const one = r => `<div class="rel"><h2><span class="v">v${esc(r.v)}</span> ${esc(r.title)} <span class="d">${esc(r.date)}</span></h2><ul>${r.items.map(([t, d]) => `<li><b>${esc(t)}</b>: ${esc(d)}</li>`).join('')}</ul></div>`;
  const body = `<div class="prose" data-seen="${esc(rel[0].v)}"><section class="box rels">${rel.filter(r => !isBeta(r)).map(one).join('\n')}<details class="betarel"><summary>Beta <span>${rel.filter(isBeta).length} releases · October to December 2026</span></summary>${rel.filter(isBeta).map(one).join('\n')}</details></section></div>`;
  write('./whats-new.html', shell({ path: '/whats-new', title: 'What’s new · BrickCollect', desc: 'New features and improvements in BrickCollect, the free collection tracker for LEGO and other brick brands.', h1: '', crumbs: [['What’s new', '/whats-new']], body: `<div class="titlerow bricks-head"><h1>What’s new</h1><p class="totals">Version <b>${esc(rel[0].v)}</b></p></div>` + body, notice: false }));
}

/* ---------- Admin page: same header, menu and footer as the other pages ----------
   public/admin.html keeps its own styles for the numbers; it gets chrome.css (the shared part of pages.css:
   colours, header, menu, notice, footer) and pages.js, and its old header is swapped for the site's. */
{
  const css = readFileSync(new URL('pages.css', PUB), 'utf8');
  const cut = css.indexOf('/* ===== page content');
  if (cut < 0) throw new Error('pages.css lost its "page content" marker; update build-pages.mjs');
  const chrome = css.slice(0, cut), CHROME_V = createHash('sha1').update(chrome).digest('hex').slice(0, 10);
  writeFileSync(new URL('chrome.css', OUT), chrome);
  const f = new URL('admin.html', OUT);
  let a = readFileSync(f, 'utf8');
  const hs = a.indexOf('<header>'), he = a.indexOf('</header>');
  if (hs < 0 || he < 0) throw new Error('Admin page header not found; update build-pages.mjs');
  a = a.slice(0, hs) + HEADER + a.slice(he + '</header>'.length);
  a = a.replace('<style>', `<link rel="stylesheet" href="/chrome.css?v=${CHROME_V}">\n<style>`)
       // its own old header rules would style the new header: drop them
       .replace(/^header[^\n]*\n/gm, '')
       .replace(/\s*header\{padding:12px 14px\}header h1\{font-size:17px\}header \.back\{padding:5px 9px\}/, '')
       .replace(/\s*header \.wide\{display:none\}/, '')
       .replace('main{max-width:1180px;margin:0 auto;padding:18px 20px 60px}', 'main{max-width:1320px;margin:0 auto;padding:18px max(16px,env(safe-area-inset-right,0px)) 60px max(16px,env(safe-area-inset-left,0px))}\n.crumbs{margin:0 0 16px;font-size:13px;color:var(--muted)}.crumbs a{color:var(--muted);text-decoration:none}.crumbs a:hover{color:var(--accent)}.crumbs .sep{margin:0 6px;color:var(--faint)}\n.adm-h1{font-size:24px;font-weight:500;margin:6px 0 4px;line-height:1.2}')
       .replace('<main>', '<main>\n  <h1 class="adm-h1">Admin</h1>')
       .replace('</main>', `</main>\n<div class="wrap">${FOOTER}</div>`)
       .replace('</head>', `${CLEAN}\n</head>`)
       .replace('</body>', `<script src="/pages.js?v=${JS_V}"></script>\n</body>`);
  writeFileSync(f, a);
}

/* ---------- sale pages (/sale/<id>): the site's header and footer too ---------- */
{
  const css = readFileSync(new URL('pages.css', PUB), 'utf8'), chrome = css.slice(0, css.indexOf('/* ===== page content'));
  const CHROME_V = createHash('sha1').update(chrome).digest('hex').slice(0, 10);
  const f = new URL('sale.html', OUT);
  let a = readFileSync(f, 'utf8');
  const hs = a.indexOf('<header class="top">'), he = a.indexOf('</header>', hs);
  const fs = a.indexOf('<footer class="bot">'), fe = a.indexOf('</footer>', fs);
  if (hs < 0 || he < 0 || fs < 0 || fe < 0) throw new Error('Sale page header/footer not found; update build-pages.mjs');
  const report = '<p class="report"><a href="#" id="report">Report this list</a></p>';
  a = a.slice(0, hs) + HEADER + a.slice(he + 9, fs) + `<div class="wrap">${FOOTER}</div>` + a.slice(fe + 9);
  a = a.replace('</main>', `${report}\n</main>`)
       .replace('<style>', `<link rel="stylesheet" href="/chrome.css?v=${CHROME_V}">\n<style>`)
       .replace(/^header\.top[^\n]*\n/gm, '').replace(/^\.brand[^\n]*\n/gm, '').replace(/^\.top \.cta[^\n]*\n/gm, '')
       .replace('.wrap{max-width:1180px;margin:0 auto;padding:0 20px}', '.wrap{padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));max-width:1320px;margin:0 auto}\n.report{margin:24px 0 0;font-size:13px}')
       .replace('</head>', `${CLEAN}\n</head>`)
       .replace('</body>', `<script src="/pages.js?v=${JS_V}"></script>\n</body>`);
  writeFileSync(f, a);
}

/* ---------- signed-in pages: /selling (your sale or trade list) and /account ---------- */
const FB = ['app', 'auth', 'firestore'].map(m => `<script src="https://www.gstatic.com/firebasejs/11.10.0/firebase-${m}-compat.js"></script>`).join('\n') + '\n<script src="/config.js"></script>\n<script src="/backend-firebase.js"></script>\n';
const userPage = (path, title, h1, crumb, body, script, cls = '') => write(`.${path}.html`, shell({ path, title, desc: '', h1, crumbs: Array.isArray(crumb) ? crumb : [[crumb, path]], robots: 'noindex', notice: false, head: FB,
  body: `<div class="prose${cls ? ' ' + cls : ''}" id="pg"><section class="box" id="pgWait"><p style="text-align:center"><img src="/loader.svg?4" width="56" height="56" alt="Loading" style="display:block;margin:0 auto 10px"></p></section>${body}</div>\n<script>\n(async () => {\n  const $ = id => document.getElementById(id);\n  const show = id => { document.querySelectorAll('#pg > .box').forEach(b => { b.hidden = !b.matches(id); }); };\n  const BC = window.BC || {}; const uid = BC.user ? await BC.user.id() : null;\n  if (!uid) { if (location.hash === '#delete') history.replaceState(null, '', location.pathname + location.search); show('.out'); return; }\n${script}\n})();\n</script>` }));

// The old address of this page, kept for bookmarks.
writeFileSync(new URL('selling.html', OUT), '<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>My stall · BrickCollect</title><script>location.replace("/stall" + location.search + location.hash)</script><p><a href="/stall">My stall</a></p>');
// /stall: opens your own stall, or says how to open one. Buyers' pages are /stall/<id> (sale.html).
userPage('/stall', 'My stall · BrickCollect', 'My stall', 'My stall',
  `<section class="box out" hidden><h2>Sign in to see your stall</h2><p>Your stall is the page buyers see when you share it: everything you’re letting go, with pictures, condition and prices, from any brand.</p><p><a class="btn primary" href="/collection#signin">Sign in</a></p></section>
<section class="box none" hidden><h2>Your stall isn’t open yet</h2><p>Post everything in one go: one link instead of a post for every set.</p><ol><li>On Manage stall, choose how many copies are for sale and your price.</li><li>Press <b>Share</b>, say how buyers can reach you, and create your link.</li><li>Share the link or Copy a post into Facebook groups. Buyers message you directly.</li></ol><p><a class="btn primary" href="/manage-stall">Manage stall</a></p></section>`,
  `  if (/^#(sale|sold|not)$/.test(location.hash) || new URLSearchParams(location.search).has('find')) { location.replace('/manage-stall' + location.search + location.hash); return; } // old links to Manage stall
  try { const s = await BC.db.doc('data/users/' + uid + '/share').get(); const v = s.exists ? s.data() : null; if (v && v.on && v.id) { location.replace('/stall/' + v.id + '?mine=1'); return; } } catch (e) { console.warn(e); }
  show('.none');`);

// Orders: buyers' requests with a status the seller updates (public/orders.js does the work). The bell in the top bar links here.
userPage('/orders', 'Orders · BrickCollect', 'Orders', [['BrickCollect Market', '/market'], ['Manage stall', '/manage-stall'], ['Orders', '/orders']],
  `<style>
#pg.prose{max-width:none}
/* The same table as My collection: grey heading row, lines between rows only */
.otop{display:flex;align-items:center;gap:10px 12px;flex-wrap:wrap;margin-bottom:12px}.otop .ow{margin:0 0 0 auto;font-size:13px}
.otbl{width:100%;border-collapse:collapse;font-size:14px}
.otbl th,.otbl td{text-align:left;vertical-align:top;padding:12px 10px;border:0;border-bottom:1px solid var(--line)}
.otbl thead th{padding:11px 10px;background:color-mix(in srgb,var(--fg) 6%,var(--panel));white-space:nowrap}.otbl th.o-items{width:26%}
.osort{background:none;border:0;padding:0;font:inherit;font-size:11.5px;font-weight:500;letter-spacing:.07em;text-transform:uppercase;color:var(--muted);cursor:pointer}.osort:hover,[aria-sort] .osort{color:var(--fg)}.osort i{font-style:normal;font-size:9px;margin-left:5px;color:var(--accent)}
.otbl.none thead{display:none}.otbl.none td{border:0;text-align:center;padding:40px 10px}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.otbl .inp{width:100%;min-width:90px;border:1px solid var(--line-2);border-radius:8px;background:var(--panel);color:var(--fg);padding:6px 8px;font:inherit;font-size:13px;height:34px;box-sizing:border-box}
.otbl ul{margin:0;padding-left:16px}
.ow{display:block;color:var(--muted);font-size:12px;margin-top:2px}
.odate{white-space:nowrap}
.onum{white-space:nowrap;font-weight:500}
.oacts div{display:flex;flex-direction:column;gap:6px;align-items:stretch}
.btn.mini{padding:4px 10px;font-size:12.5px;text-align:center}
.st-declined{opacity:.75}
.oempty{color:var(--muted);padding:16px 8px}
.otbl select.inp{appearance:none;-webkit-appearance:none;padding-right:34px;cursor:pointer;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='%238693ae' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center}
.odlg{width:min(640px,94vw);background:var(--panel)}
.ovhead{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:18px 20px 12px;border-bottom:1px solid var(--line)}.ovhead h2{margin:0 0 2px;font-size:19px}
.ovbody{padding:6px 20px 4px;overflow:auto}.ovbody section{padding:12px 0;border-bottom:1px solid var(--line)}.ovbody section:last-child{border-bottom:0}
.ovbody h3{margin:0 0 6px;font-size:12px;font-weight:500;letter-spacing:.04em;text-transform:uppercase;color:var(--muted)}
.ovbody p{margin:0;line-height:1.55}.ovbody ul{margin:0;padding-left:18px;line-height:1.6}.ovmsg{margin-top:8px!important;color:var(--muted);font-style:italic}.ovtot{margin-top:8px!important}.ovinc{color:var(--muted);font-size:13px;margin-left:4px}
.ovf{display:grid;grid-template-columns:1fr 1fr;gap:12px}.ovf label{display:flex;flex-direction:column;gap:5px;font-size:13px;color:var(--muted)}.ovf .wide{grid-column:1/-1}
.ovf .inp{width:100%;border:1px solid var(--line-2);border-radius:8px;background:var(--panel-2);color:var(--fg);padding:7px 9px;font:inherit;font-size:14px;box-sizing:border-box}.ovf select.inp,.ovf input.inp{height:38px}
.ovtr{display:flex;gap:6px;align-items:center}.ovtr .btn{flex:none}
.ovacts{display:flex;flex-wrap:wrap;gap:8px;padding:14px 20px;border-top:1px solid var(--line);background:var(--panel-2)}.ovsp{flex:1}
@media (max-width:520px){.ovf{grid-template-columns:1fr}.ovsp{display:none}}
</style>
<section class="box out" hidden><h2>Sign in to see your orders</h2><p>Requests from buyers on your stall and BrickCollect Market show up here, with a status you can update as you go.</p><p><a class="btn primary" href="/collection#signin">Sign in</a></p></section>
<section class="box list" hidden><div class="otop"><div class="seg" id="oShow" role="group" aria-label="Show"></div><input class="inp" id="oFind" type="search" placeholder="Find" aria-label="Find in your orders by buyer, set or tracking number" autocomplete="off"><span class="ow" id="oCount"></span></div>
<div class="otbl-w"><table class="otbl"><thead id="oHead"></thead><tbody id="oBody"><tr><td colspan="8" class="oempty" style="text-align:center"><img src="/loader.svg?4" width="56" height="56" alt="Loading" style="display:block;margin:0 auto 10px"></td></tr></tbody></table></div></section>`,
  `  window.BCuid = uid; show('.list');
  const sc = document.createElement('script'); sc.src = '/orders.js'; document.body.append(sc);
  // Breadcrumb: the seller's store name, linking to their store page.
  try { const v = (await BC.db.doc('data/users/' + uid + '/share').get()).data() || {}; const a = document.querySelector('nav.crumbs a[href="/manage-stall"]');
    if (a) { a.textContent = v.store || (v.name ? v.name + '’s stall' : 'My stall'); if (v.on && v.id) a.href = '/stall/' + v.id; } } catch (e) { console.warn(e); }`);

userPage('/account', 'My account · BrickCollect', 'My account', 'My account',
  `<section class="box out" hidden><h2>Sign in to your account</h2><p>Save your collection to a free account and see it on your phone and computer.</p><p><a class="btn primary" href="/collection#signin">Sign in</a></p></section>
<div class="achead" id="acHead" hidden><p class="me-mail" id="aEmail">—</p><button class="btn" type="button" id="aOut">Sign out</button></div>
<div class="atabs" id="acTabs" role="tablist" aria-label="My account" hidden><button type="button" role="tab" data-a="overview" aria-selected="true">Overview</button><button type="button" role="tab" data-a="stall" aria-selected="false">My stall</button><button type="button" role="tab" data-a="privacy" aria-selected="false">Privacy</button></div>
<section class="box in me" data-tab="overview" hidden><div class="me-row"><span class="me-av" id="aAv" aria-hidden="true">?</span><div class="me-who"><h2>My details</h2><p class="me-meta"><span>Member since <b id="aSince">—</b></span><span>Signed in with <b id="aHow">—</b></span><span id="aRoleK" hidden><b id="aRole"></b></span></p></div></div></section>
<section class="box in coll" data-tab="overview" hidden><div class="stats"><a class="stat" href="/collection"><div class="k">Sets</div><div class="v" id="aSets">—</div><div class="s">in My collection</div></a><a class="stat" href="/collection"><div class="k">Minifigures</div><div class="v" id="aFigs">—</div><div class="s">on their own</div></a><a class="stat" href="/wanted"><div class="k">Wanted</div><div class="v" id="aWant">—</div><div class="s">on your Wanted list</div></a><a class="stat" href="/manage-stall#sale"><div class="k">For sale</div><div class="v" id="aSale">—</div><div class="s">copies on your stall</div></a></div></section>
<section class="box in store" data-tab="stall" hidden><h2>My stall</h2><p id="aShare">—</p><p class="row"><a class="btn primary" href="/manage-stall">Manage stall</a><button class="btn" type="button" id="sCopy" hidden>Copy link</button><a class="btn" href="/market">Market</a></p></section>
<section class="box in sset" data-tab="stall" hidden><h2>Stall settings</h2><p class="fine" id="sNote">What buyers see on your stall page and in BrickCollect Market.</p>
<div class="sgrid"><label>Stall name<input class="inp" id="sStore" maxlength="50" placeholder="Optional, e.g. The Art of Bricks"></label><label>Name to show<input class="inp" id="sName" maxlength="40" placeholder="Optional, e.g. Matt"></label><label>Where you are<input class="inp" id="sPlace" maxlength="60" placeholder="e.g. Sydney, Australia"></label><label>Country<select class="inp" id="sCty"></select></label><label>State or region<input class="inp" id="sReg" maxlength="40" list="sRegList" placeholder="Optional, e.g. NSW"></label><datalist id="sRegList"><option value="NSW"><option value="VIC"><option value="QLD"><option value="WA"><option value="SA"><option value="TAS"><option value="ACT"><option value="NT"></datalist><label>Instagram<input class="inp" id="sIg" maxlength="31" placeholder="@yourname" autocapitalize="off" spellcheck="false"></label><label class="wide">Other way to reach you<input class="inp" id="sContact" maxlength="200" placeholder="e.g. a Facebook profile link, or an email you’re happy to show"></label></div>
<div class="stog"><label class="tog"><input type="checkbox" id="sMk"><span><b>List my stall on BrickCollect Market</b><small>Buyers browsing the Market see your stall and the items you’ve marked for sale.</small></span></label><label class="tog"><input type="checkbox" id="sFind"><span><b>Let collectors who want these sets find my list</b><small>Collectors with your sets on their Wanted list see “for sale” beside them, with a link to your page.</small></span></label><label class="tog"><input type="checkbox" id="sIdx"><span><b>Let Google and other search engines find my page</b><small>Off unless you turn it on.</small></span></label></div>
<p class="fine">Everything above is shown on your stall page. Your email address and private notes never are.</p>
<p class="row"><button class="btn primary" type="button" id="sSave">Save stall settings</button><a class="btn" id="sSetup" href="/manage-stall" hidden>Set up my stall</a><span class="smsg" id="sMsg" role="status"></span></p>
<p class="sstop" id="sStopP" hidden><button class="linkbtn" type="button" id="sStop">Close my stall</button> <span class="fine">takes your stall page down; opening it again gives you a new link</span></p></section>
<section class="box in priv" data-tab="privacy" hidden><h2>Your privacy</h2><ul><li>Your collection is private. Only you can see it.</li><li>Your stall shows only what you put up for sale, and only once you share it.</li><li>Your sign-in email is never shown on your stall or the Market. A seller only gets the email you type in when you send them a request.</li></ul><p class="row"><a class="btn" href="/privacy">Read the privacy policy</a><a class="btn" href="/collection#export">Export my collection</a></p></section>
<details class="box in danger slim" id="delBoxA" data-tab="privacy" hidden><summary><h2>Delete your account</h2></summary><p>Removes your collection, your stall and your sign-in for good. Export first if you might want it later.</p><p class="row"><a class="btn" href="/collection#export">Export first</a><button class="btn warn" type="button" id="delStart" aria-expanded="false" aria-controls="delMore">Delete my account</button></p>
<div class="delmore" id="delMore" inert><div><div class="delin"><p><b>Are you sure?</b> Your account and the collection saved to it are deleted straight away.</p><label class="keepbox"><input type="checkbox" id="delKeep" checked><span>Keep a copy of my collection in this browser</span></label><p class="row"><button class="btn" type="button" id="delCancel">Cancel</button><button class="btn warn" type="button" id="delGo">Delete permanently</button></p><p class="delmsg" id="delMsg" role="status"></p></div></div></div></details>`,
  `  show('.in');
  // Tabs, as in Reports and Admin: the open one is kept in the address (/account#stall).
  const acTab = t => { t = ['overview', 'stall', 'privacy'].includes(t) ? t : 'overview'; $('pg').dataset.a = t; $('acTabs').querySelectorAll('button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.a === t))); };
  $('acTabs').hidden = $('acHead').hidden = false; $('acTabs').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; history.replaceState(null, '', location.pathname + (b.dataset.a === 'overview' ? '' : '#' + b.dataset.a)); acTab(b.dataset.a); };
  addEventListener('hashchange', () => acTab(location.hash.slice(1))); acTab(location.hash === '#delete' ? 'privacy' : location.hash.slice(1));
  const fmt = n => Number(n || 0).toLocaleString();
  const u = window.firebase && firebase.auth().currentUser;
  const mail = (u && u.email) || (await BC.user.email()) || '';
  $('aEmail').textContent = mail || '—'; $('aAv').textContent = (mail || '?').slice(0, 1).toUpperCase();
  if (u && u.metadata && u.metadata.creationTime) $('aSince').textContent = new Date(u.metadata.creationTime).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
  const how = u && (u.providerData || []).map(p => p.providerId === 'google.com' ? 'Google' : p.providerId === 'password' || p.providerId === 'emailLink' ? 'Email link' : p.providerId).join(', ');
  $('aHow').textContent = how || 'Email link';
  // Account type only for staff (Admin / Super admin); everyone else is a User, which says nothing.
  try { const r = BC.user.role ? await BC.user.role() : 'user'; if (r === 'super' || r === 'admin') { $('aRole').textContent = r === 'super' ? 'Super admin' : 'Admin'; $('aRole').hidden = $('aRoleK').hidden = false; } } catch {}
  try {
    const c = await BC.db.doc('data/users/' + uid + '/collection').get(); const it = (c.exists && c.data().items) || {};
    let sets = 0, figs = 0, want = 0, sale = 0;
    for (const [n, v] of Object.entries(it)) { if (!v) continue; if (v.owned) { if (n.startsWith('fig-')) figs++; else sets++; } if (v.wanted) want++; for (const q of Object.values(v.sale || {})) sale += Number(q) || 0; }
    $('aSets').textContent = fmt(sets); $('aFigs').textContent = fmt(figs); $('aWant').textContent = fmt(want); $('aSale').textContent = fmt(sale);
  } catch (e) { console.warn(e); }
  // Store: summary card, plus Stall settings (the same settings as Share your list in My collection).
  // Saving writes data/users/<uid>/share and, when the store is open, the shown fields on shops/<id> (items are left as they are).
  const shareRef = BC.db.doc('data/users/' + uid + '/share');
  let share = null;
  try { const s = await shareRef.get(); share = s.exists ? s.data() : null; } catch (e) { console.warn(e); }
  const CTY = ['AU', 'NZ', 'US', 'CA', 'GB', 'IE', 'DE', 'NL', 'BE', 'FR', 'ES', 'IT', 'PT', 'AT', 'CH', 'DK', 'SE', 'NO', 'FI', 'PL', 'CZ', 'HU', 'SG', 'MY', 'HK', 'TW', 'JP', 'KR', 'PH', 'TH', 'ID', 'IN', 'AE', 'ZA', 'BR', 'MX'];
  const ctyName = (() => { let dn = null; try { dn = new Intl.DisplayNames(['en'], { type: 'region' }); } catch {} return c => (dn && dn.of(c)) || c; })();
  const escH = t => String(t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  $('sCty').innerHTML = '<option value="">Choose your country</option>' + CTY.map(c => [c, ctyName(c)]).sort((a, b) => a[1].localeCompare(b[1])).map(([c, n]) => '<option value="' + c + '">' + escH(n) + '</option>').join('') + '<option value="ZZ">Somewhere else</option>';
  const isOn = () => !!(share && share.on && share.id);
  const paintStore = () => {
    const on = isOn(), url = on ? location.origin + '/stall/' + share.id : '';
    $('aShare').innerHTML = on ? '<b>Open</b> at <a href="/stall/' + share.id + '">brickcollect.app/stall/' + share.id + '</a>' + (share.mk !== false ? ' · on the Market' : ' · not on the Market') + (share.idx ? ' · search engines can find it' : '') + '.' : 'Not open yet. Put sets up for sale on Manage stall, then press Share to open it.';
    $('sCopy').hidden = !on; $('sCopy').onclick = async () => { try { await navigator.clipboard.writeText(url); $('sCopy').textContent = 'Copied'; setTimeout(() => { $('sCopy').textContent = 'Copy link'; }, 1500); } catch {} };
    $('sStopP').hidden = !on; $('sSetup').hidden = on;
    $('sNote').textContent = on ? 'What buyers see on your stall page and in BrickCollect Market. Changes show straight away.' : 'Your stall isn’t open yet. You can fill these in now; they’re used when you press Share on Manage stall.';
  };
  const v = share || {};
  $('sStore').value = v.store || ''; $('sName').value = v.name || ''; $('sPlace').value = v.place || ''; $('sReg').value = v.reg || ''; $('sIg').value = v.ig ? '@' + v.ig : ''; $('sContact').value = v.contact || '';
  $('sCty').value = v.cty || ''; $('sMk').checked = v.mk !== false; $('sFind').checked = !!v.find; $('sIdx').checked = !!v.idx;
  paintStore();
  const sMsg = t => { $('sMsg').textContent = t; };
  $('sSave').onclick = async () => {
    const t = (id, max) => $(id).value.replace(/\\s+/g, ' ').trim().slice(0, max);
    const f = { store: t('sStore', 50), name: t('sName', 40), place: t('sPlace', 60), reg: t('sReg', 40), ig: t('sIg', 60).replace(/^.*instagram\\.com\\//i, '').replace(/^@+/, '').replace(/[^A-Za-z0-9._]/g, '').slice(0, 30), contact: t('sContact', 200), cty: $('sCty').value, mk: $('sMk').checked, find: $('sFind').checked, idx: $('sIdx').checked };
    if (isOn() && !f.ig && !f.contact) { sMsg('Add at least one way for buyers to reach you.'); $('sIg').focus(); return; }
    const btn = $('sSave'); btn.disabled = true; sMsg('Saving…');
    try {
      const next = { ...(share || {}), ...f, on: isOn(), ...(share && share.id ? { id: share.id } : {}) };
      await shareRef.set(next);
      // BC.db's set replaces the whole doc, so read the store page and write it back with the shown fields changed (items kept).
      if (next.on) { const ref = BC.db.doc('shops/' + next.id), cur = await ref.get(); if (cur.exists) await ref.set({ ...cur.data(), store: f.store, name: f.name, place: f.place, ig: f.ig, contact: f.contact, idx: f.idx, mk: f.mk, updatedAt: Date.now() }); }
      share = next; $('sIg').value = f.ig ? '@' + f.ig : ''; paintStore(); sMsg('Saved');
    } catch (e) { console.warn('store settings', e); sMsg('Couldn’t save that. Try again.'); }
    finally { btn.disabled = false; }
  };
  $('sStop').onclick = async () => {
    if (!isOn() || !confirm('Close your stall? Your stall page link stops working. Opening it again gives you a new link.')) return;
    try {
      await BC.db.doc('shops/' + share.id).delete();
      const next = { ...share, on: false }; delete next.id;
      await shareRef.set(next); share = next; paintStore(); sMsg('Your stall is closed.');
      try { localStorage.setItem('bc-store', '0'); } catch {}
    } catch (e) { console.warn('store close', e); sMsg('Couldn’t close your stall. Try again.'); }
  };
  $('aOut').onclick = async () => { try { await BC.auth.signOut(); } catch {} try { localStorage.removeItem('bc-acct'); localStorage.removeItem('bc-admin'); } catch {} location.href = '/'; };
  // Delete: the confirm step slides down inside the box (same steps as the account panel in My collection).
  const more = $('delMore'), start = $('delStart'), msg = $('delMsg');
  const openDel = on => {
    more.classList.toggle('open', on); more.inert = !on; start.hidden = on; start.setAttribute('aria-expanded', on); msg.textContent = '';
    if (on) setTimeout(() => { $('delGo').scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); $('delCancel').focus({ preventScroll: true }); }, 300);
    else start.focus();
  };
  start.onclick = () => { if (!BC.auth || !BC.auth.deleteAccount) { msg.textContent = 'Email brickcollectapp@gmail.com to delete your account.'; return; } openDel(true); };
  $('delCancel').onclick = () => openDel(false);
  $('delGo').onclick = async () => {
    const btn = $('delGo'); btn.disabled = true; btn.textContent = 'Deleting…'; msg.textContent = '';
    try {
      // Keep a copy: the saved collection goes into this browser, where My collection picks it up once signed out.
      if ($('delKeep').checked) { const c = await BC.db.doc('data/users/' + uid + '/collection').get(); localStorage.setItem('bc-collection', JSON.stringify((c.exists && c.data().items) || {})); }
      else localStorage.removeItem('bc-collection');
      await BC.auth.deleteAccount();
      try { localStorage.removeItem('bc-acct'); localStorage.removeItem('bc-admin'); localStorage.setItem('bc-deleted', JSON.stringify(Date.now())); } catch {}
      location.href = '/collection';
    } catch (e) {
      console.warn('delete account', e);
      msg.textContent = e.message || 'Couldn’t delete your account. Try again.';
      btn.disabled = false; btn.textContent = 'Delete permanently';
    }
  };
  // Back from the delete-confirmation email link (?del=1 → #delete): Delete already open.
  if (location.hash === '#delete') { history.replaceState(null, '', location.pathname + location.search); $('delBoxA').open = true; openDel(true); }`, 'dash');

/* ---------- 404: unknown addresses get the site's page with a way back ---------- */
// A wall of bricks with one missing (drawn here, brand colours).
const LOST = (() => {
  const W = 52, H = 26, cols = ['#1fb3e5', '#5fcff2', '#9fb4c8', '#ff6b57', '#7c8fa6', '#2bbdeb'];
  let r = '', k = 0;
  for (let row = 0; row < 4; row++) for (let c = 0; c < 4; c++) {
    const x = c * W + (row % 2 ? W / 2 : 0) - (row % 2 ? W / 2 : 0) * (c === 0 ? 0 : 0), y = 30 + row * H, gone = row === 1 && c === 2;
    const xx = c * W + (row % 2 ? 26 : 0);
    if (gone) { r += `<rect x="${xx + 2}" y="${y + 2}" width="${W - 4}" height="${H - 4}" rx="4" fill="none" stroke="var(--line-2)" stroke-width="2" stroke-dasharray="5 4"/>`; continue; }
    const col = cols[k++ % cols.length];
    r += `<rect x="${xx + 2}" y="${y + 2}" width="${W - 4}" height="${H - 4}" rx="4" fill="${col}"/>` + [0, 1].map(s => `<rect x="${xx + 10 + s * 20}" y="${y - 3}" width="12" height="6" rx="2" fill="${col}"/>`).join('');
  }
  // the missing brick, fallen to the floor
  r += `<g transform="translate(190 150) rotate(-14)"><rect x="0" y="0" width="48" height="22" rx="4" fill="#ff6b57"/><rect x="8" y="-5" width="12" height="6" rx="2" fill="#ff6b57"/><rect x="28" y="-5" width="12" height="6" rx="2" fill="#ff6b57"/></g>`;
  return `<svg class="lost" viewBox="0 0 250 185" role="img" aria-label="A wall of bricks with one missing">${r}<line x1="0" y1="181" x2="250" y2="181" stroke="var(--line-2)" stroke-width="2"/></svg>`;
})();
write('./404.html', shell({ path: '/404', title: 'Page not found · BrickCollect', desc: '', h1: 'Page not found', crumbs: [['Page not found', '/404']], robots: 'noindex', notice: false,
  body: `<div class="prose"><section class="box lostbox">${LOST}<div><h2>This brick’s gone missing</h2><p>That page doesn’t exist, or the link was copied only in part. Try searching above, or:</p><p class="row"><a class="btn primary" href="/">Home</a><a class="btn" href="/collection">My collection</a><a class="btn" href="/sets">Bricks</a></p></div></section></div>` }));


/* ---------- old addresses of sets whose number was corrected: send them on to the set's page ---------- */
{
  const byN = new Map(extras.map(x => [x.n, x]));
  const moved = new Map(movedPages.map(([id, a, b]) => [`${id}:${a}`, `${id}:${b}`]));
  const follow = n => { for (let i = 0; i < 10 && moved.has(n); i++) n = moved.get(n); return n; };
  let made = 0;
  for (const [id, from] of movedPages) {
    const x = byN.get(follow(`${id}:${from}`)); if (!x?.path) continue;
    const old = `/set/${slug(x.brand)}-${slug(from)}`;
    if (used.has(old.slice(5)) || old === x.path) continue; // another set has that address now
    write(`.${old}.html`, `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(x.name)} · BrickCollect</title><meta name="robots" content="noindex"><link rel="canonical" href="${SITE}${x.path}"><meta http-equiv="refresh" content="0; url=${esc(x.path)}"></head><body><p>This set’s number was corrected. <a href="${esc(x.path)}">Go to ${esc(x.brand)} ${esc(x.disp)} ${esc(x.name)}</a>.</p></body></html>\n`);
    made++;
  }
  if (made) console.log(`${made} old set addresses sent on to the corrected set numbers`);
}

/* ---------- sitemaps ---------- */
const urlset = paths => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map(p => `  <url><loc>${SITE}${p}</loc></url>`).join('\n')}\n</urlset>\n`;
write('./sitemap-pages.xml', urlset(['/', '/collection', '/sets', '/deals', '/market', '/timeline', ...TL.TIMELINES.map(tlPath), '/about', '/getting-started', '/connectors', '/privacy', '/whats-new', ...(UPDATES.length ? ['/blog', ...UPDATES.map(u => u.path), ...NEWS.map(a => a.path), ...[...TAGS.values()].map(t => tagPath(t.name))] : []), ...[...legoThemes.keys()].map(themePath), ...[...brands.keys()].map(brandPath)]));
write('./sitemap-sets.xml', urlset(sets.filter(x => !thinSet(x)).map(x => x.path)));
const day = now.toISOString().slice(0, 10);
write('./sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <sitemap><loc>${SITE}/sitemap-pages.xml</loc><lastmod>${day}</lastmod></sitemap>\n  <sitemap><loc>${SITE}/sitemap-sets.xml</loc><lastmod>${day}</lastmod></sitemap>\n</sitemapindex>\n`);

// A "New" tag on Blog in the menus for two weeks after a post, until this visitor opens the blog or the post (every page with the menu).
if (NEWS[0]) {
  const js = `<script>(()=>{try{const p=location.pathname,k='bc-blog-seen',v=${JSON.stringify(NEWS[0].slug)};if(/^\\/(blog|news)(\\/|$)/.test(p)){localStorage.setItem(k,v);return}
if(localStorage.getItem(k)!==v&&Date.now()-Date.parse('${NEWS[0].date}')<12096e5)document.querySelectorAll('header a[href="/blog"]').forEach(a=>a.insertAdjacentHTML('beforeend',' <span class="newtag">New</span>'))}catch{}})()</script>`;
  const mark = dir => { for (const f of readdirSync(dir, { withFileTypes: true })) { const u = new URL(f.name + (f.isDirectory() ? '/' : ''), dir);
    if (f.isDirectory()) mark(u); else if (f.name.endsWith('.html')) { const h = readFileSync(u, 'utf8'), j = h.lastIndexOf('</body>'); if (j > 0 && h.includes('href="/blog"')) writeFileSync(u, h.slice(0, j) + js + h.slice(j)); } } };
  mark(OUT);
}

console.log(`Built the home page (app moved to /collection), ${fmt(sets.length)} set pages, ${legoThemes.size} theme pages, ${brands.size} brand pages, /sets and the sitemaps`);
