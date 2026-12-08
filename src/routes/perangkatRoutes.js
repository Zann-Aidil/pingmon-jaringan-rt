'use strict';

const express = require('express');
const db = require('../config/db');
const { validasiAlamatIpv4, ujiKoneksiPerangkat } = require('../services/pingService');
const { formatBarisPerangkat, terjemahkanBlokJalurIp } = require('../utils/polaBlokIp');

const router = express.Router();

const TIPE_VALID = new Set([
  'router_utama',
  'akses_poin',
  'repeater_warga',
  'switch_distribusi'
]);

function validasiMuatanPerangkat(body) {
  const nama = typeof body.nama_perangkat === 'string' ? body.nama_perangkat.trim() : '';
  const alamatIp = typeof body.alamat_ip === 'string' ? body.alamat_ip.trim() : '';
  const lokasi = typeof body.lokasi_pasang === 'string' ? body.lokasi_pasang.trim() : '';
  const tipe = typeof body.tipe_perangkat === 'string' ? body.tipe_perangkat.trim() : 'akses_poin';
  const port = body.port_pantau === undefined || body.port_pantau === '' ? 80 : Number(body.port_pantau);

  if (nama.length < 3 || nama.length > 100) {
    return { galat: 'Nama perangkat wajib diisi antara 3 sampai 100 karakter.' };
  }
  if (!validasiAlamatIpv4(alamatIp)) {
    return { galat: 'Alamat IP harus berupa IPv4 valid seperti 192.168.11.10.' };
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    return { galat: 'Port pantau harus berupa bilangan bulat antara 1 sampai 65535.' };
  }
  if (!TIPE_VALID.has(tipe)) {
    return { galat: 'Tipe perangkat tidak dikenali.' };
  }
  if (lokasi.length < 3 || lokasi.length > 120) {
    return { galat: 'Lokasi pasang wajib diisi antara 3 sampai 120 karakter.' };
  }

  return {
    data: {
      nama_perangkat: nama,
      alamat_ip: alamatIp,
      port_pantau: port,
      tipe_perangkat: tipe,
      lokasi_pasang: lokasi
    }
  };
}

router.get('/perangkat', async (req, res) => {
  try {
    const daftarMentah = await db.ambilSemuaPerangkat();
    let daftar = daftarMentah.map(formatBarisPerangkat);

    if (req.query.kode_blok) {
      daftar = daftar.filter((item) => item.kode_blok === req.query.kode_blok);
    }
    if (req.query.status) {
      daftar = daftar.filter((item) => item.status_koneksi === req.query.status);
    }

    res.json({
      mode_penyimpanan: db.ambilModePenyimpanan(),
      total: daftar.length,
      data: daftar
    });
  } catch (err) {
    res.status(500).json({ galat: 'Gagal memuat daftar perangkat.', rincian: err.message });
  }
});

router.get('/blok-jalur/pratinjau', (req, res) => {
  const ip = typeof req.query.ip === 'string' ? req.query.ip.trim() : '';
  return res.json({ data: terjemahkanBlokJalurIp(ip) });
});

router.get('/perangkat/:id', async (req, res) => {
  try {
    const perangkat = await db.ambilPerangkatBerdasarkanId(req.params.id);
    if (!perangkat) {
      return res.status(404).json({ galat: 'Perangkat tidak ditemukan.' });
    }
    return res.json({ data: formatBarisPerangkat(perangkat) });
  } catch (err) {
    return res.status(500).json({ galat: 'Gagal membaca detail perangkat.', rincian: err.message });
  }
});

router.post('/perangkat', async (req, res) => {
  try {
    const hasilValidasi = validasiMuatanPerangkat(req.body || {});
    if (hasilValidasi.galat) {
      return res.status(400).json({ galat: hasilValidasi.galat });
    }

    const bentrok = await db.cekDuplikatIp(hasilValidasi.data.alamat_ip);
    if (bentrok) {
      return res.status(409).json({
        galat: `Alamat IP ${hasilValidasi.data.alamat_ip} sudah terdaftar pada perangkat lain.`
      });
    }

    const tersimpan = await db.tambahPerangkat(hasilValidasi.data);
    return res.status(201).json({
      pesan: 'Perangkat berhasil ditambahkan.',
      data: formatBarisPerangkat(tersimpan)
    });
  } catch (err) {
    return res.status(500).json({ galat: 'Gagal menyimpan perangkat baru.', rincian: err.message });
  }
});

router.put('/perangkat/:id', async (req, res) => {
  try {
    const hasilValidasi = validasiMuatanPerangkat(req.body || {});
    if (hasilValidasi.galat) {
      return res.status(400).json({ galat: hasilValidasi.galat });
    }

    const ada = await db.ambilPerangkatBerdasarkanId(req.params.id);
    if (!ada) {
      return res.status(404).json({ galat: 'Perangkat yang akan diubah tidak ditemukan.' });
    }

    const bentrok = await db.cekDuplikatIp(hasilValidasi.data.alamat_ip, req.params.id);
    if (bentrok) {
      return res.status(409).json({
        galat: `Alamat IP ${hasilValidasi.data.alamat_ip} sudah dipakai oleh perangkat lain.`
      });
    }

    const diperbarui = await db.perbaruiPerangkat(req.params.id, hasilValidasi.data);
    return res.json({
      pesan: 'Data perangkat berhasil diperbarui.',
      data: formatBarisPerangkat(diperbarui)
    });
  } catch (err) {
    return res.status(500).json({ galat: 'Gagal memperbarui perangkat.', rincian: err.message });
  }
});

router.delete('/perangkat/:id', async (req, res) => {
  try {
    const terhapus = await db.hapusPerangkat(req.params.id);
    if (!terhapus) {
      return res.status(404).json({ galat: 'Perangkat tidak ditemukan.' });
    }
    return res.json({ pesan: 'Perangkat beserta riwayat ping berhasil dihapus.' });
  } catch (err) {
    return res.status(500).json({ galat: 'Gagal menghapus perangkat.', rincian: err.message });
  }
});

router.post('/perangkat/ping-semua', async (_req, res) => {
  try {
    const semua = await db.ambilSemuaPerangkat();
    const hasil = await Promise.all(
      semua.map(async (item) => {
        const responsPing = await ujiKoneksiPerangkat(item.alamat_ip, item.port_pantau);
        const tersimpan = await db.simpanHasilPing(item.id, responsPing);
        return formatBarisPerangkat(tersimpan);
      })
    );
    return res.json({
      pesan: `Pengecekan selesai untuk ${hasil.length} perangkat.`,
      data: hasil
    });
  } catch (err) {
    return res.status(500).json({ galat: 'Gagal menjalankan pengecekan massal.', rincian: err.message });
  }
});

router.post('/perangkat/:id/ping', async (req, res) => {
  try {
    const perangkat = await db.ambilPerangkatBerdasarkanId(req.params.id);
    if (!perangkat) {
      return res.status(404).json({ galat: 'Perangkat tidak ditemukan.' });
    }

    const responsPing = await ujiKoneksiPerangkat(perangkat.alamat_ip, perangkat.port_pantau);
    const diperbarui = await db.simpanHasilPing(perangkat.id, responsPing);

    return res.json({
      pesan: `Pengecekan ${perangkat.alamat_ip} selesai melalui ${responsPing.metode_cek.toUpperCase()}.`,
      hasil_ping: responsPing,
      data: formatBarisPerangkat(diperbarui)
    });
  } catch (err) {
    return res.status(500).json({ galat: 'Gagal menjalankan uji ping perangkat.', rincian: err.message });
  }
});

router.get('/riwayat-ping', async (req, res) => {
  try {
    const riwayat = await db.ambilRiwayatPing(req.query.perangkat_id || null, req.query.batas || 20);
    return res.json({ total: riwayat.length, data: riwayat });
  } catch (err) {
    return res.status(500).json({ galat: 'Gagal memuat riwayat ping.', rincian: err.message });
  }
});

module.exports = router;
