# Face Off

[Play with a friend](https://webgame-zeta.vercel.app/)

You each get a secret face from a board of 24. Ask yes or no questions out loud, cross people off your board and take a guess. Get it wrong and your friend gets the next turn.

## Try it locally

Run `npm ci` and `npm run dev`. Open [localhost:3000](http://localhost:3000) in two tabs, create a room in one and select **Join a friend** in the other and enter the four-character code. Pick different names.

The crossed-out faces stay in your browser. The [game route](app/api/game/route.ts) checks turns and sends each player only their own secret.

Local rooms disappear when the server restarts. For multiplayer on Vercel, connect Upstash Redis and set `KV_REST_API_URL` and `KV_REST_API_TOKEN`.

Portraits come from Wikimedia Commons and live in [public/faces](public/faces).
