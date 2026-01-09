/*const express = require('express');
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

module.exports = app;*/

const express = require('express');
const path = require('path');
const exphbs = require('handlebars'); // We'll use simple template rendering via res.render compiled by Handlebars manually
const fs = require('fs');
const campaignRoutes = require('./routes/campaigns');

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api/campaigns', campaignRoutes);

// Simple health check
app.get('/', (req, res) => {
  res.status(200).send('PhishLab Infrastructure is running.');
});

// Serve static (if you add static assets)
app.use('/static', express.static(path.join(__dirname, '..', 'static')));

// Routes
const trackRoutes = require('./routes/track');
const demoRoutes = require('./routes/demo');

app.use('/track', trackRoutes);
app.use('/api/demo', demoRoutes);

// Render helper for Handlebars files in /src/views
app.engine('hbs', (filePath, options, callback) => {
  fs.readFile(filePath, 'utf-8', (err, content) => {
    if (err) return callback(err);
    try {
      const template = exphbs.compile(content);
      const rendered = template(options);
      return callback(null, rendered);
    } catch (e) {
      return callback(e);
    }
  });
});
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'hbs');

// Education page (demo results)
app.get('/education', (req, res) => {
  const message = req.query.message || 'Thank you — this is the education page.';
  res.render('education.hbs', { message, submitted: req.query.submitted === '1', fields: req.query.fields ? JSON.stringify(JSON.parse(req.query.fields), null, 2) : null });
});

module.exports = app;
