// Vercel entry point. Vercel detects this Express application automatically.
require('dotenv').config();
const path = require('path');
const express = require('express');
const api = require('./server/routes/api');

const app = express();
app.use(express.json({ limit: '2mb' }));
app.use('/api', api);
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// Vercel serves files in /public through its CDN. This middleware also keeps
// the same project working locally with `npm start`.
app.use(express.static(path.join(__dirname, 'public')));

app.use((err, req, res, next) => {
  if (err.status) return res.status(err.status).json({ error: err.message });
  if (err.code === '23503') return res.status(400).json({ error: 'Related record does not exist' });
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Photo is too large' });
  console.error(err);
  res.status(500).json({ error: 'Server error. Check the database connection and schema.' });
});

module.exports = app;
