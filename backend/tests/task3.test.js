const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-swiftparcel-secret';

const app = require('../server');
const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');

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

test('POST /api/v1/auth/register forces role=customer, hashes password, and omits password hash', async (t) => {
  let savedPayload;
  t.mock.method(Customer, 'create', async (doc) => {
    savedPayload = doc;
    return {
      _id: 'cust-101',
      name: doc.name,
      email: doc.email.toLowerCase(),
      phone: doc.phone,
      role: doc.role,
      password: doc.password,
    };
  });

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Riya Shah',
        email: 'Riya@Example.com',
        password: 'Password123!',
        phone: '9876543210',
        role: 'agent', // should be ignored
      }),
    });

    const body = await res.json();
    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    assert.equal(body.data.role, 'customer');
    assert.equal(body.data.password, undefined);
    assert.equal(savedPayload.role, 'customer');
    assert.notEqual(savedPayload.password, 'Password123!');
    assert.equal(await bcrypt.compare('Password123!', savedPayload.password), true);
  });
});

test('POST /api/v1/auth/register maps duplicate email error 11000 to HTTP 409', async (t) => {
  t.mock.method(Customer, 'create', async () => {
    const err = new Error('Duplicate key');
    err.code = 11000;
    err.keyValue = { email: 'riya@example.com' };
    throw err;
  });

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Riya Shah',
        email: 'riya@example.com',
        password: 'Password123!',
      }),
    });

    const body = await res.json();
    assert.equal(res.status, 409);
    assert.equal(body.success, false);
  });
});

test('POST /api/v1/auth/login verifies password, issues 1h JWT, and rejects bad password with 401', async (t) => {
  const passwordHash = await bcrypt.hash('SecretPass1', 10);
  t.mock.method(Customer, 'findOne', () => ({
    select: async () => ({
      _id: 'cust-101',
      name: 'Riya Shah',
      email: 'riya@example.com',
      phone: '9876543210',
      role: 'customer',
      password: passwordHash,
    }),
  }));

  await withServer(async (baseUrl) => {
    const okRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'riya@example.com', password: 'SecretPass1' }),
    });
    const okBody = await okRes.json();
    assert.equal(okRes.status, 200);
    assert.equal(okBody.data.password, undefined);

    const decoded = jwt.verify(okBody.token, process.env.JWT_SECRET);
    assert.equal(decoded.id, 'cust-101');
    assert.equal(decoded.role, 'customer');
    assert.equal(decoded.exp - decoded.iat, 3600);

    const badRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'riya@example.com', password: 'WrongPassword' }),
    });
    assert.equal(badRes.status, 401);
  });
});

test('authGuard rejects missing, invalid, and expired JWTs with 401', async () => {
  const expiredToken = jwt.sign(
    { id: 'cust-101', role: 'customer' },
    process.env.JWT_SECRET,
    { expiresIn: -10 }
  );

  await withServer(async (baseUrl) => {
    const missingRes = await fetch(`${baseUrl}/api/v1/parcels/my`);
    assert.equal(missingRes.status, 401);

    const invalidRes = await fetch(`${baseUrl}/api/v1/parcels/my`, {
      headers: { Authorization: 'Bearer not.a.valid.token' },
    });
    assert.equal(invalidRes.status, 401);

    const expiredRes = await fetch(`${baseUrl}/api/v1/parcels/my`, {
      headers: { Authorization: `Bearer ${expiredToken}` },
    });
    assert.equal(expiredRes.status, 401);
  });
});

test('GET /api/v1/hubs returns hubs and PATCH /api/v1/hubs/:id enforces agent role', async (t) => {
  const customerToken = jwt.sign({ id: 'cust-1', role: 'customer' }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });
  const agentToken = jwt.sign({ id: 'agent-1', role: 'agent' }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });

  t.mock.method(Hub, 'find', () => ({
    sort: async () => [{ _id: 'hub-1', name: 'Ahmedabad Hub', city: 'Ahmedabad', isOperational: true }],
  }));

  const fakeHub = {
    _id: 'hub-1',
    name: 'Ahmedabad Hub',
    isOperational: true,
    async save() {
      return this;
    },
  };
  t.mock.method(Hub, 'findById', async () => fakeHub);

  await withServer(async (baseUrl) => {
    const listRes = await fetch(`${baseUrl}/api/v1/hubs`);
    const listBody = await listRes.json();
    assert.equal(listRes.status, 200);
    assert.equal(listBody.data.length, 1);

    const forbiddenRes = await fetch(`${baseUrl}/api/v1/hubs/hub-1`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert.equal(forbiddenRes.status, 403);

    const agentRes = await fetch(`${baseUrl}/api/v1/hubs/hub-1`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${agentToken}` },
    });
    const agentBody = await agentRes.json();
    assert.equal(agentRes.status, 200);
    assert.equal(agentBody.data.isOperational, false);
  });
});

test('POST /api/v1/parcels validates input, rejects missing/non-operational hub with 400, and creates parcel with 201', async (t) => {
  const customerToken = jwt.sign({ id: 'cust-1', role: 'customer' }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });

  let hubLookupCalls = 0;
  t.mock.method(Hub, 'findById', async (id) => {
    hubLookupCalls += 1;
    if (id === 'hub-missing') return null;
    if (id === 'hub-down') return { _id: id, isOperational: false };
    return { _id: id, isOperational: true };
  });

  t.mock.method(Parcel, 'exists', async () => null);
  t.mock.method(Parcel, 'create', async (doc) => ({ _id: 'parcel-1', ...doc }));
  t.mock.method(Customer, 'findById', () => ({
    select: async () => ({ email: 'cust1@example.com' }),
  }));

  await withServer(async (baseUrl) => {
    // validateParcel fails before DB operations
    const badInputRes = await fetch(`${baseUrl}/api/v1/parcels`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        originHubId: 'hub-ok',
        destinationCity: '',
        weightKg: 50,
        serviceType: 'overnight',
      }),
    });
    assert.equal(badInputRes.status, 400);
    assert.equal(hubLookupCalls, 0);

    // Missing hub -> 400
    const missingHubRes = await fetch(`${baseUrl}/api/v1/parcels`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        originHubId: 'hub-missing',
        destinationCity: 'Mumbai',
        weightKg: 2,
        serviceType: 'express',
      }),
    });
    assert.equal(missingHubRes.status, 400);

    // Non-operational hub -> 400
    const downHubRes = await fetch(`${baseUrl}/api/v1/parcels`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        originHubId: 'hub-down',
        destinationCity: 'Mumbai',
        weightKg: 2,
        serviceType: 'express',
      }),
    });
    assert.equal(downHubRes.status, 400);

    // Valid parcel -> 201 with server-calculated charge (50 + 20*2)*1.5 = 135
    const okRes = await fetch(`${baseUrl}/api/v1/parcels`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({
        originHubId: 'hub-ok',
        destinationCity: 'Mumbai',
        weightKg: 2,
        serviceType: 'express',
      }),
    });
    const okBody = await okRes.json();
    assert.equal(okRes.status, 201);
    assert.equal(okBody.data.charge, 135);
    assert.equal(okBody.data.status, 'booked');
    assert.match(okBody.data.trackingId, /^SP-/);
  });
});

test('GET /api/v1/parcels/my filters by req.user.id, sorts newest first, and populates originHubId', async (t) => {
  const customerToken = jwt.sign({ id: 'cust-42', role: 'customer' }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });

  let capturedFilter;
  let capturedSort;
  let capturedPopulate;
  t.mock.method(Parcel, 'find', (filter) => {
    capturedFilter = filter;
    return {
      sort(sortArg) {
        capturedSort = sortArg;
        return this;
      },
      async populate(path, select) {
        capturedPopulate = { path, select };
        return [{ _id: 'p-1', trackingId: 'SP-1', customerId: 'cust-42' }];
      },
    };
  });

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/v1/parcels/my`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.deepEqual(capturedFilter, { customerId: 'cust-42' });
    assert.deepEqual(capturedSort, { createdAt: -1 });
    assert.deepEqual(capturedPopulate, { path: 'originHubId', select: 'name city' });
    assert.equal(body.data.length, 1);
  });
});

test('PATCH /api/v1/parcels/:id/cancel enforces owner (403) and booked status (400)', async (t) => {
  const ownerToken = jwt.sign({ id: 'cust-1', role: 'customer' }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });
  const otherToken = jwt.sign({ id: 'cust-2', role: 'customer' }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });

  const bookedParcel = {
    _id: 'p-1',
    customerId: 'cust-1',
    status: 'booked',
    async save() {
      return this;
    },
  };
  const transitParcel = {
    _id: 'p-2',
    customerId: 'cust-1',
    status: 'in-transit',
    async save() {
      return this;
    },
  };

  t.mock.method(Parcel, 'findById', async (id) =>
    id === 'p-1' ? bookedParcel : id === 'p-2' ? transitParcel : null
  );

  await withServer(async (baseUrl) => {
    // Another customer -> 403
    const otherRes = await fetch(`${baseUrl}/api/v1/parcels/p-1/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${otherToken}` },
    });
    assert.equal(otherRes.status, 403);

    // Non-booked parcel -> 400
    const nonBookedRes = await fetch(`${baseUrl}/api/v1/parcels/p-2/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    assert.equal(nonBookedRes.status, 400);

    // Owner cancels booked parcel -> 200
    const okRes = await fetch(`${baseUrl}/api/v1/parcels/p-1/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${ownerToken}` },
    });
    const okBody = await okRes.json();
    assert.equal(okRes.status, 200);
    assert.equal(okBody.data.status, 'cancelled');
  });
});

test('PATCH /api/v1/parcels/:id/status enforces agent role and forward-only transitions', async (t) => {
  const customerToken = jwt.sign({ id: 'cust-1', role: 'customer' }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });
  const agentToken = jwt.sign({ id: 'agent-1', role: 'agent' }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });

  const parcel = {
    _id: 'p-1',
    status: 'booked',
    async save() {
      return this;
    },
  };
  t.mock.method(Parcel, 'findById', async () => parcel);

  await withServer(async (baseUrl) => {
    // Customer forbidden -> 403
    const custRes = await fetch(`${baseUrl}/api/v1/parcels/p-1/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${customerToken}`,
      },
      body: JSON.stringify({ status: 'in-transit' }),
    });
    assert.equal(custRes.status, 403);

    // Skipped transition -> 400
    const skipRes = await fetch(`${baseUrl}/api/v1/parcels/p-1/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${agentToken}`,
      },
      body: JSON.stringify({ status: 'delivered' }),
    });
    assert.equal(skipRes.status, 400);

    // Valid forward transitions: booked -> in-transit -> out-for-delivery -> delivered
    for (const nextStatus of ['in-transit', 'out-for-delivery', 'delivered']) {
      const okRes = await fetch(`${baseUrl}/api/v1/parcels/p-1/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${agentToken}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const okBody = await okRes.json();
      assert.equal(okRes.status, 200);
      assert.equal(okBody.data.status, nextStatus);
    }

    // Backward transition -> 400
    const backRes = await fetch(`${baseUrl}/api/v1/parcels/p-1/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${agentToken}`,
      },
      body: JSON.stringify({ status: 'in-transit' }),
    });
    assert.equal(backRes.status, 400);
  });
});

test('requestLogger logs [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms] and unknown routes return 404 JSON', async (t) => {
  const logs = [];
  t.mock.method(console, 'log', (msg) => logs.push(msg));

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/v1/does-not-exist`);
    const body = await res.json();
    assert.equal(res.status, 404);
    assert.equal(body.success, false);
  });

  assert.ok(
    logs.some((line) =>
      /^\[GET\] \[\/api\/v1\/does-not-exist\] \[404\] \[\d+ ms\]$/.test(line)
    )
  );
});
