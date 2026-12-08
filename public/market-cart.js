/* BrickCollect Market cart, shared by /market and each store page (/sale/<id>).
   One cart in this browser (localStorage bc-market-cart), one store at a time. The buyer enters a postcode for an
   Australia Post estimate (/api/market/postage), then sends the seller a request with the estimated total: by email
   when the store has one, otherwise copied to paste into Instagram or the seller's link. No payment happens here.
   Use: const cart = MarketCart({ box, items: () => [...], seller: id => ({ name, email, ig, link, text }), onChange });
        cart.add(item); cart.count(); cart.has(item); cart.paint(); */
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = v => new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' }).format(v);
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

    function text(opt) {
      const s = store(), sum = cart.reduce((t, l) => t + l.p * l.q, 0), tbc = opt.code === 'TBC';
      const lines = cart.map(l => { const x = itemOf(l); return `- ${l.q} × ${x ? `${x.n} ${x.nm}` : l.x} (${COND[l.c] || l.c}) at ${fmt(l.p)}`; });
      return `Hi${s.name ? ' ' + s.name : ''},\n\nI'd like to buy these from your BrickCollect store${s.store ? ` (${s.store})` : ''}:\n\n${lines.join('\n')}\n\nItems: ${fmt(sum)}\n`
        + (tbc ? `Postage to ${postcode}: please let me know (it's over 5 kg)\n` : `Postage estimate (${opt.name} to ${postcode}): ${fmt(opt.price)}\nEstimated total: ${fmt(sum + opt.price)}\n`)
        + `\nPlease confirm and let me know how you'd like to be paid.\n\nMy name:\nMy postal address:\n\nThanks!`;
    }
    function sendHtml(opt) {
      const s = store();
      if (s.email) return `<a class="btn primary" data-mc="mail" href="mailto:${esc(s.email)}?subject=${encodeURIComponent('BrickCollect Market request')}&body=${encodeURIComponent(text(opt))}">Email my request to the seller</a><button class="btn" type="button" data-mc="copy">Copy request</button>`;
      const to = s.ig ? `https://ig.me/m/${encodeURIComponent(s.ig)}` : s.link;
      return `<button class="btn primary" type="button" data-mc="copy">Copy my request</button>${to ? `<a class="btn" data-mc="contact" href="${esc(to)}" target="_blank" rel="noopener nofollow">Contact seller</a>` : ''}`
        + (s.text ? `<p class="mc-fine">Contact the seller: ${esc(s.text)}</p>` : '');
    }

    function paint() {
      if (!box) return;
      if (!cart.length) { box.innerHTML = '<p class="mc-empty">Your cart is empty. Add a set to get started.</p>'; return; }
      const sum = cart.reduce((t, l) => t + l.p * l.q, 0), opt = options?.find(o => o.code === service), ok = cart.every(itemOf), s = store();
      box.innerHTML = `${s.store || s.name ? `<p class="mc-store">From <b>${esc(s.store || s.name + '’s store')}</b></p>` : ''}` + cart.map(l => {
        const x = itemOf(l);
        return `<div class="mc-line${x ? '' : ' bad'}"><span>${esc(x ? `${x.n} ${x.nm}` : l.x)}<br><span class="mc-meta">${esc(COND[l.c] || l.c)}${x ? '' : ' · no longer available'}</span></span><span>${esc(fmt(l.p * l.q))}</span>
          <span class="mc-qty"><button type="button" data-dec="${esc(key(l))}" aria-label="One fewer">−</button>${l.q}<button type="button" data-inc="${esc(key(l))}" aria-label="One more" ${x && l.q < (x.avail || x.q || 1) ? '' : 'disabled'}>+</button><button class="mc-rm" type="button" data-rm="${esc(key(l))}">Remove</button></span></div>`;
      }).join('') + `
        <div class="mc-sect"><label for="mcPc">Postcode for delivery (Australia only)</label>
          <input class="inp" id="mcPc" inputmode="numeric" maxlength="4" placeholder="e.g. 2000" value="${esc(postcode)}" style="width:120px"></div>
        <div class="mc-opts">${options ? options.map(o => `<label class="mc-opt"><input type="radio" name="mcSvc" value="${esc(o.code)}" ${o.code === service ? 'checked' : ''}><span>${esc(o.name)}</span><span>${o.code === 'TBC' ? 'To confirm' : esc(fmt(o.price))}</span></label>`).join('') : ''}</div>
        <div class="mc-tot"><span>Items</span><span>${esc(fmt(sum))}</span></div>
        <div class="mc-tot"><span>Postage</span><span>${opt ? (opt.code === 'TBC' ? 'To confirm' : esc(fmt(opt.price))) : '—'}</span></div>
        <div class="mc-tot big"><span>Estimated total</span><span>${opt ? esc(fmt(sum + (opt.price || 0))) + (opt.code === 'TBC' ? ' + postage' : '') : '—'}</span></div>
        <div class="mc-msg" hidden></div>
        ${opt && ok ? `<div class="mc-send">${sendHtml(opt)}</div>` : ''}
        <p class="mc-fine">This is an estimate. The seller confirms what’s available and the final postage, and you arrange payment between you, using a method that protects you.</p>`;
      const pc = box.querySelector('#mcPc');
      pc.addEventListener('input', () => { pc.value = pc.value.replace(/\D/g, '').slice(0, 4); if (pc.value.length === 4 && pc.value !== postcode) { postcode = pc.value; put('bc-market-postcode', postcode); quote(); } });
      if (postcode.length === 4 && !options && !quoting) quote();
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
      const t = e.target.closest('[data-inc],[data-dec],[data-rm],[data-mc]'); if (!t) return;
      const opt = options?.find(o => o.code === service);
      if (t.dataset.mc === 'copy') {
        try { await navigator.clipboard.writeText(text(opt)); const s = store(); toast(s.email ? `Request copied. Paste it into an email to ${s.email}` : 'Request copied. Tap Contact seller and paste it in.'); } catch { toast('Couldn’t copy. Select the text and copy it yourself.'); }
        track('market_request', { how: 'copy' }); return;
      }
      if (t.dataset.mc) { track('market_request', { how: t.dataset.mc }); return; }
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
        options = null; save(); paint(); toast(`${x.nm || x.n} added to your cart`); track('market_add', { set: x.n });
        return true;
      },
      has: x => cart.find(l => key(l) === key(x))?.q || 0,
      count: () => cart.reduce((t, l) => t + l.q, 0),
      store: () => cart[0]?.s || '',
      paint,
    };
  };
})();
