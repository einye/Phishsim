const db = require('../db/connection');

module.exports = {
  countByEventType: (campaignId) => {
    // 1. Count using the correct column 'event_type'
    const rows = db.prepare(`
      SELECT event_type, COUNT(*) as count 
      FROM events 
      WHERE campaign_id = ? 
      GROUP BY event_type
    `).all(campaignId);

    // 2. Map the results
    const stats = {};
    rows.forEach(row => {
      if (row.event_type) {
        stats[row.event_type] = row.count;
      }
    });
    return stats;
  },

  uniqueTargetsInteracted: (campaignId) => {
    const row = db.prepare(`
      SELECT COUNT(DISTINCT target_id) AS count
      FROM events
      WHERE campaign_id = ?
    `).get(campaignId);
    return row ? row.count : 0;
  }
};