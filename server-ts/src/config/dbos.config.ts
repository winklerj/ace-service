import { DBOSConfig } from '@dbos-inc/dbos-sdk';
import dotenv from 'dotenv';

// Load environment variables immediately when this module is imported
dotenv.config();

// Construct database URL from environment variables
const dbUser = process.env.POSTGRES_USER || 'postgres';
const dbPassword = process.env.POSTGRES_PASSWORD || 'postgres';
const dbHost = process.env.POSTGRES_HOST || 'localhost';
const dbPort = process.env.POSTGRES_PORT || '5432';
const dbName = process.env.POSTGRES_DB || 'ace_service';

const databaseUrl = `postgresql://${dbUser}:${dbPassword}@${dbHost}:${dbPort}/${dbName}`;

export const dbosConfig: DBOSConfig = {
  name: 'ace-service',
  databaseUrl,
  system_database: databaseUrl,
  logLevel: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  poolConfig: {
    connectionString: databaseUrl,
  },
  telemetry: {
    logs: {
      logLevel: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    },
  },
  application: {
    port: parseInt(process.env.PORT || '3000'),
  },
};
