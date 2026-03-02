// logger.js
// Enhanced request logger middleware

const { randomUUID } = require('crypto');

module.exports = (req, res, next) => {
  const start = process.hrtime.bigint();
  const id = randomUUID().slice(0, 8);

  req.id = id;

  const timestamp = new Date().toISOString();
  const ip =
    req.headers['x-forwarded-for'] ||
    req.socket?.remoteAddress ||
    'unknown';

  // Log incoming request
  console.log(
    `[${timestamp}] [${id}] → ${req.method} ${req.originalUrl} (${ip})`
  );

  res.on('finish', () => {
    const end = process.hrtime.bigint();
    const durationMs = Number(end - start) / 1e6;

    const status = res.statusCode;

    // color hint (optional but nice)
    let level = 'INFO';
    if (status >= 500) level = 'ERROR';
    else if (status >= 400) level = 'WARN';

    console.log(
      `[${new Date().toISOString()}] [${id}] ← ${status} ${req.method} ${req.originalUrl} ${durationMs.toFixed(
        1
      )}ms (${level})`
    );
  });

  next();
};