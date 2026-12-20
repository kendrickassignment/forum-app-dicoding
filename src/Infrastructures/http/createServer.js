import apiSpec from '../../openapi.json' with { type: 'json' };
import createThreadRateLimit from '../../Interfaces/http/api/_middleware/threadRateLimit.js';
import express from 'express';
import ClientError from '../../Commons/exceptions/ClientError.js';
import DomainErrorTranslator from '../../Commons/exceptions/DomainErrorTranslator.js';
import users from '../../Interfaces/http/api/users/index.js';
import authentications from '../../Interfaces/http/api/authentications/index.js';
import threads from '../../Interfaces/http/api/threads/index.js';
import comments from '../../Interfaces/http/api/comments/index.js';
import replies from '../../Interfaces/http/api/replies/index.js';
import likes from '../../Interfaces/http/api/likes/index.js';
import createAuthMiddleware from '../../Interfaces/http/api/_middleware/authenticationMiddleware.js';

const createServer = async (container) => {
  const app = express();

  app.set('trust proxy', 'loopback');
  app.use('/threads', createThreadRateLimit());
  app.disable('x-powered-by');
  app.get('/openapi.json', (req, res) => res.json(apiSpec));
  app.get('/health', (req, res) => res.json({ status: 'success' }));
  app.use(express.json());

  // Auth middleware factory
  const authMiddleware = createAuthMiddleware(container);

  // Register routes
  app.use('/users', users(container));
  app.use('/authentications', authentications(container));
  app.use('/threads', threads(container, authMiddleware));
  app.use('/threads', comments(container, authMiddleware));
  app.use('/threads', replies(container, authMiddleware));
  app.use('/threads', likes(container, authMiddleware));

  // Global error handler
  app.use((error, req, res, _next) => {
    if (error.type === 'entity.parse.failed') {
      return res.status(400).json({ status: 'fail', message: 'JSON tidak valid' });
    }
    const translatedError = DomainErrorTranslator.translate(error);

    if (translatedError instanceof ClientError) {
      return res.status(translatedError.statusCode).json({
        status: 'fail',
        message: translatedError.message,
      });
    }

    return res.status(500).json({
      status: 'error',
      message: 'terjadi kegagalan pada server kami',
    });
  });

  // 404 handler
  app.use((req, res) => {
    res.status(404).json({
      status: 'fail',
      message: 'Route not found',
    });
  });

  return app;
};

export default createServer;
