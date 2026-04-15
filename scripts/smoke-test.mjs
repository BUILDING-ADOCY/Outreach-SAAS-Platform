import { randomUUID } from 'node:crypto';

const rawBaseUrl = (
  process.env.SMOKE_BASE_URL ?? 'http://localhost:3002'
).replace(/\/$/, '');
const apiBaseUrl = rawBaseUrl.endsWith('/api')
  ? rawBaseUrl
  : `${rawBaseUrl}/api`;
const credentials = {
  email: process.env.SMOKE_EMAIL ?? 'owner@oakstreetbakery.test',
  password: process.env.SMOKE_PASSWORD ?? 'ChangeMe123!',
};
const skipCheckout = process.env.SMOKE_SKIP_CHECKOUT === '1';
const keepTemp = process.env.SMOKE_KEEP_TEMP === '1';
const runId = `${Date.now()}-${randomUUID().slice(0, 8)}`;

const state = {
  cookies: new Map(),
  tempCategoryId: null,
  tempProductId: null,
  tempCustomerId: null,
};

function log(step, message) {
  console.log(`[${step}] ${message}`);
}

function updateCookies(response) {
  const setCookies =
    typeof response.headers.getSetCookie === 'function'
      ? response.headers.getSetCookie()
      : [];

  for (const cookie of setCookies) {
    const [pair] = cookie.split(';');
    const [name, ...rest] = pair.split('=');

    if (!name) {
      continue;
    }

    const value = rest.join('=');

    if (!value) {
      state.cookies.delete(name);
      continue;
    }

    state.cookies.set(name, value);
  }
}

function buildCookieHeader() {
  return Array.from(state.cookies.entries())
    .map(([name, value]) => `${name}=${value}`)
    .join('; ');
}

function buildHeaders(hasBody) {
  const headers = {
    Accept: 'application/json',
  };

  if (hasBody) {
    headers['Content-Type'] = 'application/json';
  }

  const cookieHeader = buildCookieHeader();

  if (cookieHeader) {
    headers.Cookie = cookieHeader;
  }

  if (hasBody && state.cookies.has('bk_csrf')) {
    headers['x-csrf-token'] = state.cookies.get('bk_csrf');
  }

  return headers;
}

async function apiRequest(path, options = {}) {
  const { method = 'GET', body, expectedStatus = [200, 201] } = options;
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method,
    headers: buildHeaders(body !== undefined || method !== 'GET'),
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  updateCookies(response);
  const contentType = response.headers.get('content-type') ?? '';
  const payload = contentType.includes('application/json')
    ? await response.json()
    : await response.text();

  if (!expectedStatus.includes(response.status)) {
    throw new Error(
      `${method} ${path} failed with ${response.status}: ${JSON.stringify(payload)}`,
    );
  }

  if (
    payload &&
    typeof payload === 'object' &&
    'success' in payload &&
    payload.success === false
  ) {
    throw new Error(`${method} ${path} returned application error`);
  }

  return payload;
}

function requireId(entity, label) {
  if (
    !entity ||
    typeof entity !== 'object' ||
    !('id' in entity) ||
    !entity.id
  ) {
    throw new Error(`${label} id was missing from the response`);
  }

  return entity.id;
}

function requireArray(value, label) {
  if (!Array.isArray(value)) {
    throw new Error(`${label} was not returned as an array`);
  }

  return value;
}

async function cleanup() {
  if (keepTemp || state.cookies.size === 0) {
    return;
  }

  if (state.tempProductId) {
    try {
      await apiRequest(`/menu/products/${state.tempProductId}`, {
        method: 'DELETE',
      });
      log('cleanup', `Deleted temp product ${state.tempProductId}`);
    } catch (error) {
      log('cleanup', `Product cleanup skipped: ${error.message}`);
    }
  }

  if (state.tempCategoryId) {
    try {
      await apiRequest(`/menu/categories/${state.tempCategoryId}`, {
        method: 'DELETE',
      });
      log('cleanup', `Deleted temp category ${state.tempCategoryId}`);
    } catch (error) {
      log('cleanup', `Category cleanup skipped: ${error.message}`);
    }
  }

  if (state.tempCustomerId) {
    try {
      await apiRequest(`/customers/${state.tempCustomerId}`, {
        method: 'DELETE',
      });
      log('cleanup', `Soft-deleted temp customer ${state.tempCustomerId}`);
    } catch (error) {
      log('cleanup', `Customer cleanup skipped: ${error.message}`);
    }
  }
}

async function main() {
  log('config', `API base URL: ${apiBaseUrl}`);
  log('config', `Checkout flow: ${skipCheckout ? 'skipped' : 'enabled'}`);

  const login = await apiRequest('/auth/login', {
    method: 'POST',
    body: credentials,
  });
  const authData = login.data ?? {};

  if (!state.cookies.has('bk_session')) {
    throw new Error('Session cookie missing from login response');
  }

  log('1', `Logged in as ${authData.user.email}`);

  const profile = await apiRequest('/bakery/profile');
  const bakery = profile.data;
  const bakerySlug = bakery?.slug;

  if (!bakerySlug) {
    throw new Error('Bakery slug missing from bakery profile response');
  }

  log('2', `Bakery profile fetched: ${profile.data.name}`);

  const publicMenu = await apiRequest(
    `/menu/products/public/${encodeURIComponent(bakerySlug)}?available=true`,
    {
      expectedStatus: [200],
    },
  );
  const publicProducts = requireArray(
    publicMenu.data?.products,
    'Public products',
  );
  log('3', `Public menu returned ${publicProducts.length} products`);

  const categories = await apiRequest('/menu/categories');
  log('4', `Admin categories returned ${categories.data.length} categories`);

  const createdCategory = await apiRequest('/menu/categories', {
    method: 'POST',
    body: {
      name: `Smoke Category ${runId}`,
      description: 'Temporary category created by the smoke test.',
      isActive: true,
      sortOrder: 999,
    },
  });
  state.tempCategoryId = requireId(createdCategory.data, 'Category');
  log('5', `Created temp category ${state.tempCategoryId}`);

  const updatedCategory = await apiRequest(
    `/menu/categories/${state.tempCategoryId}`,
    {
      method: 'PATCH',
      body: {
        description: 'Updated by the smoke test runner.',
        sortOrder: 998,
      },
    },
  );
  log('6', `Updated temp category ${updatedCategory.data.name}`);

  const createdProduct = await apiRequest('/menu/products', {
    method: 'POST',
    body: {
      categoryId: state.tempCategoryId,
      name: `Smoke Product ${runId}`,
      description: 'Temporary product created by the smoke test.',
      price: 8.5,
      compareAtPrice: 9.5,
      sku: `SMOKE-${runId}`,
      isAvailable: true,
      isFeatured: false,
      preparationTimeMinutes: 12,
      variants: [
        {
          name: 'Default Pack',
          price: 8.5,
          sku: `SMOKE-${runId}-DEFAULT`,
          isDefault: true,
          stockQuantity: 25,
        },
      ],
    },
  });
  state.tempProductId = requireId(createdProduct.data, 'Product');
  log('7', `Created temp product ${state.tempProductId}`);

  const defaultVariant =
    createdProduct.data.variants?.find((variant) => variant.isDefault) ??
    createdProduct.data.variants?.[0];

  if (!defaultVariant?.id) {
    throw new Error('Default product variant missing from product response');
  }

  const updatedProduct = await apiRequest(
    `/menu/products/${state.tempProductId}`,
    {
      method: 'PATCH',
      body: {
        price: 9.25,
        isFeatured: true,
        isPublished: true,
      },
    },
  );
  log('8', `Updated temp product price to ${updatedProduct.data.price}`);

  const inventorySummary = await apiRequest(
    `/menu/inventory/summary?search=${encodeURIComponent(`Smoke Product ${runId}`)}`,
  );
  const inventoryItem = inventorySummary.data.items.find(
    (product) => product.id === state.tempProductId,
  );

  if (!inventoryItem) {
    throw new Error('Created product was not returned by inventory summary');
  }

  log(
    '9',
    `Inventory summary returned ${inventorySummary.data.items.length} matching product(s)`,
  );

  const adjustedVariant = await apiRequest(
    `/menu/inventory/products/${state.tempProductId}/variants/${defaultVariant.id}/adjust`,
    {
      method: 'POST',
      body: {
        type: 'RESTOCK',
        quantityChange: 3,
        unitCost: 4.1,
        reason: 'Smoke test restock',
        reference: `SMOKE-${runId}`,
      },
    },
  );
  log(
    '10',
    `Adjusted default variant stock via inventory endpoint to ${adjustedVariant.data.stockQuantity}`,
  );

  const createdVariant = await apiRequest(
    `/menu/products/${state.tempProductId}/variants`,
    {
      method: 'POST',
      body: {
        name: 'Party Pack',
        price: 24,
        sku: `SMOKE-${runId}-PARTY`,
        stockQuantity: 8,
      },
    },
  );
  const createdVariantId = requireId(createdVariant.data, 'Variant');
  log('11', `Created extra variant ${createdVariantId}`);

  const updatedVariant = await apiRequest(
    `/menu/products/${state.tempProductId}/variants/${createdVariantId}`,
    {
      method: 'PATCH',
      body: {
        price: 25,
        stockQuantity: 10,
      },
    },
  );
  log('12', `Updated extra variant price to ${updatedVariant.data.price}`);

  await apiRequest(
    `/menu/products/${state.tempProductId}/variants/${createdVariantId}`,
    {
      method: 'DELETE',
    },
  );
  log('13', `Deleted extra variant ${createdVariantId}`);

  const inventoryMovements = await apiRequest(
    `/menu/inventory/products/${state.tempProductId}/movements?limit=5`,
  );

  if (
    !Array.isArray(inventoryMovements.data) ||
    inventoryMovements.data.length === 0
  ) {
    throw new Error('Inventory movement history was not returned');
  }

  log(
    '14',
    `Inventory movement history returned ${inventoryMovements.data.length} entry/entries`,
  );

  const publicSearch = await apiRequest(
    `/menu/products/public/${encodeURIComponent(bakerySlug)}?search=${encodeURIComponent(`Smoke Product ${runId}`)}`,
    {
      expectedStatus: [200],
    },
  );
  const publicSearchProducts = requireArray(
    publicSearch.data?.products,
    'Public product search results',
  );

  if (
    !publicSearchProducts.some((product) => product.id === state.tempProductId)
  ) {
    throw new Error('Created product was not returned by the public search');
  }

  log(
    '15',
    `Public search returned ${publicSearchProducts.length} matching product(s)`,
  );

  if (skipCheckout) {
    log('done', 'Catalog smoke test completed successfully');
    return;
  }

  const createdCustomer = await apiRequest('/customers', {
    method: 'POST',
    body: {
      name: `Smoke Customer ${runId}`,
      email: `smoke-${runId}@example.test`,
      phone: '+15550001111',
      city: 'Austin',
      country: 'USA',
      notes: 'Temporary customer created by the smoke test.',
    },
  });
  state.tempCustomerId = requireId(createdCustomer.data, 'Customer');
  log('16', `Created temp customer ${state.tempCustomerId}`);

  const createdOrder = await apiRequest('/orders', {
    method: 'POST',
    body: {
      customerId: state.tempCustomerId,
      deliveryType: 'PICKUP',
      notes: 'Temporary order created by the smoke test.',
      items: [
        {
          productId: state.tempProductId,
          productVariantId: defaultVariant.id,
          quantity: 2,
        },
      ],
    },
  });
  const orderId = requireId(createdOrder.data, 'Order');
  log('17', `Created order ${createdOrder.data.orderNumber}`);

  const paymentIntent = await apiRequest('/payments/intents', {
    method: 'POST',
    body: {
      orderId,
      provider: 'STRIPE',
      metadata: {
        source: 'smoke-test',
      },
    },
  });
  const paymentId = requireId(paymentIntent.data.payment, 'Payment');
  const providerPaymentId =
    paymentIntent.data.gateway?.providerPaymentId ??
    paymentIntent.data.payment?.providerPaymentId;

  if (!providerPaymentId) {
    throw new Error('Provider payment id missing from payment intent response');
  }

  log('18', `Created payment intent ${providerPaymentId}`);

  const verifiedPayment = await apiRequest('/payments/verify', {
    method: 'POST',
    body: {
      paymentId,
      providerPaymentId,
      successful: true,
      metadata: {
        verifiedBy: 'smoke-test',
      },
    },
  });
  log('19', `Verified payment with status ${verifiedPayment.data.status}`);

  const analytics = await apiRequest('/analytics/overview');
  log(
    '20',
    `Analytics overview returned totalOrders=${analytics.data.totalOrders} totalSales=${analytics.data.totalSales}`,
  );

  const paidOrders = await apiRequest('/orders?paymentStatus=PAID');
  log('21', `Paid order query returned ${paidOrders.data.length} order(s)`);

  log('done', 'Full smoke test completed successfully');
}

try {
  await main();
} catch (error) {
  console.error(`[error] ${error.message}`);
  process.exitCode = 1;
} finally {
  await cleanup();
}
