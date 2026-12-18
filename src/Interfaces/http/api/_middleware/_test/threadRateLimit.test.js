import { vi } from 'vitest';
import createThreadRateLimit from '../threadRateLimit.js';

it('allows 90 per IP in a rolling minute and releases expired slots', () => {
  vi.useFakeTimers();
  try {
    const limit = createThreadRateLimit();
    const next = vi.fn();
    const res = { set: vi.fn(), status: vi.fn().mockReturnThis(), json: vi.fn() };
    const send = () => limit({ ip: '192.0.2.1' }, res, next);
    send();
    vi.advanceTimersByTime(10000);
    for (let i = 1; i < 90; i++) send();
    expect(next).toHaveBeenCalledTimes(90);
    send();
    expect(res.status).toHaveBeenCalledWith(429);
    expect(res.set).toHaveBeenCalledWith('Retry-After', '50');
    limit({ ip: '192.0.2.2' }, res, next);
    vi.advanceTimersByTime(50000);
    send();
    send();
    expect(next).toHaveBeenCalledTimes(92);
    expect(res.status).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(60000);
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});
