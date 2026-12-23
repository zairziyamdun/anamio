import type { TemplateContent } from '@anamio/shared';

export interface SaverState {
  content: TemplateContent;
  sync: 'saved' | 'saving' | 'failed' | 'conflict';
}

/** Отправляет черновик; status 0 — сервер не ответил. */
export type SaveDraft = (
  content: TemplateContent,
  updatedAt: string,
) => Promise<{ status: number; updatedAt?: string }>;

const DELAY_MS = 800;

/**
 * Автосохранение черновика. Запросы идут по одному: каждый передаёт редакцию,
 * полученную от предыдущего, иначе сервер примет свои же правки за чужие.
 */
export class DraftSaver {
  private state: SaverState;
  private savedContent: TemplateContent;
  private running: Promise<boolean> | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private readonly listeners = new Set<() => void>();

  constructor(
    content: TemplateContent,
    private updatedAt: string,
    private readonly save: SaveDraft,
  ) {
    this.state = { content, sync: 'saved' };
    this.savedContent = content;
  }

  readonly getState = (): SaverState => this.state;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Редакция последнего успешного сохранения. */
  get revision(): string {
    return this.updatedAt;
  }

  get hasUnsaved(): boolean {
    return this.state.content !== this.savedContent;
  }

  change(update: (content: TemplateContent) => TemplateContent): void {
    const content = update(this.state.content);
    if (this.state.sync === 'conflict') return this.set({ content });
    this.set({ content, sync: 'saving' });
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), DELAY_MS);
  }

  /** Сохраняет всё накопленное. false — не получилось. */
  flush(): Promise<boolean> {
    clearTimeout(this.timer);
    if (this.state.sync === 'conflict') return Promise.resolve(false);
    this.running ??= this.run().finally(() => {
      this.running = null;
    });
    return this.running;
  }

  private async run(): Promise<boolean> {
    while (this.hasUnsaved) {
      const { content } = this.state;
      this.set({ sync: 'saving' });
      const { status, updatedAt } = await this.save(content, this.updatedAt);
      if (!updatedAt) {
        this.set({ sync: status === 409 || status === 404 ? 'conflict' : 'failed' });
        return false;
      }
      this.updatedAt = updatedAt;
      this.savedContent = content;
    }
    this.set({ sync: 'saved' });
    return true;
  }

  private set(change: Partial<SaverState>): void {
    this.state = { ...this.state, ...change };
    this.listeners.forEach((listener) => listener());
  }
}
