// Creates all tables.  Run:  npm run db:setup
const fs = require('fs');
const path = require('path');
const pool = require('../server/db');

(async () => {
  try {
    const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    await pool.query(sql);
    console.log('Tables are ready.');
  } catch (e) {
    console.error('Setup failed:', e.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
})();
