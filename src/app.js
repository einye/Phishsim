const express = require('express');
const app = express();

// 1. Middleware to parse JSON bodies (required for the POST APIs)
app.use(express.json());

// 2. Middleware to parse URL-encoded data (required for tracking links/forms)
app.use(express.urlencoded({ extended: true }));

// 3. Health Check / Placeholder (Satisfies "Phase A" acceptance criteria)
// replace this or add /api routes below it.
app.get('/', (req, res) => {
  res.status(200).send('PhishLab Infrastructure is running.');
});

module.exports = app;