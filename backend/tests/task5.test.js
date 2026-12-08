const test = require('node:test');
const assert = require('node:assert/strict');
const EventEmitter = require('events');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-swiftparcel-secret';

const app = require('../server');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const parcelEvents = require('../events/parcelEvents');
const { handleParcelBooked } = require('../listeners/notificationListener');
const { cache, HUBS_CACHE_KEY, HUBS_CACHE_TTL_SECONDS } = require('../utils/cache');

async function withServer(fn) {
  const server = await new Promise((resolve) => {
    const instance = app.listen(0, () => resolve(instance));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('Hub cache config uses key hubs:all with 60s TTL and shared EventEmitter has one listener', () => {
  assert.equal(HUBS_CACHE_KEY, 'hubs:all');
  assert.equal(HUBS_CACHE_TTL_SECONDS, 60);
  assert.ok(parcelEvents instanceof EventEmitter);

  // Re-requiring notificationListener must not duplicate the listener
  require('../listeners/notificationListener');
  assert.equal(parcelEvents.listenerCount('parcel-booked'), 1);
});

test('GET /api/v1/hubs returns X-Cache: MISS then HIT, invalidates on PATCH, and returns updated data on next MISS', async (t) => {
  cache.flushAll();

  const agentToken = jwt.sign(
    { id: 'agent-1', role: 'agent' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );

  let dbHubs = [
    {
      _id: 'hub-1',
      name: 'Ahmedabad Central Hub',
      city: 'Ahmedabad',
      pincode: '380001',
      isOperational: true,
    },
  ];

  let findCalls = 0;
  t.mock.method(Hub, 'find', () => ({
    sort: async () => {
      findCalls += 1;
      return dbHubs.map((h) => ({ ...h }));
    },
  }));

  t.mock.method(Hub, 'findById', async (id) => {
    const target = dbHubs.find((h) => h._id === id);
    if (!target) return null;
    return {
      ...target,
      async save() {
        target.isOperational = this.isOperational;
        return this;
      },
    };
  });

  await withServer(async (baseUrl) => {
    // 1. First GET -> MISS
    const res1 = await fetch(`${baseUrl}/api/v1/hubs`);
    const body1 = await res1.json();
    assert.equal(res1.status, 200);
    assert.equal(res1.headers.get('x-cache'), 'MISS');
    assert.equal(findCalls, 1);
    assert.equal(body1.data[0].isOperational, true);

    // 2. Second GET -> HIT (no DB query)
    const res2 = await fetch(`${baseUrl}/api/v1/hubs`);
    const body2 = await res2.json();
    assert.equal(res2.status, 200);
    assert.equal(res2.headers.get('x-cache'), 'HIT');
    assert.equal(findCalls, 1);
    assert.equal(body2.data[0].isOperational, true);

    // 3. Agent updates hub -> invalidates cache
    const patchRes = await fetch(`${baseUrl}/api/v1/hubs/hub-1`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${agentToken}` },
    });
    const patchBody = await patchRes.json();
    assert.equal(patchRes.status, 200);
    assert.equal(patchBody.data.isOperational, false);
    assert.equal(cache.get(HUBS_CACHE_KEY), undefined);

    // 4. Next GET after update -> MISS with updated hub
    const res3 = await fetch(`${baseUrl}/api/v1/hubs`);
    const body3 = await res3.json();
    assert.equal(res3.status, 200);
    assert.equal(res3.headers.get('x-cache'), 'MISS');
    assert.equal(findCalls, 2);
    assert.equal(body3.data[0].isOperational, false);
  });
});

test('Failed PATCH /api/v1/hubs/:id does not invalidate cached hubs', async (t) => {
  cache.flushAll();

  const agentToken = jwt.sign(
    { id: 'agent-1', role: 'agent' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );

  cache.set(HUBS_CACHE_KEY, [{ _id: 'hub-1', isOperational: true }], 60);

  t.mock.method(Hub, 'findById', async () => ({
    _id: 'hub-1',
    isOperational: true,
    async save() {
      throw new Error('DB write failure');
    },
  }));

  await withServer(async (baseUrl) => {
    const patchRes = await fetch(`${baseUrl}/api/v1/hubs/hub-1`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${agentToken}` },
    });
    assert.equal(patchRes.status, 500);
    assert.ok(cache.get(HUBS_CACHE_KEY));
  });
});

test('POST /api/v1/parcels emits parcel-booked with required fields and returns HTTP 201 immediately without waiting 2s', async (t) => {
  const customerToken = jwt.sign(
    { id: 'cust-99', role: 'customer', email: 'riya@example.com' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );

  t.mock.method(Hub, 'findById', async () => ({ _id: 'hub-1', isOperational: true }));
  t.mock.method(Parcel, 'exists', async () => null);
  t.mock.method(Parcel, 'create', async (doc) => ({ _id: 'parcel-99', ...doc }));

  const emittedPayloads = [];
  const captureListener = (payload) => {
    emittedPayloads.push(payload);
  };
  parcelEvents.on('parcel-booked', captureListener);

  const logs = [];
  t.mock.method(console, 'log', (msg) => logs.push(msg));

  try {
    await withServer(async (baseUrl) => {
      const startMs = Date.now();
      const res = await fetch(`${baseUrl}/api/v1/parcels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify({
          originHubId: 'hub-1',
          destinationCity: 'Pune',
          weightKg: 3,
          serviceType: 'express',
        }),
      });
      const elapsedMs = Date.now() - startMs;
      const body = await res.json();

      assert.equal(res.status, 201);
      assert.equal(body.success, true);
      assert.ok(elapsedMs < 1000, `Expected immediate response, took ${elapsedMs}ms`);
      assert.equal(emittedPayloads.length, 1);
      assert.equal(emittedPayloads[0].trackingId, body.data.trackingId);
      assert.equal(emittedPayloads[0].destinationCity, 'Pune');
      assert.equal(emittedPayloads[0].customerEmail, 'riya@example.com');
    });

    // Wait for the ~2s simulated SMS notification to finish so logs are verified cleanly
    await new Promise((resolve) => setTimeout(resolve, 2100));

    assert.ok(logs.some((line) => line.includes('[NOTIFY] start')));
    assert.ok(logs.some((line) => line.includes('[NOTIFY] done')));
  } finally {
    parcelEvents.off('parcel-booked', captureListener);
  }
});

test('POST /api/v1/parcels does not emit parcel-booked when saving parcel fails', async (t) => {
  const customerToken = jwt.sign(
    { id: 'cust-99', role: 'customer', email: 'riya@example.com' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );

  t.mock.method(Hub, 'findById', async () => ({ _id: 'hub-1', isOperational: true }));
  t.mock.method(Parcel, 'exists', async () => null);
  t.mock.method(Parcel, 'create', async () => {
    throw new Error('Database insert error');
  });

  let emitCount = 0;
  const spy = () => {
    emitCount += 1;
  };
  parcelEvents.on('parcel-booked', spy);

  try {
    await withServer(async (baseUrl) => {
      const res = await fetch(`${baseUrl}/api/v1/parcels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify({
          originHubId: 'hub-1',
          destinationCity: 'Pune',
          weightKg: 3,
          serviceType: 'standard',
        }),
      });
      assert.equal(res.status, 500);
      assert.equal(emitCount, 0);
    });
  } finally {
    parcelEvents.off('parcel-booked', spy);
  }
});

test('notificationListener catches and logs errors without crashing the server', async (t) => {
  const errorLogs = [];
  t.mock.method(console, 'error', (msg) => errorLogs.push(msg));

  // Missing required payload fields triggers error inside handleParcelBooked
  await assert.doesNotReject(() => handleParcelBooked({ trackingId: 'SP-ERR' }, 10));
  assert.ok(errorLogs.some((line) => line.includes('[NOTIFY] error')));
});
