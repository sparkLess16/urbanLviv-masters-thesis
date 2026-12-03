export const rateLimit = ({ windowMs, max }) => {
  const hits = new Map();

  return (req, res, next) => {
    const key = req.user?.id ?? req.ip;
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter(
      (time) => now - time < windowMs,
    );

    if (recent.length >= max) {
      hits.set(key, recent);
      return res
        .status(429)
        .json({ message: "Too many requests, try again later" });
    }

    recent.push(now);
    hits.set(key, recent);
    next();
  };
};
