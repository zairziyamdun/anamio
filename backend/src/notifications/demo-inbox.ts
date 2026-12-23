import { Injectable } from '@nestjs/common';
import type { NotificationProvider } from './notification-provider';

export interface DemoMessage {
  recipient: string;
  text: string;
  sentAt: Date;
}

const LIMIT = 50;

/** Замена мессенджеру на демо: сообщения живут в памяти, их видит только админ. */
@Injectable()
export class DemoInbox implements NotificationProvider {
  private messages: DemoMessage[] = [];

  send(recipient: string, text: string): Promise<void> {
    this.messages = [{ recipient, text, sentAt: new Date() }, ...this.messages].slice(0, LIMIT);
    return Promise.resolve();
  }

  /** Сначала новые. */
  list(): DemoMessage[] {
    return this.messages;
  }
}
