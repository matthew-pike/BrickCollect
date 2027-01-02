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
      new: `Hi ${o.buyer.name},\n\nThanks for your request from my BrickCollect stall:\n\n${items}\n\n${o.tbc ? 'I’ll let you know the postage.' : 'Postage estimate: ' + money(o, o.postage) + '\nEstimated total: ' + money(o, o.items + o.postage)}\n\n`,
      confirmed: `Hi ${o.buyer.name},\n\nGood news: everything is available.\n\n${items}\n\nTotal: ${o.tbc ? money(o, o.items) + ' + postage' : money(o, o.items + o.postage)}\n\nI’ll send you a payment request now.\n\n`,
      paid: `Hi ${o.buyer.name},\n\nThanks, your payment has arrived. I’ll post your order soon and send you the tracking number.\n\n`,
      posted: `Hi ${o.buyer.name},\n\nYour order is on its way.${o.tr ? `\n\nTracking number: ${o.tr}\nTrack it: ${trackUrl(o.tr)}` : ''}\n\n`,
      done: `Hi ${o.buyer.name},\n\nThanks for buying from my BrickCollect stall. Enjoy your build!\n\n`,
      declined: `Hi ${o.buyer.name},\n\nSorry, I can’t fill this request:\n\n${items}\n\n`,
    }[st];
    return `mailto:${encodeURIComponent(o.buyer.email)}?subject=${encodeURIComponent('Your BrickCollect order: ' + label[st])}&body=${encodeURIComponent(body)}`;
  }

  // Table: click a heading to sort (again to reverse). f is the text Find looks through.
  const COLS = [
    { k: 'at', t: 'Date', v: o => o.at, f: o => when(o.at) },
    { k: 'buyer', t: 'Buyer', v: o => o.buyer.name.toLowerCase(), f: o => `${o.buyer.name} ${o.buyer.email} ${o.buyer.address || ''}` },
    { k: 'items', t: 'Items', v: o => lines(o).join(' ').toLowerCase(), f: o => lines(o).join(' ') },
    { k: 'total', t: 'Total', v: o => o.items + (o.tbc ? 0 : o.postage), f: o => totals(o) },
    { k: 'st', t: 'Status', v: o => ST.findIndex(x => x[0] === (o.st || 'new')), f: o => o.st || 'new' },
    { k: 'tr', t: 'Tracking', v: o => o.tr || '', f: o => o.tr || '' },
    { k: 'note', t: 'Note', v: o => (o.note || '').toLowerCase(), f: o => `${o.note || ''} ${o.buyer.message || ''}` },
  ];
  let sortK = 'at', sortDir = -1, show = 'open', find = '';
  // The switch: what's in the list. Archived orders only show under Archived.
  const SHOW = { open: ['Open', o => !o.arch && open(o)], closed: ['Completed', o => !o.arch && !open(o)], arch: ['Archived', o => !!o.arch], all: ['All', () => true] };
  try { const s = localStorage.getItem('bc-orders-show'); if (SHOW[s]) show = s; } catch { /* ignore */ }
  function head() {
    $('oHead').innerHTML = `<tr>${COLS.map(c => `<th scope="col" class="o-${c.k}"${sortK === c.k ? ` aria-sort="${sortDir > 0 ? 'ascending' : 'descending'}"` : ''}><button type="button" class="osort" data-sort="${c.k}">${c.t}${sortK === c.k ? `<i aria-hidden="true">${sortDir > 0 ? '▲' : '▼'}</i>` : ''}</button></th>`).join('')}<th><span class="sr">View</span></th></tr>`;
  }
  function rows() {
    const q = find.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return orders.filter(o => { if (!SHOW[show][1](o)) return false; if (!q.length) return true; const h = (COLS.map(c => c.f(o)).join(' ') + ' ' + label[o.st || 'new']).toLowerCase(); return q.every(w => h.includes(w)); })
      .sort((a, b) => { const c = COLS.find(x => x.k === sortK), x = c.v(a), y = c.v(b); return (x > y ? 1 : x < y ? -1 : 0) * sortDir || b.at - a.at; });
  }
  function paint() {
    const list = rows();
    $('oCount').textContent = `${list.length} of ${orders.length} ${orders.length === 1 ? 'order' : 'orders'}`;
    $('oShow').innerHTML = Object.entries(SHOW).map(([k, [l, f]]) => `<button type="button" data-show="${k}" aria-pressed="${k === show}">${l} <span class="n">${orders.filter(f).length}</span></button>`).join('');
    document.querySelector('.otbl').classList.toggle('none', !list.length);
    $('oBody').innerHTML = list.length ? list.map(o => {
      const st = o.st || 'new';
      return `<tr class="st-${st}" data-id="${esc(o.id)}">
        <td class="odate" data-l="Date">${esc(when(o.at))}${o.stAt && st !== 'new' ? `<span class="ow">${esc(label[st])} ${esc(when(o.stAt))}</span>` : ''}</td>
        <td class="obuy" data-l="Buyer"><b>${esc(o.buyer.name)}</b><a class="ow" href="mailto:${esc(o.buyer.email)}" target="_blank" rel="noopener">${esc(o.buyer.email)}</a>${o.buyer.address ? `<span class="ow">${esc(o.buyer.address)}</span>` : ''}</td>
        <td class="oitm" data-l="Items"><ul>${lines(o).map(t => `<li>${esc(t)}</li>`).join('')}</ul>${o.buyer.message ? `<span class="ow">“${esc(o.buyer.message)}”</span>` : ''}</td>
        <td class="onum" data-l="Total">${esc(o.tbc ? money(o, o.items) : money(o, o.items + o.postage))}<span class="ow">${esc(o.tbc ? '+ postage' : `incl. ${money(o, o.postage)} ${o.ship || ''}${o.postcode ? ' to ' + o.postcode : ''}`)}</span></td>
        <td data-l="Status"><select class="inp" data-st aria-label="Status">${ST.map(([k, t]) => `<option value="${k}" ${k === st ? 'selected' : ''}>${t}</option>`).join('')}</select></td>
        <td data-l="Tracking"><input class="inp" aria-label="Tracking number" data-tr maxlength="40" value="${esc(o.tr || '')}" placeholder="—">${o.tr ? `<a class="ow" href="${esc(trackUrl(o.tr))}" target="_blank" rel="noopener">Track</a>` : ''}</td>
        <td data-l="Note"><input class="inp" aria-label="Note" data-note maxlength="200" value="${esc(o.note || '')}" placeholder="Only you see this"></td>
        <td class="oacts"><div><button class="btn mini" type="button" data-view>View</button></div></td>
      </tr>`;
    }).join('') : `<tr><td colspan="8" class="oempty">${orders.length ? (find ? 'Nothing matches.' : show === 'open' ? 'No open orders. You’re all caught up.' : 'None here yet.') : 'No orders yet. When a buyer sends a request from your stall or BrickCollect Market, it shows up here.'}</td></tr>`;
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
<div class="ovacts"><a class="btn primary" href="${esc(mail(o))}" target="_blank" rel="noopener">Email buyer</a>${st === 'paid' ? '<a class="btn" href="/manage-stall#sale" title="Take these off your stall">Mark sold</a>' : ''}<button class="btn" type="button" data-varch>${o.arch ? 'Unarchive' : 'Archive'}</button><button class="btn warn" type="button" data-vdel>Delete</button><span class="ovsp"></span><button class="btn" type="button" data-vclose>Close</button></div>`;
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

  $('oHead').addEventListener('click', e => { const b = e.target.closest('[data-sort]'); if (!b) return; if (sortK === b.dataset.sort) sortDir = -sortDir; else { sortK = b.dataset.sort; sortDir = sortK === 'at' || sortK === 'total' ? -1 : 1; } head(); paint(); });
  $('oShow').addEventListener('click', e => { const b = e.target.closest('[data-show]'); if (!b) return; show = b.dataset.show; try { localStorage.setItem('bc-orders-show', show); } catch { /* ignore */ } paint(); });
  $('oFind').addEventListener('input', e => { find = e.target.value; paint(); });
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
