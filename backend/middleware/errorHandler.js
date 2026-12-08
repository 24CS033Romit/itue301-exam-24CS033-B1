function mapDatabaseError(err) {
  if (err && err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((item) => item.message);
    return {
      statusCode: 400,
      message: messages.length > 0 ? messages.join(', ') : err.message,
    };
  }

  const duplicateCode = err && (err.code || err.cause?.code);
  if (duplicateCode === 11000) {
    const keySource = err.keyValue || err.keyPattern || {};
    const fields = Object.keys(keySource);
    const fieldText = fields.length > 0 ? fields.join(', ') : 'field';
    return {
      statusCode: 409,
      message: `Duplicate value for ${fieldText}`,
    };
  }

  if (err && err.name === 'CastError') {
    return {
      statusCode: 400,
      message: `Invalid ${err.path}: ${err.value}`,
    };
  }

  return {
    statusCode: err?.statusCode || 500,
    message: err?.message || 'Internal server error',
  };
}

// Express 4-argument error-handling middleware
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const { statusCode, message } = mapDatabaseError(err);
  return res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = {
  mapDatabaseError,
  errorHandler,
};
