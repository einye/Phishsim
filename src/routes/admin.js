const express = require('express');
const router = express.Router();
const db = require('../db/connection');

const campaignRepo = require('../repos/campaignRepo');
const statsRepo = require('../repos/statsRepo');
const tokenRepo = require('../repos/tokenRepo');
const mailer = require('../services/mailer');

function withStats(campaigns) {
  campaigns.forEach((camp) => {
    const stats = statsRepo.countByEventType(camp.id);
    const targetCount = campaignRepo.countTargets(camp.id);
    camp.stats = {
      sent: targetCount,
      // Email-open tracking is deferred. Until then, "opened" mirrors submissions.
      opened: stats.submitted || 0,
      clicked: stats.click || 0,
      captured: stats.submitted || 0
    };
  });
  return campaigns;
}

router.get('/', (req, res) => {
  try {
    const campaigns = withStats(campaignRepo.getAllCampaigns());
    res.render('admin-index.hbs', { campaigns, activeNav: 'dashboard' });
  } catch (err) {
    console.error('Dashboard Error:', err);
    res.status(500).send('Dashboard Error: ' + err.message);
  }
});

router.get('/campaigns', (req, res) => {
  try {
    const campaigns = withStats(campaignRepo.getAllCampaigns());
    res.render('admin-index.hbs', { campaigns, activeNav: 'campaigns' });
  } catch (err) {
    console.error('Campaign list error:', err);
    res.status(500).send('Campaign list error: ' + err.message);
  }
});

router.get('/campaigns/:id', (req, res) => {
  const id = Number(req.params.id);
  const campaign = campaignRepo.getCampaignById(id);
  if (!campaign) return res.status(404).send('Not found');

  const events = statsRepo.countByEventType(id);
  const targetList = campaignRepo.listTargets(id);

  res.render('admin-campaign.hbs', {
    campaign,
    targets: campaignRepo.countTargets(id),
    targetList,
    metrics: {
      opens: events.submitted || 0,
      clicks: events.click || 0,
      submissions: events.submitted || 0
    },
    notice: req.query.sent ? 'Email sent. Open MailHog to use the link.' : null,
    error: req.query.error === 'inactive'
      ? 'Activate the campaign before launching an attack.'
      : null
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

router.post('/campaigns', (req, res) => {
  const name = (req.body.name || '').trim();
  if (!name) return res.redirect('/admin/campaigns');
  campaignRepo.createCampaign({ name });
  res.redirect('/admin/campaigns');
});

router.post('/campaigns/:id/targets', (req, res) => {
  const campaignId = Number(req.params.id);
  const email = (req.body.email || '').trim();
  const campaign = campaignRepo.getCampaignById(campaignId);

  if (!campaign) return res.status(404).send('Not found');
  if (!email) return res.redirect(`/admin/campaigns/${campaignId}`);

  try {
    const targetId = tokenRepo.createTarget(campaignId, email);
    tokenRepo.createTokenForTarget(campaignId, targetId);
    res.redirect(`/admin/campaigns/${campaignId}`);
  } catch (err) {
    console.error('Failed to add target:', err);
    res.status(500).send('Database Error: ' + err.message);
  }
});

router.post('/campaigns/:id/targets/:targetId/launch', async (req, res) => {
  const campaignId = Number(req.params.id);
  const targetId = Number(req.params.targetId);
  const campaign = campaignRepo.getCampaignById(campaignId);
  if (!campaign) return res.status(404).send('Not found');

  const target = tokenRepo.getTargetById(targetId);
  if (!target || Number(target.campaign_id) !== campaignId) {
    return res.status(404).send('Target not found');
  }

  if (campaign.status !== 'active') {
    return res.redirect(`/admin/campaigns/${campaignId}?error=inactive`);
  }

  const token = tokenRepo.getLatestTokenForTarget(targetId);
  if (!token) return res.status(400).send('This target has no tracking token.');

  try {
    await mailer.sendPhishMail({ to: target.email, token, campaign });
    tokenRepo.setTargetStatus(targetId, 'sent');
    res.redirect(`/admin/campaigns/${campaignId}?sent=1`);
  } catch (err) {
    console.error('Failed to send campaign email:', err);
    res.status(500).send('Failed to send email: ' + err.message);
  }
});

router.post('/campaigns/:id/targets/:targetId/delete', (req, res) => {
  const campaignId = Number(req.params.id);
  const targetId = Number(req.params.targetId);
  const target = tokenRepo.getTargetById(targetId);

  if (!target || Number(target.campaign_id) !== campaignId) {
    return res.status(404).send('Target not found');
  }

  try {
    tokenRepo.deleteTarget(targetId);
    res.redirect(`/admin/campaigns/${campaignId}`);
  } catch (err) {
    console.error('Failed to delete target:', err);
    res.status(500).send('Error deleting target');
  }
});

router.get('/debug', (req, res) => {
  try {
    const events = db.prepare('SELECT * FROM events').all();
    const targets = db.prepare('SELECT * FROM targets').all();
    res.json({
      message: 'DEBUG DATA DUMP',
      total_events: events.length,
      events_table: events,
      targets_table: targets
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/campaigns/:id/delete', (req, res) => {
  const campaignId = req.params.id;

  try {
    db.prepare('DELETE FROM events WHERE campaign_id = ?').run(campaignId);
    db.prepare('DELETE FROM tracking_tokens WHERE campaign_id = ?').run(campaignId);
    db.prepare('DELETE FROM targets WHERE campaign_id = ?').run(campaignId);
    db.prepare('DELETE FROM campaigns WHERE id = ?').run(campaignId);
    res.redirect('/admin');
  } catch (err) {
    console.error('Failed to delete campaign:', err);
    res.status(500).send('Error deleting campaign');
  }
});

module.exports = router;
