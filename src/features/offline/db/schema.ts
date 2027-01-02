export type Migration = { statements: string[]; optional?: boolean };

// Schéma de la base locale. Une entrée = une version (PRAGMA user_version).
// Règle : on n'édite jamais une migration déjà publiée, on en ajoute une nouvelle.
export const MIGRATIONS: Migration[] = [
  // ---- v1 : données synchronisées + file d'attente ----
  {
    statements: [
      `CREATE TABLE IF NOT EXISTS meta (
         key   TEXT PRIMARY KEY NOT NULL,
         value TEXT
       )`,

      // Espaces. « offline » = l'utilisateur veut garder ses documents sur le téléphone.
      `CREATE TABLE IF NOT EXISTS spaces (
         id               TEXT PRIMARY KEY NOT NULL,
         name             TEXT NOT NULL,
         description      TEXT NOT NULL DEFAULT '',
         language         TEXT NOT NULL DEFAULT 'fr',
         visibility       TEXT NOT NULL DEFAULT 'school',
         created_at       TEXT NOT NULL,
         document_count   INTEGER,
         processing_count INTEGER,
         offline          INTEGER NOT NULL DEFAULT 0,
         position         INTEGER NOT NULL DEFAULT 0
       )`,

      // Documents d'un espace. file_uri renseigné = fichier disponible sans réseau.
      `CREATE TABLE IF NOT EXISTS documents (
         id            TEXT PRIMARY KEY NOT NULL,
         space_id      TEXT NOT NULL,
         name          TEXT NOT NULL,
         mime_type     TEXT NOT NULL,
         size_bytes    INTEGER NOT NULL DEFAULT 0,
         status        TEXT NOT NULL,
         created_at    TEXT NOT NULL,
         version       TEXT,
         file_uri      TEXT,
         file_bytes    INTEGER NOT NULL DEFAULT 0,
         file_version  TEXT,
         downloaded_at TEXT
       )`,
      `CREATE INDEX IF NOT EXISTS idx_documents_space ON documents(space_id)`,

      // Conversations. is_local = créée hors ligne, pas encore connue du serveur.
      `CREATE TABLE IF NOT EXISTS conversations (
         id                 TEXT PRIMARY KEY NOT NULL,
         title              TEXT NOT NULL,
         space_id           TEXT,
         space_name         TEXT,
         created_at         TEXT NOT NULL,
         updated_at         TEXT NOT NULL,
         last_preview       TEXT,
         is_local           INTEGER NOT NULL DEFAULT 0,
         messages_synced_at TEXT
       )`,
      `CREATE INDEX IF NOT EXISTS idx_conversations_updated ON conversations(updated_at DESC)`,

      // Messages confirmés par le serveur. Les questions en attente sont dans pending_questions.
      `CREATE TABLE IF NOT EXISTS messages (
         id              TEXT PRIMARY KEY NOT NULL,
         conversation_id TEXT NOT NULL,
         role            TEXT NOT NULL,
         content         TEXT NOT NULL,
         status          TEXT NOT NULL,
         refs_json       TEXT NOT NULL DEFAULT '[]',
         saved           INTEGER NOT NULL DEFAULT 0,
         created_at      TEXT NOT NULL
       )`,
      `CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id, created_at)`,

      // Détail des sources (extrait cité) : lisible sans réseau une fois synchronisé.
      `CREATE TABLE IF NOT EXISTS reference_cache (
         id         TEXT PRIMARY KEY NOT NULL,
         json       TEXT NOT NULL,
         fetched_at TEXT NOT NULL
       )`,

      // Identifiant provisoire → identifiant du serveur (conversation créée hors ligne).
      `CREATE TABLE IF NOT EXISTS id_alias (
         local_id  TEXT PRIMARY KEY NOT NULL,
         remote_id TEXT NOT NULL
       )`,

      // File d'attente 1 : questions posées hors ligne.
      // L'identifiant est généré sur le téléphone : une question ne peut pas être enregistrée deux fois.
      `CREATE TABLE IF NOT EXISTS pending_questions (
         id              TEXT PRIMARY KEY NOT NULL,
         conversation_id TEXT NOT NULL,
         space_id        TEXT,
         space_name      TEXT,
         question        TEXT NOT NULL,
         language        TEXT,
         created_at      TEXT NOT NULL,
         status          TEXT NOT NULL DEFAULT 'waiting',
         attempts        INTEGER NOT NULL DEFAULT 0,
         last_error      TEXT
       )`,
      `CREATE INDEX IF NOT EXISTS idx_pending_questions_created ON pending_questions(created_at)`,

      // File d'attente 2 : petites actions (enregistrer, retirer, signaler).
      `CREATE TABLE IF NOT EXISTS pending_actions (
         id         TEXT PRIMARY KEY NOT NULL,
         kind       TEXT NOT NULL,
         target_id  TEXT NOT NULL,
         payload    TEXT,
         created_at TEXT NOT NULL,
         attempts   INTEGER NOT NULL DEFAULT 0,
         last_error TEXT
       )`,
    ],
  },

  // ---- v2 : recherche plein texte (FTS5) ----
  // Facultative : si FTS5 manquait, la recherche utiliserait LIKE.
  {
    optional: true,
    statements: [
      `CREATE TABLE IF NOT EXISTS search_items (
         id       INTEGER PRIMARY KEY AUTOINCREMENT,
         kind     TEXT NOT NULL,
         ref_id   TEXT NOT NULL,
         space_id TEXT,
         conv_id  TEXT,
         title    TEXT NOT NULL,
         body     TEXT NOT NULL DEFAULT '',
         UNIQUE(kind, ref_id)
       )`,
      `CREATE VIRTUAL TABLE IF NOT EXISTS search_fts USING fts5(
         title, body,
         content='search_items', content_rowid='id',
         tokenize='unicode61 remove_diacritics 2'
       )`,
      `CREATE TRIGGER IF NOT EXISTS search_items_ai AFTER INSERT ON search_items BEGIN
         INSERT INTO search_fts(rowid, title, body) VALUES (new.id, new.title, new.body);
       END`,
      `CREATE TRIGGER IF NOT EXISTS search_items_ad AFTER DELETE ON search_items BEGIN
         INSERT INTO search_fts(search_fts, rowid, title, body) VALUES ('delete', old.id, old.title, old.body);
       END`,
      `CREATE TRIGGER IF NOT EXISTS search_items_au AFTER UPDATE ON search_items BEGIN
         INSERT INTO search_fts(search_fts, rowid, title, body) VALUES ('delete', old.id, old.title, old.body);
         INSERT INTO search_fts(rowid, title, body) VALUES (new.id, new.title, new.body);
       END`,
    ],
  },

  // ---- v3 : historique d'activité (documents ouverts, recherches, scans, codes QR) ----
  {
    statements: [
      `CREATE TABLE IF NOT EXISTS activity (
         id         TEXT PRIMARY KEY NOT NULL,
         kind       TEXT NOT NULL,
         title      TEXT NOT NULL,
         subtitle   TEXT,
         target     TEXT,
         created_at TEXT NOT NULL
       )`,
      `CREATE INDEX IF NOT EXISTS idx_activity_created ON activity(created_at DESC)`,
    ],
  },

  // ---- v4 : signalement d'une réponse et message de l'administration ----
  {
    statements: ['ALTER TABLE messages ADD COLUMN report_json TEXT'],
  },

  // ---- v5 : groupes qui donnent accès aux espaces et aux documents ----
  {
    statements: [
      'ALTER TABLE spaces ADD COLUMN groups_json TEXT',
      'ALTER TABLE documents ADD COLUMN groups_json TEXT',
    ],
  },
];

// Tables vidées quand un autre compte se connecte sur le même téléphone.
export const USER_TABLES = [
  'spaces',
  'documents',
  'conversations',
  'messages',
  'reference_cache',
  'id_alias',
  'pending_questions',
  'pending_actions',
  'search_items',
  'activity',
];
