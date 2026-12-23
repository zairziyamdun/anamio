import { execSync } from 'node:child_process';
import { TEST_DATABASE_URL } from './database.mts';

/** Создаёт тестовую базу, если её нет, и применяет миграции. */
export default function setup(): void {
  if (!new URL(TEST_DATABASE_URL).pathname.endsWith('_test')) {
    throw new Error('Имя тестовой базы должно заканчиваться на _test');
  }
  try {
    execSync('pnpm exec prisma migrate deploy', {
      cwd: `${import.meta.dirname}/..`,
      env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
      stdio: 'pipe',
    });
  } catch (error) {
    const { stderr } = error as { stderr?: Buffer };
    throw new Error(
      `Тестовая база недоступна. Запустите: docker compose up -d --wait db\n${stderr?.toString() ?? ''}`,
      { cause: error },
    );
  }
}
