import type { AnswerValue } from '@anamio/shared';
import { createStore, del, entries, get, set, type UseStore } from 'idb-keyval';
import type { components } from '../api/schema';

export type IntakeForm = components['schemas']['IntakeFormDto'];

/** Анкета на устройстве: переживает обрыв связи и перезагрузку. */
export interface Draft {
  form: Omit<IntakeForm, 'answers'>;
  /** Как введено: может содержать ещё не законченные значения */
  answers: Record<string, AnswerValue>;
  /** Вопросы, чьи ответы ещё не сохранены на сервере */
  dirty: string[];
  /** Где остановился пациент */
  position: string | null;
  /** Ключ попытки: пациент нажал «Отправить», ждём подтверждения сервера */
  submissionKey: string | null;
}

export interface DraftStore {
  load(token: string): Promise<Draft | undefined>;
  save(token: string, draft: Draft): Promise<void>;
  remove(token: string): Promise<void>;
  /** Удаляет анкеты, приём по которым уже начался. */
  purge(now: Date): Promise<void>;
}

export const isExpired = (draft: Draft, now: Date) => new Date(draft.form.startsAt) <= now;

export function createDraftStore(): DraftStore {
  let store: UseStore | undefined;
  const db = () => (store ??= createStore('anamio', 'drafts'));
  return {
    load: (token) => get<Draft>(token, db()),
    save: (token, draft) => set(token, draft, db()),
    remove: (token) => del(token, db()),
    purge: async (now) => {
      for (const [token, draft] of await entries<string, Draft>(db())) {
        if (isExpired(draft, now)) await del(token, db());
      }
    },
  };
}
