const Hub = require('../models/Hub');

async function getAllHubs(req, res, next) {
  try {
    const hubs = await Hub.find().sort({ name: 1 });
    return res.status(200).json({
      success: true,
      data: hubs,
    });
  } catch (error) {
    return next(error);
  }
}

async function toggleHubOperational(req, res, next) {
  try {
    const hub = await Hub.findById(req.params.id);

    if (!hub) {
      return res.status(404).json({
        success: false,
        message: 'Hub not found',
      });
    }

    hub.isOperational = !hub.isOperational;
    await hub.save();

    return res.status(200).json({
      success: true,
      data: hub,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  getAllHubs,
  toggleHubOperational,
};
