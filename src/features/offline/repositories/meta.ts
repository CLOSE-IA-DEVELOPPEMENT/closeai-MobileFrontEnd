import { db } from '../db/database';

export async function getMeta(key: string): Promise<string | null> {
  const row = await (await db()).first<{ value: string | null }>('SELECT value FROM meta WHERE key = ?', [key]);
  return row?.value ?? null;
}

export async function setMeta(key: string, value: string): Promise<void> {
  await (await db()).run(
    'INSERT INTO meta(key, value) VALUES(?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
    [key, value],
  );
}

export async function deleteMeta(key: string): Promise<void> {
  await (await db()).run('DELETE FROM meta WHERE key = ?', [key]);
}
