# Builder stage
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install all dependencies (including devDependencies for building)
RUN npm ci

# Copy source code and config files
COPY tsconfig.json ./
COPY src ./src

# Build TypeScript
RUN npm run build

# Production stage
FROM node:20-alpine

# Install postgresql-client for pg_isready
RUN apk add --no-cache postgresql-client

# Create non-root user
RUN addgroup -g 1001 nodejs && \
    adduser -u 1001 -G nodejs -s /bin/sh -D nodejs

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install production dependencies
RUN npm ci --omit=dev && \
    npm cache clean --force

# Install additional dependencies needed for migrations (tsx, knex are already installed)
# tsx is needed for running TS migrations via NODE_OPTIONS
RUN npm install --save-prod tsx

# Copy built code from builder
COPY --from=builder /app/dist ./dist

# Copy database setup script
COPY scripts/docker-db-setup.sh ./scripts/
RUN chmod +x ./scripts/docker-db-setup.sh

# Copy source for migrations (knex needs the original TS files)
COPY src/database ./src/database
COPY tsconfig.json ./

# Change ownership to nodejs user
RUN chown -R nodejs:nodejs /app

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 3000

# Start the application (run migrations first, then start server)
CMD ["sh", "-c", "./scripts/docker-db-setup.sh && node dist/index.js"]
