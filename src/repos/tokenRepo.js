// src/repos/tokenRepo.js
const crypto = require('crypto');
const db = require('../db/connection');

function ensureDemoCampaign() {
  const row = db.prepare('SELECT id FROM campaigns WHERE name = ?').get('Demo Campaign');
  if (row) return row.id;
  const info = db.prepare('INSERT INTO campaigns (name, status, from_name, from_email, template_name) VALUES (?, ?, ?, ?, ?)').run('Demo Campaign', 'draft', 'PhishLab', 'no-reply@example.com', 'default');
  return info.lastInsertRowid;
}

function createTarget(campaignId, email, first_name = null, last_name = null) {
  const info = db.prepare(`
    INSERT INTO targets (campaign_id, email, first_name, last_name)
    VALUES (?, ?, ?, ?)
  `).run(campaignId, email, first_name, last_name);
  return info.lastInsertRowid;
}

function createTokenForTarget(campaignId, targetId) {
  // Ensure target belongs to the same campaign
  const target = db.prepare(`
    SELECT campaign_id FROM targets WHERE id = ?
  `).get(targetId);

  if (!target) {
    throw new Error('Target not found');
  }

  if (target.campaign_id !== campaignId) {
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


function getByToken(token) {
  // NOTE: we now JOIN campaigns and return campaign status so the route can check if a campaign is active.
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

module.exports = { ensureDemoCampaign, createTarget, createTokenForTarget, getByToken };
