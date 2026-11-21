const crypto = require('crypto');
const db = require('../db/connection');

function ensureDemoCampaign() {
  const row = db.prepare('SELECT id FROM campaigns WHERE name = ?').get('Demo Campaign');
  if (row) return row.id;
  const info = db.prepare('INSERT INTO campaigns (name, status, from_name, from_email, template_name) VALUES (?, ?, ?, ?, ?)').run('Demo Campaign', 'active', 'PhishLab', 'no-reply@example.com', 'default');
  return info.lastInsertRowid;
}

function createTarget(campaignId, email, first_name = null, last_name = null) {
  const info = db.prepare(`
    INSERT INTO targets (campaign_id, email, first_name, last_name, status)
    VALUES (?, ?, ?, ?, 'pending')
  `).run(campaignId, email, first_name, last_name);
  return info.lastInsertRowid;
}

function setTargetStatus(targetId, status) {
  db.prepare('UPDATE targets SET status = ? WHERE id = ?').run(status, targetId);
}

function createTokenForTarget(campaignId, targetId) {
  // Ensure target belongs to the same campaign
  const target = db.prepare(`
    SELECT campaign_id FROM targets WHERE id = ?
  `).get(targetId);

  if (!target) {
    throw new Error('Target not found');
  }

  if (Number(target.campaign_id) !== Number(campaignId)) {
    throw new Error(
      `Campaign mismatch: target=${target.campaign_id}, token=${campaignId}`
    );
  }

  const token = crypto.randomBytes(16).toString('hex');

  db.prepare(`
    INSERT INTO tracking_tokens (campaign_id, target_id, token)
    VALUES (?, ?, ?)
  `).run(campaignId, targetId, token);

  return token;
}


function getTargetById(targetId) {
  return db.prepare(`
    SELECT id, campaign_id, email, first_name, last_name, status
    FROM targets
    WHERE id = ?
  `).get(targetId);
}

function getLatestTokenForTarget(targetId) {
  const row = db.prepare(`
    SELECT token
    FROM tracking_tokens
    WHERE target_id = ?
    ORDER BY id DESC
    LIMIT 1
  `).get(targetId);
  return row ? row.token : null;
}

function deleteTarget(targetId) {
  db.prepare('DELETE FROM events WHERE target_id = ?').run(targetId);
  db.prepare('DELETE FROM tracking_tokens WHERE target_id = ?').run(targetId);
  db.prepare('DELETE FROM targets WHERE id = ?').run(targetId);
}

function getByToken(token) {
  // NOTE: JOIN campaigns and return campaign status so the route can check if a campaign is active.
  return db.prepare(`
    SELECT
      tt.id as token_id,
      tt.token,
      tt.campaign_id,
      tt.target_id,
      t.email,
      c.status AS status,
      c.name AS campaign_name
    FROM tracking_tokens tt
    LEFT JOIN targets t ON tt.target_id = t.id
    LEFT JOIN campaigns c ON tt.campaign_id = c.id
    WHERE tt.token = ?
  `).get(token);
}

module.exports = {
  ensureDemoCampaign,
  createTarget,
  setTargetStatus,
  createTokenForTarget,
  getTargetById,
  getLatestTokenForTarget,
  deleteTarget,
  getByToken
};
