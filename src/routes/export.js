const express = require('express');
const router = express.Router();

const campaignRepo = require('../repos/campaignRepo');
const statsRepo = require('../repos/statsRepo');

router.get('/:id/export.csv', (req, res) => {
  const id = Number(req.params.id);
  const campaign = campaignRepo.getCampaignById(id);
  if (!campaign) return res.status(404).send('Not found');

  const targets = campaignRepo.countTargets(id);
  const events = statsRepo.countByEventType(id);

  const rows = [
    ['Campaign Name', campaign.name],
    ['Status', campaign.status],
    ['Targets', targets],
    ['Opens', events.open || 0],
    ['Clicks', events.click || 0],
    ['Form Views', events.form_view || 0],
    ['Submissions', events.submitted || 0]
  ];

  const csv = rows.map(r => r.join(',')).join('\n');

  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="campaign-${id}-metrics.csv"`);
  res.send(csv);
});

module.exports = router;
