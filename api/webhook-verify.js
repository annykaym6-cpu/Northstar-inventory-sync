// webhook-verify.js
// Verifies inbound webhooks from the warehouse: checks HMAC signature,
// timestamp freshness, and rejects replayed nonces.
// Deploy as api/webhook-verify.js on Vercel.

const crypto = require('crypto');

const SHARED_SECRET = process.env.WEBHOOK_SECRET || 'dev-only-secret-change-me';
const MAX_TIMESTAMP_SKEW_SECONDS = 300; // 5 minutes

// NOTE: in-memory Set works for local/dev testing and single-instance runs,
// but Vercel serverless functions are stateless across invocations/instances.
// For real production use, swap this for a shared store (Redis, a DB table
// with a unique constraint on nonce, etc.) so replay protection survives
// cold starts and works across multiple function instances.
const seenNonces = new Set();

// Vercel parses req.body into a JS object by default. HMAC verification
// needs the EXACT raw bytes the sender signed — re-serializing with
// JSON.stringify(req.body) can produce different bytes (key order, spacing)
// even when the data is logically identical, which breaks signature
// verification. To get the raw body, disable Vercel's built-in parser:
//
//   export const config = { api: { bodyParser: false } };
//
// and read the raw stream yourself (see getRawBody below).

function getRawBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (chunk) => (data += chunk));
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const signature = req.headers['x-webhook-signature'];
  const timestamp = req.headers['x-webhook-timestamp'];
  const nonce = req.headers['x-webhook-nonce'];

  if (!signature || !timestamp || !nonce) {
    return res.status(400).json({ error: 'Missing required signature headers' });
  }

  // 1. Timestamp freshness — reject anything too old or too far in the future
  const nowSeconds = Math.floor(Date.now() / 1000);
  const tsNumber = Number(timestamp);
  if (!Number.isFinite(tsNumber) || Math.abs(nowSeconds - tsNumber) > MAX_TIMESTAMP_SKEW_SECONDS) {
    return res.status(401).json({ error: 'Timestamp outside allowed window' });
  }

  // 2. Replay protection — reject anything we've already seen
  if (seenNonces.has(nonce)) {
    console.log('REPLAY DETECTED', { nonce, timestamp });
    return res.status(409).json({ error: 'Duplicate request (replay detected)' });
  }

  // 3. Verify HMAC signature against the raw body
  const rawBody = await getRawBody(req);
  const payloadToVerify = `${timestamp}.${rawBody}`;
  const expectedSignature = crypto
    .createHmac('sha256', SHARED_SECRET)
    .update(payloadToVerify)
    .digest('hex');

  const expectedBuffer = Buffer.from(expectedSignature, 'hex');
  const providedBuffer = Buffer.from(signature, 'hex');

  // Buffers must be equal length before timingSafeEqual, or it throws
  const signatureValid =
    expectedBuffer.length === providedBuffer.length &&
    crypto.timingSafeEqual(expectedBuffer, providedBuffer);

  if (!signatureValid) {
    return res.status(401).json({ error: 'Invalid signature' });
  }

  // Only mark the nonce as seen once we know the request is authentic —
  // otherwise an attacker could burn nonces with junk requests.
  seenNonces.add(nonce);

  // 4. Process the verified payload
  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch (err) {
    return res.status(400).json({ error: 'Invalid JSON body' });
  }

  console.log('NEW WEBHOOK ACCEPTED', { nonce, timestamp, payload });

  return res.status(200).json({ received: true });
};

module.exports.config = { api: { bodyParser: false } };
