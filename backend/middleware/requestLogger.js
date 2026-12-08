function requestLogger(req, res, next) {
  const startTime = Date.now();

  res.on('finish', () => {
    const responseTimeMs = Date.now() - startTime;
    console.log(
      `[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${responseTimeMs} ms]`
    );
  });

  next();
}

module.exports = requestLogger;
