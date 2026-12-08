'use strict';

try {
  require('dotenv').config();
} catch {
  // Variabel lingkungan tetap dapat dibaca langsung dari process.env pada kontainer Docker.
}

const path = require('node:path');
const express = require('express');
const db = require('./config/db');
const perangkatRoutes = require('./routes/perangkatRoutes');

const app = express();
const PORT = Number(process.env.PORT || 3020);

app.use(express.json({ limit: '64kb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/api/kesehatan', (_req, res) => {
  res.json({
    status: 'aktif',
    mode_penyimpanan: db.ambilModePenyimpanan(),
    waktu_server: new Date().toISOString()
  });
});

app.use('/api', perangkatRoutes);

async function jalankanServer() {
  const mode = await db.inisialisasiDatabase();
  app.listen(PORT, () => {
    console.log(`Server pingmon-jaringan-rt berjalan di http://localhost:${PORT} (penyimpanan: ${mode})`);
  });
}

if (require.main === module) {
  jalankanServer();
}

module.exports = app;
