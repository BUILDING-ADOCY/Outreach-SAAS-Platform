import crypto from 'k6/crypto';
import http from 'k6/http';
import { check, sleep } from 'k6';

const baseUrl = (__ENV.K6_BASE_URL || 'http://localhost:3002').replace(
  /\/$/,
  '',
);
const apiBaseUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
const secret =
  __ENV.K6_STRIPE_WEBHOOK_SECRET || 'whsec_local_development_secret';

export const options = {
  thresholds: {
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<800'],
  },
  scenarios: {
    webhook_ingestion: {
      executor: 'constant-vus',
      vus: Number(__ENV.K6_VUS || 5),
      duration: __ENV.K6_DURATION || '30s',
    },
  },
};

function buildSignature(payload) {
  const timestamp = Math.floor(Date.now() / 1000);
  const signedPayload = `${timestamp}.${payload}`;
  const digest = crypto.hmac('sha256', secret, signedPayload, 'hex').toString();

  return `t=${timestamp},v1=${digest}`;
}

export default function () {
  const event = JSON.stringify({
    id: `evt_${__VU}_${__ITER}_${Date.now()}`,
    type: 'payment_intent.succeeded',
    data: {
      object: {
        id: `pi_${__VU}_${__ITER}`,
        status: 'succeeded',
      },
    },
  });
  const response = http.post(`${apiBaseUrl}/payments/webhooks/stripe`, event, {
    headers: {
      'Content-Type': 'application/json',
      'stripe-signature': buildSignature(event),
    },
  });

  check(response, {
    'webhook endpoint responds': (res) =>
      res.status === 200 || res.status === 400,
  });

  sleep(1);
}
