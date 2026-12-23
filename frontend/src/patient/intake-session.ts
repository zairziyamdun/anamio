import { type AnswerValue, isValidAnswer, type Locale, visibleQuestions } from '@anamio/shared';
import { type Draft, type DraftStore, type IntakeForm, isExpired } from './draft-store';
import type { AnswerInput, IntakeApi } from './intake-api';

export interface IntakeState {
  phase: 'loading' | 'access' | 'filling' | 'sent' | 'closed';
  draft: Draft | null;
  /** Где лежат последние изменения */
  sync: 'saved' | 'saving' | 'offline';
  /** Сессия истекла: ответы ждут на устройстве, нужен новый код */
  needsLogin: boolean;
  /** Сервер не принял отправку, нужно проверить ответы */
  rejected: boolean;
}

const SAVE_DELAY_MS = 800;
const RETRY_MS = 10_000;

/** Законченные ответы: пустые и недописанные серверу не отправляем. */
export function validAnswers(draft: Draft): Map<string, AnswerValue> {
  return new Map(
    draft.form.questions.flatMap((question) => {
      const value = draft.answers[question.id];
      return isValidAnswer(question, value) ? [[question.id, value]] : [];
    }),
  );
}

/**
 * Анкета одного пациента. Каждое изменение сначала попадает на устройство, потом на сервер;
 * при обрыве связи отправка повторяется с тем же ключом, поэтому дубля не будет.
 */
export class IntakeSession {
  private state: IntakeState = {
    phase: 'loading',
    draft: null,
    sync: 'saved',
    needsLogin: false,
    rejected: false,
  };
  private readonly listeners = new Set<() => void>();
  private timer?: ReturnType<typeof setTimeout>;
  private flushing?: Promise<void>;
  private active = false;

  constructor(
    private readonly token: string,
    private readonly api: IntakeApi,
    private readonly store: DraftStore,
    private readonly locale: () => Locale,
  ) {}

  getState = (): IntakeState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  /** Начинает работу; возвращает функцию остановки. */
  start(): () => void {
    this.active = true;
    const retry = () => void this.flush();
    window.addEventListener('online', retry);
    void this.open();
    return () => {
      this.active = false;
      clearTimeout(this.timer);
      window.removeEventListener('online', retry);
    };
  }

  async open(): Promise<void> {
    // Хранилище может быть недоступно (приватный режим) — тогда работаем без него
    await this.store.purge(new Date()).catch(() => undefined);
    const draft = await this.store.load(this.token).catch(() => undefined);
    if (!draft) {
      if (this.state.phase === 'loading') this.update({ phase: 'access' });
      return;
    }
    this.update({ phase: 'filling', draft });
    if (!draft.submissionKey) await this.refresh(draft.form.id);
    await this.flush();
  }

  /** @returns статус ответа; 204 — код отправлен */
  async requestCode(): Promise<number> {
    const { status } = await this.api.requestCode(this.token);
    if (status === 410) await this.finish('closed');
    return status;
  }

  /** @returns статус ответа; 200 — вход выполнен */
  async verifyCode(code: string): Promise<number> {
    const { status, data } = await this.api.verifyCode(this.token, code);
    if (status === 410) await this.finish('closed');
    if (!data) return status;
    this.update({ needsLogin: false });
    const loaded = this.state.draft?.submissionKey ? 200 : await this.refresh(data.intakeId);
    await this.flush();
    return loaded;
  }

  async giveConsent(): Promise<number> {
    const { draft } = this.state;
    if (!draft) return 0;
    const { status } = await this.api.giveConsent(draft.form.id, this.locale());
    if (status === 204) {
      await this.change((current) => ({
        ...current,
        form: { ...current.form, consentAt: new Date().toISOString() },
      }));
    }
    await this.handleRefusal(status);
    return status;
  }

  async setAnswer(questionId: string, value: AnswerValue | null): Promise<void> {
    if (this.state.draft?.submissionKey) return;
    this.update({ rejected: false });
    const saved = this.change((draft) => {
      const { [questionId]: _previous, ...rest } = draft.answers;
      return {
        ...draft,
        answers: value === null ? rest : { ...rest, [questionId]: value },
        dirty: [...new Set([...draft.dirty, questionId])],
      };
    });
    this.schedule(SAVE_DELAY_MS);
    await saved;
  }

  async setPosition(position: string): Promise<void> {
    await this.change((draft) => ({ ...draft, position }));
  }

  async submit(): Promise<void> {
    this.update({ rejected: false });
    await this.change((draft) => ({
      ...draft,
      submissionKey: draft.submissionKey ?? crypto.randomUUID(),
    }));
    await this.flush();
  }

  /** Отправляет накопленное. Одновременно идёт не больше одного запроса. */
  async flush(): Promise<void> {
    if (this.flushing) {
      await this.flushing;
      if (this.state.sync === 'offline') return;
    }
    if (this.flushing) return this.flushing;
    clearTimeout(this.timer);
    this.flushing = this.send().finally(() => (this.flushing = undefined));
    return this.flushing;
  }

  private async send(): Promise<void> {
    const { draft, needsLogin, phase } = this.state;
    if (!draft || needsLogin || phase !== 'filling') return;
    if (isExpired(draft, new Date())) return this.finish('closed');

    if (draft.submissionKey) {
      this.update({ sync: 'saving' });
      const valid = validAnswers(draft);
      const answers = visibleQuestions(draft.form.questions, valid).flatMap(({ id }) => {
        const value = valid.get(id);
        return value === undefined ? [] : [{ questionId: id, value }];
      });
      const { status } = await this.api.submit(
        draft.form.id,
        draft.submissionKey,
        this.locale(),
        answers,
      );
      // 409 — анкету уже отправили с другого устройства
      if (status === 200 || status === 409) return this.finish('sent');
      if (status === 400) {
        await this.change((current) => ({ ...current, submissionKey: null }));
        this.update({ sync: 'saved', rejected: true });
        return;
      }
      return this.handleRefusal(status);
    }

    if (draft.dirty.length === 0) return;
    this.update({ sync: 'saving' });
    const valid = validAnswers(draft);
    const answers: AnswerInput[] = draft.dirty.map((questionId) => ({
      questionId,
      value: valid.get(questionId) ?? null,
    }));
    const { status } = await this.api.saveAnswers(draft.form.id, this.locale(), answers);
    if (status !== 204) return this.handleRefusal(status);
    // То, что изменили во время запроса, остаётся в очереди
    await this.change((current) => ({
      ...current,
      dirty: current.dirty.filter((id) => current.answers[id] !== draft.answers[id]),
    }));
    this.update({ sync: 'saved' });
    if (this.state.draft?.dirty.length) this.schedule(SAVE_DELAY_MS);
  }

  /** Загружает анкету с сервера; несохранённые на устройстве ответы важнее серверных. */
  private async refresh(id: string): Promise<number> {
    const { status, data } = await this.api.getForm(id);
    if (!data) {
      await this.handleRefusal(status);
      return status;
    }
    await this.merge(data);
    return status;
  }

  private async merge({ answers: saved, ...form }: IntakeForm): Promise<void> {
    const local = this.state.draft;
    const dirty = local?.dirty ?? [];
    const answers: Draft['answers'] = {};
    for (const { questionId, value } of saved) {
      if (value !== null && !dirty.includes(questionId)) answers[questionId] = value;
    }
    for (const id of dirty) {
      const value = local?.answers[id];
      if (value !== undefined) answers[id] = value;
    }
    const draft: Draft = {
      form,
      answers,
      dirty,
      position: local?.position ?? null,
      submissionKey: local?.submissionKey ?? null,
    };
    this.update({ phase: 'filling', draft });
    await this.persist(draft);
  }

  private async handleRefusal(status: number): Promise<void> {
    if (status >= 200 && status < 300) return;
    if (status === 410) return this.finish('closed');
    if (status === 401) {
      this.update({ needsLogin: true, sync: 'offline' });
      return;
    }
    this.update({ sync: 'offline' });
    this.schedule(RETRY_MS);
  }

  /** Анкета больше не нужна на устройстве. */
  private async finish(phase: 'sent' | 'closed'): Promise<void> {
    this.update({ phase, draft: null, sync: 'saved', needsLogin: false });
    await this.store.remove(this.token).catch(() => undefined);
  }

  private async change(apply: (draft: Draft) => Draft): Promise<void> {
    if (!this.state.draft) return;
    const draft = apply(this.state.draft);
    this.update({ draft });
    await this.persist(draft);
  }

  private async persist(draft: Draft): Promise<void> {
    await this.store.save(this.token, draft).catch(() => undefined);
  }

  private schedule(delay: number): void {
    if (!this.active) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.flush(), delay);
  }

  private update(patch: Partial<IntakeState>): void {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((listener) => listener());
  }
}
