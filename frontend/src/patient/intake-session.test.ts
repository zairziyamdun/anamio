import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createDraftStore, type IntakeForm } from './draft-store';
import type { AnswerInput, IntakeApi } from './intake-api';
import { IntakeSession } from './intake-session';

const question = (id: string, extra: Partial<IntakeForm['questions'][number]> = {}) => ({
  id,
  type: 'TEXT' as const,
  required: true,
  textRu: id,
  textKk: id,
  options: [],
  scaleMin: null,
  scaleMax: null,
  conditions: [],
  ...extra,
});

/** Сервер в памяти: можно оборвать связь или завершить сессию. */
class FakeServer implements IntakeApi {
  online = true;
  loggedIn = true;
  /** Сервер обработал запрос, но ответ потерялся */
  loseResponse = false;
  answers = new Map<string, unknown>();
  submissions = new Map<string, AnswerInput[]>();
  startsAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

  private call(work: () => number) {
    if (!this.online) return Promise.resolve({ status: 0 });
    if (!this.loggedIn) return Promise.resolve({ status: 401 });
    const status = work();
    return Promise.resolve({ status: this.loseResponse ? 0 : status });
  }

  requestCode = () => Promise.resolve({ status: 204 });
  verifyCode = () => {
    this.loggedIn = true;
    return Promise.resolve({ status: 200, data: { intakeId: 'intake' } });
  };
  giveConsent = () => this.call(() => 204);

  getForm = async () => {
    const { status } = await this.call(() => 200);
    if (status !== 200) return { status };
    const data: IntakeForm = {
      id: 'intake',
      titleRu: 'Анкета',
      titleKk: 'Анкета',
      doctorName: 'Тест',
      startsAt: this.startsAt,
      locale: 'ru',
      consentAt: new Date().toISOString(),
      questions: [
        question('a'),
        question('b', {
          conditions: [{ sourceQuestionId: 'a', operator: 'EQUALS', value: 'да' }],
        }),
      ],
      answers: [...this.answers].map(([questionId, value]) => ({
        questionId,
        value: value as string,
      })),
    };
    return { status, data };
  };

  saveAnswers = (_id: string, _locale: string, answers: AnswerInput[]) =>
    this.call(() => {
      for (const { questionId, value } of answers) {
        if (value === null) this.answers.delete(questionId);
        else this.answers.set(questionId, value);
      }
      return 204;
    });

  submit = (_id: string, key: string, _locale: string, answers: AnswerInput[]) =>
    this.call(() => {
      if (this.submissions.size > 0 && !this.submissions.has(key)) return 409;
      this.submissions.set(key, answers);
      return 200;
    });
}

describe('IntakeSession', () => {
  const store = createDraftStore();
  let server: FakeServer;
  let token: string;
  const session = () => new IntakeSession(token, server, store, () => 'ru');

  beforeEach(() => {
    server = new FakeServer();
    token = crypto.randomUUID();
  });

  async function loggedIn() {
    const current = session();
    await current.open();
    expect(current.getState().phase).toBe('access');
    await current.verifyCode('123456');
    return current;
  }

  it('сохраняет ответы на сервер', async () => {
    const current = await loggedIn();
    await current.setAnswer('a', 'да');
    await current.flush();
    expect(server.answers.get('a')).toBe('да');
    expect(current.getState()).toMatchObject({ sync: 'saved', draft: { dirty: [] } });
  });

  it('без связи хранит ответы и место, а после перезагрузки досылает', async () => {
    const current = await loggedIn();
    server.online = false;
    await current.setAnswer('a', 'да');
    await current.setPosition('b');
    await current.flush();
    expect(current.getState().sync).toBe('offline');

    const reloaded = session();
    await reloaded.open();
    expect(reloaded.getState()).toMatchObject({
      phase: 'filling',
      draft: { answers: { a: 'да' }, position: 'b' },
    });

    server.online = true;
    await reloaded.flush();
    expect(server.answers.get('a')).toBe('да');
  });

  it('повторяет отправку с тем же ключом, если ответ сервера потерялся', async () => {
    const current = await loggedIn();
    await current.setAnswer('a', 'нет');
    server.loseResponse = true;
    await current.submit();
    expect(current.getState().phase).toBe('filling');

    server.loseResponse = false;
    const reloaded = session();
    await reloaded.open();
    expect(reloaded.getState().phase).toBe('sent');
    expect(server.submissions.size).toBe(1);
  });

  it('после отправки удаляет ответы с устройства', async () => {
    const current = await loggedIn();
    await current.setAnswer('a', 'нет');
    await current.submit();
    expect(current.getState()).toMatchObject({ phase: 'sent', draft: null });
    expect(await store.load(token)).toBeUndefined();
  });

  it('не отправляет ответы на скрытые вопросы', async () => {
    const current = await loggedIn();
    await current.setAnswer('a', 'да');
    await current.setAnswer('b', 'подробности');
    await current.setAnswer('a', 'нет');
    await current.submit();
    expect([...server.submissions.values()]).toEqual([[{ questionId: 'a', value: 'нет' }]]);
  });

  it('когда сессия истекла, ответы ждут нового кода', async () => {
    const current = await loggedIn();
    server.loggedIn = false;
    await current.setAnswer('a', 'да');
    await current.flush();
    expect(current.getState()).toMatchObject({ needsLogin: true, draft: { answers: { a: 'да' } } });

    await current.verifyCode('123456');
    expect(server.answers.get('a')).toBe('да');
    expect(current.getState().needsLogin).toBe(false);
  });

  it('не теряет ответ, изменённый во время сохранения', async () => {
    const current = await loggedIn();
    await current.setAnswer('a', 'первый');
    const save = server.saveAnswers;
    server.saveAnswers = vi.fn(async (...args: Parameters<typeof save>) => {
      await current.setAnswer('a', 'второй');
      return save(...args);
    });
    await current.flush();
    expect(current.getState().draft?.dirty).toEqual(['a']);
    server.saveAnswers = save;
    await current.flush();
    expect(server.answers.get('a')).toBe('второй');
  });

  it('стёртый ответ удаляет и на сервере', async () => {
    const current = await loggedIn();
    await current.setAnswer('a', 'да');
    await current.flush();
    await current.setAnswer('a', '   ');
    await current.flush();
    expect(server.answers.has('a')).toBe(false);
  });

  it('удаляет ответы с устройства, когда приём начался', async () => {
    await loggedIn();
    const draft = await store.load(token);
    await store.save(token, {
      ...draft!,
      form: { ...draft!.form, startsAt: new Date(Date.now() - 1).toISOString() },
    });
    await session().open();
    expect(await store.load(token)).toBeUndefined();
  });
});
