const crypto = require('crypto');
const db = require('../db/connection');

function ensureDemoCampaign() {
  const row = db.prepare('SELECT id FROM campaigns WHERE name = ?').get('Demo Campaign');
  if (row) return row.id;
  const info = db.prepare('INSERT INTO campaigns (name, status, from_name, from_email, template_name) VALUES (?, ?, ?, ?, ?)').run('Demo Campaign', 'draft', 'PhishLab', 'no-reply@example.com', 'default');
  return info.lastInsertRowid;
}

function createTarget(email, first_name = null, last_name = null) {
  const info = db.prepare('INSERT INTO targets (campaign_id, email, first_name, last_name) VALUES (?, ?, ?, ?)').run(ensureDemoCampaign(), email, first_name, last_name);
  return info.lastInsertRowid;
}

function createTokenForTarget(targetId) {
  const campaign_id = ensureDemoCampaign();
  // token length 32 hex
  const token = crypto.randomBytes(16).toString('hex');
  db.prepare('INSERT INTO tracking_tokens (campaign_id, target_id, token) VALUES (?, ?, ?)').run(campaign_id, targetId, token);
  return token;
}

function getByToken(token) {
  return db.prepare('SELECT tt.id as token_id, tt.token, tt.campaign_id, tt.target_id, t.email FROM tracking_tokens tt LEFT JOIN targets t ON tt.target_id = t.id WHERE tt.token = ?').get(token);
}

module.exports = { ensureDemoCampaign, createTarget, createTokenForTarget, getByToken };
