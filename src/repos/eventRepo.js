const db = require('../db/connection');

function insertEvent(campaign_id, target_id, event_type, data) {
  db.prepare('INSERT INTO events (campaign_id, target_id, event_type, data) VALUES (?, ?, ?, ?)').run(campaign_id, target_id, event_type, JSON.stringify(data || {}));
}

module.exports = { insertEvent };
