/* Orders (/orders): buyers' requests from BrickCollect Market and store pages, with a status the seller updates.
   Saved by the server in data/users/<uid>/requests ({ r: [newest first] }); each order may carry
   st (new | confirmed | paid | posted | done | declined), stAt, tr (tracking number), note (seller's own note).
   Loaded by the /orders page once signed in (window.BCuid). The bell in the top bar links here. */
(() => {
  const BC = window.BC, uid = window.BCuid, $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const track = (n, p = {}) => { try { if (typeof window.gtag === 'function') window.gtag('event', n, p); } catch { /* ignore */ } };
  const ST = [['new', 'Requested'], ['confirmed', 'Confirmed'], ['paid', 'Paid'], ['posted', 'Posted'], ['done', 'Completed'], ['declined', 'Declined']];
  const label = Object.fromEntries(ST);
  const COND = { new: 'New', used: 'Used', 'used-inc': 'Used, incomplete' };
  const open = o => !['done', 'declined'].includes(o.st || 'new');
  const ref = BC.db.doc('data/users/' + uid + '/requests');
  let orders = [], tab = 'open', busy = false;

  const money = (o, c) => { try { return new Intl.NumberFormat(o.cur === 'AUD' || !o.cur ? 'en-AU' : undefined, { style: 'currency', currency: o.cur || 'AUD' }).format(c / 100); } catch { return (c / 100).toFixed(2); } };
  const when = t => new Date(t).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  const lines = o => (o.lines || []).map(l => `${l.q} × ${l.n} ${l.nm} (${COND[l.c] || l.c}) at ${money(o, l.p)}`);
  const totals = o => o.tbc ? `Items ${money(o, o.items)} + postage` : `${money(o, o.items + o.postage)} incl. ${money(o, o.postage)} postage (${o.ship || 'estimate'}${o.postcode ? ' to ' + o.postcode : ''})`;
  const trackUrl = t => 'https://auspost.com.au/mypost/track/details/' + encodeURIComponent(t);

  // An email to the buyer that fits the order's status.
  function mail(o) {
    const st = o.st || 'new', items = lines(o).join('\n');
    const body = {
      new: `Hi ${o.buyer.name},\n\nThanks for your request from my BrickCollect store:\n\n${items}\n\n${o.tbc ? 'I’ll let you know the postage.' : 'Postage estimate: ' + money(o, o.postage) + '\nEstimated total: ' + money(o, o.items + o.postage)}\n\n`,
      confirmed: `Hi ${o.buyer.name},\n\nGood news: everything is available.\n\n${items}\n\nTotal: ${o.tbc ? money(o, o.items) + ' + postage' : money(o, o.items + o.postage)}\n\nI’ll send you a payment request now.\n\n`,
      paid: `Hi ${o.buyer.name},\n\nThanks, your payment has arrived. I’ll post your order soon and send you the tracking number.\n\n`,
      posted: `Hi ${o.buyer.name},\n\nYour order is on its way.${o.tr ? `\n\nTracking number: ${o.tr}\nTrack it: ${trackUrl(o.tr)}` : ''}\n\n`,
      done: `Hi ${o.buyer.name},\n\nThanks for buying from my BrickCollect store. Enjoy your build!\n\n`,
      declined: `Hi ${o.buyer.name},\n\nSorry, I can’t fill this request:\n\n${items}\n\n`,
    }[st];
    return `mailto:${encodeURIComponent(o.buyer.email)}?subject=${encodeURIComponent('Your BrickCollect order: ' + label[st])}&body=${encodeURIComponent(body)}`;
  }

  function paint() {
    const n = { open: orders.filter(open).length, closed: orders.filter(o => !open(o)).length, all: orders.length };
    $('oTabs').innerHTML = [['open', 'Open'], ['closed', 'Completed and declined'], ['all', 'All']].map(([k, t]) => `<button class="chip" type="button" data-tab="${k}" aria-pressed="${k === tab}">${t} <b>${n[k]}</b></button>`).join('');
    const list = orders.filter(o => tab === 'all' || (tab === 'open' ? open(o) : !open(o)));
    $('oList').innerHTML = list.length ? list.map(o => {
      const st = o.st || 'new';
      return `<article class="ord st-${st}" data-id="${esc(o.id)}">
        <header><div><b>${esc(o.buyer.name)}</b> <a href="mailto:${esc(o.buyer.email)}">${esc(o.buyer.email)}</a><span class="ow">${esc(when(o.at))}</span></div>
          <span class="obadge">${esc(label[st])}</span></header>
        <ul>${lines(o).map(t => `<li>${esc(t)}</li>`).join('')}</ul>
        <p class="otot">${esc(totals(o))}</p>
        ${o.buyer.address ? `<p><span class="ok">Post to</span> ${esc(o.buyer.address)}</p>` : ''}
        ${o.buyer.message ? `<p><span class="ok">Message</span> ${esc(o.buyer.message)}</p>` : ''}
        <div class="orow">
          <label>Status <select class="inp" data-st>${ST.map(([k, t]) => `<option value="${k}" ${k === st ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
          ${['posted', 'done'].includes(st) ? `<label>Tracking number <input class="inp" data-tr maxlength="40" value="${esc(o.tr || '')}" placeholder="Australia Post tracking"></label>` : ''}
          <label class="onote">Your note <input class="inp" data-note maxlength="200" value="${esc(o.note || '')}" placeholder="Only you see this"></label>
        </div>
        <div class="oacts"><a class="btn primary" href="${esc(mail(o))}">Email buyer</a>
          ${o.tr ? `<a class="btn" href="${esc(trackUrl(o.tr))}" target="_blank" rel="noopener">Track parcel</a>` : ''}
          ${st === 'paid' ? '<a class="btn" href="/collection#sell">Mark sold in My collection</a>' : ''}
          <button class="btn odel" type="button" data-del>Delete</button></div>
        ${o.stAt && st !== 'new' ? `<p class="ow">${esc(label[st])} ${esc(when(o.stAt))}</p>` : ''}
      </article>`;
    }).join('') : `<p class="oempty">${tab === 'open' ? 'No open orders. When a buyer sends a request from your store or BrickCollect Market, it shows up here.' : 'Nothing here yet.'}</p>`;
  }

  async function save(change, what) {
    if (busy) return; busy = true;
    try { const next = orders.map(o => (change[o.id] === null ? null : change[o.id] ? { ...o, ...change[o.id] } : o)).filter(Boolean); await ref.set({ r: next, updatedAt: Date.now() }); track('order_update', { what }); }
    catch (e) { console.warn(e); alert('Couldn’t save that. Check your connection and try again.'); }
    busy = false;
  }

  $('oTabs').addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) { tab = b.dataset.tab; paint(); } });
  $('oList').addEventListener('change', e => {
    const card = e.target.closest('[data-id]'); if (!card) return; const id = card.dataset.id;
    if (e.target.matches('[data-st]')) save({ [id]: { st: e.target.value, stAt: Date.now() } }, 'status_' + e.target.value);
    if (e.target.matches('[data-tr]')) save({ [id]: { tr: e.target.value.trim().replace(/\s+/g, '') } }, 'tracking');
    if (e.target.matches('[data-note]')) save({ [id]: { note: e.target.value.trim() } }, 'note');
  });
  $('oList').addEventListener('click', e => {
    const b = e.target.closest('[data-del]'); if (!b) return;
    if (confirm('Delete this order? It can’t be undone.')) save({ [b.closest('[data-id]').dataset.id]: null }, 'delete');
  });

  ref.onSnapshot(snap => {
    orders = ((snap.exists && snap.data().r) || []).filter(o => o && o.id && o.buyer);
    const top = orders[0]?.at || 0;
    try { if (top) localStorage.setItem('bc-req-seen-' + uid, String(top)); } catch { /* ignore */ }
    paint();
  }, e => { console.warn(e); $('oList').innerHTML = '<p class="oempty">Couldn’t load your orders. Refresh to try again.</p>'; });
})();
