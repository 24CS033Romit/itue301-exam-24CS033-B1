const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.JWT_SECRET = 'test-swiftparcel-secret';

const app = require('../server');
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

test('GET /api/v1/parcels enforces agent auth (401/403) and returns sanitized parcel list', async (t) => {
  const customerToken = jwt.sign(
    { id: 'cust-1', role: 'customer' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
  const agentToken = jwt.sign(
    { id: 'agent-1', role: 'agent' },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );

  let capturedSelect = '';
  let capturedSort = null;
  let capturedPopulate = null;
  t.mock.method(Parcel, 'find', () => ({
    select(fields) {
      capturedSelect = fields;
      return this;
    },
    sort(sortArg) {
      capturedSort = sortArg;
      return this;
    },
    async populate(path, select) {
      capturedPopulate = { path, select };
      return [
        {
          _id: 'p-10',
          trackingId: 'SP-1001',
          destinationCity: 'Mumbai',
          weightKg: 2.5,
          serviceType: 'express',
          status: 'booked',
          charge: 150,
          originHubId: { _id: 'hub-1', name: 'Ahmedabad Central Hub', city: 'Ahmedabad' },
        },
      ];
    },
  }));

  await withServer(async (baseUrl) => {
    const unauthRes = await fetch(`${baseUrl}/api/v1/parcels`);
    assert.equal(unauthRes.status, 401);

    const custRes = await fetch(`${baseUrl}/api/v1/parcels`, {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert.equal(custRes.status, 403);

    const agentRes = await fetch(`${baseUrl}/api/v1/parcels`, {
      headers: { Authorization: `Bearer ${agentToken}` },
    });
    const body = await agentRes.json();

    assert.equal(agentRes.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.length, 1);
    assert.equal(body.data[0].trackingId, 'SP-1001');
    assert.equal(body.data[0].customerId, undefined);
    assert.ok(!capturedSelect.includes('customerId'));
    assert.deepEqual(capturedSort, { createdAt: -1 });
    assert.deepEqual(capturedPopulate, { path: 'originHubId', select: 'name city' });
  });
});
