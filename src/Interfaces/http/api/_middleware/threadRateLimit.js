// One Express process behind NGINX. Retain timestamps only for active clients.
const createThreadRateLimit = () => {
  const clients = new Map();
  const windowMs = 60000;

  return (req, res, next) => {
    const now = Date.now();
    const ip = req.ip;
    let times = clients.get(ip);
    if (!times) {
      times = [];
      clients.set(ip, times);
      const expire = () => {
        const remaining = times.at(-1) + windowMs - Date.now();
        if (remaining > 0) {
          setTimeout(expire, remaining).unref();
        } else {
          clients.delete(ip);
        }
      };
      setTimeout(expire, windowMs).unref();
    }
    while (times.length && times[0] <= now - windowMs) times.shift();
    if (times.length >= 90) {
      res.set('Retry-After', String(Math.ceil((times[0] + windowMs - now) / 1000)));
      return res.status(429).json({ status: 'fail', message: 'Terlalu banyak permintaan' });
    }
    times.push(now);
    return next();
  };
};

export default createThreadRateLimit;
