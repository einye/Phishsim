const db = require('../db/connection');

function getAllCampaigns() {
  return db.prepare(`
    SELECT id, name, status, created_at
    FROM campaigns
    ORDER BY created_at DESC
  `).all();
}

function getCampaignById(id) {
  return db.prepare(`
    SELECT id, name, status, from_name, from_email, template_name, created_at
    FROM campaigns
    WHERE id = ?
  `).get(id);
}

function listTargets(campaignId) {
  return db.prepare(`
    SELECT
      t.id,
      t.email,
      t.status,
      t.created_at,
      (
        SELECT token
        FROM tracking_tokens
        WHERE target_id = t.id
        ORDER BY id DESC
        LIMIT 1
      ) AS token
    FROM targets t
    WHERE t.campaign_id = ?
    ORDER BY t.id DESC
  `).all(campaignId);
}

function countTargets(campaignId) {
  return db.prepare(`
    SELECT COUNT(*) as count
    FROM targets
    WHERE campaign_id = ?
  `).get(campaignId).count;
}

//create campaign
function createCampaign({ name, from_name = null, from_email = null, template_name = null, status = 'draft' }) {
  const info = db.prepare(`
    INSERT INTO campaigns (name, status, from_name, from_email, template_name)
    VALUES (?, ?, ?, ?, ?)
  `).run(name, status, from_name, from_email, template_name);
  return db.prepare('SELECT id, name, status, created_at FROM campaigns WHERE id = ?').get(info.lastInsertRowid);
}

module.exports = {
  getAllCampaigns,
  getCampaignById,
  listTargets,
  countTargets,
  createCampaign
};
