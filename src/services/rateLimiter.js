const db = require('../db/connection');

function now() {
  return new Date();
}

function withinWindow(start, windowMs) {
  return now() - new Date(start) < windowMs;
}

/**
 * @param {string} key token or IP
 * @param {string} scope e.g. 'submit', 'open'
 * @param {number} limit max allowed
 * @param {number} windowMs time window
 * @returns {boolean} allowed
 */
function checkRateLimit(key, scope, limit, windowMs) {
  const row = db.prepare(`
    SELECT id, count, window_start
    FROM rate_limits
    WHERE key = ? AND scope = ?
  `).get(key, scope);

  if (!row) {
    db.prepare(`
      INSERT INTO rate_limits (key, scope, count, window_start)
      VALUES (?, ?, 1, ?)
    `).run(key, scope, now().toISOString());
    return true;
  }

  if (!withinWindow(row.window_start, windowMs)) {
    db.prepare(`
      UPDATE rate_limits
      SET count = 1, window_start = ?
      WHERE id = ?
    `).run(now().toISOString(), row.id);
    return true;
  }

  if (row.count >= limit) {
    return false;
  }

  db.prepare(`
    UPDATE rate_limits
    SET count = count + 1
    WHERE id = ?
  `).run(row.id);

  return true;
}

module.exports = { checkRateLimit };
