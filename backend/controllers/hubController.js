const Hub = require('../models/Hub');
const {
  cache,
  HUBS_CACHE_KEY,
  HUBS_CACHE_TTL_SECONDS,
} = require('../utils/cache');

async function getAllHubs(req, res, next) {
  try {
    const cachedHubs = cache.get(HUBS_CACHE_KEY);
    if (cachedHubs !== undefined) {
      res.set('X-Cache', 'HIT');
      return res.status(200).json({
        success: true,
        data: cachedHubs,
      });
    }

    const hubs = await Hub.find().sort({ name: 1 });
    const plainHubs = hubs.map((hub) =>
      typeof hub.toObject === 'function' ? hub.toObject() : hub
    );

    cache.set(HUBS_CACHE_KEY, plainHubs, HUBS_CACHE_TTL_SECONDS);
    res.set('X-Cache', 'MISS');

    return res.status(200).json({
      success: true,
      data: plainHubs,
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

    // Invalidate hub cache only after database update succeeds
    cache.del(HUBS_CACHE_KEY);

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
