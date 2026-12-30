// Edge proxy: serves the Bright Yarns store (Render) on this Vercel domain.
//
// Render sits behind Cloudflare, which sets cf-ipcountry from the connecting IP.
// Proxied traffic connects from Vercel's edge, so that header describes Vercel, not
// the visitor, and the store shows the foreign view (converted prices, English).
// The store reads a signed-in country cookie before that header, so the proxy sets
// one from Vercel's own x-vercel-ip-country and the visitor gets their real country.

export const config = { matcher: '/(.*)' };

const ORIGIN = 'https://bright-store.onrender.com';

const CANONICAL_HOST = 'brightstore.vercel.app';

export default async function middleware(request) {
  const url = new URL(request.url);

  // The project was first published as bright-store-proxy.vercel.app; keep that
  // link working by sending it to the real one.
  if (url.hostname !== CANONICAL_HOST && url.hostname.endsWith('.vercel.app')) {
    return Response.redirect('https://' + CANONICAL_HOST + url.pathname + url.search, 308);
  }

  const detected = (request.headers.get('x-vercel-ip-country') || '').toUpperCase();
  const country = /^[A-Z]{2}$/.test(detected) ? detected : '';

  const target = ORIGIN + url.pathname + url.search;
  const headers = new Headers(request.headers);
  headers.delete('host');
  headers.set('x-forwarded-host', url.host);
  headers.set('x-forwarded-proto', 'https');
  const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip');
  if (ip) headers.set('x-forwarded-for', ip);

  const cookie = request.headers.get('cookie') || '';
  const hasGeo = /(^|;\s*)bg_geo=/.test(cookie);
  if (country && !hasGeo) headers.set('cookie', cookie ? cookie + '; bg_geo=' + country : 'bg_geo=' + country);

  const init = { method: request.method, headers, redirect: 'manual' };
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    // Streaming the body to fetch() in the Edge runtime needs duplex: 'half';
    // without it the request fails and the visitor sees a 500.
    init.body = request.body;
    init.duplex = 'half';
  }

  const res = await fetch(target, init);
  const out = new Headers(res.headers);
  out.delete('content-encoding');
  out.delete('content-length');
  out.delete('transfer-encoding');
  if (country && !hasGeo) out.append('set-cookie', 'bg_geo=' + country + '; Path=/; SameSite=Lax; Max-Age=3600');

  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: out });
}
