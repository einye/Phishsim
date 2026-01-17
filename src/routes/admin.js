const express = require('express');
const router = express.Router();
const db = require('../db/connection');

const campaignRepo = require('../repos/campaignRepo');
const statsRepo = require('../repos/statsRepo');

// 1. DASHBOARD (Overview)
router.get('/', (req, res) => {
  const campaigns = campaignRepo.getAllCampaigns();
  res.render('admin-index.hbs', { campaigns });
});

// 2. CAMPAIGN LIST (This is the NEW route for your Sidebar link)
router.get('/campaigns', (req, res) => {
  const campaigns = campaignRepo.getAllCampaigns();
  
  // ✅ FIX: Use 'admin-index.hbs' (or whatever your dashboard file is named)
  res.render('admin-index.hbs', { campaigns });
});

// 3. CAMPAIGN DETAILS (Single ID)
router.get('/campaigns/:id', (req, res) => {
  const id = Number(req.params.id);
  console.log(`[DEBUG] Loading details for Campaign ID: ${id}`); // <--- Look for this in terminal

  const campaign = campaignRepo.getCampaignById(id);
  
  // 1. Safety Check: Did we find it?
  if (!campaign) {
      console.log(`[DEBUG] Campaign ${id} NOT FOUND`);
      return res.status(404).send('Campaign not found');
  }

  // 2. Fetch the stats
  const targets = campaignRepo.countTargets(id);
  const events = statsRepo.countByEventType(id);

  console.log(`[DEBUG] Found: ${campaign.name} | Targets: ${targets}`);

  // 3. Render the page with ALL data
  res.render('admin-campaign.hbs', {
    layout: 'main', // Ensure you are using your main layout if you have one, otherwise remove this line
    campaign,       // This fills {{campaign.name}} and {{campaign.id}}
    targets,        // This fills {{targets}}
    metrics: {      // This fills {{metrics.opens}}, etc.
      opens: events.open || 0,
      clicks: events.click || 0,
      form_views: events.form_view || 0,
      submissions: events.submitted || 0
    }
  });
});

// 4. ACTIONS (Activate)
router.post('/campaigns/:id/activate', (req, res) => {
  db.prepare(`UPDATE campaigns SET status='active' WHERE id=?`).run(req.params.id);
  res.redirect(`/admin/campaigns/${req.params.id}`);
});

// 5. ACTIONS (Complete)
router.post('/campaigns/:id/complete', (req, res) => {
  db.prepare(`UPDATE campaigns SET status='completed' WHERE id=?`).run(req.params.id);
  res.redirect(`/admin/campaigns/${req.params.id}`);
});
router.post('/campaigns', (req, res) => {
    const { name } = req.body;
    
    // 1. Insert into Database (Status starts as 'draft')
    // We use a simple SQL insert here
    const stmt = db.prepare('INSERT INTO campaigns (name, status, created_at) VALUES (?, ?, ?)');
    stmt.run(name, 'draft', new Date().toISOString());

    // 2. Refresh the page to show the new campaign
    res.redirect('/admin/campaigns');
});

module.exports = router;