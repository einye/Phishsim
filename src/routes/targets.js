const express = require('express');
const router = express.Router();

const tokenRepo = require('../repos/tokenRepo');
const campaignRepo = require('../repos/campaignRepo');
const mailer = require('../services/mailer');

router.post('/campaigns/:id/targets', async (req, res) => {
  const campaignId = Number(req.params.id);
  const { email, first_name, last_name } = req.body || {};

  if (!email) {
    return res.status(400).json({ error: 'email required' });
  }

  const campaign = campaignRepo.getCampaignById(campaignId);
  if (!campaign) {
    return res.status(404).json({ error: 'Campaign not found' });
  }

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
  tokenRepo.setTargetStatus(targetId, 'sent');

  res.status(201).json({
    campaign_id: campaignId,
    email,
    token
  });
});

module.exports = router;
