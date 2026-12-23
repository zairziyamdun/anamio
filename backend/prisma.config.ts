import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // Для prisma generate база не нужна, поэтому переменная здесь необязательна
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
