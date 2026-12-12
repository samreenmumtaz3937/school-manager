require('dotenv').config();
const { Pool, types } = require('pg');

// Return DATE columns as plain 'YYYY-MM-DD' strings (no time-zone shifting).
types.setTypeParser(1082, v => v);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/school_manager'
});

pool.on('error', err => console.error('Unexpected PostgreSQL error:', err.message));

module.exports = pool;
