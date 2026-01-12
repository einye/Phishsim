const express = require('express');
const router = express.Router();
const db = require('../db/connection');

router.post('/:id/activate', (req, res) => {
  db.prepare(`
    UPDATE campaigns
    SET status = 'active'
    WHERE id = ?
  `).run(req.params.id);

  res.json({ status: 'active' });
});

router.post('/:id/complete', (req, res) => {
  db.prepare(`
    UPDATE campaigns
    SET status = 'completed'
    WHERE id = ?
  `).run(req.params.id);

  res.json({ status: 'completed' });
});

module.exports = router;
