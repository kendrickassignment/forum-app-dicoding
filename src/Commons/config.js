import dotenv from 'dotenv';

dotenv.config({ path: process.env.NODE_ENV === 'test' ? '.test.env' : '.env' });

const config = {
  app: {
    host: process.env.HOST || '127.0.0.1',
    port: Number(process.env.PORT || 5000),
  },
  database: {
    connectionString: process.env.FORUM_DATABASE_URL,
    host: process.env.PGHOST,
    port: process.env.PGPORT,
    user: process.env.PGUSER,
    password: process.env.PGPASSWORD,
    database: process.env.PGDATABASE,
  },
  auth: {
    accessTokenKey: process.env.ACCESS_TOKEN_KEY,
    refreshTokenKey: process.env.REFRESH_TOKEN_KEY,
    accessTokenAge: Number(process.env.ACCESS_TOKEN_AGE || 3600),
  },
};

export default config;