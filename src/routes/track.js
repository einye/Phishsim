const express = require('express');
const router = express.Router();
const tokenRepo = require('../repos/tokenRepo');
const eventRepo = require('../repos/eventRepo');
const { hashInput } = require('../services/hash');

// simple 1x1 tracking pixel (we'll return a tiny gif)
const pixelGif = Buffer.from(
  '47494638396101000100800000ffffff00000021f9' +
  '0401000000002c00000000010001000002024401003b',
  'hex'
);

function campaignIsActive(row) {
  return row && row.status === 'active';
}

// GET /track/form/:token
router.get('/form/:token', (req, res) => {
  

  const { token } = req.params;
  const row = tokenRepo.getByToken(token);
  console.log('[TRACK DEBUG]', {
        token,
        campaign_id: row.campaign_id,
        campaign_status: row.status
  });
  if (!row) {
    return res.status(404).render('invalid-token.hbs');
  }

  if (!campaignIsActive(row)) {
        return res.status(200).render('campaign-inactive.hbs');
  }

  // Optional: log that form was viewed
  eventRepo.insertEvent(
    row.campaign_id,
    row.target_id,
    'form_view',
    { ip: req.ip, ua: req.get('user-agent') }
  );

  res.render('login.hbs', {
    email: row.email,
    token
  });
});

// GET /track/open/:token
router.get('/open/:token', (req, res) => {
  
  const { token } = req.params;
  const row = tokenRepo.getByToken(token);
  console.log('[TRACK DEBUG]', {
        token,
        campaign_id: row.campaign_id,
        campaign_status: row.status
  });

  if (!row) return res.status(404).send('Not found');

  if (!campaignIsActive(row)) {
        return res.status(200).render('campaign-inactive.hbs');
  }

  eventRepo.insertEvent(row.campaign_id, row.target_id, 'open', { ip: req.ip, ua: req.get('user-agent') });

  res.set('Content-Type', 'image/gif');
  res.send(pixelGif);
});

// GET /track/click/:token?url=...
router.get('/click/:token', (req, res) => {
  
  const { token } = req.params;
  const { url } = req.query;
  const row = tokenRepo.getByToken(token);


  if (!row) return res.status(404).send('Not found');
  console.log('[TRACK DEBUG]', {
        token,
        campaign_id: row.campaign_id,
        campaign_status: row.status
  });

  if (!campaignIsActive(row)) {
        return res.status(200).render('campaign-inactive.hbs');
  }

  eventRepo.insertEvent(row.campaign_id, row.target_id, 'click', { url: url || null, ip: req.ip, ua: req.get('user-agent') });
  //eventRepo.record(row.campaign_id, row.target_id, 'click');

  // redirect to form
  res.redirect(`/track/form/${token}`);
});

// POST /track/submit/:token
// demo behavior: show plaintext in UI (not persisted). Persist only hashes/presence metadata in DB.
router.post('/submit/:token', (req, res) => {
  
  const { token } = req.params;
  const fields = req.body || {};
  const row = tokenRepo.getByToken(token);
  console.log('[TRACK DEBUG]', {
        token,
        campaign_id: row.campaign_id,
        campaign_status: row.status
  });

  if (!row) return res.status(404).send('Invalid token');

  if (!campaignIsActive(row)) {
        return res.status(200).render('campaign-inactive.hbs');
  }

  // Log plaintext for instructor/demo only (NOT persisted)
  console.log('[DEMO] Plaintext submission (NOT persisted):', { token, email: row.email, fields });

  // If password present, hash it and store salt+hash only
  const stored = { fields: Object.keys(fields) };
  if (fields.password) {
    stored.password = hashInput(fields.password);
  }

  // Insert event with only metadata/hashes
  eventRepo.insertEvent(row.campaign_id, row.target_id, 'submitted', stored);

  // Redirect to education page and include plaintext in query (so UI can show it)
  // NOTE: Query param contains the plaintext fields (for demo display). This does not store them server-side.
  const query = new URLSearchParams({
    message: 'Demo submission received',
    submitted: '1',
    fields: JSON.stringify({ email: row.email, ...fields })
  }).toString();

  return res.redirect(`/education?${query}`);
});

module.exports = router;
