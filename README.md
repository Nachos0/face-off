# Face Off

A two-player famous-face guessing game built for Vercel.

```bash
npm install
npm run dev
```

Local development uses in-memory room storage. For deployed multiplayer, add the Upstash Redis integration from the Vercel Marketplace; the app reads `KV_REST_API_URL` and `KV_REST_API_TOKEN` automatically.

Portraits are sourced from Wikimedia Commons and stored locally for reliable loading.
