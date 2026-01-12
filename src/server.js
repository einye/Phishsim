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
