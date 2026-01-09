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

module.exports = {
  getAllCampaigns,
  getCampaignById,
  countTargets
};
