// src/routes/targets.js
const express = require('express');
const router = express.Router();

const tokenRepo = require('../repos/tokenRepo');
const campaignRepo = require('../repos/campaignRepo');
const mailer = require('../services/mailer');

// Helper: normalize request body to array
function normalizeTargets(body) {
  if (!body) return [];
  if (Array.isArray(body)) return body;
  if (Array.isArray(body.targets)) return body.targets;
  return [body];
}

// POST /api/campaigns/:id/targets
// Accepts a single target or an array of targets
router.post('/campaigns/:id/targets', async (req, res) => {
  const campaignId = Number(req.params.id);
  if (Number.isNaN(campaignId)) {
    return res.status(400).json({ error: 'invalid campaign id' });
  }

  const campaign = campaignRepo.getCampaignById(campaignId);
  if (!campaign) {
    return res.status(404).json({ error: 'Campaign not found' });
  }

  const targets = normalizeTargets(req.body);
  if (targets.length === 0) {
    return res.status(400).json({ error: 'No targets provided' });
  }

  const results = [];

  for (const t of targets) {
    const email = t.email;
    const first_name = t.first_name || null;
    const last_name = t.last_name || null;

    if (!email) {
      results.push({ ok: false, error: 'email required' });
      continue;
    }

    try {
      const targetId = tokenRepo.createTarget(
        campaignId,
        email,
        first_name,
        last_name
      );

      const token = tokenRepo.createTokenForTarget(campaignId, targetId);

      await mailer.sendPhishMail({
        to: email,
        token,
        campaign
      });

      results.push({
        ok: true,
        email,
        token
      });
    } catch (err) {
      console.warn('[TARGET CREATE ERROR]', err.message);
      results.push({
        ok: false,
        email,
        error: err.message
      });
    }
  }

  return res.status(207).json({ results });
});

module.exports = router;
