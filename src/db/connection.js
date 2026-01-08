const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const dbFile = process.env.DATABASE_FILE || './data/db.sqlite';

// Ensure the directory exists
fs.mkdirSync(path.dirname(dbFile), { recursive: true });

const db = new Database(dbFile);

module.exports = db;
