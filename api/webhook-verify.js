// sender-test.js
// Simulates the WAREHOUSE side: builds a correctly signed request so you
// can test your verification endpoint end-to-end. Run with: node sender-test.js

const crypto = require('crypto');

const SHARED_SECRET = process.env.WEBHOOK_SECRET || 'dev-only-secret-change-me';
const ENDPOINT_URL = 'http://localhost:3000/api/webhook-verify'; // adjust for local dev

async function sendSignedWebhook() {
  const body = {
    sku: 'SKU-4471',
    event: 'item_shipped',
    quantity: -1,
  };
  const rawBody = JSON.stringify(body);

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const nonce = crypto.randomUUID();

  const payloadToSign = `${timestamp}.${rawBody}`;
  const signature = crypto
    .createHmac('sha256', SHARED_SECRET)
    .update(payloadToSign)
    .digest('hex');

  const response = await fetch(ENDPOINT_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Webhook-Signature': signature,
      'X-Webhook-Timestamp': timestamp,
      'X-Webhook-Nonce': nonce,
    },
    body: rawBody,
  });

  console.log('Status:', response.status);
  console.log('Response:', await response.json());

  // Try sending it again to prove replay protection works —
  // this second call should get rejected as a duplicate.
  const replay = await fetch(ENDPOINT_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Webhook-Signature': signature,
      'X-Webhook-Timestamp': timestamp,
      'X-Webhook-Nonce': nonce, // same nonce, deliberately
    },
    body: rawBody,
  });

  console.log('\nReplay attempt status:', replay.status);
  console.log('Replay attempt response:', await replay.json());
}

sendSignedWebhook().catch(console.error);
