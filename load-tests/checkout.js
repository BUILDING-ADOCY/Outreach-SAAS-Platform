import http from 'k6/http';
import { check, fail, sleep } from 'k6';
import {
  randomItem,
  randomString,
} from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';

const baseUrl = (__ENV.K6_BASE_URL || 'http://localhost:3002').replace(
  /\/$/,
  '',
);
const apiBaseUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
const bakerySlug = __ENV.K6_BAKERY_SLUG || 'sweet-crumbs';

export const options = {
  thresholds: {
    http_req_failed: ['rate<0.02'],
    http_req_duration: ['p(95)<1200'],
  },
  scenarios: {
    checkout: {
      executor: 'ramping-vus',
      stages: [
        { duration: '15s', target: Number(__ENV.K6_TARGET_VUS || 5) },
        { duration: '30s', target: Number(__ENV.K6_TARGET_VUS || 5) },
        { duration: '10s', target: 0 },
      ],
    },
  },
};

function loadCatalogue() {
  const response = http.get(
    `${apiBaseUrl}/menu/products/public/${bakerySlug}?available=true`,
  );

  if (response.status !== 200) {
    fail(`catalogue lookup failed with ${response.status}`);
  }

  const products = response.json('data.products') || [];
  const validProducts = products.filter(
    (product) => product && product.id && product.orderable,
  );

  if (validProducts.length === 0) {
    fail('no orderable products returned by the storefront catalogue');
  }

  return randomItem(validProducts);
}

function buildOrderPayload() {
  const product = loadCatalogue();
  const variant = Array.isArray(product.variants)
    ? product.variants.find((entry) => entry?.isDefault) || product.variants[0]
    : undefined;

  return JSON.stringify({
    customer: {
      name: `k6-${randomString(8)}`,
      email: `k6-${randomString(8)}@example.test`,
      phone: '+15555550123',
      addressLine1: '100 Main Street',
      city: 'Austin',
      state: 'Texas',
      country: 'USA',
      postalCode: '78701',
    },
    items: [
      {
        productId: product.id,
        productVariantId: variant?.id,
        quantity: 1,
      },
    ],
    notes: 'k6 checkout verification',
    deliveryType: 'PICKUP',
    deliveryFee: 0,
    discountAmount: 0,
  });
}

export default function () {
  const payload = buildOrderPayload();
  const response = http.post(
    `${apiBaseUrl}/public/bakeries/${bakerySlug}/orders`,
    payload,
    {
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': `${__VU}-${__ITER}-${Date.now()}`,
      },
    },
  );

  check(response, {
    'checkout returns 201': (res) => res.status === 201,
    'order response contains id': (res) => !!res.json('data.id'),
  });

  sleep(1);
}
