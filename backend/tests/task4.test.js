const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const Customer = require('../models/Customer');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');
const { SEED_HUBS } = require('../seed');
const {
  calculateCharge,
  assertOperationalHub,
  ensureOperationalOriginHub,
  generateTrackingId,
  generateUniqueTrackingId,
  assertCanCancel,
  assertValidStatusTransition,
} = require('../utils/parcelRules');
const { mapDatabaseError, errorHandler } = require('../middleware/errorHandler');

test('Customer schema enforces required fields, lowercase email, select:false password, and role enum', async () => {
  const validCustomer = new Customer({
    name: 'Aarav Patel',
    email: 'AARAV@EXAMPLE.COM',
    password: 'hashed_password_123',
    phone: '9876543210',
  });

  await validCustomer.validate();
  assert.equal(validCustomer.email, 'aarav@example.com');
  assert.equal(validCustomer.role, 'customer');
  assert.equal(Customer.schema.path('password').options.select, false);
  assert.equal(Customer.schema.path('email').options.unique, true);
  assert.equal(Customer.schema.options.timestamps, true);

  const invalidCustomer = new Customer({ role: 'superadmin' });
  await assert.rejects(
    () => invalidCustomer.validate(),
    (err) => {
      assert.equal(err.name, 'ValidationError');
      assert.ok(err.errors.name);
      assert.ok(err.errors.email);
      assert.ok(err.errors.password);
      assert.ok(err.errors.role);
      return true;
    }
  );
});

test('Hub schema validates 6-digit pincode and defaults isOperational to true', async () => {
  const validHub = new Hub({
    name: 'Ahmedabad Hub',
    city: 'Ahmedabad',
    pincode: '380001',
  });

  await validHub.validate();
  assert.equal(validHub.isOperational, true);
  assert.equal(Hub.schema.options.timestamps, true);

  const badPincodeHub = new Hub({
    name: 'Invalid Hub',
    city: 'Surat',
    pincode: '3950',
  });
  await assert.rejects(
    () => badPincodeHub.validate(),
    (err) => Boolean(err.errors.pincode)
  );

  const alphaPincodeHub = new Hub({
    name: 'Alpha Hub',
    city: 'Surat',
    pincode: '39500A',
  });
  await assert.rejects(
    () => alphaPincodeHub.validate(),
    (err) => Boolean(err.errors.pincode)
  );
});

test('Parcel schema enforces weight bounds, defaults, and compound index', async () => {
  const validParcel = new Parcel({
    trackingId: 'SP-TEST-001',
    customerId: new mongoose.Types.ObjectId(),
    originHubId: new mongoose.Types.ObjectId(),
    destinationCity: 'Mumbai',
    weightKg: 2.5,
    charge: 100,
  });

  await validParcel.validate();
  assert.equal(validParcel.serviceType, 'standard');
  assert.equal(validParcel.status, 'booked');
  assert.equal(Parcel.schema.path('trackingId').options.unique, true);
  assert.equal(Parcel.schema.options.timestamps, true);

  const tooLight = new Parcel({
    trackingId: 'SP-TEST-002',
    customerId: new mongoose.Types.ObjectId(),
    originHubId: new mongoose.Types.ObjectId(),
    destinationCity: 'Mumbai',
    weightKg: 0.05,
  });
  await assert.rejects(
    () => tooLight.validate(),
    (err) => Boolean(err.errors.weightKg)
  );

  const tooHeavy = new Parcel({
    trackingId: 'SP-TEST-003',
    customerId: new mongoose.Types.ObjectId(),
    originHubId: new mongoose.Types.ObjectId(),
    destinationCity: 'Mumbai',
    weightKg: 30.5,
  });
  await assert.rejects(
    () => tooHeavy.validate(),
    (err) => Boolean(err.errors.weightKg)
  );

  const negativeCharge = new Parcel({
    trackingId: 'SP-TEST-004',
    customerId: new mongoose.Types.ObjectId(),
    originHubId: new mongoose.Types.ObjectId(),
    destinationCity: 'Mumbai',
    weightKg: 2,
    charge: -10,
  });
  await assert.rejects(
    () => negativeCharge.validate(),
    (err) => Boolean(err.errors.charge)
  );

  const indexes = Parcel.schema.indexes();
  const hasCompoundIndex = indexes.some(
    ([fields]) => fields.customerId === 1 && fields.createdAt === -1
  );
  assert.equal(hasCompoundIndex, true);
});

test('Seed hubs include at least 3 hubs and at least 1 non-operational hub', async () => {
  assert.ok(SEED_HUBS.length >= 3);
  assert.ok(SEED_HUBS.some((hub) => hub.isOperational === false));

  for (const hubData of SEED_HUBS) {
    const hub = new Hub(hubData);
    await hub.validate();
  }
});

test('calculateCharge computes standard and express fares rounded to nearest rupee', () => {
  assert.equal(calculateCharge(2, 'standard'), 90);
  assert.equal(calculateCharge(2, 'express'), 135);
  assert.equal(calculateCharge(1.25, 'express'), 113); // (50 + 25) * 1.5 = 112.5 -> 113
  assert.throws(() => calculateCharge(0, 'standard'), /0\.1 kg and 30 kg/);
  assert.throws(() => calculateCharge(35, 'express'), /0\.1 kg and 30 kg/);
});

test('Business rules validate operational hubs, tracking IDs, cancellation, and forward-only transitions', async () => {
  assert.throws(() => assertOperationalHub(null), /Origin hub not found/);
  assert.throws(
    () => assertOperationalHub({ name: 'Down Hub', isOperational: false }),
    /not operational/
  );
  assert.equal(
    assertOperationalHub({ name: 'Live Hub', isOperational: true }).name,
    'Live Hub'
  );

  const fakeHubModel = {
    async findById(id) {
      return id === 'hub-down'
        ? { _id: id, isOperational: false }
        : id === 'hub-ok'
          ? { _id: id, isOperational: true }
          : null;
    },
  };
  await assert.rejects(
    () => ensureOperationalOriginHub('hub-missing', fakeHubModel),
    /not found/
  );
  await assert.rejects(
    () => ensureOperationalOriginHub('hub-down', fakeHubModel),
    /not operational/
  );
  const okHub = await ensureOperationalOriginHub('hub-ok', fakeHubModel);
  assert.equal(okHub.isOperational, true);

  const id1 = generateTrackingId();
  const id2 = generateTrackingId();
  assert.match(id1, /^SP-[A-Z0-9]+-[A-F0-9]{6}$/);
  assert.notEqual(id1, id2);

  const fakeParcelModel = {
    calls: 0,
    async exists() {
      this.calls += 1;
      return this.calls === 1 ? { _id: 'dup' } : null;
    },
  };
  const uniqueId = await generateUniqueTrackingId(fakeParcelModel);
  assert.match(uniqueId, /^SP-/);
  assert.equal(fakeParcelModel.calls, 2);

  assert.equal(assertCanCancel('booked'), true);
  assert.throws(() => assertCanCancel('in-transit'), /Only booked parcels/);
  assert.throws(() => assertCanCancel('delivered'), /Only booked parcels/);

  assert.equal(assertValidStatusTransition('booked', 'in-transit'), true);
  assert.equal(assertValidStatusTransition('in-transit', 'out-for-delivery'), true);
  assert.equal(assertValidStatusTransition('out-for-delivery', 'delivered'), true);

  // Reject skipped, backward, or terminal transitions
  assert.throws(() => assertValidStatusTransition('booked', 'delivered'), /Invalid status transition/);
  assert.throws(() => assertValidStatusTransition('out-for-delivery', 'in-transit'), /Invalid status transition/);
  assert.throws(() => assertValidStatusTransition('delivered', 'booked'), /Invalid status transition/);
  assert.throws(() => assertValidStatusTransition('cancelled', 'in-transit'), /Invalid status transition/);
});

test('Database error handler maps ValidationError (400), 11000 (409), and CastError (400)', async () => {
  const parcel = new Parcel({});
  let validationErr;
  try {
    await parcel.validate();
  } catch (err) {
    validationErr = err;
  }

  const mappedValidation = mapDatabaseError(validationErr);
  assert.equal(mappedValidation.statusCode, 400);

  const dupErr = { code: 11000, keyValue: { email: 'test@example.com' } };
  const mappedDup = mapDatabaseError(dupErr);
  assert.equal(mappedDup.statusCode, 409);
  assert.match(mappedDup.message, /email/);

  const castErr = new mongoose.Error.CastError('ObjectId', 'bad-id', 'originHubId');
  const mappedCast = mapDatabaseError(castErr);
  assert.equal(mappedCast.statusCode, 400);
  assert.match(mappedCast.message, /originHubId/);

  let capturedStatus;
  let capturedBody;
  const mockRes = {
    headersSent: false,
    status(code) {
      capturedStatus = code;
      return this;
    },
    json(payload) {
      capturedBody = payload;
      return this;
    },
  };
  errorHandler(dupErr, {}, mockRes, () => {});
  assert.equal(capturedStatus, 409);
  assert.equal(capturedBody.success, false);
});
