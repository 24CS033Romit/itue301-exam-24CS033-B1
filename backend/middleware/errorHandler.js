function isDatabaseConnectionError(err) {
  if (!err) return false;
  const connectionErrorNames = new Set([
    'MongoNetworkError',
    'MongoServerSelectionError',
    'MongoTimeoutError',
    'MongooseServerSelectionError',
  ]);
  if (connectionErrorNames.has(err.name)) {
    return true;
  }
  return (
    typeof err.message === 'string' &&
    (err.message.includes('buffering timed out') ||
      err.message.includes('SSL routines'))
  );
}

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
    if (fields.includes('email')) {
      return {
        statusCode: 409,
        message: 'An account with this email already exists',
      };
    }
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

  if (isDatabaseConnectionError(err)) {
    return {
      statusCode: 503,
      message: 'Database connection failed. Please try again shortly.',
    };
  }

  if (err && err.statusCode) {
    return {
      statusCode: err.statusCode,
      message: err.message,
    };
  }

  return {
    statusCode: 500,
    message: 'Internal server error',
  };
}

// Express 4-argument error-handling middleware
function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  const { statusCode, message } = mapDatabaseError(err);
  if (statusCode >= 500) {
    console.error(
      `[ERROR] ${statusCode} ${req?.method || ''} ${req?.originalUrl || ''}: ${err?.message || 'Unknown error'}`
    );
  }

  return res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = {
  mapDatabaseError,
  errorHandler,
};
