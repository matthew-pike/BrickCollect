/* BrickCollect Market cart, shared by /market and each store page (/sale/<id>).
   One cart in this browser (localStorage bc-market-cart), one store at a time. The buyer enters a postcode for an
   Australia Post estimate (/api/market/postage), then sends the seller a request with the estimated total: by email
   sent from a form: BrickCollect emails the seller (Reply-To the buyer) and the buyer gets a copy. No payment happens here.
   Use: const cart = MarketCart({ box, items: () => [...], seller: id => ({ name, email, ig, link, text }), onChange });
        cart.add(item); cart.count(); cart.has(item); cart.paint(); */
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtIn = (v, c) => { try { return new Intl.NumberFormat(c === 'AUD' ? 'en-AU' : undefined, { style: 'currency', currency: c || 'AUD' }).format(v); } catch { return `${c} ${Number(v).toFixed(2)}`; } };
  const COND = { new: 'New', used: 'Used', 'used-inc': 'Used, incomplete' };
  const key = l => `${l.s}|${l.x}|${l.c}|${l.p}`;
  const track = (name, p = {}) => { try { if (typeof window.gtag === 'function') window.gtag('event', name, p); } catch { /* ignore */ } };
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const put = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };
  let toastT;
  const toast = msg => {
    let t = document.getElementById('mcToast');
    if (!t) { t = Object.assign(document.createElement('div'), { id: 'mcToast', className: 'mc-toast' }); document.body.append(t); }
    t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 3400);
  };

  window.MarketCart = function ({ box, items, seller, onChange = () => {} }) {
    let cart = (() => { try { const c = JSON.parse(get('bc-market-cart') || '[]'); return Array.isArray(c) ? c : []; } catch { return []; } })();
    let postcode = get('bc-market-postcode') || '', options = null, service = '', quoting = false;
    const save = () => { put('bc-market-cart', JSON.stringify(cart)); onChange(); };
    const itemOf = l => items().find(x => key(x) === key(l));
    const store = () => (cart.length ? seller(cart[0].s) || {} : {});
    const fmt = v => fmtIn(v, store().cur || 'AUD');
    // Australian stores get an Australia Post estimate; stores elsewhere confirm postage themselves.
    const isAU = () => { const s = store(); return (s.cur || 'AUD') === 'AUD' && (!s.cty || s.cty === 'AU'); };
    const TBC = [{ code: 'TBC', name: 'Postage confirmed by the seller', price: 0 }];

    // The request form: sent to the seller by email from BrickCollect (they reply straight to the buyer).
    const me = (() => { try { return JSON.parse(get('bc-market-me') || '{}') || {}; } catch { return {}; } })();
    function formHtml() {
      return `<form class="mc-form" id="mcForm" novalidate>
        <label>Your name<input class="inp" name="name" maxlength="80" autocomplete="name" value="${esc(me.name || '')}" required></label>
        <label>Your email<input class="inp" name="email" type="email" maxlength="120" autocomplete="email" value="${esc(me.email || '')}" required></label>
        <label>Postal address <span class="mc-opt-l">(optional)</span><textarea class="inp" name="address" rows="2" maxlength="300" autocomplete="street-address">${esc(me.address || '')}</textarea></label>
        <label>Message <span class="mc-opt-l">(optional)</span><textarea class="inp" name="message" rows="2" maxlength="1000" placeholder="e.g. Can I pick up instead?"></textarea></label>
        <button class="btn primary" type="submit">Send request to the seller</button>
      </form>`;
    }
    let sent = null;

    function paint() {
      if (!box) return;
      if (sent) { box.innerHTML = `<div class="mc-done"><h3>Request sent</h3><p>${esc(sent.to)} has your request and will reply to <b>${esc(sent.email)}</b> to confirm what’s available and the final postage, then send you a payment request. Nothing is paid until then.</p></div>`; return; }
      if (!cart.length) { box.innerHTML = '<p class="mc-empty">Your cart is empty. Add a set to get started.</p>'; return; }
      const sum = cart.reduce((t, l) => t + l.p * l.q, 0), opt = options?.find(o => o.code === service), ok = cart.every(itemOf), s = store();
      box.innerHTML = `${s.store || s.name ? `<p class="mc-store">From <b>${esc(s.store || s.name + '’s store')}</b></p>` : ''}` + cart.map(l => {
        const x = itemOf(l);
        return `<div class="mc-line${x ? '' : ' bad'}"><span>${esc(x ? `${x.n} ${x.nm}` : l.x)}<br><span class="mc-meta">${esc(COND[l.c] || l.c)}${x ? '' : ' · no longer available'}</span></span><span>${esc(fmt(l.p * l.q))}</span>
          <span class="mc-qty"><button type="button" data-dec="${esc(key(l))}" aria-label="One fewer">−</button>${l.q}<button type="button" data-inc="${esc(key(l))}" aria-label="One more" ${x && l.q < (x.avail || x.q || 1) ? '' : 'disabled'}>+</button><button class="mc-rm" type="button" data-rm="${esc(key(l))}">Remove</button></span></div>`;
      }).join('') + `
        ${isAU() ? `<div class="mc-sect"><label for="mcPc">Postcode for delivery (Australia only)</label>
          <input class="inp" id="mcPc" inputmode="numeric" maxlength="4" placeholder="e.g. 2000" value="${esc(postcode)}" style="width:120px"></div>` : ''}
        <div class="mc-opts">${options ? options.map(o => `<label class="mc-opt"><input type="radio" name="mcSvc" value="${esc(o.code)}" ${o.code === service ? 'checked' : ''}><span>${esc(o.name)}</span><span>${o.code === 'TBC' ? '' : esc(fmt(o.price))}</span></label>`).join('') : ''}</div>
        <div class="mc-tot"><span>Items</span><span>${esc(fmt(sum))}</span></div>
        <div class="mc-tot"><span>Postage</span><span>${opt ? (opt.code === 'TBC' ? 'To confirm' : esc(fmt(opt.price))) : '—'}</span></div>
        <div class="mc-tot big"><span>Estimated total</span><span>${opt ? esc(fmt(sum + (opt.price || 0))) + (opt.code === 'TBC' ? ' + postage' : '') : '—'}</span></div>
        <div class="mc-msg" hidden></div>
        ${opt && ok ? formHtml() : ''}
        <p class="mc-fine">This is an estimate. The seller confirms what’s available and the final postage, then sends you a payment request. Nothing is paid until then.</p>`;
      const pc = box.querySelector('#mcPc');
      if (!isAU() && !options) { options = TBC; service = 'TBC'; return paint(); }
      if (pc) pc.addEventListener('input', () => { pc.value = pc.value.replace(/\D/g, '').slice(0, 4); if (pc.value.length === 4 && pc.value !== postcode) { postcode = pc.value; put('bc-market-postcode', postcode); quote(); } });
      if (isAU() && postcode.length === 4 && !options && !quoting) quote();
      const f = box.querySelector('#mcForm');
      if (f) f.addEventListener('submit', async e => {
        e.preventDefault();
        const v = Object.fromEntries(new FormData(f)), btn = f.querySelector('button');
        if (!v.name.trim()) { say('Please add your name.'); f.name.focus(); return; }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) { say('Please add a valid email so the seller can reply.'); f.email.focus(); return; }
        put('bc-market-me', JSON.stringify({ name: v.name.trim(), email: v.email.trim(), address: v.address.trim() }));
        btn.disabled = true; btn.textContent = 'Sending…'; say('');
        try {
          const r = await fetch('/api/market/request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cart, postcode: isAU() ? postcode : '', service, buyer: v }) });
          const j = await r.json().catch(() => ({}));
          if (!r.ok) throw new Error(j.message || 'Couldn’t send your request. Try again.');
          const s = store(); sent = { to: s.store || (s.name ? `${s.name}’s store` : 'The seller'), email: v.email.trim() };
          track('market_request', { how: 'form', lines: cart.length });
          cart = []; options = null; save(); paint();
        } catch (err) { say(err.message); btn.disabled = false; btn.textContent = 'Send request to the seller'; }
      });
    }
    const say = (t, ok) => { const m = box?.querySelector('.mc-msg'); if (!m) return; m.textContent = t; m.className = ok ? 'mc-msg ok' : 'mc-msg'; m.hidden = !t; };

    async function quote() {
      quoting = true; options = null; say('Working out postage…', true);
      try {
        const r = await fetch('/api/market/postage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cart, postcode }) });
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.message || 'Couldn’t work out postage. Try again.');
        options = j.options; service = options.find(o => o.code === service) ? service : options[0].code; quoting = false; paint();
      } catch (e) { quoting = false; say(e.message); }
    }

    box?.addEventListener('click', async e => {
      const t = e.target.closest('[data-inc],[data-dec],[data-rm]'); if (!t) return;
      const k = t.dataset.inc || t.dataset.dec || t.dataset.rm, l = cart.find(y => key(y) === k); if (!l) return;
      if (t.dataset.inc) l.q++; else if (t.dataset.dec) l.q--; else l.q = 0;
      cart = cart.filter(y => y.q > 0); options = null; save(); paint();
    });
    box?.addEventListener('change', e => { if (e.target.name === 'mcSvc') { service = e.target.value; paint(); } });

    return {
      add(x) {
        if (cart.length && cart[0].s !== x.s) {
          if (!confirm(`Your cart has items from another store. Empty it and start a cart for ${seller(x.s)?.name ? seller(x.s).name + '’s store' : 'this store'}?`)) return false;
          cart = [];
        }
        const l = cart.find(y => key(y) === key(x)), max = x.avail || x.q || 1;
        if (l) { if (l.q >= max) return false; l.q++; } else cart.push({ s: x.s, x: x.x, c: x.c, p: x.p, q: 1 });
        sent = null; options = null; save(); paint(); toast(`${x.nm || x.n} added to your cart`); track('market_add', { set: x.n });
        return true;
      },
      has: x => cart.find(l => key(l) === key(x))?.q || 0,
      count: () => cart.reduce((t, l) => t + l.q, 0),
      store: () => cart[0]?.s || '',
      paint,
    };
  };
})();
