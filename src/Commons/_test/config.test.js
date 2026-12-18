import { vi } from 'vitest';

it('uses local defaults when optional configuration is empty', async () => {
  vi.stubEnv('HOST', '');
  vi.stubEnv('PORT', '');
  vi.stubEnv('ACCESS_TOKEN_AGE', '');
  try {
    const { default: config } = await import('../config.js');
    expect(config.app).toEqual({ host: '127.0.0.1', port: 5000 });
    expect(config.auth.accessTokenAge).toBe(3600);
  } finally {
    vi.unstubAllEnvs();
  }
});
