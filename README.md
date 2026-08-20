# Webhook Verify

A minimal, real HMAC webhook verification endpoint, built to run as a Vercel
serverless function. Checks signature validity, timestamp freshness, and
rejects replayed requests.

## Files

- **`webhook-verify.js`** — the verification endpoint. Deploy as
  `api/webhook-verify.js` on Vercel.
- **`webhook-sender-test.js`** — a local script that plays the sender's role:
  builds a correctly signed request, sends it, then deliberately replays the
  exact same request so you can watch it get rejected.

## How it works

Every request must include three headers:

- `X-Webhook-Signature` — HMAC-SHA256 of `{timestamp}.{rawBody}`, hex-encoded
- `X-Webhook-Timestamp` — Unix timestamp (seconds) when the request was signed
- `X-Webhook-Nonce` — a unique ID per request (e.g. `crypto.randomUUID()`)

The endpoint rejects a request if:

1. The timestamp is more than 5 minutes old or in the future
2. The nonce has already been seen (replay)
3. The signature doesn't match, using a timing-safe comparison

## Running it locally

```bash
# Terminal 1 — start the endpoint
vercel dev

# Terminal 2 — send a signed test request
WEBHOOK_SECRET=dev-only-secret-change-me node webhook-sender-test.js
```

The script sends one valid request, then immediately replays it with the same
nonce. You should see the first succeed (`200`) and the second get rejected
(`409`) — that's the replay protection working.

## Known limitations

- **Nonce store is in-memory.** `seenNonces` is a plain `Set`, which works for
  local testing but does **not** survive across Vercel serverless
  invocations or multiple instances — each cold start gets a fresh, empty
  set. Before relying on this in production, swap it for a shared store
  (Redis, or a DB table with a unique constraint on `nonce`).
- **Raw body required.** Vercel's built-in body parser is disabled
  (`bodyParser: false`) because HMAC verification needs the exact bytes that
  were signed, not a re-serialized JS object.

## Setup

Set `WEBHOOK_SECRET` as an environment variable — never commit the real
secret. On Vercel, set it under Project Settings → Environment Variables.
