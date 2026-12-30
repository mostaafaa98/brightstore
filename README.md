# brightstore proxy

Serves the Bright Yarns store (`https://bright-store.onrender.com`) on
`https://brightstore.vercel.app`, for networks where the Render host does not answer.

`middleware.js` is one Vercel Edge Middleware that proxies every request to the
Render host and passes the visitor's real country through:

- Render sits behind Cloudflare, which sets `cf-ipcountry` from the connecting IP.
  Proxied traffic connects from Vercel's edge, so that header would describe Vercel
  rather than the visitor, and the store would show the foreign view (converted
  prices, English).
- The middleware reads Vercel's own `x-vercel-ip-country` and sets the store's
  `bg_geo` cookie, which the store reads before `cf-ipcountry`.

Everything else passes through untouched: methods, headers, cookies, bodies,
`Location`, `X-Forwarded-For`. No build step.
