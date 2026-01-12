const express = require('express');
const router = express.Router();
const db = require('../db/connection');

const campaignRepo = require('../repos/campaignRepo');
const statsRepo = require('../repos/statsRepo');

router.get('/', (req, res) => {
  const campaigns = campaignRepo.getAllCampaigns();
  res.render('admin-index.hbs', { campaigns });
});

router.get('/campaigns/:id', (req, res) => {
  const id = Number(req.params.id);
  const campaign = campaignRepo.getCampaignById(id);
  if (!campaign) return res.status(404).send('Not found');

  const targets = campaignRepo.countTargets(id);
  const events = statsRepo.countByEventType(id);

  res.render('admin-campaign.hbs', {
    campaign,
    targets,
    metrics: {
      opens: events.open || 0,
      clicks: events.click || 0,
      form_views: events.form_view || 0,
      submissions: events.submitted || 0
    }
  });
});

router.post('/campaigns/:id/activate', (req, res) => {
  db.prepare(`UPDATE campaigns SET status='active' WHERE id=?`).run(req.params.id);
  res.redirect(`/admin/campaigns/${req.params.id}`);
});

router.post('/campaigns/:id/complete', (req, res) => {
  db.prepare(`UPDATE campaigns SET status='completed' WHERE id=?`).run(req.params.id);
  res.redirect(`/admin/campaigns/${req.params.id}`);
});


module.exports = router;
