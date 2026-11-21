const express = require('express');
const router = express.Router();

const tokenRepo = require('../repos/tokenRepo');
const eventRepo = require('../repos/eventRepo');
const { hashInput } = require('../services/hash');

router.get('/click/:token', (req, res) => {
  const row = tokenRepo.getByToken(req.params.token);

  if (!row) {
    return res.status(404).render('invalid-token.hbs');
  }

  if (row.status !== 'active') {
    return res.render('campaign-inactive.hbs');
  }

  try {
    eventRepo.insertEvent(row.campaign_id, row.target_id, 'click', {});
  } catch (err) {
    console.error('[TRACK] Failed to record click:', err.message);
  }

  res.redirect(`/track/form/${row.token}`);
});

router.get('/form/:token', (req, res) => {
  const row = tokenRepo.getByToken(req.params.token);

  if (!row) {
    return res.status(404).render('invalid-token.hbs');
  }

  if (row.status !== 'active') {
    return res.render('campaign-inactive.hbs');
  }

  res.render('login.hbs', { token: row.token, email: row.email });
});

router.post('/login', (req, res) => {
  const token = req.body.token;
  const password = req.body.password || '';
  const row = tokenRepo.getByToken(token);

  if (!row) {
    return res.status(404).render('invalid-token.hbs');
  }

  if (row.status !== 'active') {
    return res.render('campaign-inactive.hbs');
  }

  try {
    const { salt, hash } = hashInput(password);
    eventRepo.insertEvent(row.campaign_id, row.target_id, 'submitted', { salt, hash });
    tokenRepo.setTargetStatus(row.target_id, 'compromised');
  } catch (err) {
    console.error('[TRACK] Failed to record submission:', err.message);
  }

  const query = new URLSearchParams({
    submitted: '1',
    email: row.email || '',
    password
  });
  res.redirect('/education?' + query.toString());
});

module.exports = router;
