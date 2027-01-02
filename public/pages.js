/* Shared script for the static pages (home, set, theme and brand pages, /sets), built by firebase/build-pages.mjs.
   The header works like the app's: theme switch, currency, account button, ☰ menu, search (goes to My collection).
   On the home page, ticking a set saves it in this browser the same way the app does (bc-collection),
   so it's there when My collection opens; signed-in collectors (and anyone past the 10 free items) go to My collection instead. */
(() => {
  const $ = id => document.getElementById(id);
  try { if (localStorage.getItem('bc-store') === '1') document.getElementById('storeBtn').hidden = false; } catch { /* ignore */ }
  // Orders bell: shown when signed in; the red count is the number of new requests My collection or Orders last saw.
  try {
    const rb = document.getElementById('reqBtn'), rn = document.getElementById('reqN');
    if (rb && localStorage.getItem('bc-acct')) { rb.hidden = false; const n = Number(localStorage.getItem('bc-req-unread')) || 0; if (rn && n) { rn.hidden = false; rn.textContent = n > 9 ? '9+' : n; } }
  } catch { /* ignore */ }
  const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
  const track = (name, p = {}) => { try { if (typeof window.gtag === 'function') window.gtag('event', name, p); } catch {} };
  const prefs = () => lsGet('bc-prefs') || {};
  const setPref = (k, v) => { const p = prefs(); p[k] = v; lsSet('bc-prefs', p); };

  /* theme: dark / mid dark / mid light / light, shared with the app */
  const SUN = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>';
  const MOON = '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>';
  const HALF = '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" stroke="none"/>';
  const HALFL = '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor" stroke="none" opacity=".45"/>';
  const THEMES = ['dark', 'mid', 'midlight', 'light'], NAME = { dark: 'Dark', mid: 'Mid Dark', midlight: 'Mid Light', light: 'Light' }, ICON = { dark: MOON, mid: HALF, midlight: HALFL, light: SUN };
  const setTheme = t => { const d = document.documentElement; d.setAttribute('data-theme', t === 'midlight' ? 'light' : t); if (t === 'midlight') d.dataset.shade = 'mid'; else delete d.dataset.shade; };
  const curTheme = () => { const d = document.documentElement, a = d.getAttribute('data-theme'); return a === 'light' && d.dataset.shade === 'mid' ? 'midlight' : a || (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'); };
  const paintTheme = () => { const t = curTheme(), nx = THEMES[(THEMES.indexOf(t) + 1) % THEMES.length], b = $('themeBtn'); if (!b) return; $('themeIcon').innerHTML = ICON[t]; b.title = `${NAME[t]} mode · click for ${NAME[nx]}`; b.setAttribute('aria-label', `Theme: ${NAME[t]}. Switch to ${NAME[nx]}`); };
  if ($('themeBtn')) $('themeBtn').onclick = () => { const t = THEMES[(THEMES.indexOf(curTheme()) + 1) % THEMES.length]; setTheme(t); setPref('theme', t); paintTheme(); track('theme_mode', { mode: t }); };
  document.querySelectorAll('.topnav a').forEach(a => { const h = a.getAttribute('href'), p = location.pathname.replace(/\.html$/, ''); if (p === h || (h === '/sets' && /^\/(set|theme|brand)\//.test(p)) || (h === '/timeline' && /^\/timeline\//.test(p)) || (h === '/blog' && p.startsWith('/blog/'))) a.setAttribute('aria-current', 'page'); });
  if ($('collBtn')) $('collBtn').onclick = () => track('header_collection');
  if ($('wantBtn')) $('wantBtn').onclick = () => track('header_wanted');
  paintTheme();

  /* currency: same choice as the app (prices show in My collection) */
  const REGION_CUR = { AU: 'AUD', US: 'USD', GB: 'GBP', UK: 'GBP', CA: 'CAD', NZ: 'NZD', JP: 'JPY', CH: 'CHF', IE: 'EUR', DE: 'EUR', FR: 'EUR', NL: 'EUR', ES: 'EUR', IT: 'EUR', BE: 'EUR', AT: 'EUR', FI: 'EUR', PT: 'EUR' };
  'GR LU MT CY SK SI EE LV LT HR'.split(' ').forEach(c => { REGION_CUR[c] = 'EUR'; });
  // Time zone first (like the app's detectCurrency in index.html), then the browser language, then USD
  const tzRegion = () => { try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    if (tz.startsWith('Australia/')) return 'AU';
    if (/^Pacific\/(Auckland|Chatham)$/.test(tz)) return 'NZ';
    if (tz === 'Europe/London') return 'GB';
    if (tz === 'Asia/Tokyo') return 'JP';
    if (tz === 'Europe/Zurich') return 'CH';
    if (/^Europe\/(Dublin|Berlin|Paris|Madrid|Rome|Amsterdam|Brussels|Vienna|Helsinki|Lisbon|Athens|Luxembourg|Tallinn|Riga|Vilnius|Bratislava|Ljubljana|Zagreb|Malta)$/.test(tz) || tz === 'Asia/Nicosia') return 'DE';
    if (/^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|St_Johns|Regina|Montreal|Moncton|Whitehorse|Yellowknife)$/.test(tz)) return 'CA';
    if (/^(America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Boise|Indiana|Kentucky|Juneau|Adak)|Pacific\/Honolulu)/.test(tz)) return 'US';
  } catch {} return null; };
  const detect = () => { const r = tzRegion(); if (r && REGION_CUR[r]) return REGION_CUR[r]; for (const l of (navigator.languages || [navigator.language || ''])) { const m = /-([A-Z]{2})\b/i.exec(l); if (m && REGION_CUR[m[1].toUpperCase()]) return REGION_CUR[m[1].toUpperCase()]; } return 'USD'; };
  const sel = $('curSel');
  if (sel) {
    const c = prefs().currency || detect();
    if (![...sel.options].some(o => o.value === c)) sel.add(new Option(c, c));
    sel.value = c;
    sel.onchange = () => { setPref('currency', sel.value); track('currency', { currency: sel.value }); };
  }

  /* account button: your initial once you've signed in on this browser (saved by the app), else Sign in */
  const acct = lsGet('bc-acct'), ab = $('acctBtn');
  if (ab && acct && acct.n) { ab.classList.add('in'); ab.innerHTML = `<span class="full"></span><span class="short" aria-hidden="true"></span>`; ab.querySelector('.full').textContent = acct.n.slice(0, 14); ab.querySelector('.short').textContent = acct.n.slice(0, 1).toUpperCase(); ab.title = 'My account'; ab.href = '/account'; }

  /* home: the main button opens My collection once you're signed in */
  const hb = $('heroBtn'); if (hb && acct) { hb.textContent = 'Open My collection'; hb.href = '/collection'; }

  /* notice bar (copied from the app): shown until you hide it, on any page */
  const nb = $('blNotice');
  if (nb && nb.dataset.key) {
    let gone = false; try { gone = !!localStorage.getItem(nb.dataset.key); } catch {}
    if (!gone) {
      if (nb.dataset.back) try { const back = new Date(nb.dataset.back); const t = $('blBack'); if (t && !isNaN(back)) t.textContent = back.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', ...(back.getMinutes() ? { minute: '2-digit' } : {}) }).replace(/,(?= \d+ )/, ''); } catch {}
      nb.hidden = false;
      const x = $('hideBlNotice'); if (x) x.onclick = () => { nb.hidden = true; lsSet(nb.dataset.key, 1); track('notice_hide', { id: nb.dataset.key }); };
    }
  }

  /* Admin in the menu, for accounts that can open it (remembered by the app) */
  if (lsGet('bc-admin')) document.querySelectorAll('.hm-admin').forEach(x => { x.hidden = false; });
  if (acct) document.querySelectorAll('.hm-in').forEach(x => { x.hidden = false; }); // Sign out, when signed in on this browser
  if (acct) document.querySelectorAll('.hm-out').forEach(x => { x.hidden = true; }); // and no Sign in

  /* Sign in on any page: a pop-up like the one in My collection, so you stay where you are.
     The sign-in code (Firebase) loads only when it's needed: when the pop-up opens, or when an email
     sign-in link brings you back to this page (the link returns to the page you started on). */
  const FB_SRC = ['app', 'auth', 'firestore'].map(m => `https://www.gstatic.com/firebasejs/11.10.0/firebase-${m}-compat.js`).concat(['/config.js', '/backend-firebase.js']);
  let fbLoading = null;
  const loadFB = () => fbLoading || (fbLoading = (async () => {
    if (window.BC && window.BC.auth) return window.BC;
    for (const src of FB_SRC) await new Promise((ok, bad) => { if (document.querySelector(`script[src="${src}"]`)) return ok(); const t = document.createElement('script'); t.src = src; t.onload = ok; t.onerror = bad; document.head.appendChild(t); });
    return window.BC;
  })());
  const IN_APP = (() => { const ua = navigator.userAgent || '';
    if (/Instagram/i.test(ua)) return 'Instagram'; if (/FBAN|FBAV|FB_IAB|FBIOS/i.test(ua)) return 'Facebook';
    if (/musical_ly|TikTok|BytedanceWebview/i.test(ua)) return 'TikTok'; if (/Snapchat/i.test(ua)) return 'Snapchat';
    if (/LinkedInApp/i.test(ua)) return 'LinkedIn'; return ''; })();
  // After signing in here: remember your initial for the header (like the app), count a new account once, then refresh this page.
  const signedIn = async (BC, how) => {
    const email = await BC.user.email(); if (!email) return false;
    lsSet('bc-acct', { n: email.split('@')[0] });
    // Admin in the ☰ menu straight away, without opening My collection first (signing out clears it).
    try { const r = BC.user.role ? await BC.user.role() : 'user'; if (r === 'super' || r === 'admin') localStorage.setItem('bc-admin', '1'); } catch {}
    try { if (await BC.user.isNew()) track('sign_up', { method: how, from: location.pathname }); else track('login', { method: how, from: location.pathname }); } catch {}
    return true;
  };
  function authDialog() {
    let d = $('authDlg'); if (d) return d;
    d = document.createElement('dialog'); d.className = 'dlg authdlg'; d.id = 'authDlg'; d.setAttribute('aria-labelledby', 'authTitle');
    d.innerHTML = `<div class="dhead"><h2 id="authTitle">Sign in or create an account</h2><button type="button" class="icon-btn" data-close aria-label="Close" title="Close"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
<div class="authbody" id="authIn"><p><b>New here?</b> Signing in creates your free account, so your collection is on every device where you sign in.</p>
<form id="authForm" autocomplete="on"><label for="authEmail">Email</label><input class="inp" id="authEmail" type="email" required autocomplete="email" placeholder="you@example.com"><button class="btn primary" type="submit" id="authSend">Email me a sign-in link</button></form>
<div class="or" id="authOr"><span>or</span></div><button class="btn" type="button" id="authGoogle">Continue with Google</button>
<p class="fine" id="authInApp" hidden></p>
<p class="fine">Anything you’ve added in this browser moves into your account. By signing in you agree to our <a href="/privacy">privacy policy</a>.</p><p class="fine err" id="authErr" hidden></p></div>
<div class="authbody" id="authSent" hidden><p>We’ve sent a sign-in link to <b id="authSentTo"></b>. Open it on this device to finish signing in: it brings you back to this page.</p><p class="fine">Not there after a minute? Check your spam or promotions folder. It comes from BrickCollect.</p></div>`;
    document.body.appendChild(d);
    if (IN_APP) { $('authGoogle').hidden = $('authOr').hidden = true; const n = $('authInApp'); n.hidden = false; n.textContent = `Google sign-in doesn’t work inside ${IN_APP}’s browser: use your email, or open this page in Safari or Chrome.`; }
    const fail = e => { const el = $('authErr'); el.hidden = false; el.textContent = (e && e.message) || 'That didn’t work. Please try again.'; };
    $('authForm').onsubmit = async e => {
      e.preventDefault(); $('authErr').hidden = true; const email = $('authEmail').value.trim(); if (!email) return;
      $('authSend').disabled = true; $('authSend').textContent = 'Sending…';
      try {
        const BC = await loadFB(); const local = lsGet('bc-collection') || {};
        await BC.auth.signInWithEmail(email, Object.keys(local).length ? JSON.stringify(local) : '');
        $('authIn').hidden = true; $('authSent').hidden = false; $('authSentTo').textContent = email; $('authTitle').textContent = 'Check your email';
        track('login_link_sent', { from: location.pathname });
      } catch (err) { fail(err); }
      $('authSend').disabled = false; $('authSend').textContent = 'Email me a sign-in link';
    };
    $('authGoogle').onclick = async () => {
      const b = $('authGoogle'); if (b.disabled) return;
      $('authErr').hidden = true; b.disabled = true; b.textContent = 'Opening Google…';
      // Phones and the installed app go to Google and come back here (to the page they were heading for, if any).
      lsSet('bc-auth-next', d.dataset.next || '');
      try { const BC = await loadFB(); await BC.auth.signInWithGoogle(); if (await signedIn(BC, 'google')) { lsSet('bc-auth-next', ''); if (d.dataset.next) location.href = d.dataset.next; else location.reload(); } }
      catch (err) { fail(err); track('login_failed', { method: 'google', code: err.code || '', from: location.pathname }); }
      setTimeout(() => { b.disabled = false; b.textContent = 'Continue with Google'; }, 400);
    };
    return d;
  }
  const openSignIn = (e, next) => { e.preventDefault(); const d = authDialog(); d.dataset.next = next || ''; d.showModal(); loadFB().catch(() => {}); track('signin_open', { from: location.pathname }); };
  if (ab && !acct) ab.addEventListener('click', e => openSignIn(e));
  // Sign in in the ☰ menu (signed out): the same pop-up.
  if (!acct) document.querySelectorAll('.hm-out').forEach(x => x.addEventListener('click', e => { const d = x.closest('details'); if (d) d.open = false; openSignIn(e); }));
  // Home: "Sign in to view your collection" signs in here, then opens My collection.
  if (hb && !acct) hb.addEventListener('click', e => openSignIn(e, '/collection'));
  // Back from an email sign-in link (or a Google redirect on phones that block pop-ups): finish here.
  { const q = new URLSearchParams(location.search);
    let googleTry = false; try { googleTry = !!localStorage.getItem('bc.googleTry'); } catch { /* ignore */ }
    if ((q.get('mode') === 'signIn' && q.get('oobCode')) || googleTry || /firebase:pendingRedirect/.test(Object.keys(sessionStorage).join(' '))) {
      loadFB().then(async BC => {
        await BC.ready; const r = BC.auth.result ? await BC.auth.result() : null;
        if (await signedIn(BC, q.get('oobCode') ? 'email' : 'google')) {
          const next = lsGet('bc-auth-next'); lsSet('bc-auth-next', '');
          if (next && next !== location.pathname) location.replace(next); else location.replace(location.pathname + location.hash);
          return;
        }
        // Back from Google but not signed in: say so in the sign-in box, so it doesn't just look like a loop.
        if (r && !r.ok) {
          const d = authDialog(); d.dataset.next = lsGet('bc-auth-next') || ''; d.showModal();
          const el = $('authErr'); el.hidden = false; el.textContent = r.message;
          track('login_failed', { method: 'google', code: r.code || 'no_user', from: location.pathname });
        }
      }).catch(() => {});
    } }

  /* Home's thin carousel: moves every 7 seconds; stops while you point at it, when you use the buttons, and for people who prefer less motion */
  /* Banner photos without their white background. Only the white that reaches the photo's edge is cleared, so white bricks stay white.
     Photos on another colour (LumiBricks' night shots), or that can't be read, keep their box. */
  const photoFor = u => /^https:\/\/cdn\.shopify\.com\//.test(u) ? u + (u.includes('?') ? '&' : '?') + 'story=1' : `/api/market/pic?u=${encodeURIComponent(u)}`;
  const cutOut = el => { const src = el.dataset.cut, box = () => { el.onload = el.onerror = null; el.src = src; el.parentNode.classList.add('boxed'); }, im = new Image(); im.crossOrigin = 'anonymous'; im.onerror = box;
    im.onload = () => { try {
      const k = Math.min(1, 480 / Math.max(im.width, im.height)), w = Math.round(im.width * k), h = Math.round(im.height * k), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(im, 0, 0, w, h);
      const D = g.getImageData(0, 0, w, h), p = D.data, low = i => Math.min(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]), gone = new Uint8Array(w * h), q = []; let edge = 0;
      const see = i => { if (!gone[i] && low(i) >= 240) { gone[i] = 1; q.push(i); } };
      for (let x = 0; x < w; x++) for (const i of [x, (h - 1) * w + x]) { edge += low(i) >= 240; see(i); }
      for (let y = 0; y < h; y++) for (const i of [y * w, y * w + w - 1]) { edge += low(i) >= 240; see(i); }
      if (edge < (w + h) * 1.2) return box();
      while (q.length) { const i = q.pop(), x = i % w; if (x) see(i - 1); if (x < w - 1) see(i + 1); if (i >= w) see(i - w); if (i < w * (h - 1)) see(i + w); }
      // Soften the outline: pixels touching the cleared part were mixed with white, so take that white back out.
      let x0 = w, x1 = 0, y0 = h, y1 = 0;
      for (let i = 0; i < w * h; i++) { const x = i % w, y = (i - x) / w; if (gone[i]) { p[i * 4 + 3] = 0; continue; }
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        if ((x && gone[i - 1]) || (x < w - 1 && gone[i + 1]) || (y && gone[i - w]) || (y < h - 1 && gone[i + w])) { const a = Math.min(1, Math.max(.15, (255 - low(i)) / 70)); for (let c = 0; c < 3; c++) p[i * 4 + c] = Math.max(0, (p[i * 4 + c] - 255 * (1 - a)) / a); p[i * 4 + 3] = a * 255; } }
      if (x1 <= x0 || y1 <= y0) return box();
      g.putImageData(D, 0, 0); const out = document.createElement('canvas'); out.width = x1 - x0 + 1; out.height = y1 - y0 + 1; out.getContext('2d').drawImage(cv, -x0, -y0);
      out.toBlob(b => { if (b) el.src = URL.createObjectURL(b); else box(); }, 'image/png');
    } catch { box(); } };
    im.src = photoFor(src); };
  { const h = $('homeStrip'), tr = h && h.querySelector('.hs-track');
    if (h) try {
      const d = JSON.parse($('hsData').textContent), now = new Date(), day = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
      const e = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      const set = (x, cls, k, go, cta) => x ? `<a class="hs ${cls}" href="${e(x.u)}" data-cta="${cta}"><span class="hs-bg" aria-hidden="true"><img src="${e(x.i)}" alt=""></span><span class="hs-in"><span class="hs-pic"><img data-cut="${e(x.i)}" alt=""></span><span class="hs-t"><b>${k ? `<em>${k}</em>` : ''}${e(x.n)}</b><span>${e(x.s)}</span></span><span class="hs-go">${go}</span></span></a>` : '';
      tr.insertAdjacentHTML('beforeend', set(d.brand, 'hs-brand', '', 'Take a look', 'strip_brand') + (d.post && now - Date.parse(d.post.d) < 12096e5 ? set(d.post, 'hs-post', 'New on the blog', 'Read it', 'strip_post') : '') + set(d.day[day % d.day.length], 'hs-day', 'Set of the day', 'See the set', 'strip_day') + set(d.ret[day % (d.ret.length || 1)], 'hs-ret', 'Retiring soon', 'See the set', 'strip_retiring')
        + '<a class="hs hs-tl" href="/timeline" data-cta="strip_timeline"><span class="hs-in"><svg class="hs-line" viewBox="0 0 120 60" aria-hidden="true"><path d="M4 30h112"/><circle cx="20" cy="30" r="7"/><circle cx="60" cy="30" r="11"/><circle cx="100" cy="30" r="7"/></svg><span class="hs-t"><b>Movies and shows in story order</b><span>Star Wars, Marvel, Dune, Tron and more, with their sets.</span></span><span class="hs-go">Open the Timeline</span></span></a>');
      tr.querySelectorAll('[data-cut]').forEach(cutOut);
      const L = [...tr.children]; let i = 0, on = !matchMedia('(prefers-reduced-motion: reduce)').matches, over = false;
      const dots = h.querySelector('.hs-dots'); dots.innerHTML = L.map((x, j) => `<button type="button" data-hsgo="${j}" aria-label="Slide ${j + 1} of ${L.length}"></button>`).join('');
      // The next slide comes in from one side as the current one leaves by the other.
      const go = (n, dir = 1) => { const was = L[i], k = (n + L.length) % L.length, x = L[k];
        if (x !== was) { L.forEach(y => { if (y !== was) y.style.transition = 'none'; }); x.style.transform = `translateX(${dir * 100}%)`; x.offsetWidth; x.style.transition = ''; was.style.transition = ''; was.style.transform = `translateX(${-dir * 100}%)`; }
        i = k; x.style.transform = 'none'; L.forEach((y, j) => { y.classList.toggle('on', j === i); y.inert = j !== i; }); [...dots.children].forEach((b, j) => { if (j === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }); };
      const play = v => { on = v; h.classList.toggle('paused', !v); h.querySelector('[data-hs="0"]').setAttribute('aria-label', v ? 'Pause' : 'Play'); };
      go(0); play(on); h.querySelector('.hs-nav').hidden = false;
      h.querySelector('.hs-nav').addEventListener('click', ev => { const q = ev.target.closest('[data-hsgo]'); if (q) { const n = Number(q.dataset.hsgo); play(false); go(n, n < i ? -1 : 1); return; } const b = ev.target.closest('[data-hs]'); if (!b) return; const s = Number(b.dataset.hs); if (s) { play(false); go(i + s, s); } else play(!on); });
      h.addEventListener('pointerenter', ev => { if (ev.pointerType === 'mouse') over = true; }); h.addEventListener('pointerleave', () => { over = false; });
      let x0 = null; tr.addEventListener('touchstart', ev => { x0 = ev.touches[0].clientX; }, { passive: true }); tr.addEventListener('touchend', ev => { const dx = ev.changedTouches[0].clientX - x0; if (x0 !== null && Math.abs(dx) > 40) { const s = dx < 0 ? 1 : -1; play(false); go(i + s, s); } x0 = null; });
      setInterval(() => { if (on && !over && !document.hidden && !h.querySelector(':focus-visible')) go(i + 1); }, 7000);
    } catch {} }

  /* Bricks: List, Tiles or Pictures, remembered in this browser */
  { const v = $('bView'), main = document.querySelector('main');
    if (v) {
      const set = x => { main.dataset.bv = x; v.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.bv === x))); };
      const old = lsGet('bc-bricks-view'); set(['list', 'tile', 'pic'].includes(old) ? old : 'tile');
      v.addEventListener('click', e => { const b = e.target.closest('[data-bv]'); if (!b) return; set(b.dataset.bv); lsSet('bc-bricks-view', b.dataset.bv); track('bricks_view', { view: b.dataset.bv }); });
    } }

  /* ☰ menu */
  const m = document.querySelector('details.hmenu');
  if (m) {
    document.addEventListener('click', e => { if (m.open && !m.contains(e.target)) m.open = false; });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && m.open) { m.open = false; m.querySelector('summary').focus(); } });
    m.addEventListener('toggle', () => { if (m.open) track('menu_open'); });
    m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-hmx]')) { m.open = false; m.querySelector('summary').focus({ preventScroll: true }); } }); // m itself: the dimmed page behind the panel
    // NEW badge on links added recently (data-new="<release date>"), for 30 days until opened. Same as menuNewBadges in index.html.
    const seen = lsGet('bc-new-seen') || {};
    m.querySelectorAll('a[data-new]').forEach(a => {
      const key = 'menu:' + a.getAttribute('href'), mark = () => { const s = lsGet('bc-new-seen') || {}; if (!s[key]) { s[key] = Date.now(); lsSet('bc-new-seen', s); } };
      if (location.pathname === a.getAttribute('href')) mark();
      if (seen[key] || location.pathname === a.getAttribute('href') || !(Date.now() - Date.parse(a.dataset.new) < 30 * 864e5)) return;
      a.insertAdjacentHTML('beforeend', '<span class="mnew">NEW</span>');
      a.addEventListener('click', mark);
    });
  }

  /* What's new page: counts as seen, like opening it in the app */
  { const w = document.querySelector('[data-seen]'); if (w) lsSet('bc-seen-version', w.dataset.seen); }

  /* theme and brand pages: Year filter. Hides other years' sets, empty groups and their chips; ?year= keeps it in the address. */
  { const sel = $('yrSel');
    if (sel) {
      const chips = [...document.querySelectorAll('.jump a')].map(a => ({ a, n: a.querySelector('.muted'), id: decodeURIComponent(a.getAttribute('href').slice(1)) }));
      const apply = (from) => {
        const y = sel.value; let total = 0;
        document.querySelectorAll('.cards').forEach(g => {
          let n = 0; g.querySelectorAll('.card').forEach(c => { const on = !y || c.dataset.y === y; c.hidden = !on; if (on) n++; });
          total += n; g.hidden = !n; const h = g.previousElementSibling; if (h && h.tagName === 'H2') h.hidden = !n;
          const ch = h && chips.find(c => c.id === h.id); if (ch) { ch.a.hidden = !n; if (ch.n) ch.n.textContent = n; }
        });
        $('yrCount').textContent = y ? `${total.toLocaleString('en-AU')} set${total === 1 ? '' : 's'} from ${y}` : $('yrCount').dataset.all;
        if ($('yrRange')) $('yrRange').hidden = !!y;
        sel.classList.toggle('on', !!y); if ($('filtMore')) $('filtMore').textContent = y ? ` · ${y}` : '';
        const u = new URL(location.href); if (y) u.searchParams.set('year', y); else u.searchParams.delete('year'); history.replaceState(null, '', u);
        if (from) track('theme_year', { year: y || 'all', page: location.pathname });
      };
      const want = new URLSearchParams(location.search).get('year');
      if (want && [...sel.options].some(o => o.value === want)) sel.value = want;
      sel.addEventListener('change', () => apply(true));
      if (sel.value) apply(false);
    }
  }

  if (document.querySelector('.az')) document.documentElement.classList.add('has-az'); // /sets: jumps leave room for the A–Z bar

  /* Pictures that are missing or don't load (new sets often have none for a few days): a brick and "No picture yet" */
  const NOPIC = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><rect width="160" height="120" fill="#f3f5f9"/><g fill="#c9d2e0"><rect x="48" y="44" width="64" height="30" rx="5"/><rect x="58" y="37" width="14" height="9" rx="3"/><rect x="88" y="37" width="14" height="9" rx="3"/></g><text x="80" y="94" text-anchor="middle" font-family="Roboto,Arial,sans-serif" font-size="11" fill="#8592ab">No picture yet</text></svg>');
  const noPic = img => { if (!img || img.dataset.nopic) return; img.dataset.nopic = '1'; img.src = NOPIC; img.classList.add('nopic'); const z = img.closest('[data-zoom]'); if (z) { z.removeAttribute('data-zoom'); z.title = ''; z.style.cursor = 'default'; } };
  document.addEventListener('error', e => { if (e.target && e.target.tagName === 'IMG') noPic(e.target); }, true);
  // Pictures that failed before this script ran
  document.querySelectorAll('img').forEach(i => { if (i.complete && !i.naturalWidth && i.getAttribute('src')) noPic(i); });

  /* clicks worth counting */
  /* Share: a button beside the title on set pages and blog posts, with a short menu. Phones also get "More apps" (their own share sheet).
     Instagram has no link sharing for websites, so that choice makes a Story picture instead. */
  { const h = document.querySelector('main h1');
    if (h && /^\/(set|news|update)\//.test(location.pathname)) {
      const url = location.origin + location.pathname, title = h.textContent.trim(), q = encodeURIComponent, isSet = location.pathname.startsWith('/set/');
      const pic = (document.querySelector('meta[property="og:image"]') || {}).content || '';
      const to = [['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${q(url)}`], ['WhatsApp', `https://wa.me/?text=${q(`${title} ${url}`)}`], ['Reddit', `https://www.reddit.com/submit?url=${q(url)}&title=${q(title)}`], ['Pinterest', `https://www.pinterest.com/pin/create/button/?url=${q(url)}&media=${q(pic)}&description=${q(title)}`], ['Email', `mailto:?subject=${q(title)}&body=${q(url)}`]];
      const row = document.createElement('div'); row.className = 'sharehead'; h.before(row); row.append(h);
      row.insertAdjacentHTML('beforeend', `<div class="sharebox"><button type="button" class="btn" id="shareBtn" aria-expanded="false"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3.5M7.5 7.5 12 3l4.500 4.500M5 12v7.500A1.500 1.500 0 0 0 6.500 21h11a1.500 1.500 0 0 0 1.500-1.500V12"/></svg><span>Share</span></button><div class="sharemenu" id="shareMenu" hidden><button type="button" data-copy>Copy link</button><button type="button" data-ig>Instagram</button>${to.map(([n, u]) => `<a href="${u.replace(/&/g, '&amp;')}" data-to="${n}"${n === 'Email' ? '' : ' target="_blank" rel="noopener"'}>${n}</a>`).join('')}${navigator.share && matchMedia('(pointer: coarse)').matches ? '<button type="button" data-more>More apps…</button>' : ''}</div></div>`);
      const b = $('shareBtn'), m = $('shareMenu'), open = v => { m.hidden = !v; b.setAttribute('aria-expanded', String(v)); }, sent = method => track('share', { method, content_type: isSet ? 'set' : 'post', item_id: location.pathname });
      b.onclick = () => open(m.hidden);
      // The Story picture (1080×1920), drawn in the browser: photo, name, details and where to find it.
      const story = async () => {
        const load = src => new Promise(r => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => r(im); im.onerror = () => r(null); im.src = src; });
        // The BC logo as a white outline and letters: the circle takes the picture's blue instead of its usual grey.
        const mark = async () => { try { const t = await (await fetch('/logo.svg')).text(); return await load('data:image/svg+xml,' + q(t.replace('fill="#6b7888"', 'fill="#0a86b8"').replace('stroke-opacity=".7" stroke-width="1.3"', 'stroke-width="2.6"').replace('<svg ', '<svg width="260" height="260" '))); } catch { return null; } };
        const [im, bc] = await Promise.all([pic && !pic.includes('og-image') ? load(/^https:\/\/cdn\.shopify\.com\//.test(pic) ? pic + (pic.includes('?') ? '&' : '?') + 'story=1' : `/api/market/pic?u=${q(pic)}`) : null, mark(), document.fonts.load('700 80px Roboto').catch(() => {}), document.fonts.load('400 40px Roboto').catch(() => {})]);
        const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920; const g = cv.getContext('2d'), F = (w, px) => `${w} ${px}px Roboto, system-ui, sans-serif`;
        g.fillStyle = '#0a86b8'; g.fillRect(0, 0, 1080, 1920); g.strokeStyle = 'rgba(255,255,255,.13)'; g.lineWidth = 70; g.beginPath(); g.arc(540, 960, 690, 0, 7); g.stroke();
        const wrap = (t, w, max) => { const L = []; let l = ''; for (const x of t.split(/\s+/)) { if (l && g.measureText(`${l} ${x}`).width > w) { L.push(l); l = x; } else l = l ? `${l} ${x}` : x; } L.push(l); return L.length > max ? null : L; };
        let px = 84, L; do { g.font = F(700, px); L = wrap(title, 900, 4); px -= 6; } while (!L && px > 40); L = L || [title.slice(0, 34) + '…']; px += 6;
        const sub = isSet ? (document.querySelector('main .sub') || {}).textContent.replace(/\s*·?\s*(Retired|Retiring soon)\s*$/, '').trim() : 'On the BrickCollect blog';
        const ph = im ? 760 : 0, th = L.length * px * 1.12, all = 180 + ph + (im ? 70 : 0) + th + 190; let y = (1920 - all) / 2;
        g.textAlign = 'center'; if (bc) g.drawImage(bc, 475, y, 130, 130); y += 180;
        if (im) { g.fillStyle = '#fff'; g.beginPath(); g.roundRect(90, y, 900, ph, 44); g.fill(); const k = Math.min(820 / im.width, (ph - 80) / im.height), w = im.width * k, h2 = im.height * k; g.drawImage(im, 540 - w / 2, y + (ph - h2) / 2, w, h2); y += ph + 70; }
        g.fillStyle = '#fff'; g.font = F(700, px); g.textBaseline = 'top'; L.forEach((t, n) => g.fillText(t, 540, y + n * px * 1.12)); y += th + 24;
        g.globalAlpha = .9; g.font = F(400, 42); g.fillText(sub, 540, y); g.globalAlpha = 1;
        g.font = F(500, 46); g.fillText('brickcollect.app', 540, y + 110);
        return new Promise(r => cv.toBlob(r, 'image/png'));
      };
      const insta = async () => {
        let d = $('igDlg'); if (!d) { document.body.insertAdjacentHTML('beforeend', `<dialog id="igDlg" aria-labelledby="igH"><div class="ig-top"><h2 id="igH">Share to Instagram</h2><button type="button" class="icon-btn" data-igx aria-label="Close">✕</button></div><div class="ig-pic"><img id="igImg" alt="A Story picture of ${title.replace(/[&<>"]/g, '')}"></div><p id="igTip"></p><div class="ig-btns"><button type="button" class="btn primary" id="igShare">Share picture</button><button type="button" class="btn" id="igSave">Save picture</button><button type="button" class="btn" id="igLink">Copy link</button></div></dialog>`); d = $('igDlg'); d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-igx]')) d.close(); }); }
        d.showModal(); const blob = await story().catch(() => null); if (!blob) { $('igTip').textContent = 'Couldn’t make the picture here. Copy the link instead.'; $('igShare').hidden = $('igSave').hidden = true; return; }
        const file = new File([blob], `brickcollect-${location.pathname.split('/').pop()}.png`, { type: 'image/png' }), src = URL.createObjectURL(blob); $('igImg').src = src;
        let can = false; try { can = matchMedia('(pointer: coarse)').matches && navigator.canShare({ files: [file] }); } catch {}
        $('igShare').hidden = !can; $('igSave').classList.toggle('primary', !can);
        $('igTip').textContent = can ? 'Tap Share picture and pick Instagram. To make it tappable, add a Link sticker and paste the link.' : 'Save the picture, then post it from Instagram. Copy the link for a Link sticker.';
        $('igShare').onclick = async () => { try { await navigator.share({ files: [file] }); sent('instagram'); } catch {} };
        $('igSave').onclick = () => { const a = document.createElement('a'); a.href = src; a.download = file.name; document.body.append(a); a.click(); a.remove(); sent('instagram_save'); };
        $('igLink').onclick = async e => { const q2 = e.currentTarget; try { await navigator.clipboard.writeText(url); q2.textContent = 'Link copied'; setTimeout(() => { q2.textContent = 'Copy link'; }, 1500); } catch { prompt('Copy this link', url); } };
      };
      m.addEventListener('click', async e => { const c = e.target.closest('[data-copy]'), a = e.target.closest('a');
        if (e.target.closest('[data-ig]')) { open(false); insta(); return; }
        if (e.target.closest('[data-more]')) { open(false); try { await navigator.share({ title, text: title, url }); sent('phone'); } catch {} return; }
        if (c) { try { await navigator.clipboard.writeText(url); c.textContent = 'Link copied'; sent('copy'); } catch { prompt('Copy this link', url); } setTimeout(() => { c.textContent = 'Copy link'; open(false); }, 1300); } else if (a) { sent(a.dataset.to); open(false); } });
      document.addEventListener('click', e => { if (!e.target.closest('.sharebox')) open(false); });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && !m.hidden) { open(false); b.focus(); } });
    } }
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[data-cta]'); if (a) track('set_page_cta', { cta: a.dataset.cta, page: location.pathname }); });

  /* Filters (blog): a panel that slides out from the right, the same as My collection's */
  { const f = $('filters'), t = $('filtToggle'), b = $('filtBack');
    if (f && t && b) {
      const open = o => { if (f.classList.contains('open') === o) return; f.classList.toggle('open', o); b.classList.toggle('open', o); t.setAttribute('aria-expanded', o); (o ? f : t).focus({ preventScroll: true }); if (o) track('filters_open', { from: 'blog' }); };
      t.onclick = () => open(true); b.onclick = $('filtX').onclick = () => open(false);
      document.addEventListener('keydown', e => { if (e.key === 'Escape') open(false); });
      addEventListener('pageshow', () => open(false));
      f.addEventListener('click', e => { if (e.target.closest('.jump a, a[href*="#"]')) open(false); });
      // Bricks: type to narrow the panel's list; a heading hides when nothing under it matches.
      const find = $('filtFind');
      if (find) find.oninput = () => {
        const q = find.value.trim().toLowerCase(); let head = null, any = false;
        const done = () => { if (head) head.hidden = !any; };
        for (const x of find.parentElement.children) {
          if (x.tagName === 'H3') { done(); head = x; any = false; }
          else if (x.classList.contains('filtlink')) { x.hidden = !!q && !x.firstChild.textContent.toLowerCase().includes(q); if (!x.hidden) any = true; }
        }
        done();
      };
    } }

  /* larger picture (set picture, minifigures): click to open, close with ×, Esc or a click outside */
  document.addEventListener('click', e => {
    const z = e.target.closest && e.target.closest('[data-zoom]');
    if (z) { const d = $('zoomDlg'); if (d && d.showModal) { $('zoomImg').src = z.dataset.zoom; $('zoomImg').alt = z.dataset.cap || ''; $('zoomCap').textContent = z.dataset.cap || ''; $('zoomMeta').textContent = z.dataset.meta || ''; d.showModal(); track('set_page_zoom', { what: z.classList.contains('fig') ? 'minifigure' : 'set' }); } return; }
    const d = e.target.closest && e.target.closest('dialog');
    if (d && (e.target === d || e.target.closest('[data-close]'))) d.close();
  });

  /* LEGO.com in the visitor's own country */
  { const mp = { AU: 'en-au', GB: 'en-gb', CA: 'en-ca', NZ: 'en-nz', IE: 'en-ie' }; const c = (navigator.language || '').split('-')[1]; const l = mp[(c || '').toUpperCase()]; if (l) document.querySelectorAll('a[href*="lego.com/en-us/"]').forEach(a => { a.href = a.href.replace('/en-us/', `/${l}/`); }); }

  /* On special (deals): approved on the Admin page and kept in Firestore meta/deals (readable by anyone).
     Shown on /deals (every live deal), in the Deals box on Home, as posts in the /blog feed, and on set pages (pricebox below).
     Each deal belongs to a country (none = Australia): visitors see their own country's deals, in its currency, until the
     end of the end date there. /deals has buttons for the other countries. */
  const DEAL_CC = { AU: ['Australia', 'A$', 'Australia/Sydney', 'AUD'], US: ['United States', 'US$', 'America/Los_Angeles', 'USD'], UK: ['United Kingdom', '£', 'Europe/London', 'GBP'], CA: ['Canada', 'CA$', 'America/Vancouver', 'CAD'], EU: ['Europe', '€', 'Europe/Berlin', 'EUR'] };
  const ccOf = d => DEAL_CC[d && d.country] ? d.country : 'AU';
  const saleField = cc => cc === 'AU' || !DEAL_CC[cc] ? 'sale' : 'sale' + cc;
  // Your country: the price region picked in My collection, else the one for your currency, else 'world' (every country's deals).
  const dealRegion = () => { const p = prefs(); if (p.region && (DEAL_CC[p.region] || p.region === 'world')) return p.region; const c = (sel && sel.value) || p.currency || detect(); return Object.keys(DEAL_CC).find(k => DEAL_CC[k][3] === c) || 'world'; };
  // A plain $ for your own country's dollars, else A$, US$ or CA$.
  const dealMoney = (v, cc) => (dealRegion() === cc ? DEAL_CC[cc][1].replace(/^[A-Z]+/, '') : DEAL_CC[cc][1]) + Number(v).toLocaleString('en-AU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const dealToday = (cc = 'AU') => new Date().toLocaleDateString('en-CA', { timeZone: DEAL_CC[cc][2] });
  const dealDay = d => { const t = Date.parse((d || '') + 'T00:00:00'); return isNaN(t) ? '' : new Date(t).toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' }); };
  {
    const all = $('dealsAll'), peek = $('dealsPeek'), feed = $('dealsFeed'), host = all || peek || feed;
    if (host && host.dataset.fb) {
      const [proj, key] = host.dataset.fb.split('|');
      const val = v => { if (!v) return null; if ('stringValue' in v) return v.stringValue; if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return Number(v.doubleValue); if ('booleanValue' in v) return v.booleanValue; if ('nullValue' in v) return null; if ('arrayValue' in v) return (v.arrayValue.values || []).map(val); if ('mapValue' in v) { const o = {}; for (const [k, x] of Object.entries(v.mapValue.fields || {})) o[k] = val(x); return o; } return null; };
      const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
      const priceRow = (s, d) => { const A = v => dealMoney(v, ccOf(d)); const p = el('span', 'dprice'); p.append(el('b', '', A(s.price))); if (s.was > s.price) { p.append(el('s', '', A(s.was))); p.append(el('span', 'dtag', `${Math.round((1 - s.price / s.was) * 100)}% OFF`)); } return p; };
      const setCard = (s, d, withStore) => {
        const c = el('div', 'tcard'), pic = el('a', 'tpic'); pic.href = s.path || '#';
        const img = document.createElement('img'); img.src = s.img || ''; img.alt = ''; img.loading = 'lazy'; img.width = 96; img.height = 72; pic.append(img);
        const body = el('div', 'cb'), nm = el('a', 'cn', s.name || s.n); nm.href = s.path || '#';
        body.append(nm, el('span', 'cm', `${s.n.includes(':') ? s.n.split(':').slice(1).join(':') : s.n.replace(/-1$/, '')}${s.pieces ? ` · ${Number(s.pieces).toLocaleString('en-AU')} pcs` : ''}`), priceRow(s, d));
        if (withStore) body.append(el('span', 'dwhere', `${d.store}${d.ends ? ` · until ${dealDay(d.ends)}` : ''}`));
        c.append(pic, body); return c;
      };
      /* /blog: each published deal is a post in the feed, slotted in by the day it went live (posts carry data-date).
         Live deals link to their place on /deals; a deal past its end date stays as a record ("Ended …") until the
         daily tidy-up drops it (60 days). Taken-down deals (ended before their end date) don't show. */
      const pct = s => s.was > s.price ? Math.round((1 - s.price / s.was) * 100) : 0;
      // Matt's own words for a deal (Admin → Deals → Post text): a blank line starts a new paragraph.
      const postParas = t => String(t || '').split(/\n\s*\n/).map(x => x.replace(/\s*\n\s*/g, ' ').trim()).filter(Boolean);
      const dealPosts = (feed, live, every) => {
        const today = dealToday(), ended = every.filter(d => d.status === 'ended' && d.publishedAt && d.ends && d.ends < dealToday(ccOf(d)) && (d.sets || []).length);
        const posts = [...live, ...ended].sort((a, b) => (b.publishedAt || 0) - (a.publishedAt || 0));
        if (!posts.length) return;
        const pubDay = d => new Date(d.publishedAt || Date.parse((d.found || today) + 'T00:00:00')).toLocaleDateString('en-CA', { timeZone: 'Australia/Sydney' });
        const longDay = ymd => new Date(Date.parse(ymd + 'T00:00:00')).toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' });
        for (const d of posts) {
          const A = v => dealMoney(v, ccOf(d));
          const over = d.status === 'ended', sets = d.sets.slice().sort((a, b) => pct(b) - pct(a)), lead = sets[0], top = pct(lead), day = pubDay(d), n = sets.length;
          const href = over ? '/deals' : `/deals#deal-${d.id}`;
          const art = el('article', `post dealpost${over ? ' over' : ''}`); art.dataset.date = day;
          const pic = el('a', 'post-pic'); pic.href = lead.path || href; pic.tabIndex = -1; pic.setAttribute('aria-hidden', 'true');
          const img = document.createElement('img'); img.src = lead.img || ''; img.alt = ''; img.loading = 'lazy'; img.width = 360; img.height = 270;
          img.onerror = () => img.replaceWith(el('span', 'noimg')); pic.append(img);
          if (top) pic.append(el('span', 'dtag post-off', `${n > 1 && !over ? 'Up to ' : ''}${top}% OFF`));
          const body = el('div', 'post-body'), date = el('p', 'post-date', `${longDay(day)} · `);
          date.append(el('span', 'post-kicker', `Deals · ${d.store}`));
          const h = el('h2'), ha = el('a', '', d.title); ha.href = href; h.append(ha);
          const intro = el('p', 'post-intro'), own = postParas(d.post);
          if (own.length) { intro.append(own[0]); if (own.length > 1) intro.append(el('span', 'post-more-text', ' …')); }
          else { intro.append(`${n === 1 ? `One set ${over ? 'was' : 'is'}` : `${n} sets ${over ? 'were' : 'are'}`} on special at ${d.store}${d.ends ? ` until ${dealDay(d.ends)}` : ''}${top ? `, ${n > 1 ? 'up to ' : ''}${top}% off` : ''}. The biggest saving ${over ? 'was' : 'is'} `);
          const la = el('a', '', lead.name || lead.n); la.href = lead.path || href; intro.append(la, `: ${A(lead.price)}${lead.was > lead.price ? `, usually ${A(lead.was)}` : ''}.`); }
          if (over) intro.append(el('span', 'post-ended', ` Ended ${dealDay(d.ends)}.`));
          const tags = el('p', 'post-tags'), tg = el('a', 'tag', 'Deals'); tg.href = '/deals'; tags.append(tg, el('span', 'tag plain', d.store));
          body.append(date, h, intro, tags);
          const more = sets.slice(1, 11);
          if (more.length) { const th = el('div', 'post-thumbs'); for (const s of more) { const a = el('a'); a.href = s.path || href; a.title = `${s.name} · ${A(s.price)}${pct(s) ? ` (${pct(s)}% off)` : ''}`; const i = document.createElement('img'); i.src = s.img || ''; i.alt = s.name || ''; i.loading = 'lazy'; i.width = 64; i.height = 48; i.onerror = () => i.replaceWith(el('span', 'noimg')); a.append(i); th.append(a); } body.append(th); }
          const btn = el('a', 'btn post-more', over ? 'See today’s deals' : n === 1 ? 'View the deal' : `View all ${n} sets`); btn.href = href; btn.dataset.cta = 'blog_deal';
 body.append(btn);
          art.append(pic, body);
          const after = [...feed.querySelectorAll(':scope > article[data-date]')].find(x => !x.classList.contains('dealpost') && x.dataset.date <= day);
          feed.insertBefore(art, after || null);
        }
        // Filters panel: Deals goes right under All posts, whose number counts the deal posts too.
        const all = document.querySelector('.filtlist .filtlink');
        if (all) {
          const c = all.querySelector('b'); c.textContent = String(Number(c.textContent) + posts.length);
          if (live.length) { const t = el('a', 'filtlink'); t.href = '/deals'; t.append(el('span', '', 'Deals'), el('b', '', String(live.length))); all.after(t); }
        }
        track('deals_blog', { live: live.length, ended: ended.length });
      };
      fetch(`https://firestore.googleapis.com/v1/projects/${proj}/databases/(default)/documents/meta/deals?key=${key}&mask.fieldPaths=deals`)
        .then(r => r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)))
        .then(j => {
          const rg = dealRegion(), everyAll = Object.entries(val({ mapValue: { fields: (j.fields && j.fields.deals && j.fields.deals.mapValue.fields) || {} } }) || {}).map(([id, d]) => ({ ...d, id }));
          const liveAll = everyAll.filter(d => d.status === 'live' && (!d.ends || d.ends >= dealToday(ccOf(d))) && (!d.starts || d.starts <= dealToday(ccOf(d))) && (d.sets || []).length)
            .sort((a, b) => (b.publishedAt || 0) - (a.publishedAt || 0));
          const mine = d => rg === 'world' || ccOf(d) === rg, live = liveAll.filter(mine), every = everyAll.filter(mine);
          if (feed) try { dealPosts(feed, live, every); } catch (e) { console.warn('deal posts', e); }
          if (all) {
            const h = decodeURIComponent(location.hash.slice(1)), linked = h && liveAll.find(d => `deal-${d.id}` === h);
            const bar = document.querySelector('.filtlist');
            const paint = pick => {
            bar.textContent = ''; all.textContent = '';
            for (const k of [...Object.keys(DEAL_CC), 'world']) {
              const c = k === 'world' ? liveAll.length : liveAll.filter(d => ccOf(d) === k).length;
              const b = el('button', 'filtlink'); b.type = 'button'; b.append(el('span', '', k === 'world' ? 'All countries' : DEAL_CC[k][0]), el('b', '', String(c)));
              b.setAttribute('aria-pressed', String(k === pick)); b.onclick = () => { paint(k); $('filtBack').click(); track('deals_country', { country: k }); }; bar.append(b);
            }
            $('filtMore').textContent = ` · ${pick === 'world' ? 'All countries' : DEAL_CC[pick][0]}`;
            const show = pick === 'world' ? liveAll : liveAll.filter(d => ccOf(d) === pick);
            if (!show.length) { all.append(el('p', 'muted', `No deals${pick === 'world' ? '' : ` in ${pick === 'US' || pick === 'UK' ? 'the ' : ''}${DEAL_CC[pick][0]}`} right now. Check back soon: we look for new specials a few times a week.`)); return; }
            for (const d of show) {
              const box = el('article', 'deal'), head = el('div', 'dealhead'), t = el('div'); box.id = `deal-${d.id}`;
              t.append(el('p', 'dkick', pick === 'world' ? `${d.store} · ${DEAL_CC[ccOf(d)][0]}` : d.store), el('h2', '', d.title));
              head.append(t, el('span', 'dwhen', [d.ends ? `Until ${dealDay(d.ends)}` : '', d.found ? `checked ${dealDay(d.found)}` : ''].filter(Boolean).join(' · ')));
              const cards = el('div', 'tcards'); d.sets.forEach(s => cards.append(setCard(s, d, false)));
              { const own = postParas(d.post); if (own.length) { const w = el('div', 'dpost'); own.forEach(x => w.append(el('p', '', x))); box.append(head, w, cards); } else box.append(head, cards); }
              // No raw web addresses in the note ("Playground set: https://…"): each set card and the store button already link
              const note = (d.note || '').replace(/\s*[^.;:]*:\s*https?:\/\/\S+/g, '').replace(/\s*https?:\/\/\S+/g, '').replace(/\s+([.;,])/g, '$1').trim();
              if (note) box.append(el('p', 'dnote', note));
              if (d.url) { const row = el('div', 'row'), a = el('a', 'btn primary', `See it at ${d.store} ↗`); a.href = d.url; a.target = '_blank'; a.rel = 'noopener'; a.dataset.cta = 'deal'; row.append(a); box.append(row); }
              all.append(box);
            }
            };
            paint(linked ? (rg === 'world' ? 'world' : ccOf(linked)) : rg);
            // Deal posts on /blog link to /deals#deal-<id>; the deals arrive after the page, so jump there now.
            { const t = h && document.getElementById(h); if (t) t.scrollIntoView(); }
            track('deals_view', { deals: live.length, country: rg });
          }
          if (peek) {
            const sets = live.flatMap(d => d.sets.map(s => ({ s, d })));
            if (!sets.length) return;
            const best = sets.sort((a, b) => ((b.s.was ? 1 - b.s.price / b.s.was : 0) - (a.s.was ? 1 - a.s.price / a.s.was : 0))).slice(0, 4);
            const list = $('dealsPeekList'); best.forEach(({ s, d }) => list.append(setCard(s, d, true)));
            const more = $('dealsPeekAll'); if (more && sets.length > 4) more.firstChild.textContent = `All ${sets.length} deals`;
            peek.hidden = false;
          }
        })
        .catch(e => { console.warn('deals', e); if (all) { all.textContent = ''; all.append(el('p', 'muted', 'Couldn’t load the specials just now. Try again in a moment.')); } });
    }
  }

  /* set page: today's price, in your currency. The page was built with the price in AUD; this reads the latest
     from Firestore (just this set's entry in its price bucket) and converts it with the app's exchange rates.
     LEGO: BrickLink's average of recent sales, from sellers in the location you've picked in My collection
     (or the one that goes with your currency), falling back to worldwide, as My collection does. */
  const pb = $('priceBox');
  if (pb && pb.dataset.fb) {
    const [proj, key] = pb.dataset.fb.split('|'), n = pb.dataset.n;
    const base = `https://firestore.googleapis.com/v1/projects/${proj}/databases/(default)/documents`;
    const plain = v => { if (!v) return null; if ('stringValue' in v) return v.stringValue; if ('integerValue' in v) return Number(v.integerValue); if ('doubleValue' in v) return Number(v.doubleValue); if ('booleanValue' in v) return v.booleanValue; if ('timestampValue' in v) return v.timestampValue; if ('mapValue' in v) { const o = {}; for (const [k, x] of Object.entries(v.mapValue.fields || {})) o[k] = plain(x); return o; } return null; };
    const get = async (path, fields) => { const r = await fetch(`${base}/${path}?key=${key}${fields.map(f => `&mask.fieldPaths=${encodeURIComponent(f)}`).join('')}`); if (!r.ok) throw new Error('HTTP ' + r.status); return plain({ mapValue: await r.json() }) || {}; };
    const bucketOf = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return 'b' + (h % 16); };
    const LOCS = { AU: 'Australia', US: 'the United States', CA: 'Canada', EU: 'Europe (EU)', UK: 'the United Kingdom' };
    const LOC_FOR_CUR = { AUD: 'AU', USD: 'US', CAD: 'CA', EUR: 'EU', GBP: 'UK' };
    let item = null, figItems = null, setRead = false, readKeys = new Set(), rates = null, ratesP = null;
    const figCards = [...document.querySelectorAll('#figVals .fig[data-n]')];
    const curNow = () => (sel && sel.value) || prefs().currency || detect();
    const loadRates = () => ratesP || (ratesP = get('meta/rates', ['rates', 'date']).then(r => { rates = r; }).catch(() => {}));
    const fmtDay = d => { const t = Date.parse(d || ''); return isNaN(t) ? '' : new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }); };
    // Seller location for prices: the one picked in My collection, else the one for the currency, else worldwide.
    const regionNow = () => { const want = curNow(), r = (rates && rates.rates) || {}, c = want === 'AUD' || r[want] ? want : 'AUD'; return prefs().region && (LOCS[prefs().region] || prefs().region === 'world') ? prefs().region : (LOC_FOR_CUR[c] || 'world'); };
    const paintPrice = () => {
      if (!item) return;
      const want = curNow(), r = (rates && rates.rates) || {}, c = want === 'AUD' || r[want] ? want : 'AUD', k = c === 'AUD' ? 1 : r[c];
      let f; try { f = new Intl.NumberFormat(undefined, { style: 'currency', currency: c, currencyDisplay: 'narrowSymbol' }); } catch { f = new Intl.NumberFormat(undefined, { style: 'currency', currency: c }); }
      // RRP: LEGO.com Australia (rrpSource 'LEGO') or the brand's own store. Older entries kept the store price in
      // `new` with priceSource = the brand: read as RRP (same rule as My collection).
      const legacy = item.rrp == null && !!item.priceSource && item.priceSource !== 'BrickLink';
      const rr = item.rrp != null ? { v: item.rrp, src: item.rrpSource || 'LEGO', at: item.rrpAt, manual: !!item.manualRrp }
        : legacy && item.new != null ? { v: item.new, src: item.priceSource, at: item.pricedAt, manual: !!item.manualPrice } : null;
      const store = pb.dataset.brand !== 'LEGO', bl = !legacy && !item.manualPrice;
      const rg = regionNow();
      const lp = bl && rg !== 'world' ? (item.loc || {})[rg] : null, local = !!(lp && (lp.used != null || lp.new != null));
      const raw = fld => fld === 'rrp' ? (rr ? rr.v : null) : legacy ? null : local && lp[fld] != null ? lp[fld] : item[fld];
      // A used set is never shown as worth more than a new one costs today (prices typed in by hand are left alone).
      const val = fld => { const v = raw(fld), nw = fld === 'used' && bl ? raw('new') : null; return v != null && nw != null ? Math.min(v, nw) : v; };
      // Minifigures: each one from sellers in your location when it has a local price, otherwise worldwide.
      if (figItems && figCards.length) {
        const tot = { new: 0, used: 0 }; let priced = 0;
        figCards.forEach(card => {
          const it = figItems[card.dataset.n] || {}, fl = rg !== 'world' && !it.manualPrice ? (it.loc || {})[rg] : null;
          const fLocal = !!(fl && (fl.used != null || fl.new != null)), fv = fld => fLocal && fl[fld] != null ? fl[fld] : it[fld];
          let has = false; const q = Number(card.dataset.q) || 1; // copies of this minifigure in the set
          card.querySelectorAll('.fv [data-f]').forEach(el => { const v = fv(el.dataset.f); if (v != null) { has = true; tot[el.dataset.f] += v * q; } el.textContent = v != null ? f.format(v * k) : '—'; });
          const box = card.querySelector('.fv'); if (box) box.toggleAttribute('data-none', !has);
          if (has) priced += q;
        });
        const all = figCards.reduce((t, c) => t + (Number(c.dataset.q) || 1), 0);
        const line = $('figTotalLine');
        if (line) {
          line.textContent = '';
          if (!priced) line.textContent = 'No minifigure prices yet.';
          else {
            const b = v => { const e = document.createElement('b'); e.textContent = f.format(v * k); return e; };
            line.append('Total value: ', b(tot.new), ' new · ', b(tot.used), ' used');
            if (priced < all) { const m = document.createElement('span'); m.className = 'muted'; m.textContent = ` (${priced} of ${all} minifigures priced)`; line.append(' ', m); }
          }
        }
        if ($('figNoteMore')) $('figNoteMore').hidden = priced >= all;
        if ($('figNoteWhere')) $('figNoteWhere').textContent = `Minifigure values: average of the last 6 months’ sales on BrickLink, from sellers ${rg !== 'world' ? `in ${LOCS[rg]} where there are any, otherwise worldwide` : 'worldwide'}.`;
      }
      if (!setRead) return; // this set's bucket couldn't be read: keep the price the page was built with
      let any = false;
      pb.querySelectorAll('[data-f]').forEach(el => { const v = val(el.dataset.f); if (v != null && el.dataset.f !== 'rrp') any = true; el.textContent = v != null ? f.format(v * k) : '—'; });
      const at = fmtDay(local && lp.at ? lp.at : item.pricedAt), when = at ? ` · ${at}` : '';
      if (!store) $('priceNote').textContent = !any ? 'No price yet.' : item.manualPrice ? `Value set by BrickCollect${when}` : `New: cheapest copy listed now · Used: average of the last 6 months’ sales, never more than New · by sellers ${local ? 'in ' + LOCS[rg] : 'worldwide'} on BrickLink${local ? ' (worldwide where few have sold)' : ''}${when}`;
      const rn = $('rrpNote');
      if (rn) {
        const rat = rr ? fmtDay(rr.at) : '', rwhen = rat ? ` · ${rat}` : '';
        rn.textContent = !rr ? '' : rr.manual ? `RRP set by BrickCollect${rwhen}` : `RRP: price on ${rr.src === 'LEGO' ? 'LEGO.com Australia' : `the ${rr.src} store`}${rwhen}`;
        rn.hidden = !rr;
      }
      if ($('usedNote')) { const u = item.used, c = item.usedN;
        $('usedNote').textContent = legacy || u == null ? `Used price shows after 3 sales by collectors. ${c ? `${c} so far.` : 'None yet: be the first to add one.'}` : item.manualPrice ? 'Used: set by BrickCollect' : `Used: middle price of ${c || 3} sales by collectors in the last 12 months`; }
      // On special (a deal published on the Admin page): where, for how much and until when,
      // from a store in your region, in its own currency (Worldwide: Australian stores).
      const sl = $('saleLine'), scc = DEAL_CC[rg] ? rg : 'AU', sale = item[saleField(scc)];
      if (sl) {
        const ok = sale && sale.p > 0 && (!sale.ends || sale.ends >= dealToday(scc));
        sl.hidden = !ok; sl.textContent = '';
        if (ok) {
          const A = v => dealMoney(v, scc);
          const off = sale.was > sale.p ? Math.round((1 - sale.p / sale.was) * 100) : 0;
          // The deal box: % off, price and store, end date, and a button to the store.
          const mk = (t, cl, x) => { const e = document.createElement(t); if (cl) e.className = cl; e.textContent = x; return e; };
          const info = mk('span', 'sinfo', ''), top = mk('span', 'sprice', '');
          top.append(mk('b', '', A(sale.p))); if (off) top.append(mk('s', '', A(sale.was)), mk('span', 'dtag', `${off}% OFF`));
          info.append(mk('span', 'skick', `On special at ${sale.store}`), top);
          if (sale.ends) info.append(mk('span', 'send', `Until ${dealDay(sale.ends)}`));
          const a = mk('a', 'btn primary', sale.url ? 'See the deal ↗' : 'All deals'); a.href = sale.url || '/deals'; a.dataset.cta = 'deal';
          if (sale.url) { a.target = '_blank'; a.rel = 'sponsored noopener'; }
          sl.append(info, a);
        }
      }
      $('priceCur').textContent = c !== 'AUD' && rates && rates.date ? `${c}, converted from AUD at ${fmtDay(rates.date)} rates` : '';
    };
    const loadPrices = async () => {
      {
        // One read per price bucket: this set plus its minifigures (each only its own entry).
        const keys = [n, ...figCards.map(c => c.dataset.n)], byB = new Map();
        for (const x of keys) { const bk = bucketOf(x); if (!byB.has(bk)) byB.set(bk, []); byB.get(bk).push(x); }
        const field = x => 'items.`' + x.replace(/[`\\]/g, '\\$&') + '`';
        const [docs] = await Promise.all([Promise.all([...byB].map(([bk, xs]) => get(`iteminfo/${bk}`, xs.map(field)).catch(e => { console.warn('price', bk, e); return null; }))), curNow() !== 'AUD' ? loadRates() : null]);
        const all = {}; let ok = false;
        [...byB].forEach(([bk, xs], i) => { const d = docs[i]; if (!d) return; ok = true; Object.assign(all, d.items || {}); xs.forEach(x => readKeys.add(x)); });
        setRead = readKeys.has(n);
        if (!ok) throw new Error('no price buckets read');
        item = all[n] || {};
        // Minifigures only when every bucket came back, so the total never mixes old and new prices.
        figItems = figCards.every(c => readKeys.has(c.dataset.n)) ? all : null;
        paintPrice();
      }
    };
    loadPrices().catch(e => console.warn('price', e));

    /* Other brands: "Bought or sold one used?" Members' sales make the Used price (functions/jobs/used-prices.mjs). */
    if ($('usedAdd')) $('usedAdd').addEventListener('click', ev => {
      if (!acct) { openSignIn(ev); return; }
      let d = $('usedDlg');
      if (!d) {
        d = document.createElement('dialog'); d.className = 'dlg authdlg useddlg'; d.id = 'usedDlg'; d.setAttribute('aria-labelledby', 'usedTitle');
        const now = new Date(), months = Array.from({ length: 12 }, (_, i) => { const m = new Date(now.getFullYear(), now.getMonth() - i, 1); return `<option value="${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, '0')}">${m.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</option>`; }).join('');
        d.innerHTML = `<div class="dhead"><h2 id="usedTitle">Bought or sold one used?</h2><button type="button" class="icon-btn" data-close aria-label="Close" title="Close"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
<form class="authbody" id="usedForm"><p>Your price helps every collector know what this set is worth used. Leave out postage. Your name is never shown.</p>
<div class="ukind"><label><input type="radio" name="uk" value="bought" checked> I bought one</label><label><input type="radio" name="uk" value="sold"> I sold one</label></div>
<div class="utwo"><div><label for="usedP">Price <span id="usedCur"></span></label><input class="inp" id="usedP" type="number" min="0.01" step="0.01" inputmode="decimal" required></div><div><label for="usedM">When</label><select class="inp" id="usedM">${months}</select></div></div>
<label class="uok"><input type="checkbox" id="usedOk" checked><span>${pb.dataset.brand === 'LumiBricks' ? 'Complete, with the lights working' : 'Complete'}</span></label>
<button class="btn primary" type="submit" id="usedSend">Add this sale</button><p class="fine" id="usedMsg" role="status" hidden></p></form>`;
        document.body.appendChild(d);
        d.querySelector('[data-close]').onclick = () => d.close();
        $('usedForm').onsubmit = async e => {
          e.preventDefault(); const b = $('usedSend'), m = $('usedMsg'), say = (t, bad) => { m.hidden = false; m.classList.toggle('err', !!bad); m.textContent = t; };
          b.disabled = true; b.textContent = 'Adding…'; m.hidden = true;
          try {
            const BC = await loadFB(); await BC.ready; const token = await BC.user.token(); if (!token) throw new Error('Sign in again to add a sale.');
            const r = await fetch('/api/market/used', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ n, kind: d.querySelector('[name=uk]:checked').value, p: Number($('usedP').value), cur: d.dataset.cur, m: $('usedM').value, ok: $('usedOk').checked }) });
            const o = await r.json().catch(() => ({})); if (!r.ok) throw new Error(o.message || 'That didn’t work. Please try again.');
            say(o.check ? 'Thank you! We’ll check this one before it counts.' : !o.counted ? 'Thank you! Incomplete sets are saved, but don’t count towards the price.' : o.used != null ? `Thank you! It’s in the Used price, now from ${o.usedN} sales.` : `Thank you! That’s ${o.usedN} of the 3 sales needed to show a price.`);
            track('used_sale_added', { brand: pb.dataset.brand }); $('usedP').value = '';
            loadPrices().catch(() => {});
          } catch (err) { say((err && err.message) || 'That didn’t work. Please try again.', true); }
          b.disabled = false; b.textContent = 'Add this sale';
        };
      }
      // Your currency, or AUD when there's no rate to convert it with.
      loadRates().then(() => { const c = curNow(); d.dataset.cur = c === 'AUD' || (rates && rates.rates && rates.rates[c]) ? c : 'AUD'; $('usedCur').textContent = `(${d.dataset.cur})`; $('usedMsg').hidden = true; if (!d.open) d.showModal(); });
      track('used_sale_open', { brand: pb.dataset.brand });
    });

    /* Sync prices (admins, LEGO sets): look up this set and its minifigures on BrickLink again now, even if checked today,
       for your price location, then show the new prices. The function checks the account can sync. */
    if (lsGet('bc-admin') && pb.dataset.brand === 'LEGO') {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'btn syncbtn'; btn.id = 'syncSet'; btn.textContent = 'Sync prices';
      btn.title = 'Admin: fetch the latest BrickLink prices for this set and its minifigures';
      pb.querySelector('.phead').appendChild(btn);
      const msg = document.createElement('p'); msg.className = 'fine syncmsg'; msg.id = 'syncMsg'; msg.hidden = true; pb.appendChild(msg);
      const say = (t, bad) => { msg.hidden = false; msg.textContent = t; msg.classList.toggle('err', !!bad); };
      btn.addEventListener('click', async () => {
        if (btn.disabled) return;
        btn.disabled = true; btn.classList.add('syncing'); btn.innerHTML = '<img src="/loader.svg?4" width="20" height="20" alt="">Syncing…'; msg.hidden = true;
        try {
          const BC = await loadFB(); await BC.ready;
          if (!BC.user || !(await BC.user.email())) { say('Sign in with your admin account to sync prices.', true); return; }
          const rg = regionNow(), loc = rg === 'world' ? undefined : rg;
          const figs = figCards.map(c => ({ n: c.dataset.n, bl: c.dataset.bl, name: c.dataset.cap }));
          const noBl = figs.filter(x => !x.bl), withBl = figs.filter(x => x.bl);
          const calls = [BC.syncPrices({ type: 'SET', items: [{ n, bl: pb.dataset.bl || n }], loc, force: true })];
          for (let i = 0; i < withBl.length; i += 20) calls.push(BC.syncPrices({ type: 'MINIFIG', items: withBl.slice(i, i + 20).map(x => ({ n: x.n, bl: x.bl })), loc, force: true }));
          const outs = await Promise.all(calls);
          const res = outs.flatMap(o => o.results || []), ok = x => x.used != null || x.new != null;
          const setRes = res.find(x => x.n === n), figOk = res.filter(x => x.n !== n && ok(x)).length;
          const missed = res.filter(x => x.n !== n && !ok(x)).map(x => (figs.find(f => f.n === x.n) || {}).name || x.n);
          await loadPrices();
          const parts = [`Updated: set${setRes && ok(setRes) ? '' : ' (no BrickLink sales)'}`];
          if (figs.length) parts.push(`${figOk} of ${figs.length} minifigures`);
          let t = parts.join(' + ') + '.';
          if (missed.length) t += ` No sales found for: ${missed.join('; ')}.`;
          if (noBl.length) t += ` No BrickLink number yet: ${noBl.map(x => x.name).join('; ')}.`;
          say(t);
          track('set_page_sync', { set: n, figs: figOk });
        } catch (e) { say((e && e.message) || 'Sync didn’t work. Please try again.', true); }
        finally { btn.disabled = false; btn.classList.remove('syncing'); btn.textContent = 'Sync prices'; }
      });
    }
    if (sel) sel.addEventListener('change', () => { (sel.value !== 'AUD' ? loadRates() : Promise.resolve()).then(paintPrice); });
  }

  /* Predictive search: suggests themes, brands and sets as you type (index built with the pages: /search.json).
     Picking one opens its page; Enter with nothing picked searches in My collection as before. */
  { const inp = document.querySelector('form.search input[name="q"]');
    if (inp) {
      const form = inp.form, ul = document.createElement('ul'); ul.className = 'sugg'; ul.id = 'qSugg'; ul.setAttribute('role', 'listbox'); ul.hidden = true; form.appendChild(ul);
      inp.setAttribute('role', 'combobox'); inp.setAttribute('aria-autocomplete', 'list'); inp.setAttribute('aria-expanded', 'false'); inp.setAttribute('aria-controls', 'qSugg');
      const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
      const hi = (t, q) => { const i = t.toLowerCase().indexOf(q); return i < 0 ? esc(t) : esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + q.length)) + '</mark>' + esc(t.slice(i + q.length)); };
      let idx = null, loading = null, items = [], sel = -1, timer;
      // Every word can match a different thing: brand, theme, name or number ("lumibricks station"). Same rule as the app's hasWords.
      const words = t => ' ' + String(t).toLowerCase().replace(/['’]/g, '').replace(/[^\p{L}\p{N}-]+/gu, ' ').trim();
      const brandWords = b => `${b} ${String(b).replace(/([a-z])([A-Z])/g, '$1 $2')}${b === 'LumiBricks' ? ' FunWhole' : ''}`;
      const wordsOf = q => { const w = words(q).trim().split(' ').filter(Boolean); return w.length && w.some(x => x !== 'lego') ? w : null; };
      const load = () => loading || (loading = fetch('/search.json?5').then(r => r.json()).then(d => { idx = { g: d.g, u: d.u || [], s: d.s.map(r => ({ num: r[0], name: r[1], year: r[2], pieces: r[3], path: '/set/' + r[4], img: r[5] || '', lego: r[6] < d.l, th: d.t[r[6]] || 'Other', low: (r[0] + ' ' + r[1]).toLowerCase(), nl: String(r[1]).toLowerCase(), numl: String(r[0]).toLowerCase(), hay: words(`${r[0]} ${r[1]} ${r[6] < d.l ? 'LEGO ' + d.t[r[6]] : brandWords(d.t[r[6]] || '')} ${typeof r[7] === 'number' ? (d.u[r[7]] || [''])[0] : r[7] || ''}`) })) }; }).catch(() => { loading = null; }));
      const pic = x => x.img || (x.lego ? `https://cdn.rebrickable.com/media/sets/${encodeURIComponent(x.path.slice(5))}.jpg` : '');
      const close = () => { ul.hidden = true; items = []; sel = -1; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); };
      const score = (x, q, ws) => x.numl === q ? 0 : x.numl.startsWith(q) ? 1 : (x.nl.startsWith(q) || x.nl.includes(' ' + q)) ? 2 : x.low.includes(q) ? 3 : ws && ws.every(w => x.hay.includes(' ' + w)) ? 3.5 : null;
      const open = () => {
        const q = inp.value.trim().toLowerCase();
        if (q.length < 2 || /^[\w-]+([\s,;]+[\w-]+)+$/.test(q) && q.split(/[\s,;]+/).every(t => /^\d{3,7}(-\d+)?$/.test(t))) { close(); return; }
        if (!idx) { load().then(() => { if (document.activeElement === inp) open(); }); return; }
        const g = idx.g.filter(([t]) => t.toLowerCase().includes(q)).sort((a, b) => (a[0].toLowerCase().startsWith(q) ? 0 : 1) - (b[0].toLowerCase().startsWith(q) ? 0 : 1) || b[2] - a[2]).slice(0, 2);
        const su = idx.u.filter(([t]) => t.toLowerCase().includes(q) && !g.some(x => x[0] === t)).sort((a, b) => (a[0].toLowerCase().startsWith(q) ? 0 : 1) - (b[0].toLowerCase().startsWith(q) ? 0 : 1) || b[1] - a[1]).slice(0, 3);
        const r = [], ws = wordsOf(q); for (const x of idx.s) { const sc = score(x, q, ws); if (sc != null) r.push([sc, x]); }
        // Results sit under headings: an exact set number first, then by theme (best match, then most results), newest first.
        const by = new Map(); for (const m of r) { const k = m[0] === 0 && /\d/.test(q) ? 'Best match' : m[1].th, e = by.get(k) || { k, s: 9, l: [] }; e.s = Math.min(e.s, m[0]); e.l.push(m); by.set(k, e); }
        const gs = [...by.values()].sort((a, b) => /^(Gear|Books)$/.test(a.k) - /^(Gear|Books)$/.test(b.k) || (b.k === 'Best match') - (a.k === 'Best match') || b.l.length - a.l.length || a.k.localeCompare(b.k)), top = gs.slice(0, 4), per = top.length > 2 ? 2 : top.length === 2 ? 3 : 6;
        items = []; sel = -1; if (!g.length && !su.length && !r.length) { close(); return; }
        const row = (it, html) => `<li role="option" id="sg${items.push(it) - 1}" data-sg="${items.length - 1}" aria-selected="false">${html}</li>`, head = (t, c) => `<li class="sg-h" role="presentation">${esc(t)}${c ? `<b>${c.toLocaleString()}</b>` : ''}</li>`;
        ul.innerHTML = (g.length ? head('Themes and brands') + g.map(([t, path, c]) => row({ g: true, path }, `<span class="sg-t">${hi(t, q)}</span><span class="sg-m">${c.toLocaleString()} sets</span>`)).join('') : '')
          + (su.length ? head('Subthemes') + su.map(([t, c]) => row({ u: true, path: `/search?q=${encodeURIComponent(t)}` }, `<span class="sg-t">${hi(t, q)}</span><span class="sg-m">${c.toLocaleString()} set${c === 1 ? '' : 's'}</span>`)).join('') : '')
          + top.map((e, gi) => head(e.k, e.k === 'Best match' ? 0 : e.l.length) + e.l.sort((a, b) => a[0] - b[0] || b[1].year - a[1].year || b[1].pieces - a[1].pieces).slice(0, per === 2 && !gi ? 4 : per).map(([, it]) => row(it, `${pic(it) ? `<img src="${esc(pic(it))}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : '<span class="sg-ic">SET</span>'}<span class="sg-t">${hi(it.name, q)}</span><span class="sg-m">${esc(it.num)}${it.year ? ' · ' + it.year : ''}</span>`)).join('')).join('')
          + row({ all: true, path: `/search?q=${encodeURIComponent(inp.value.trim())}` }, `<span class="sg-t">See all results for “${esc(inp.value.trim())}”</span>`).replace('<li ', '<li class="sg-all" ');
        ul.hidden = false; inp.setAttribute('aria-expanded', 'true'); };
      const move = d => { if (ul.hidden) return; const n = items.length + 1; sel = (sel + 1 + d + n) % n - 1;
        const lis = [...ul.querySelectorAll('[data-sg]')]; lis.forEach((li, i) => li.setAttribute('aria-selected', String(i === sel)));
        if (sel >= 0) { inp.setAttribute('aria-activedescendant', 'sg' + sel); lis[sel].scrollIntoView({ block: 'nearest' }); } else inp.removeAttribute('aria-activedescendant'); };
      const pick = i => { const it = items[i]; if (!it) return; track('search_suggest', { pick: it.all ? 'all' : it.g ? 'theme' : it.u ? 'subtheme' : 'set', from: 'page' }); location.href = it.path; };
      inp.addEventListener('focus', () => { load(); if (inp.value.trim().length >= 2) open(); });
      inp.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(open, 90); });
      inp.addEventListener('blur', () => setTimeout(close, 120));
      inp.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (ul.hidden) open(); else move(e.key === 'ArrowDown' ? 1 : -1); e.preventDefault(); }
        else if (e.key === 'Escape' && !ul.hidden) { close(); e.preventDefault(); }
        else if (e.key === 'Enter' && !e.isComposing && !ul.hidden && sel >= 0) { e.preventDefault(); pick(sel); } });
      ul.addEventListener('mousedown', e => e.preventDefault());
      ul.addEventListener('click', e => { const li = e.target.closest('[data-sg]'); if (li) pick(Number(li.dataset.sg)); });
    } }


  /* set page: tick or star each minifigure here, without leaving the page. Signed in, only that minifigure's entry in
     your collection is written (in a transaction, so nothing else changes); otherwise it's kept in this browser, up to
     the free items, the same as My collection. Minifigures of a set you own already count as yours. */
  // Copies you own as { new, used, 'used-inc' }, read the same way as My collection. The Used box covers incomplete copies too.
  const CS = ['new', 'used', 'used-inc'];
  const copies = v => {
    const o = { new: 0, used: 0, 'used-inc': 0 }; if (!v.owned) return o;
    if (v.qty && typeof v.qty === 'object') { for (const c of CS) o[c] = Math.max(0, Number(v.qty[c]) || 0); if (o.new + o.used + o['used-inc']) return o; }
    o[CS.includes(v.cond) ? v.cond : 'used'] = 1; return o;
  };
  const under = (o, c) => c === 'new' ? Number(o.new) || 0 : (Number(o.used) || 0) + (Number(o['used-inc']) || 0);
  // Set how many copies you own under one box (New or Used); the other box is left alone.
  const setCopies = (c, k) => me => {
    const q = copies(me); q[c] = k; if (c === 'used' && !k) q['used-inc'] = 0;
    const total = q.new + q.used + q['used-inc'];
    if (!total) { for (const f of ['owned', 'cond', 'qty', 'sale', 'saleInfo']) delete me[f]; return me; }
    me.owned = true; delete me.wanted; me.cond = CS.find(x => q[x]); delete me.qty;
    if (total > 1) me.qty = Object.fromEntries(CS.filter(x => q[x]).map(x => [x, q[x]]));
    return me;
  };
  const figBar = $('figBar');
  const setBox = $('setBox');
  if (figBar || setBox) {
    const setN = (setBox || figBar).dataset.set, owns = [...document.querySelectorAll('[data-figown]')], msg = $('figMsg'), FREE_FIGS = 10;
    let items = null, ref = null, api = null, busy = false;
    const e0 = n => (items && items[n]) || {}, withSet = () => !!e0(setN).owned;
    const figNs = [...new Set(owns.map(b => b.dataset.figown))];
    // Got this set? New and Used boxes and the star, saved the same way.
    const setOwns = [...document.querySelectorAll('[data-setown]')], setWant = $('setWant');
    const paintSet = err => {
      if (!setBox) return; const v = e0(setN), q = copies(v), off = busy || !items;
      setOwns.forEach(b => { const k = under(q, b.dataset.c); b.checked = k > 0; b.disabled = off; b.closest('.tick').classList.toggle('on', k > 0); b.nextElementSibling.textContent = (b.dataset.c === 'new' ? 'New' : 'Used') + (k > 1 ? ` ×${k}` : ''); });
      setWant.hidden = !!v.owned; setWant.disabled = off; setWant.setAttribute('aria-pressed', String(!!v.wanted)); setWant.textContent = v.wanted ? '★ Wanted' : '☆ I want it';
      const m = $('setMsg'); if (!items || busy) return;
      if (v.owned || v.wanted) { m.textContent = v.owned ? 'In your collection. ' : 'On your Wanted list. '; const a = document.createElement('a'); a.href = v.owned ? '/collection' : '/wanted'; a.textContent = v.owned ? 'Open My collection' : 'Open Wanted'; m.append(a); }
      else m.textContent = 'Tick New or Used to add it to your collection. It’s free.';
    };
    const paintFigs = () => {
      const w = withSet(); let have = 0;
      owns.forEach(b => {
        const v = e0(b.dataset.figown), k = under(copies(v), b.dataset.c);
        b.checked = k > 0; b.disabled = busy || !items; b.closest('.tick').hidden = w && !v.owned; b.closest('.tick').classList.toggle('on', k > 0);
        b.nextElementSibling.textContent = (b.dataset.c === 'new' ? 'New' : 'Used') + (k > 1 ? ` ×${k}` : '');
      });
      document.querySelectorAll('.figstar').forEach(s => {
        const v = e0(s.dataset.figwant), on = !!v.owned || w, c = s.closest('.figc'); if (on) have++;
        c.classList.toggle('on', on); c.querySelector('.figset').hidden = !w || !!v.owned;
        s.hidden = on; s.disabled = busy || !items; s.setAttribute('aria-pressed', String(!!v.wanted)); s.title = v.wanted ? 'Remove from your Wanted list' : 'Add to your Wanted list';
      });
      paintSet(); if (!figBar) return have;
      $('figAlls').hidden = w || have === figNs.length; document.querySelectorAll('[data-figall]').forEach(b => { b.disabled = busy || !items; });
      return have;
    };
    const figCard = n => (owns.find(b => b.dataset.figown === n).closest('.figc').querySelector('.fig') || {}).dataset;
    const say = t => { if (msg) msg.textContent = t; };
    const status = () => { const have = paintFigs(); say(withSet() ? 'You own this set, so its minifigures are in your collection.' : have ? `You own ${have} of these ${figNs.length}.` : 'Got some of these? Tick New or Used.'); };
    const load = async () => {
      if (!acct) { items = lsGet('bc-collection') || {}; status(); return; }
      paintFigs();
      api = await loadFB(); const uid = await api.user.id();
      if (!uid) { say('Sign in again to add minifigures.'); if (setBox) $('setMsg').textContent = 'Sign in again to add this set.'; return; }
      ref = api.fs.doc(`data/users/${uid}/collection`);
      const d = await ref.get(); items = (d.exists && d.data().items) || {}; status();
    };
    // change: { fig number: entry => new entry }. Returns false when nothing was saved.
    const save = async change => {
      const apply = src => Object.fromEntries(Object.entries(change).map(([n, f]) => [n, f({ ...(src[n] || {}) })]));
      if (!acct) {
        const now = lsGet('bc-collection') || {}, next = { ...now, ...apply(now) };
        for (const n of Object.keys(change)) if (!Object.keys(next[n]).length) delete next[n];
        const cnt = o => Object.values(o).filter(v => v && (v.owned || v.wanted)).length;
        if (cnt(next) > FREE_FIGS && cnt(next) > cnt(now)) { const d = authDialog(); d.dataset.next = ''; d.showModal(); loadFB().catch(() => {}); track('signup_gate', { from: 'set_page_minifigures' }); return false; }
        lsSet('bc-collection', next); items = next; return true;
      }
      const FP = window.firebase.firestore.FieldPath;
      items = await api.fs.runTransaction(async tx => {
        const d = await tx.get(ref), cur = (d.exists && d.data().items) || {}, up = apply(cur);
        if (d.exists) tx.update(ref, ...Object.entries(up).flatMap(([n, v]) => [new FP('items', n), v]), 'updatedAt', Date.now());
        else tx.set(ref, { items: up, updatedAt: Date.now() });
        return { ...cur, ...up };
      });
      return true;
    };
    const run = async (change, ev, type = 'minifigure') => {
      if (busy || !items) return;
      busy = true; paintFigs(); let ok = false, err = false;
      try { ok = await save(change); } catch (e) { err = true; console.warn('minifigures', e); }
      busy = false; status();
      if (err) { say('Couldn’t save that change. Try again.'); if (type === 'set') $('setMsg').textContent = 'Couldn’t save that change. Try again.'; } else if (ok) track(ev, { item_type: type, from: 'set_page' });
    };
    setOwns.forEach(b => b.addEventListener('change', () => {
      const c = b.dataset.c, v = e0(setN), k = under(copies(v), c);
      if (b.checked) { run({ [setN]: setCopies(c, 1) }, 'set_ticked', 'set'); return; }
      if (v.sale && under(v.sale, c)) { status(); $('setMsg').textContent = 'That one is for sale on your stall. Take it off in Manage stall first, in My collection.'; return; }
      if (k > 1 && !confirm(`Remove all ${k} ${c} copies from your collection?`)) { status(); return; }
      run({ [setN]: setCopies(c, 0) }, 'set_unticked', 'set');
    }));
    if (setWant) setWant.onclick = () => { const on = !e0(setN).wanted; run({ [setN]: me => { if (on && !me.owned) me.wanted = true; else delete me.wanted; return me; } }, on ? 'add_to_wanted' : 'remove_wanted', 'set'); };
    owns.forEach(b => b.addEventListener('change', () => {
      const n = b.dataset.figown, c = b.dataset.c, v = e0(n), k = under(copies(v), c);
      if (b.checked) { run({ [n]: setCopies(c, 1) }, 'set_ticked'); return; }
      if (v.sale && under(v.sale, c)) { status(); say('That one is for sale on your stall. Take it off in Manage stall first, in My collection.'); return; }
      if (k > 1 && !confirm(`Remove all ${k} ${c} copies from your collection?`)) { status(); return; }
      run({ [n]: setCopies(c, 0) }, 'set_unticked');
    }));
    document.querySelectorAll('[data-figwant]').forEach(b => b.addEventListener('click', () => { const n = b.dataset.figwant, on = !e0(n).wanted; run({ [n]: me => { if (on && !me.owned) me.wanted = true; else delete me.wanted; return me; } }, on ? 'add_to_wanted' : 'remove_wanted'); }));
    // Add all: only the ones you don't own yet, with as many copies as come in the set.
    document.querySelectorAll('[data-figall]').forEach(b => { b.onclick = () => run(Object.fromEntries(figNs.filter(n => !e0(n).owned).map(n => [n, me => me.owned ? me : setCopies(b.dataset.figall, Number((figCard(n) || {}).q) || 1)(me)])), 'minifigures_add_all'); });
    const start = () => load().catch(e => { console.warn('minifigures', e); say('Couldn’t load your collection. Reload the page to try again.'); if (setBox) $('setMsg').textContent = 'Couldn’t load your collection. Reload the page to try again.'; });
    start(); addEventListener('pageshow', e => { if (e.persisted) start(); });
  }

  /* /timeline/<name>: story order or release order */
  { const ol = $('wo'), bs = document.querySelectorAll('[data-wo]');
    if (ol) { const lis = [...ol.children]; bs.forEach(b => b.addEventListener('click', () => { const rel = b.dataset.wo === 'release'; bs.forEach(x => x.setAttribute('aria-selected', String(x === b)));
      [...lis].sort((a, c) => rel ? a.dataset.y - c.dataset.y || a.dataset.i - c.dataset.i : a.dataset.i - c.dataset.i).forEach((li, i) => { li.querySelector('.wo-n').textContent = i + 1; ol.append(li); }); track('watch_order', { order: b.dataset.wo, page: location.pathname }); })); }
    const cur = document.querySelector('.wo-tabs [aria-current]'); if (cur && cur.parentElement.scrollWidth > cur.parentElement.clientWidth) cur.parentElement.scrollLeft = cur.offsetLeft - cur.parentElement.offsetLeft - 40; }

  /* home page: tick sets here */
  const boxes = [...document.querySelectorAll('input[data-own]')];
  if (!boxes.length) return;
  const FREE = 10;
  // Signed in: the collection lives in the account, so leftover ticks saved in this browser (from before signing in) aren't shown here.
  const col = () => (acct ? null : lsGet('bc-collection')) || {};
  const owned = () => Object.entries(col()).filter(([, v]) => v && v.owned);
  const bar = $('tickBar');
  const paint = () => {
    const c = col(); boxes.forEach(b => { const me = c[b.dataset.own] || {}; b.checked = under(copies(me), b.dataset.c) > 0; b.closest('.tick').classList.toggle('on', b.checked); b.closest('.tcard')?.classList.toggle('on', !!me.owned); });
    const n = owned().length;
    if (bar) { bar.hidden = !n; $('tickN').textContent = `${n} set${n === 1 ? '' : 's'}`; }
  };
  boxes.forEach(b => b.addEventListener('change', () => {
    const n = b.dataset.own, cond = b.dataset.c, c = col(), me = { ...(c[n] || {}) }, k = under(copies(me), cond);
    // Signed in, or past the free items: add it in My collection (it saves to your account / asks you to sign up).
    if (acct || (b.checked && !me.owned && owned().length >= FREE)) { location.href = `/collection?set=${encodeURIComponent(n)}&add=own&cond=${cond}`; return; }
    if (!b.checked && k > 1 && !confirm(`Remove all ${k} ${cond} copies from your collection?`)) { paint(); return; }
    const was = !!me.owned; setCopies(cond, b.checked ? 1 : 0)(me);
    if (Object.keys(me).length) c[n] = me; else delete c[n];
    if (was !== !!me.owned) track(me.owned ? 'set_ticked' : 'set_unticked', { item_type: 'set', from: 'home' });
    lsSet('bc-collection', c); paint();
  }));
  addEventListener('storage', paint);
  addEventListener('pageshow', paint);
  paint();

})();

// Article slideshow (/news/<slug>): ‹ › buttons, dots and the caption follow the picture in view; swipe works natively.
document.querySelectorAll('[data-slides]').forEach(w => {
  const track = w.querySelector('.slides-track'), name = w.querySelector('.slides-name'), dots = w.querySelector('.slides-dots');
  const prev = w.querySelector('.prev'), next = w.querySelector('.next');
  const slides = () => [...track.querySelectorAll('.slide')];
  const cur = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
  const go = i => { const l = slides(); i = Math.max(0, Math.min(l.length - 1, i)); track.scrollTo({ left: i * track.clientWidth }); };
  const paint = () => { const l = slides(), i = Math.min(cur(), l.length - 1);
    if (!l.length) { w.remove(); return; }
    w.classList.toggle('one', l.length < 2);
    name.textContent = l[i] ? l[i].dataset.cap : '';
    if (dots.children.length !== l.length) dots.innerHTML = l.map((_, k) => `<button type="button" aria-label="Picture ${k + 1} of ${l.length}"></button>`).join('');
    [...dots.children].forEach((d, k) => d.setAttribute('aria-current', k === i ? 'true' : 'false'));
    prev.disabled = i <= 0; next.disabled = i >= l.length - 1; };
  prev.addEventListener('click', () => go(cur() - 1));
  next.addEventListener('click', () => go(cur() + 1));
  dots.addEventListener('click', e => { const b = e.target.closest('button'); if (b) go([...dots.children].indexOf(b)); });
  track.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur() - 1); } if (e.key === 'ArrowRight') { e.preventDefault(); go(cur() + 1); } });
  let t; track.addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(paint, 60); }, { passive: true });
  w.addEventListener('slideschange', paint);
  addEventListener('resize', paint);
  paint();
});
