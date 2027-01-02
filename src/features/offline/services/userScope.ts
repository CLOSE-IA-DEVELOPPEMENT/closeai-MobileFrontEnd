import { lockDatabase, rawDb } from '../db/database';
import { USER_TABLES } from '../db/schema';
import { resetInterrupted } from '../repositories/outbox';
import { removeAllOfflineFiles } from './offlineFiles';
import { loadSettings, resetSettings } from './settings';
import { refreshOutboxCounts } from './outboxStore';
import { syncLastSyncAt } from './syncEngine';
import { getLastSyncAt } from './settings';

// La base appartient à un compte. Quand un AUTRE compte se connecte sur le même téléphone,
// tout est effacé : il ne doit jamais voir (ni envoyer) les contenus du précédent.
// Un même compte qui se reconnecte garde ses données et ses questions en attente.
let boundUserId: string | null = null;

export function currentBoundUser(): string | null {
  return boundUserId;
}

// À appeler dès qu'on connaît l'utilisateur. Renvoie une fonction qui rouvre l'accès à la base une fois prêt.
export async function bindUser(userId: string): Promise<void> {
  if (boundUserId === userId) return;
  const unlock = lockDatabase();
  try {
    const executor = await rawDb();
    const row = await executor.first<{ value: string | null }>("SELECT value FROM meta WHERE key = 'owner'");
    const owner = row?.value ?? null;
    if (owner !== null && owner !== userId) {
      for (const table of USER_TABLES) await executor.run(`DELETE FROM ${table}`);
      await executor.run("DELETE FROM meta WHERE key <> 'owner'");
      removeAllOfflineFiles();
      resetSettings();
    }
    await executor.run(
      "INSERT INTO meta(key, value) VALUES('owner', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value",
      [userId],
    );
    boundUserId = userId;
  } finally {
    unlock();
  }
  await loadSettings();
  syncLastSyncAt(getLastSyncAt());
  await resetInterrupted();
  await refreshOutboxCounts();
}
