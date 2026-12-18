import dotenv from 'dotenv';

dotenv.config({ path: '.test.env' });
if (!process.env.PGDATABASE?.endsWith('_test')) {
  throw new Error('Use a dedicated PostgreSQL database ending in _test.');
}
