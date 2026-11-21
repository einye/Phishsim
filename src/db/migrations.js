const db = require('./connection');

function runMigrations() {
  const migrationsSql = `
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS campaigns (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft',
    from_name TEXT,
    from_email TEXT,
    template_name TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS targets (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    campaign_id INTEGER,
    email TEXT NOT NULL,
    first_name TEXT,
    last_name TEXT,
    metadata TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS tracking_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    campaign_id INTEGER,
    target_id INTEGER,
    token TEXT NOT NULL UNIQUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE,
    FOREIGN KEY (target_id) REFERENCES targets(id) ON DELETE CASCADE
  );
  CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    campaign_id INTEGER,
    target_id INTEGER,
    event_type TEXT NOT NULL,
    data TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );`;
  db.exec(migrationsSql);

  const targetColumns = db.prepare('PRAGMA table_info(targets)').all();
  if (!targetColumns.some((column) => column.name === 'status')) {
    db.prepare("ALTER TABLE targets ADD COLUMN status TEXT DEFAULT 'pending'").run();
  }

  // Older build stored the token on targets. Copy those into tracking_tokens.
  if (targetColumns.some((column) => column.name === 'token')) {
    const legacy = db.prepare(`
      SELECT id, campaign_id, token
      FROM targets
      WHERE token IS NOT NULL AND trim(token) != ''
    `).all();
    const insertToken = db.prepare(`
      INSERT OR IGNORE INTO tracking_tokens (campaign_id, target_id, token)
      VALUES (?, ?, ?)
    `);
    for (const row of legacy) {
      if (!row.campaign_id) continue;
      insertToken.run(row.campaign_id, row.id, row.token);
    }
  }
}

module.exports = { runMigrations };
