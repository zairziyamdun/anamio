import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env';
import { DemoInbox } from './demo-inbox';
import { NOTIFICATION_PROVIDER, type NotificationProvider } from './notification-provider';
import { TelegramClient } from './telegram.client';

const disabled: NotificationProvider = {
  send: () => Promise.reject(new Error('Канал уведомлений не настроен')),
};

/** SMS и WhatsApp (этап 2) подключаются сюда же — ещё одной реализацией NotificationProvider. */
@Module({
  providers: [
    TelegramClient,
    DemoInbox,
    {
      provide: NOTIFICATION_PROVIDER,
      inject: [ConfigService, TelegramClient, DemoInbox],
      useFactory: (
        config: ConfigService<Env, true>,
        telegram: TelegramClient,
        inbox: DemoInbox,
      ): NotificationProvider => {
        if (telegram.enabled) return telegram;
        return config.get('DEMO_INBOX', { infer: true }) === 'true' ? inbox : disabled;
      },
    },
  ],
  exports: [NOTIFICATION_PROVIDER, TelegramClient, DemoInbox],
})
export class NotificationsModule {}
