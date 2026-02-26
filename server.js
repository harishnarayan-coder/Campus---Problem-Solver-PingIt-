const express = require('express');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Serve static files from "public" directory
app.use(express.static(path.join(__dirname, 'public')));

// Endpoint to provide Supabase config to the frontend (avoids exposing .env in HTML)
app.get('/api/config', (req, res) => {
  res.json({
    supabaseUrl: process.env.SUPABASE_URL || '',
    supabaseAnonKey: process.env.SUPABASE_ANON_KEY || ''
  });
});

// SPA fallback — serve index.html for all non-API routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n  🚀 PingIt — Campus Issue? Ping It. Solved.`);
  console.log(`  ─────────────────────────────`);
  console.log(`  ✅ Server running at http://localhost:${PORT}`);
  console.log(`  📁 Serving static files from ./public\n`);
});
