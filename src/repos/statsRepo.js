const db = require('../db/connection');

function countByEventType(campaignId) {
  const rows = db.prepare(`
    SELECT event_type, COUNT(*) as count
    FROM events
    WHERE campaign_id = ?
    GROUP BY event_type
  `).all(campaignId);

  const map = {};
  for (const r of rows) {
    map[r.event_type] = r.count;
  }
  return map;
}

function uniqueTargetsInteracted(campaignId) {
  return db.prepare(`
    SELECT COUNT(DISTINCT target_id) as count
    FROM events
    WHERE campaign_id = ?
      AND target_id IS NOT NULL
  `).get(campaignId).count;
}

module.exports = {
  countByEventType,
  uniqueTargetsInteracted
};
