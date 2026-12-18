import request from 'supertest';
import { vi } from 'vitest';

it('checks the shared thread quota, health and malformed JSON over HTTP', { timeout: 20000 }, async () => {
  vi.stubEnv('PORT', '0');
  vi.stubEnv('HOST', '127.0.0.1');
  vi.stubEnv('NODE_ENV', 'production');
  vi.stubEnv('ACCESS_TOKEN_AGE', '600');
  const { default: server } = await import('../../../app.js');
  try {
    const local = request(server);
    for (let i = 0; i < 90; i++) {
      const path = i % 2 ? '/threads' : '/threads/t/comments';
      await local.get(path).set('X-Forwarded-For', '192.0.2.1').expect(404);
    }
    await local.get('/threads/a').set('X-Forwarded-For', '192.0.2.1').expect(429);
    await local.get('/threads').set('X-Forwarded-For', '192.0.2.2').expect(404);
    await request(server).get('/health').expect(200, { status: 'success' });
    await request(server).post('/users').type('json').send('{').expect(400);
  } finally {
    server.close();
    vi.unstubAllEnvs();
  }
});
