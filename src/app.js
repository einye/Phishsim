const express = require('express');
const path = require('path');
const exphbs = require('handlebars'); // We'll use simple template rendering via res.render compiled by Handlebars manually
// Handlebars helpers
exphbs.registerHelper('eq', (a, b) => a === b);

const fs = require('fs');
const campaignRoutes = require('./routes/campaigns');
const lifecycleRoutes = require('./routes/campaignLifecycle');
const exportRoutes = require('./routes/export');
const adminRoutes = require('./routes/admin');
const targetRoutes = require('./routes/targets');


const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/api/campaigns', campaignRoutes);
app.use('/api/campaigns', lifecycleRoutes);
app.use('/api/campaigns', exportRoutes);
app.use('/admin', adminRoutes);
app.use('/api', targetRoutes);
app.use(express.urlencoded({ extended: true }));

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
  let fields = null;
  if (req.query.fields) {
    try {
      fields = JSON.stringify(JSON.parse(req.query.fields), null, 2);
    } catch (err) {
      fields = String(req.query.fields);
    }
  }
  res.render('education.hbs', {
    message,
    submitted: req.query.submitted === '1',
    fields,
    email: req.query.email || null,
    password: req.query.password || null
  });
});

module.exports = app;
