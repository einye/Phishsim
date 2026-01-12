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
    SELECT id, name, status, created_at
    FROM campaigns
    WHERE id = ?
  `).get(id);
}

function countTargets(campaignId) {
  return db.prepare(`
    SELECT COUNT(*) as count
    FROM targets
    WHERE campaign_id = ?
  `).get(campaignId).count;
}

//create campaign
// add to src/repos/campaignRepo.js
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
  countTargets,
  createCampaign
};
