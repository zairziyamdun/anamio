import { defineConfig } from 'vitest/config';
import { TEST_DATABASE_URL } from './test/database.mts';

const shared = {
  setupFiles: ['reflect-metadata'],
  env: {
    NODE_ENV: 'test',
    TELEGRAM_BOT_TOKEN: '',
    DEMO_INBOX: 'true',
    PUBLIC_URL: 'http://localhost:5173',
    DATABASE_URL: TEST_DATABASE_URL,
    JWT_SECRET: 'test-only-secret-test-only-secret',
    ENCRYPTION_KEYS: `1:${Buffer.alloc(32, 1).toString('base64')}`,
  },
};

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          ...shared,
          name: 'unit',
          include: ['src/**/*.test.ts'],
          exclude: ['src/**/*.int.test.ts'],
        },
      },
      {
        // Нужен PostgreSQL. Файлы идут параллельно: каждый создаёт свои записи
        test: {
          ...shared,
          name: 'integration',
          include: ['src/**/*.int.test.ts'],
          globalSetup: ['test/global-setup.mts'],
        },
      },
    ],
  },
});
