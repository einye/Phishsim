const express = require('express');
const router = express.Router();
const tokenRepo = require('../repos/tokenRepo');
const mailer = require('../services/mailer');
const campaignRepo = require('../repos/campaignRepo');


// POST /api/demo/token
// Body: { email, first_name, last_name }
// Returns JSON with token and demo tracking link
router.post('/token', async (req, res) => {
  
  if (!req.body) {
    return res.status(400).json({ error: 'Request body missing' });
  }
  const { email, first_name, last_name } = req.body;
  if (!email) return res.status(400).json({ error: 'email required' });

  //demo stays demo
  const campaignId = tokenRepo.ensureDemoCampaign();

  // 2️⃣ Fetch the campaign record (THIS WAS MISSING)
  const campaign = campaignRepo.getCampaignById(campaignId);
  if (!campaign) {
    return res.status(500).json({ error: 'Demo campaign not found' });
  }

  // create target + token
  //const targetId = tokenRepo.createTarget(email, first_name, last_name);
  //for new campaigns 
  const targetId = tokenRepo.createTarget(
        campaignId,
        email,
        first_name,
        last_name
  );
  //const token = tokenRepo.createTokenForTarget(targetId);
  //for new campaigns
  const token = tokenRepo.createTokenForTarget(campaignId, targetId);

  // sample message (you can render templates here) Edited to fix email click rerouting to form
  const link = `${process.env.APP_BASE_URL || 'http://localhost:3000'}/track/click/${token}`;

  // Send a demo email (MailHog will capture it)
  try {
    await mailer.sendPhishMail({
      to: email,
      token,
      campaign      
    });
    tokenRepo.setTargetStatus(targetId, 'sent');
  } catch (e) {
    console.warn('Failed to send mail (continuing):', e.message);
  }

  res.json({ token, link });
});

module.exports = router;
