const express = require('express');
const router = express.Router();
const tokenRepo = require('../repos/tokenRepo');
const mailer = require('../services/mailer');
const { checkRateLimit } = require('../services/rateLimiter');
const DEMO_MODE = process.env.DEMO_MODE === 'true';


// POST /api/demo/token
// Body: { email, first_name, last_name }
// Returns JSON with token and demo tracking link
router.post('/token', async (req, res) => {
  if (DEMO_MODE) {
  const allowed = checkRateLimit(req.ip, 'demo_token', 5, 60 * 60 * 1000);
    if (!allowed) {
    return res.status(429).json({
      error: 'Demo token rate limit exceeded'
        });
    }
   }

  const { email, first_name, last_name } = req.body;
  if (!email) return res.status(400).json({ error: 'email required' });
   
  // create target + token
  const targetId = tokenRepo.createTarget(email, first_name, last_name);
  const token = tokenRepo.createTokenForTarget(targetId);

  // sample message (you can render templates here)
  const link = `${process.env.APP_BASE_URL || 'http://localhost:3000'}/track/open/${token}`;

  // Send a demo email (MailHog will capture it)
  try {
    await mailer.sendMail({
      from: '"PhishLab Demo" <no-reply@example.com>',
      to: email,
      subject: 'PhishLab Demo Email',
      text: `This is a demo phishing email. Click: ${link}`,
      html: `<p>This is a demo phishing email. Click: <a href="${link}">${link}</a></p>`
    });
  } catch (e) {
    console.warn('Failed to send mail (continuing):', e.message);
  }

  res.json({ token, link });
});

module.exports = router;
