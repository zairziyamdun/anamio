import type { Locale } from '@anamio/shared';
import { api } from '../api/client';
import type { components } from '../api/schema';
import type { IntakeForm } from './draft-store';

export type AnswerInput = components['schemas']['AnswerDto'];

/** status 0 — сервер не ответил */
export interface Result<T = undefined> {
  status: number;
  data?: T;
}

export interface IntakeApi {
  requestCode(token: string): Promise<Result>;
  verifyCode(token: string, code: string): Promise<Result<{ intakeId: string }>>;
  getForm(id: string): Promise<Result<IntakeForm>>;
  giveConsent(id: string, locale: Locale): Promise<Result>;
  saveAnswers(id: string, locale: Locale, answers: AnswerInput[]): Promise<Result>;
  submit(id: string, key: string, locale: Locale, answers: AnswerInput[]): Promise<Result>;
}

async function send<T>(request: Promise<{ data?: T; response: Response }>): Promise<Result<T>> {
  try {
    const { data, response } = await request;
    return { status: response.status, data };
  } catch {
    return { status: 0 };
  }
}

const done = async (request: Promise<{ response: Response }>): Promise<Result> => ({
  status: (await send(request)).status,
});

export const intakeApi: IntakeApi = {
  requestCode: (token) => done(api.POST('/api/intake/access/code', { body: { token } })),
  verifyCode: (token, code) =>
    send(api.POST('/api/intake/access/verify', { body: { token, code } })),
  getForm: (id) => send(api.GET('/api/intake/{id}', { params: { path: { id } } })),
  giveConsent: (id, locale) =>
    done(api.POST('/api/intake/{id}/consent', { params: { path: { id } }, body: { locale } })),
  saveAnswers: (id, locale, answers) =>
    done(
      api.PUT('/api/intake/{id}/answers', {
        params: { path: { id } },
        body: { locale, answers },
      }),
    ),
  submit: (id, submissionKey, locale, answers) =>
    done(
      api.POST('/api/intake/{id}/submit', {
        params: { path: { id } },
        body: { submissionKey, locale, answers },
      }),
    ),
};
