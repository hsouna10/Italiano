const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 10;
const attempts = new Map();

const cleanupTimer = setInterval(() => {
  const now = Date.now();
  for (const [key, record] of attempts) {
    if (record.resetAt <= now) attempts.delete(key);
  }
}, WINDOW_MS);
cleanupTimer.unref();

module.exports = (req, res, next) => {
  const key = `${req.ip || req.socket.remoteAddress || "unknown"}:${req.path}`;
  const now = Date.now();
  const record = attempts.get(key);
  if (!record || record.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return next();
  }
  if (record.count >= MAX_REQUESTS) {
    res.set("Retry-After", String(Math.ceil((record.resetAt - now) / 1000)));
    return res.status(429).json({ message: "Trop de tentatives. Veuillez réessayer dans quelques minutes." });
  }
  record.count += 1;
  return next();
};