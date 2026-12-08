const crypto = require('crypto');
const Hub = require('../models/Hub');
const Parcel = require('../models/Parcel');

const VALID_NEXT_STATUS = {
  booked: 'in-transit',
  'in-transit': 'out-for-delivery',
  'out-for-delivery': 'delivered',
};

function createRuleError(message, statusCode = 400) {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
}

function calculateCharge(weightKg, serviceType = 'standard') {
  const weight = Number(weightKg);

  if (!Number.isFinite(weight) || weight < 0.1 || weight > 30) {
    throw createRuleError('Weight must be between 0.1 kg and 30 kg', 400);
  }

  if (serviceType !== 'standard' && serviceType !== 'express') {
    throw createRuleError('Service type must be standard or express', 400);
  }

  const multiplier = serviceType === 'express' ? 1.5 : 1;
  return Math.round((50 + 20 * weight) * multiplier);
}

function assertOperationalHub(hub) {
  if (!hub) {
    throw createRuleError('Origin hub not found', 404);
  }

  if (!hub.isOperational) {
    throw createRuleError('Origin hub is currently not operational', 400);
  }

  return hub;
}

async function ensureOperationalOriginHub(originHubId, HubModel = Hub) {
  if (!originHubId) {
    throw createRuleError('Origin hub ID is required', 400);
  }

  const hub = await HubModel.findById(originHubId);
  return assertOperationalHub(hub);
}

function generateTrackingId() {
  const timePart = Date.now().toString(36).toUpperCase();
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `SP-${timePart}-${randomPart}`;
}

async function generateUniqueTrackingId(ParcelModel = Parcel) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const trackingId = generateTrackingId();
    const existing = await ParcelModel.exists({ trackingId });
    if (!existing) {
      return trackingId;
    }
  }

  throw createRuleError('Unable to generate unique tracking ID', 500);
}

function assertCanCancel(currentStatus) {
  if (currentStatus !== 'booked') {
    throw createRuleError(
      `Cannot cancel parcel in "${currentStatus}" status. Only booked parcels can be cancelled.`,
      400
    );
  }

  return true;
}

function assertValidStatusTransition(currentStatus, nextStatus) {
  const allowedNextStatus = VALID_NEXT_STATUS[currentStatus];

  if (!allowedNextStatus || allowedNextStatus !== nextStatus) {
    throw createRuleError(
      `Invalid status transition from "${currentStatus}" to "${nextStatus}"`,
      400
    );
  }

  return true;
}

module.exports = {
  VALID_NEXT_STATUS,
  calculateCharge,
  assertOperationalHub,
  ensureOperationalOriginHub,
  generateTrackingId,
  generateUniqueTrackingId,
  assertCanCancel,
  assertValidStatusTransition,
};
