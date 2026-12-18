import request from 'supertest';
import { vi } from 'vitest';

it('serves health checks and rejects malformed JSON over HTTP', async () => {
  vi.stubEnv('PORT', '0');
  vi.stubEnv('HOST', '127.0.0.1');
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('ACCESS_TOKEN_AGE', '600');
  const { default: server } = await import('../../../app.js');
  try {
    await request(server).get('/health').expect(200, { status: 'success' });
    await request(server).post('/users').type('json').send('{').expect(400);
  } finally {
    server.close();
    vi.unstubAllEnvs();
  }
});
