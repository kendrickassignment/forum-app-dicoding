import { setTimeout as sleep } from 'node:timers/promises';
import { Client } from 'pg';

async function checkDatabase() {
  const client = new Client({
    connectionString: process.env.FORUM_DATABASE_URL,
    connectionTimeoutMillis: 2000,
    query_timeout: 2000,
  });
  try {
    await client.connect();
    await client.query('SELECT 1');
  } finally {
    await client.end();
  }
}

async function checkApi() {
  const response = await fetch('http://127.0.0.1:5000/health', {
    signal: AbortSignal.timeout(1500),
  });
  if (!response.ok || (await response.json()).status !== 'success') {
    throw new Error('API not ready');
  }
}

const target = process.argv[2];
const check = target === 'postgres' ? checkDatabase : checkApi;
const deadline = Date.now() + 45000;
for (;;) {
  try {
    await check();
    console.log(`${target} ready`);
    break;
  } catch (error) {
    const code = error.code || error.cause?.code || 'unavailable';
    if (Date.now() >= deadline || ['28P01', '3D000'].includes(code)) {
      throw new Error(`${target} startup failed (${code})`, { cause: error });
    }
    console.log(`Waiting for ${target} (${code})`);
    await sleep(500);
  }
}
