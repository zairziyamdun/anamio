export interface NotificationProvider {
  /** `recipient` — адрес в канале; для Telegram это id чата. */
  send(recipient: string, text: string): Promise<void>;
}

export const NOTIFICATION_PROVIDER = Symbol('NOTIFICATION_PROVIDER');
