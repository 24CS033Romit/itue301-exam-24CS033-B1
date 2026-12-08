const Parcel = require('../models/Parcel');
const Customer = require('../models/Customer');
const parcelEvents = require('../events/parcelEvents');
const {
  calculateCharge,
  ensureOperationalOriginHub,
  generateUniqueTrackingId,
  assertCanCancel,
  assertValidStatusTransition,
} = require('../utils/parcelRules');

async function createParcel(req, res, next) {
  try {
    const { originHubId, destinationCity, weightKg, serviceType } = req.body;

    try {
      await ensureOperationalOriginHub(originHubId);
    } catch (hubError) {
      // Question paper requires HTTP 400 if origin hub is missing or non-operational
      if (hubError.statusCode === 404) {
        hubError.statusCode = 400;
      }
      throw hubError;
    }

    const charge = calculateCharge(weightKg, serviceType);
    const trackingId = await generateUniqueTrackingId();

    const parcel = await Parcel.create({
      trackingId,
      customerId: req.user.id,
      originHubId,
      destinationCity: destinationCity.trim(),
      weightKg: Number(weightKg),
      serviceType,
      charge,
      status: 'booked',
    });

    let customerEmail = req.user.email;
    if (!customerEmail) {
      const customer = await Customer.findById(req.user.id).select('email');
      customerEmail = customer?.email || '';
    }

    // Emit event without awaiting the 2s notification so HTTP 201 returns immediately
    parcelEvents.emit('parcel-booked', {
      trackingId: parcel.trackingId,
      destinationCity: parcel.destinationCity,
      customerEmail,
    });

    return res.status(201).json({
      success: true,
      data: parcel,
    });
  } catch (error) {
    return next(error);
  }
}

async function getAllParcels(req, res, next) {
  try {
    const parcels = await Parcel.find({})
      .select(
        'trackingId originHubId destinationCity weightKg serviceType status charge createdAt updatedAt'
      )
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      data: parcels,
    });
  } catch (error) {
    return next(error);
  }
}

async function getMyParcels(req, res, next) {
  try {
    const parcels = await Parcel.find({ customerId: req.user.id })
      .sort({ createdAt: -1 })
      .populate('originHubId', 'name city');

    return res.status(200).json({
      success: true,
      data: parcels,
    });
  } catch (error) {
    return next(error);
  }
}

async function cancelParcel(req, res, next) {
  try {
    const parcel = await Parcel.findById(req.params.id);

    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    if (parcel.customerId.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: you can only cancel your own parcels',
      });
    }

    assertCanCancel(parcel.status);

    parcel.status = 'cancelled';
    await parcel.save();

    return res.status(200).json({
      success: true,
      data: parcel,
    });
  } catch (error) {
    return next(error);
  }
}

async function updateParcelStatus(req, res, next) {
  try {
    const { status: nextStatus } = req.body || {};

    if (!nextStatus) {
      return res.status(400).json({
        success: false,
        message: 'status is required',
      });
    }

    const parcel = await Parcel.findById(req.params.id);

    if (!parcel) {
      return res.status(404).json({
        success: false,
        message: 'Parcel not found',
      });
    }

    assertValidStatusTransition(parcel.status, nextStatus);

    parcel.status = nextStatus;
    await parcel.save();

    return res.status(200).json({
      success: true,
      data: parcel,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  createParcel,
  getAllParcels,
  getMyParcels,
  cancelParcel,
  updateParcelStatus,
};
