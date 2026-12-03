/* Google AdSense ads for BrickCollect.
   - Off until BC_CONFIG.adsense.client is set in config.js (your "ca-pub-…" publisher ID).
   - Live site only (brickcollect.app), so preview testing never shows or counts ads.
   - No ads for visitors in Europe, the UK or Switzerland (judged by device time zone, as analytics.js does),
     nor when the time zone is hidden (privacy browsers report UTC). So no ad consent banner is needed.
   - Ads are not personalised unless BC_CONFIG.adsense.personalised is true: analytics.js keeps Google's
     ad consent signals at "denied", so Google serves non-personalised ads without ad cookies.
   - Fills each <ins class="adsbygoogle" data-bc-slot="name"> whose ad unit ID is set in BC_CONFIG.adsense.slots. */
(function () {
  const cfg = (window.BC_CONFIG && window.BC_CONFIG.adsense) || {};
  const client = String(cfg.client || '').trim();
  if (!/^ca-pub-\d{10,20}$/.test(client)) return;
  if (!['brickcollect.app', 'www.brickcollect.app'].includes(location.hostname)) return;
  let tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { /* unknown */ }
  if (!tz || /^(Etc\/|UTC$|Europe\/|Atlantic\/(Reykjavik|Canary|Madeira|Faroe))/.test(tz)) return;

  if (cfg.personalised === true && typeof window.gtag === 'function') {
    window.gtag('consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' });
  }

  const s = document.createElement('script');
  s.async = true;
  s.crossOrigin = 'anonymous';
  s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`;
  document.head.appendChild(s);

  const slots = cfg.slots || {};
  function fill() {
    document.querySelectorAll('ins.adsbygoogle[data-bc-slot]').forEach(el => {
      const id = String(slots[el.dataset.bcSlot] || '').trim();
      if (!/^\d+$/.test(id) || el.dataset.bcFilled) return;
      el.dataset.bcFilled = '1';
      el.setAttribute('data-ad-client', client);
      el.setAttribute('data-ad-slot', id);
      const box = el.closest('.bc-ad');
      if (box) box.hidden = false;
      try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch (e) { console.warn('ads', e); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fill); else fill();
})();
