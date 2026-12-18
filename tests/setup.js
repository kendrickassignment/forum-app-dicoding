import dotenv from 'dotenv';

dotenv.config({ path: '.test.env' });
delete process.env.FORUM_DATABASE_URL;
if (!process.env.PGDATABASE?.endsWith('_test')) {
  throw new Error('Use a dedicated PostgreSQL database ending in _test.');
}
