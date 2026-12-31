// Set photos for the "Share to Instagram" picture (public/pages.js). Browsers may only draw a photo into a picture when its server
// allows it, and these hosts don't, so the site fetches the photo itself: /api/market/pic?u=<address>.
// Only these hosts and folders, only images, no redirects, 6 MB at most. The answer is cached for 30 days.
const HOSTS = { 'cdn.rebrickable.com': '/media/', 'ueeshop.ly200-cdn.com': '/u_file/', 'www.bigw.com.au': '/medias/' };
const MAX = 6 * 1024 * 1024;
export function pictureUrl(raw) {
  let u; try { u = new URL(String(raw || '')); } catch { return null; }
  return u.protocol === 'https:' && !u.port && !u.username && Object.hasOwn(HOSTS, u.hostname) && u.pathname.startsWith(HOSTS[u.hostname]) ? u : null;
}
export async function picture(req, res, get = fetch) {
  const u = pictureUrl(req.query.u);
  if (!u) return res.status(400).json({ code: 'pic', message: 'Not a set photo.' });
  try {
    const r = await get(u, { redirect: 'error', signal: AbortSignal.timeout(8000), headers: { accept: 'image/*' } });
    const type = String(r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!r.ok || !/^image\/(jpeg|png|webp)$/.test(type) || Number(r.headers.get('content-length') || 0) > MAX) throw new Error(`photo ${r.status} ${type}`);
    const parts = []; let n = 0;
    for await (const c of r.body) { n += c.length; if (n > MAX) throw new Error('photo too large'); parts.push(c); }
    res.set('Cache-Control', 'public, max-age=2592000, s-maxage=2592000'); res.set('Content-Type', type); res.set('X-Content-Type-Options', 'nosniff');
    return res.status(200).send(Buffer.concat(parts));
  } catch (e) { console.log('photo failed', u.hostname, e.message); return res.status(502).json({ code: 'pic', message: 'Couldn’t load the photo.' }); }
}
