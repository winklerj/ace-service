import { DBOS } from '@dbos-inc/dbos-sdk';
import { dbosConfig } from '../config/dbos.config.js';

let isInitialized = false;

export async function initializeDBOS(): Promise<void> {
  if (isInitialized) {
    console.warn('DBOS already initialized');
    return;
  }

  DBOS.setConfig(dbosConfig);
  await DBOS.launch();
  isInitialized = true;
  DBOS.logger.info('DBOS initialized successfully');
}

export async function shutdownDBOS(): Promise<void> {
  if (!isInitialized) {
    return;
  }

  DBOS.logger.info('Shutting down DBOS...');
  await DBOS.shutdown();
  isInitialized = false;
  DBOS.logger.info('DBOS shutdown complete');
}

// Handle graceful shutdown
process.on('SIGINT', async () => {
  await shutdownDBOS();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await shutdownDBOS();
  process.exit(0);
});
