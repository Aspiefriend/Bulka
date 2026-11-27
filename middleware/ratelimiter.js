const ipStore = new Map();
const emailShortStore = new Map();
const emailLongStore = new Map();
const sessionEmailAttemptsStore = new Map();

function scheduleDeletion(store, key, windowMs) {
  return setTimeout(() => {
    store.delete(key);
  }, windowMs);
}

function ipRateLimiter(maxAttempts, windowMs) {
  return (req, res, next) => {
    const key = req.ip;
    const now = Date.now();
    let record = ipStore.get(key);

    if (!record || now > record.resetTime) {
      if (record?.timeoutId) clearTimeout(record.timeoutId);
      const timeoutId = scheduleDeletion(ipStore, key, windowMs);
      ipStore.set(key, { count: 1, resetTime: now + windowMs, timeoutId });
      return next();
    }

    if (record.count >= maxAttempts) {
      return res.status(429).json({
        error: { message: "Слишком много запросов.", code: "TOO_MANY_REQUESTS" },
      });
    }

    record.count++;
    next();
  };
}



module.exports = {
  ipRateLimiter,
};
