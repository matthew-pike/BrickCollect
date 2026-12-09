/* Orders (/orders): buyers' requests from BrickCollect Market and store pages, with a status the seller updates.
   Saved by the server in data/users/<uid>/requests ({ r: [newest first] }); each order may carry
   st (new | confirmed | paid | posted | done | declined), stAt, tr (tracking number), note (seller's own note), arch (archived: hidden unless the Archived filter is on).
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
  let orders = [], busy = false;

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

  // Table: click a heading to sort (again to reverse); the row under the headings filters each column.
  const COLS = [
    { k: 'at', t: 'Date', v: o => o.at, f: o => when(o.at) },
    { k: 'buyer', t: 'Buyer', v: o => o.buyer.name.toLowerCase(), f: o => `${o.buyer.name} ${o.buyer.email} ${o.buyer.address || ''}` },
    { k: 'items', t: 'Items', v: o => lines(o).join(' ').toLowerCase(), f: o => lines(o).join(' ') },
    { k: 'total', t: 'Total', v: o => o.items + (o.tbc ? 0 : o.postage), f: o => totals(o) },
    { k: 'st', t: 'Status', v: o => ST.findIndex(x => x[0] === (o.st || 'new')), f: o => o.st || 'new' },
    { k: 'tr', t: 'Tracking', v: o => o.tr || '', f: o => o.tr || '' },
    { k: 'note', t: 'Note', v: o => (o.note || '').toLowerCase(), f: o => `${o.note || ''} ${o.buyer.message || ''}` },
  ];
  let sortK = 'at', sortDir = -1; const filt = {};
  try { Object.assign(filt, JSON.parse(localStorage.getItem('bc-orders-filter') || '{}')); } catch { /* ignore */ }
  if (!('st' in filt)) filt.st = 'open';

  // Each heading: the name sorts; the funnel opens that column's filter (the funnel fills in while a filter is on).
  const FUN = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M3 4h18l-7 8.5V19l-4 2v-8.5z"/></svg>';
  const pop = document.createElement('div'); pop.className = 'opop'; pop.hidden = true; document.body.append(pop);
  let popK = null;
  function head() {
    $('oHead').innerHTML = `<tr>${COLS.map(c => `<th><div class="oth"><button type="button" class="osort" data-sort="${c.k}">${c.t}${sortK === c.k ? (sortDir > 0 ? ' ▲' : ' ▼') : ''}</button><button type="button" class="ofun${(filt[c.k] || '').trim() ? ' on' : ''}" data-fun="${c.k}" aria-label="Filter ${c.t}" title="Filter ${c.t}" aria-expanded="${popK === c.k}">${FUN}</button></div></th>`).join('')}<th></th></tr>`;
  }
  function closePop() { pop.hidden = true; popK = null; head(); }
  function openPop(k, btn) {
    if (popK === k) { closePop(); return; }
    popK = k; const c = COLS.find(x => x.k === k);
    pop.innerHTML = `<label>${esc(c.t)}</label>${k === 'st'
      ? `<select class="inp" data-f="st"><option value="open">Open</option><option value="">All</option>${ST.map(([v, t]) => `<option value="${v}">${t}</option>`).join('')}<option value="closed">Completed or declined</option><option value="arch">Archived</option></select>`
      : `<input class="inp" data-f="${k}" placeholder="Contains…" value="${esc(filt[k] || '')}">`}<div class="opop-b"><button type="button" class="btn mini" data-fclear>Clear</button><button type="button" class="btn primary mini" data-fdone>Done</button></div>`;
    if (k === 'st') pop.querySelector('select').value = filt.st || '';
    head(); pop.hidden = false;
    const r = $('oHead').querySelector(`[data-fun="${k}"]`).getBoundingClientRect(), w = 240;
    pop.style.top = (r.bottom + window.scrollY + 6) + 'px';
    pop.style.left = Math.max(8, Math.min(r.right + window.scrollX - w, document.documentElement.clientWidth - w - 8)) + 'px';
    pop.querySelector('[data-f]').focus();
  }
  function rows() {
    return orders.filter(o => COLS.every(c => {
      const q = (filt[c.k] || (c.k === 'st' ? 'all' : '')).trim().toLowerCase(); if (!q) return true;
      if (c.k === 'st') { const st = o.st || 'new'; if (q === 'arch') return !!o.arch; if (o.arch) return false; return q === 'open' ? open(o) : q === 'closed' ? !open(o) : q === 'all' || st === q; }
      return c.f(o).toLowerCase().includes(q);
    })).sort((a, b) => { const c = COLS.find(x => x.k === sortK), x = c.v(a), y = c.v(b); return (x > y ? 1 : x < y ? -1 : 0) * sortDir || b.at - a.at; });
  }
  function paint() {
    const list = rows();
    $('oCount').textContent = `${list.length} of ${orders.length} ${orders.length === 1 ? 'order' : 'orders'}`;
    $('oBody').innerHTML = list.length ? list.map(o => {
      const st = o.st || 'new';
      return `<tr class="st-${st}" data-id="${esc(o.id)}">
        <td class="odate">${esc(when(o.at))}${o.stAt && st !== 'new' ? `<span class="ow">${esc(label[st])} ${esc(when(o.stAt))}</span>` : ''}</td>
        <td><b>${esc(o.buyer.name)}</b><a class="ow" href="mailto:${esc(o.buyer.email)}" target="_blank" rel="noopener">${esc(o.buyer.email)}</a>${o.buyer.address ? `<span class="ow">${esc(o.buyer.address)}</span>` : ''}</td>
        <td><ul>${lines(o).map(t => `<li>${esc(t)}</li>`).join('')}</ul>${o.buyer.message ? `<span class="ow">“${esc(o.buyer.message)}”</span>` : ''}</td>
        <td class="onum">${esc(o.tbc ? money(o, o.items) : money(o, o.items + o.postage))}<span class="ow">${esc(o.tbc ? '+ postage' : `incl. ${money(o, o.postage)} ${o.ship || ''}${o.postcode ? ' to ' + o.postcode : ''}`)}</span></td>
        <td><select class="inp" data-st>${ST.map(([k, t]) => `<option value="${k}" ${k === st ? 'selected' : ''}>${t}</option>`).join('')}</select></td>
        <td><input class="inp" data-tr maxlength="40" value="${esc(o.tr || '')}" placeholder="—">${o.tr ? `<a class="ow" href="${esc(trackUrl(o.tr))}" target="_blank" rel="noopener">Track</a>` : ''}</td>
        <td><input class="inp" data-note maxlength="200" value="${esc(o.note || '')}" placeholder="Only you see this"></td>
        <td class="oacts"><div><button class="btn primary mini" type="button" data-view>View</button></div></td>
      </tr>`;
    }).join('') : `<tr><td colspan="8" class="oempty">${orders.length ? 'No orders match these filters.' : 'No orders yet. When a buyer sends a request from your store or BrickCollect Market, it shows up here.'}</td></tr>`;
  }

  // View: the whole order in a window, with every action (status, tracking, note, Email, Mark sold, Archive, Delete).
  const dlg = document.createElement('dialog'); dlg.className = 'dlg odlg'; dlg.setAttribute('aria-labelledby', 'ovH'); document.body.append(dlg);
  let viewId = null;
  function view(id) {
    const o = orders.find(x => x.id === id); if (!o) { if (dlg.open) dlg.close(); return; }
    viewId = id; const st = o.st || 'new';
    dlg.innerHTML = `<div class="ovhead"><div><h2 id="ovH">Order from ${esc(o.buyer.name)}</h2><span class="ow">${esc(when(o.at))}${o.stAt && st !== 'new' ? ` · ${esc(label[st])} ${esc(when(o.stAt))}` : ''}${o.arch ? ' · Archived' : ''}</span></div><button type="button" class="icon-btn" data-vclose aria-label="Close" title="Close"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
<div class="ovbody">
  <section><h3>Buyer</h3><p><b>${esc(o.buyer.name)}</b><br><a href="mailto:${esc(o.buyer.email)}" target="_blank" rel="noopener">${esc(o.buyer.email)}</a>${o.buyer.address ? `<br>${esc(o.buyer.address)}` : ''}</p>${o.buyer.message ? `<p class="ovmsg">“${esc(o.buyer.message)}”</p>` : ''}</section>
  <section><h3>Items</h3><ul>${lines(o).map(t => `<li>${esc(t)}</li>`).join('')}</ul><p class="ovtot"><b>${esc(o.tbc ? money(o, o.items) : money(o, o.items + o.postage))}</b> <span class="ovinc">${esc(o.tbc ? '+ postage to be confirmed' : `incl. ${money(o, o.postage)} postage${o.ship ? ' (' + o.ship + (o.postcode ? ' to ' + o.postcode : '') + ')' : ''}`)}</span></p></section>
  <section class="ovf"><label>Status<select class="inp" data-v="st">${ST.map(([k, t]) => `<option value="${k}" ${k === st ? 'selected' : ''}>${t}</option>`).join('')}</select></label><label>Tracking number<span class="ovtr"><input class="inp" data-v="tr" maxlength="40" value="${esc(o.tr || '')}" placeholder="—">${o.tr ? `<a class="btn mini" href="${esc(trackUrl(o.tr))}" target="_blank" rel="noopener">Track</a>` : ''}</span></label><label class="wide">Note (only you see this)<textarea class="inp" data-v="note" maxlength="200" rows="2">${esc(o.note || '')}</textarea></label></section>
</div>
<div class="ovacts"><a class="btn primary" href="${esc(mail(o))}" target="_blank" rel="noopener">Email buyer</a>${st === 'paid' ? '<a class="btn" href="/collection#sell" title="Take these off your store">Mark sold</a>' : ''}<button class="btn" type="button" data-varch>${o.arch ? 'Unarchive' : 'Archive'}</button><button class="btn warn" type="button" data-vdel>Delete</button><span class="ovsp"></span><button class="btn" type="button" data-vclose>Close</button></div>`;
    if (!dlg.open) dlg.showModal();
  }
  dlg.addEventListener('close', () => { viewId = null; });
  dlg.addEventListener('click', e => {
    if (e.target === dlg || e.target.closest('[data-vclose]')) { dlg.close(); return; }
    const o = orders.find(x => x.id === viewId); if (!o) return;
    if (e.target.closest('[data-varch]')) { save({ [o.id]: { arch: !o.arch } }, o.arch ? 'unarchive' : 'archive'); return; }
    if (e.target.closest('[data-vdel]') && confirm('Delete this order? It can’t be undone.')) { dlg.close(); save({ [o.id]: null }, 'delete'); }
  });
  dlg.addEventListener('change', e => {
    const k = e.target.dataset.v, id = viewId; if (!k || !id) return;
    if (k === 'st') save({ [id]: { st: e.target.value, stAt: Date.now() } }, 'status_' + e.target.value);
    if (k === 'tr') save({ [id]: { tr: e.target.value.trim().replace(/\s+/g, '') } }, 'tracking');
    if (k === 'note') save({ [id]: { note: e.target.value.trim() } }, 'note');
  });

  async function save(change, what) {
    if (busy) return; busy = true;
    try { const next = orders.map(o => (change[o.id] === null ? null : change[o.id] ? { ...o, ...change[o.id] } : o)).filter(Boolean); await ref.set({ r: next, updatedAt: Date.now() }); track('order_update', { what }); }
    catch (e) { console.warn(e); alert('Couldn’t save that. Check your connection and try again.'); }
    busy = false;
  }

  $('oHead').addEventListener('click', e => { const fb = e.target.closest('[data-fun]'); if (fb) { openPop(fb.dataset.fun, fb); return; } const b = e.target.closest('[data-sort]'); if (!b) return; if (sortK === b.dataset.sort) sortDir = -sortDir; else { sortK = b.dataset.sort; sortDir = sortK === 'at' || sortK === 'total' ? -1 : 1; } head(); paint(); });
  const setF = e => { const k = e.target.dataset.f; if (!k) return; filt[k] = e.target.value; try { localStorage.setItem('bc-orders-filter', JSON.stringify(filt)); } catch { /* ignore */ } paint(); const fb = $('oHead').querySelector(`[data-fun="${k}"]`); if (fb) fb.classList.toggle('on', !!filt[k].trim()); };
  pop.addEventListener('input', setF); pop.addEventListener('change', setF);
  pop.addEventListener('click', e => {
    if (e.target.closest('[data-fclear]')) { const f = pop.querySelector('[data-f]'); f.value = ''; setF({ target: f }); closePop(); }
    else if (e.target.closest('[data-fdone]')) closePop();
  });
  pop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === 'Escape') closePop(); });
  document.addEventListener('click', e => { if (!pop.hidden && !pop.contains(e.target) && !e.target.closest('[data-fun]')) closePop(); });
  window.addEventListener('resize', () => { if (!pop.hidden) closePop(); });
  $('oBody').addEventListener('change', e => {
    const card = e.target.closest('[data-id]'); if (!card) return; const id = card.dataset.id;
    if (e.target.matches('[data-st]')) save({ [id]: { st: e.target.value, stAt: Date.now() } }, 'status_' + e.target.value);
    if (e.target.matches('[data-tr]')) save({ [id]: { tr: e.target.value.trim().replace(/\s+/g, '') } }, 'tracking');
    if (e.target.matches('[data-note]')) save({ [id]: { note: e.target.value.trim() } }, 'note');
  });
  $('oBody').addEventListener('click', e => { const v = e.target.closest('[data-view]'); if (v) view(v.closest('[data-id]').dataset.id); });

  ref.onSnapshot(snap => {
    orders = ((snap.exists && snap.data().r) || []).filter(o => o && o.id && o.buyer);
    const top = orders[0]?.at || 0;
    try { if (top) localStorage.setItem('bc-req-seen-' + uid, String(top)); localStorage.setItem('bc-req-unread', '0'); } catch { /* ignore */ }
    { const rn = document.getElementById('reqN'); if (rn) rn.hidden = true; }
    paint();
    // Keep the open View window in step (unless you're typing in it).
    if (dlg.open && viewId && !dlg.contains(document.activeElement && document.activeElement.matches('input,textarea') ? document.activeElement : null)) view(viewId);
  }, e => { console.warn(e); $('oBody').innerHTML = '<tr><td colspan="8" class="oempty">Couldn’t load your orders. Refresh to try again.</td></tr>'; });
  head();
})();
