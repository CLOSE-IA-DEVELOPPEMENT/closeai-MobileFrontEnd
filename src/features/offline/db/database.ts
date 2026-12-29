import type { SQLiteBindValue, SQLiteDatabase } from 'expo-sqlite';
import { MIGRATIONS } from './schema';

// Service de base de données locale (cours, chap. 3 : « mise en place d'un service »).
// Toute l'application passe par ici : aucun écran n'écrit de SQL.
//
// expo-sqlite est un module natif. S'il manque dans l'APK installé (ancienne version),
// l'application continue de fonctionner sans mode hors ligne au lieu de planter.

const DATABASE_NAME = 'closeia.db';

export type Params = SQLiteBindValue[];

// Exécuteur commun à la base et aux transactions : les dépôts (repositories) ne voient que cela.
export interface Executor {
  run(sql: string, params?: Params): Promise<{ changes: number }>;
  all<T>(sql: string, params?: Params): Promise<T[]>;
  first<T>(sql: string, params?: Params): Promise<T | null>;
}

let opening: Promise<SQLiteDatabase | null> | null = null;
let ftsAvailable = false;

export function isFullTextSearchAvailable(): boolean {
  return ftsAvailable;
}

async function open(): Promise<SQLiteDatabase | null> {
  let module: typeof import('expo-sqlite');
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    module = require('expo-sqlite');
  } catch {
    if (__DEV__) console.warn('[offline] expo-sqlite absent de ce build : mode hors ligne désactivé.');
    return null;
  }
  try {
    const db = await module.openDatabaseAsync(DATABASE_NAME);
    await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    await migrate(db);
    return db;
  } catch (error) {
    if (__DEV__) console.warn('[offline] ouverture de la base impossible', error);
    return null;
  }
}

// Migrations : le numéro de version est gardé dans la base (PRAGMA user_version).
// Pour changer le schéma plus tard, on ajoute une migration à la fin de MIGRATIONS, jamais au milieu.
async function migrate(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;
  for (let index = version; index < MIGRATIONS.length; index++) {
    const migration = MIGRATIONS[index];
    try {
      await db.withExclusiveTransactionAsync(async (tx) => {
        for (const statement of migration.statements) await tx.execAsync(statement);
      });
    } catch (error) {
      if (migration.optional) {
        // Fonction facultative (recherche plein texte) : on continue sans elle.
        if (__DEV__) console.warn(`[offline] migration facultative ${index + 1} ignorée`, error);
      } else {
        throw error;
      }
    }
    version = index + 1;
    await db.execAsync(`PRAGMA user_version = ${version}`);
  }
  const fts = await db.getFirstAsync<{ name: string }>(
    "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'search_fts'",
  );
  ftsAvailable = Boolean(fts);
}

export function getDatabase(): Promise<SQLiteDatabase | null> {
  if (!opening) opening = open();
  return opening;
}

export async function isOfflineStorageAvailable(): Promise<boolean> {
  return (await getDatabase()) !== null;
}

function wrap(source: {
  runAsync(sql: string, params: Params): Promise<{ changes: number }>;
  getAllAsync<T>(sql: string, params: Params): Promise<T[]>;
  getFirstAsync<T>(sql: string, params: Params): Promise<T | null>;
}): Executor {
  return {
    run: (sql, params = []) => source.runAsync(sql, params),
    all: <T>(sql: string, params: Params = []) => source.getAllAsync<T>(sql, params),
    first: <T>(sql: string, params: Params = []) => source.getFirstAsync<T>(sql, params),
  };
}

// Exécuteur « sans base » : lectures vides, écritures ignorées. Évite un test partout.
const NOOP: Executor = {
  run: async () => ({ changes: 0 }),
  all: async () => [],
  first: async () => null,
};

// Porte « compte » : tant qu'on ne sait pas à quel utilisateur appartient la base, personne n'y accède.
// Évite qu'un nouveau compte lise (ou écrive dans) les données du précédent pendant le nettoyage.
let gate: Promise<void> | null = null;

export function lockDatabase(): () => void {
  let release: () => void = () => undefined;
  gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const mine = gate;
  return () => {
    release();
    if (gate === mine) gate = null;
  };
}

// Accès direct, sans attendre la porte : réservé au code qui prépare la base pour un compte.
export async function rawDb(): Promise<Executor> {
  const database = await getDatabase();
  return database ? wrap(database) : NOOP;
}

export async function db(): Promise<Executor> {
  if (gate) await gate;
  return rawDb();
}

// Plusieurs écritures en un bloc : tout ou rien (une coupure ne laisse pas de données à moitié écrites).
export async function transaction(work: (tx: Executor) => Promise<void>): Promise<void> {
  if (gate) await gate;
  const database = await getDatabase();
  if (!database) return;
  await database.withExclusiveTransactionAsync(async (tx) => {
    await work(wrap(tx));
  });
}

// Taille approximative du fichier de base (pages × taille de page).
export async function databaseSizeBytes(): Promise<number> {
  const executor = await db();
  const pages = await executor.first<{ page_count: number }>('PRAGMA page_count');
  const size = await executor.first<{ page_size: number }>('PRAGMA page_size');
  return (pages?.page_count ?? 0) * (size?.page_size ?? 0);
}
