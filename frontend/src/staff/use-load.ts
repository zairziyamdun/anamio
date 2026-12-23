import { useCallback, useEffect, useState } from 'react';

export interface Loaded<T> {
  data?: T;
  /** 0 — сервер не ответил */
  status?: number;
}

type Request<T> = () => Promise<{ data?: T; response: Response }>;

/** Загружает данные при открытии и при возврате на вкладку. `load` должен быть стабильным. */
export function useLoad<T>(load: Request<T>): Loaded<T> & { reload: () => void } {
  const [result, setResult] = useState<Loaded<T> & { load?: Request<T> }>({});

  const reload = useCallback(() => {
    load()
      .then(({ data, response }) => setResult({ data, status: response.status, load }))
      .catch(() => setResult({ status: 0, load }));
  }, [load]);

  useEffect(() => {
    reload();
    window.addEventListener('focus', reload);
    return () => window.removeEventListener('focus', reload);
  }, [reload]);

  // Ответ на прежний запрос (например, за другую дату) не показываем
  return result.load === load ? { data: result.data, status: result.status, reload } : { reload };
}
