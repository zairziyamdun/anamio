import { ConfigService } from '@nestjs/config';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../config/env';
import { type StartCommand, TelegramClient } from './telegram.client';

const TOKEN = '123:test-token';
const create = (token: string) =>
  new TelegramClient(new ConfigService<Env, true>({ TELEGRAM_BOT_TOKEN: token }));

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe('TelegramClient', () => {
  const fetchMock = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('выключен без токена', () => {
    expect(create('').enabled).toBe(false);
    expect(create(TOKEN).enabled).toBe(true);
  });

  it('строит ссылку на бота', async () => {
    fetchMock.mockResolvedValue(reply({ ok: true, result: { username: 'anamio_bot' } }));
    expect(await create(TOKEN).startLink('abc')).toBe('https://t.me/anamio_bot?start=abc');
  });

  it('не раскрывает токен бота в ошибках', async () => {
    fetchMock.mockRejectedValueOnce(new Error(`fetch https://api.telegram.org/bot${TOKEN}/x`));
    fetchMock.mockResolvedValueOnce(reply({ ok: false }, 403));
    const client = create(TOKEN);
    for (let attempt = 0; attempt < 2; attempt++) {
      const error = await client.send('1', 'текст').catch((reason: unknown) => reason);
      expect(error).toBeInstanceOf(Error);
      expect(String(error)).not.toContain(TOKEN);
    }
  });

  it('принимает /start только из личного чата и не читает сообщения повторно', async () => {
    const message = (text: string, type = 'private', id = 7) => ({ text, chat: { id, type } });
    fetchMock.mockResolvedValueOnce(
      reply({
        ok: true,
        result: [
          { update_id: 10, message: message('/start token-1') },
          { update_id: 11, message: message('/start token-2', 'group') },
          { update_id: 12, message: message('привет') },
          { update_id: 13, message: message('/start') },
        ],
      }),
    );
    const client = create(TOKEN);
    const commands: StartCommand[] = [];
    fetchMock.mockImplementationOnce((_url, init) => {
      expect(JSON.parse(init?.body as string)).toMatchObject({ offset: 14 });
      client.onModuleDestroy();
      return Promise.reject(new Error('остановлен'));
    });
    await client.listen((command) => {
      commands.push(command);
      return Promise.resolve();
    });
    expect(commands).toEqual([
      { chatId: '7', payload: 'token-1' },
      { chatId: '7', payload: '' },
    ]);
  });
});
