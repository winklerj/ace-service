import { serve } from '@hono/node-server';
import { createApp } from './api/index.js';
import { initializeDBOS } from './services/dbos.js';

async function main() {
  try {
    // Initialize DBOS first
    await initializeDBOS();

    // Create Hono app
    const app = createApp();

    // Start server
    const port = parseInt(process.env.PORT || '3000');
    serve(
      {
        fetch: app.fetch,
        port,
      },
      (info) => {
        console.log(`ACE Service started on http://localhost:${info.port}`);
      }
    );
  } catch (error) {
    console.error('Failed to start application:', error);
    process.exit(1);
  }
}

main();
