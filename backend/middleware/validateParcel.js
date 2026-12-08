function validateParcel(req, res, next) {
  const { destinationCity, weightKg, serviceType } = req.body || {};

  if (typeof destinationCity !== 'string' || destinationCity.trim().length === 0) {
    return res.status(400).json({
      success: false,
      message: 'destinationCity is required and must be a non-empty string',
    });
  }

  const parsedWeight = Number(weightKg);
  if (
    weightKg === undefined ||
    weightKg === null ||
    weightKg === '' ||
    !Number.isFinite(parsedWeight) ||
    parsedWeight < 0.1 ||
    parsedWeight > 30
  ) {
    return res.status(400).json({
      success: false,
      message: 'weightKg is required and must be a number between 0.1 and 30',
    });
  }

  if (serviceType !== 'standard' && serviceType !== 'express') {
    return res.status(400).json({
      success: false,
      message: 'serviceType is required and must be either standard or express',
    });
  }

  return next();
}

module.exports = validateParcel;
