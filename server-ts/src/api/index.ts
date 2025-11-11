import { Hono } from 'hono';
import { logger } from 'hono/logger';
import { cors } from 'hono/cors';
import playbooksRouter from './routes/playbooks.js';
import bulletsRouter from './routes/bullets.js';
import learningRouter from './routes/learning.js';

export function createApp() {
  const app = new Hono();

  // Logger middleware
  app.use('*', logger());

  // CORS middleware - configured for localhost:3000 and localhost:8080
  app.use(
    '*',
    cors({
      origin: ['http://localhost:3000', 'http://localhost:8080'],
      credentials: true,
    })
  );

  // Health endpoint
  app.get('/health', (c) => {
    return c.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  });

  // Register API routes
  app.route('/playbooks', playbooksRouter);
  app.route('/playbooks/:playbookId/bullets', bulletsRouter);
  app.route('/playbooks/:playbookId/episodes/learn', learningRouter);

  // Error handler with stack trace in development
  app.onError((err, c) => {
    console.error('Application error:', err);

    const isDevelopment = process.env.NODE_ENV !== 'production';

    return c.json(
      {
        error: err.message,
        ...(isDevelopment && { stack: err.stack }),
      },
      500
    );
  });

  return app;
}
