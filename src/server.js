/*// Load environment variables immediately
require('dotenv').config();

const app = require('./app');
const db = require('./db/connection'); // This ensures the DB file is created on startup

const PORT = process.env.PORT || 3000;

// Start the listener
const server = app.listen(PORT, () => {
  console.log(`------------------------------------------------`);
  console.log(`PhishLab Server running on port ${PORT}`);
  console.log(`Database expected at: ${process.env.DATABASE_FILE || './data/db.sqlite'}`);
  console.log(`------------------------------------------------`);
});

// Graceful Shutdown (Docker Best Practice)
// This ensures that if Docker tries to stop the container, we close the DB connection cleanly.
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    db.close(); // Close SQLite connection
  });
});*/

// CommonJS
require('dotenv').config();
const http = require('http');
const app = require('./app');
const migrations = require('./db/migrations');

const port = process.env.PORT || 3000;

(async () => {
  try {
    await migrations.runMigrations(); // ensure this function returns a Promise or is sync
    const server = http.createServer(app);
    server.listen(port, () => {
      console.log(`Server listening on http://localhost:${port}`);
    });
  } catch (err) {
    console.error('Failed to start server', err);
    process.exit(1);
  }
})();
