#!/bin/bash
set -e

echo "Waiting for database to be ready..."
until pg_isready -h ${POSTGRES_HOST:-postgres} -U ${POSTGRES_USER:-postgres}; do
  echo "Database is unavailable - sleeping"
  sleep 2
done

echo "Database is ready!"

echo "Running database migrations..."
npm run db:migrate

if [ "$NODE_ENV" = "development" ]; then
  echo "Seeding development data..."
  npm run db:seed
else
  echo "Skipping seeds (NODE_ENV=$NODE_ENV)"
fi

echo "Database setup complete!"
