export interface KeyRing {
  activeVersion: number;
  keys: ReadonlyMap<number, Buffer>;
}

/** Разбирает `1:base64,2:base64`. Значения ключей в текст ошибки не попадают. */
export function parseKeyRing(raw: string): KeyRing {
  const keys = new Map<number, Buffer>();
  for (const entry of raw.split(',')) {
    const match = /^([1-9]\d{0,8}):([A-Za-z0-9+/]{43}=)$/.exec(entry.trim());
    if (!match?.[1] || !match[2]) {
      throw new Error('ENCRYPTION_KEYS: ожидается «версия:ключ», ключ — 32 байта в base64');
    }
    const version = Number(match[1]);
    if (keys.has(version)) {
      throw new Error(`ENCRYPTION_KEYS: версия ${version} указана дважды`);
    }
    keys.set(version, Buffer.from(match[2], 'base64'));
  }
  return { activeVersion: Math.max(...keys.keys()), keys };
}
