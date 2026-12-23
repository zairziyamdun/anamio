export const ru = {
  title: 'Анкета перед приёмом',
  description: 'Ответьте на вопросы до визита — врач увидит готовую сводку.',
  language: 'Язык',
  server: {
    checking: 'Проверяем связь с сервером…',
    ok: 'Сервер доступен',
    unavailable: 'Нет связи с сервером',
  },
};

type Translation<T> = { [K in keyof T]: T[K] extends string ? string : Translation<T[K]> };

/** Пропущенный или лишний ключ в другом языке — ошибка типов. */
export type Messages = Translation<typeof ru>;
