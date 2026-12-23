import { Injectable, Logger, type OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { setTimeout as delay } from 'node:timers/promises';
import type { Env } from '../config/env';
import type { NotificationProvider } from './notification-provider';

interface Update {
  update_id: number;
  message?: { text?: string; chat: { id: number; type: string } };
}

export interface StartCommand {
  chatId: string;
  /** Параметр ссылки t.me/<бот>?start=<payload> */
  payload: string;
}

const POLL_SECONDS = 50;
const RETRY_MS = 5000;

/**
 * Bot API через long polling: работает и локально, и на стенде без вебхука.
 * Токен бота — часть адреса запроса, поэтому адреса и исходные ошибки fetch не логируем.
 */
@Injectable()
export class TelegramClient implements NotificationProvider, OnModuleDestroy {
  private readonly logger = new Logger(TelegramClient.name);
  private readonly token: string | undefined;
  private readonly stop = new AbortController();
  private username?: string;

  constructor(config: ConfigService<Env, true>) {
    this.token = config.get('TELEGRAM_BOT_TOKEN', { infer: true }) || undefined;
  }

  get enabled(): boolean {
    return this.token !== undefined;
  }

  onModuleDestroy(): void {
    this.stop.abort();
  }

  async send(chatId: string, text: string): Promise<void> {
    await this.call('sendMessage', {
      chat_id: chatId,
      text,
      link_preview_options: { is_disabled: true },
    });
  }

  async startLink(payload: string): Promise<string> {
    this.username ??= (await this.call<{ username: string }>('getMe')).username;
    return `https://t.me/${this.username}?start=${payload}`;
  }

  /** Слушает команды /start, пока приложение работает. */
  async listen(onStart: (command: StartCommand) => Promise<void>): Promise<void> {
    let offset = 0;
    while (!this.stop.signal.aborted) {
      try {
        const updates = await this.call<Update[]>(
          'getUpdates',
          { offset, timeout: POLL_SECONDS, allowed_updates: ['message'] },
          (POLL_SECONDS + 10) * 1000,
        );
        for (const update of updates) {
          offset = update.update_id + 1;
          await this.handle(update, onStart);
        }
      } catch (error) {
        if (this.stop.signal.aborted) return;
        this.logger.warn(error instanceof Error ? error.message : 'Ошибка Telegram');
        await delay(RETRY_MS, undefined, { signal: this.stop.signal }).catch(() => undefined);
      }
    }
  }

  private async handle(
    { message }: Update,
    onStart: (command: StartCommand) => Promise<void>,
  ): Promise<void> {
    const match = /^\/start(?:@\w+)?(?:\s+(\S+))?$/.exec(message?.text?.trim() ?? '');
    // Только личный чат: в группе ссылку и код увидели бы посторонние
    if (!message || !match || message.chat.type !== 'private') return;
    try {
      await onStart({ chatId: String(message.chat.id), payload: match[1] ?? '' });
    } catch {
      this.logger.error('Не удалось обработать команду /start');
    }
  }

  private async call<T>(method: string, body: object = {}, timeoutMs = 10_000): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`https://api.telegram.org/bot${this.token}/${method}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.any([this.stop.signal, AbortSignal.timeout(timeoutMs)]),
      });
    } catch {
      throw new Error(`Telegram недоступен (${method})`);
    }
    const result = (await response.json().catch(() => ({}))) as { ok?: boolean; result?: T };
    if (!result.ok) throw new Error(`Telegram отклонил ${method}: ${response.status}`);
    return result.result as T;
  }
}
