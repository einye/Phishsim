const express = require('express');
const router = express.Router();

const campaignRepo = require('../repos/campaignRepo');
const statsRepo = require('../repos/statsRepo');

//create campaign
// POST /api/campaigns
router.post('/', (req, res) => {
  const { name, from_name, from_email, template_name } = req.body || {};
  if (!name) return res.status(400).json({ error: 'name required' });
  const campaign = campaignRepo.createCampaign({ name, from_name, from_email, template_name });
  res.status(201).json(campaign);
});


// GET /api/campaigns
router.get('/', (req, res) => {
  const campaigns = campaignRepo.getAllCampaigns();
  res.json(campaigns);
});

// GET /api/campaigns/:id/stats
router.get('/:id/stats', (req, res) => {
  const campaignId = Number(req.params.id);
  if (Number.isNaN(campaignId)) {
    return res.status(400).json({ error: 'Invalid campaign id' });
  }

  const campaign = campaignRepo.getCampaignById(campaignId);
  if (!campaign) {
    return res.status(404).json({ error: 'Campaign not found' });
  }

  const targets = campaignRepo.countTargets(campaignId);
  const events = statsRepo.countByEventType(campaignId);
  const uniqueTargets = statsRepo.uniqueTargetsInteracted(campaignId);

  const opens = events.open || 0;
  const clicks = events.click || 0;
  const formViews = events.form_view || 0;
  const submissions = events.submitted || 0;

  const openToSubmitRate =
    opens > 0 ? Number((submissions / opens).toFixed(3)) : 0;

  const formToSubmitRate =
    formViews > 0 ? Number((submissions / formViews).toFixed(3)) : 0;

  res.json({
    campaign,
    targets,
    metrics: {
      opens,
      clicks,
      form_views: formViews,
      submissions,
      unique_targets_interacted: uniqueTargets
    },
    rates: {
      open_to_submit: openToSubmitRate,
      form_to_submit: formToSubmitRate
    }
  });
});

module.exports = router;
