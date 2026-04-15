import http from 'k6/http';
import { check, sleep } from 'k6';

const baseUrl = (__ENV.K6_BASE_URL || 'http://localhost:3002').replace(
  /\/$/,
  '',
);
const apiBaseUrl = baseUrl.endsWith('/api') ? baseUrl : `${baseUrl}/api`;
const bakerySlug = __ENV.K6_BAKERY_SLUG || 'sweet-crumbs';

export const options = {
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500'],
  },
  scenarios: {
    catalogue_read: {
      executor: 'constant-vus',
      vus: Number(__ENV.K6_VUS || 10),
      duration: __ENV.K6_DURATION || '30s',
    },
  },
};

export default function () {
  const response = http.get(
    `${apiBaseUrl}/menu/products/public/${bakerySlug}?available=true`,
  );

  check(response, {
    'catalogue read returns 200': (res) => res.status === 200,
    'catalogue payload contains products': (res) =>
      Array.isArray(res.json('data.products')),
  });

  sleep(1);
}
