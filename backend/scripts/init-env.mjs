// Создаёт backend/.env из .env.example и заполняет секреты случайными значениями.
// Уже заданные значения не меняет, поэтому запускать можно повторно.
import { randomBytes } from 'node:crypto';
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

const target = new URL('../.env', import.meta.url);
const example = parseEnv(readFileSync(new URL('../.env.example', import.meta.url), 'utf8'));
const current = existsSync(target) ? parseEnv(readFileSync(target, 'utf8')) : {};

const secrets = {
  JWT_SECRET: () => randomBytes(48).toString('base64url'),
  ENCRYPTION_KEYS: () => `1:${randomBytes(32).toString('base64')}`,
  SEED_PASSWORD: () => randomBytes(12).toString('base64url'),
};

const missing = Object.keys(example).filter(
  (name) => !(name in current) || (secrets[name] && !current[name]),
);
if (missing.length > 0) {
  const lines = missing.map((name) => `${name}=${example[name] || (secrets[name]?.() ?? '')}`);
  appendFileSync(target, `\n${lines.join('\n')}\n`, { mode: 0o600 });
}
console.log(missing.length > 0 ? `backend/.env: добавлены ${missing.join(', ')}` : 'backend/.env уже заполнен');
