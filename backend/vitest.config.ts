import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    fileParallelism: false,
    testTimeout: 15000,
    env: {
      NODE_ENV: 'test',
      HOST: '127.0.0.1',
      PORT: '3333',
      DATABASE_URL: 'postgresql://aura_user:aura_local_dev_password@localhost:5433/aura_test?schema=public',
      CORS_ORIGIN: 'http://localhost:3000',
      RATE_LIMIT_MAX: '100',
      RATE_LIMIT_TIME_WINDOW: '1 minute',
      LOG_LEVEL: 'silent'
    }
  }
});
