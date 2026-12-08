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

test('Auth 1 & 12: Successful customer registration hashes password, forces customer role, and omits password', async (t) => {
  let storedDoc;
  t.mock.method(Customer, 'create', async (doc) => {
    storedDoc = doc;
    return {
      _id: 'cust-rahul',
      name: doc.name,
      email: doc.email,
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
        name: '  Rahul  ',
        email: '  Citizen.Rahul@Example.COM  ',
        password: 'Rahul@123',
        phone: '9876543210',
        role: 'admin', // must be ignored
      }),
    });

    const body = await res.json();
    assert.equal(res.status, 201);
    assert.equal(body.success, true);
    assert.equal(body.data.name, 'Rahul');
    assert.equal(body.data.email, 'citizen.rahul@example.com');
    assert.equal(body.data.role, 'customer');
    assert.equal(body.data.password, undefined);
    assert.equal(storedDoc.role, 'customer');
    assert.equal(await bcrypt.compare('Rahul@123', storedDoc.password), true);
  });
});

test('Auth 2: Duplicate email registration returns 409', async (t) => {
  t.mock.method(Customer, 'create', async () => {
    const err = new Error('Duplicate key');
    err.code = 11000;
    err.keyValue = { email: 'citizen.rahul@example.com' };
    throw err;
  });

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Rahul',
        email: 'citizen.rahul@example.com',
        password: 'Rahul@123',
      }),
    });
    assert.equal(res.status, 409);
  });
});

test('Auth 3, 7 & 12: Successful customer login returns valid 1h JWT and never exposes password', async (t) => {
  const hash = await bcrypt.hash('Rahul@123', 10);
  t.mock.method(Customer, 'findOne', () => ({
    select: async () => ({
      _id: 'cust-rahul',
      name: 'Rahul',
      email: 'citizen.rahul@example.com',
      phone: '9876543210',
      role: 'customer',
      password: hash,
    }),
  }));

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: '  CITIZEN.RAHUL@EXAMPLE.COM ',
        password: 'Rahul@123',
      }),
    });

    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.success, true);
    assert.ok(body.token);
    assert.equal(body.data.role, 'customer');
    assert.equal(body.data.password, undefined);

    const decoded = jwt.verify(body.token, process.env.JWT_SECRET);
    assert.equal(decoded.id, 'cust-rahul');
    assert.equal(decoded.role, 'customer');
    assert.equal(decoded.email, 'citizen.rahul@example.com');
    assert.equal(decoded.exp - decoded.iat, 3600);
  });
});

test('Auth 4: Incorrect password returns 401', async (t) => {
  const hash = await bcrypt.hash('Rahul@123', 10);
  t.mock.method(Customer, 'findOne', () => ({
    select: async () => ({
      _id: 'cust-rahul',
      email: 'citizen.rahul@example.com',
      role: 'customer',
      password: hash,
    }),
  }));

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'citizen.rahul@example.com',
        password: 'WrongPassword',
      }),
    });
    const body = await res.json();
    assert.equal(res.status, 401);
    assert.equal(body.message, 'Invalid email or password');
  });
});

test('Auth 5: Unknown email returns 401', async (t) => {
  t.mock.method(Customer, 'findOne', () => ({
    select: async () => null,
  }));

  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'unknown@example.com',
        password: 'SomePassword',
      }),
    });
    assert.equal(res.status, 401);
  });
});

test('Auth 6: Missing email or password returns 400 on login and register', async () => {
  await withServer(async (baseUrl) => {
    const loginMissing = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'citizen.rahul@example.com' }),
    });
    assert.equal(loginMissing.status, 400);

    const registerMissing = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'citizen.rahul@example.com' }),
    });
    assert.equal(registerMissing.status, 400);
  });
});

test('Auth 8, 9, 10 & 11: JWT verification, customer route, agent route, and customer denied on agent route', async (t) => {
  const customerToken = jwt.sign(
    { id: 'cust-rahul', role: 'customer', email: 'citizen.rahul@example.com' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
  const agentToken = jwt.sign(
    { id: 'agent-1', role: 'agent', email: 'agent@swiftparcel.com' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );

  t.mock.method(Parcel, 'find', () => ({
    sort() {
      return this;
    },
    async populate() {
      return [];
    },
  }));

  t.mock.method(Hub, 'findById', async () => ({
    _id: 'hub-1',
    isOperational: true,
    async save() {
      return this;
    },
  }));

  await withServer(async (baseUrl) => {
    // 8. Missing/invalid JWT -> 401
    const unauthRes = await fetch(`${baseUrl}/api/v1/parcels/my`);
    assert.equal(unauthRes.status, 401);

    const badJwtRes = await fetch(`${baseUrl}/api/v1/parcels/my`, {
      headers: { Authorization: 'Bearer invalid.jwt.value' },
    });
    assert.equal(badJwtRes.status, 401);

    // 9. Customer protected route -> 200
    const custRes = await fetch(`${baseUrl}/api/v1/parcels/my`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert.equal(custRes.status, 200);

    // 11. Customer denied access to agent-only route -> 403
    const custOnAgentRes = await fetch(`${baseUrl}/api/v1/hubs/hub-1`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert.equal(custOnAgentRes.status, 403);

    // 10. Agent protected route -> 200
    const agentRes = await fetch(`${baseUrl}/api/v1/hubs/hub-1`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${agentToken}` },
    });
    assert.equal(agentRes.status, 200);
  });
});

test('Auth 13: Register validates email/phone format, accepts empty optional phone, and hides sensitive DB/500 errors', async (t) => {
  await withServer(async (baseUrl) => {
    const badEmailRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test User',
        email: 'not-an-email',
        password: 'Password123',
      }),
    });
    assert.equal(badEmailRes.status, 400);

    const badPhoneRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test User',
        email: 'valid@example.com',
        password: 'Password123',
        phone: 'abc',
      }),
    });
    assert.equal(badPhoneRes.status, 400);
  });

  t.mock.method(Customer, 'create', async (doc) => ({
    _id: 'cust-empty-phone',
    name: doc.name,
    email: doc.email,
    phone: doc.phone,
    role: doc.role,
  }));

  await withServer(async (baseUrl) => {
    const emptyPhoneRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'No Phone User',
        email: 'nophone@example.com',
        password: 'Password123',
        phone: '',
      }),
    });
    const emptyPhoneBody = await emptyPhoneRes.json();
    assert.equal(emptyPhoneRes.status, 201);
    assert.equal(emptyPhoneBody.data.phone, undefined);
  });

  // Database connection error -> 503 with safe message (no Atlas hostname leaked)
  t.mock.method(Customer, 'create', async () => {
    const err = new Error(
      'connection to ac-ke69ejz-shard-00-01.y5ebavj.mongodb.net failed'
    );
    err.name = 'MongoNetworkError';
    throw err;
  });

  await withServer(async (baseUrl) => {
    const dbErrRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test User',
        email: 'valid@example.com',
        password: 'Password123',
      }),
    });
    const dbErrBody = await dbErrRes.json();
    assert.equal(dbErrRes.status, 503);
    assert.equal(dbErrBody.success, false);
    assert.doesNotMatch(dbErrBody.message, /mongodb\.net/);
  });

  // Unexpected server error -> 500 without leaking internal error details
  t.mock.method(Customer, 'create', async () => {
    throw new Error('Internal secret detail');
  });

  await withServer(async (baseUrl) => {
    const errRes = await fetch(`${baseUrl}/api/v1/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Test User',
        email: 'valid2@example.com',
        password: 'Password123',
      }),
    });
    const errBody = await errRes.json();
    assert.equal(errRes.status, 500);
    assert.equal(errBody.message, 'Internal server error');
  });
});
