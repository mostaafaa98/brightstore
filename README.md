# bright-store-proxy

Serves the Bright Yarns store (`https://bright-store.onrender.com`) on a Vercel
domain, for networks where the Render host does not answer.

`vercel.json` holds one rule: every path is rewritten to the same path on the
Render host. Vercel proxies the request and returns the origin's response, so
methods, headers, cookies, bodies and streams pass through unchanged. No build
step, no serverless functions.

Deploy: import this repository as a Vercel project (framework preset: Other).
