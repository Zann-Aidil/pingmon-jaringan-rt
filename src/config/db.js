'use strict';

let mysql = null;
try {
  mysql = require('mysql2/promise');
} catch {
  mysql = null;
}

const stateMemori = {
  mode: 'memori',
  idPerangkatBerikutnya: 6,
  idRiwayatBerikutnya: 4,
  perangkat: [
    {
      id: 1,
      nama_perangkat: 'MikroTik-RB750Gr3-Utama',
      alamat_ip: '192.168.10.1',
      port_pantau: 8291,
      tipe_perangkat: 'router_utama',
      lokasi_pasang: 'Rumah Operator Blok Induk No. 2',
      status_koneksi: 'online',
      latency_terakhir_ms: 3,
      waktu_cek_terakhir: '2026-03-14T08:15:00.000Z'
    },
    {
      id: 2,
      nama_perangkat: 'LiteBeam-Pos-Ronda-Timur',
      alamat_ip: '192.168.11.10',
      port_pantau: 80,
      tipe_perangkat: 'akses_poin',
      lokasi_pasang: 'Tiang Besi Pos Ronda Gang Melati',
      status_koneksi: 'online',
      latency_terakhir_ms: 11,
      waktu_cek_terakhir: '2026-03-14T08:15:10.000Z'
    },
    {
      id: 3,
      nama_perangkat: 'TP-Link-EAP110-Warung',
      alamat_ip: '192.168.12.14',
      port_pantau: 80,
      tipe_perangkat: 'akses_poin',
      lokasi_pasang: 'Teras Warung Kelontong Gang Kenanga',
      status_koneksi: 'gangguan',
      latency_terakhir_ms: 138,
      waktu_cek_terakhir: '2026-03-14T08:15:20.000Z'
    },
    {
      id: 4,
      nama_perangkat: 'Switch-HTB-Mushola',
      alamat_ip: '192.168.13.5',
      port_pantau: 80,
      tipe_perangkat: 'switch_distribusi',
      lokasi_pasang: 'Box Panel Mushola Al-Ikhlas',
      status_koneksi: 'online',
      latency_terakhir_ms: 7,
      waktu_cek_terakhir: '2026-03-14T08:15:30.000Z'
    },
    {
      id: 5,
      nama_perangkat: 'Totolink-N200RE-Warga08',
      alamat_ip: '192.168.14.22',
      port_pantau: 80,
      tipe_perangkat: 'repeater_warga',
      lokasi_pasang: 'Rumah Ketua RT 04 Gang Cempaka',
      status_koneksi: 'timeout',
      latency_terakhir_ms: null,
      waktu_cek_terakhir: '2026-03-14T08:15:40.000Z'
    }
  ],
  riwayat: [
    {
      id: 1,
      perangkat_id: 1,
      status_hasil: 'online',
      latency_ms: 3,
      metode_cek: 'tcp',
      dicatat_pada: '2026-03-14T08:15:00.000Z'
    },
    {
      id: 2,
      perangkat_id: 3,
      status_hasil: 'gangguan',
      latency_ms: 138,
      metode_cek: 'tcp',
      dicatat_pada: '2026-03-14T08:15:20.000Z'
    },
    {
      id: 3,
      perangkat_id: 5,
      status_hasil: 'timeout',
      latency_ms: null,
      metode_cek: 'icmp',
      dicatat_pada: '2026-03-14T08:15:40.000Z'
    }
  ]
};

let poolMysql = null;

async function inisialisasiDatabase() {
  if (!mysql || process.env.PAKSA_MEMORI === 'true') {
    stateMemori.mode = 'memori';
    return stateMemori.mode;
  }

  try {
    const kandidatPool = mysql.createPool({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'db_pingmon_rt',
      waitForConnections: true,
      connectionLimit: 5,
      connectTimeout: 2500
    });

    const koneksi = await kandidatPool.getConnection();
    koneksi.release();
    poolMysql = kandidatPool;
    stateMemori.mode = 'mysql';
    return stateMemori.mode;
  } catch {
    poolMysql = null;
    stateMemori.mode = 'memori';
    return stateMemori.mode;
  }
}

function ambilModePenyimpanan() {
  return stateMemori.mode;
}

async function ambilSemuaPerangkat() {
  if (poolMysql) {
    const [baris] = await poolMysql.query(
      'SELECT id, nama_perangkat, alamat_ip, port_pantau, tipe_perangkat, lokasi_pasang, status_koneksi, latency_terakhir_ms, waktu_cek_terakhir FROM perangkat_ap ORDER BY id ASC'
    );
    return baris;
  }
  return stateMemori.perangkat.map((item) => ({ ...item }));
}

async function ambilPerangkatBerdasarkanId(id) {
  const idNumerik = Number(id);
  if (poolMysql) {
    const [baris] = await poolMysql.query(
      'SELECT id, nama_perangkat, alamat_ip, port_pantau, tipe_perangkat, lokasi_pasang, status_koneksi, latency_terakhir_ms, waktu_cek_terakhir FROM perangkat_ap WHERE id = ? LIMIT 1',
      [idNumerik]
    );
    return baris[0] || null;
  }
  const ditemukan = stateMemori.perangkat.find((item) => item.id === idNumerik);
  return ditemukan ? { ...ditemukan } : null;
}

async function cekDuplikatIp(alamatIp, kecualikanId = null) {
  if (poolMysql) {
    const kueri = kecualikanId
      ? 'SELECT id FROM perangkat_ap WHERE alamat_ip = ? AND id <> ? LIMIT 1'
      : 'SELECT id FROM perangkat_ap WHERE alamat_ip = ? LIMIT 1';
    const param = kecualikanId ? [alamatIp, Number(kecualikanId)] : [alamatIp];
    const [baris] = await poolMysql.query(kueri, param);
    return baris.length > 0;
  }
  return stateMemori.perangkat.some(
    (item) => item.alamat_ip === alamatIp && item.id !== Number(kecualikanId)
  );
}

async function tambahPerangkat(data) {
  if (poolMysql) {
    const [hasil] = await poolMysql.query(
      'INSERT INTO perangkat_ap (nama_perangkat, alamat_ip, port_pantau, tipe_perangkat, lokasi_pasang) VALUES (?, ?, ?, ?, ?)',
      [data.nama_perangkat, data.alamat_ip, data.port_pantau, data.tipe_perangkat, data.lokasi_pasang]
    );
    return ambilPerangkatBerdasarkanId(hasil.insertId);
  }

  const baru = {
    id: stateMemori.idPerangkatBerikutnya++,
    nama_perangkat: data.nama_perangkat,
    alamat_ip: data.alamat_ip,
    port_pantau: data.port_pantau,
    tipe_perangkat: data.tipe_perangkat,
    lokasi_pasang: data.lokasi_pasang,
    status_koneksi: 'belum_dicek',
    latency_terakhir_ms: null,
    waktu_cek_terakhir: null
  };
  stateMemori.perangkat.push(baru);
  return { ...baru };
}

async function perbaruiPerangkat(id, data) {
  const idNumerik = Number(id);
  if (poolMysql) {
    const [hasil] = await poolMysql.query(
      'UPDATE perangkat_ap SET nama_perangkat = ?, alamat_ip = ?, port_pantau = ?, tipe_perangkat = ?, lokasi_pasang = ? WHERE id = ?',
      [data.nama_perangkat, data.alamat_ip, data.port_pantau, data.tipe_perangkat, data.lokasi_pasang, idNumerik]
    );
    if (hasil.affectedRows === 0) return null;
    return ambilPerangkatBerdasarkanId(idNumerik);
  }

  const indeks = stateMemori.perangkat.findIndex((item) => item.id === idNumerik);
  if (indeks === -1) return null;

  stateMemori.perangkat[indeks] = {
    ...stateMemori.perangkat[indeks],
    nama_perangkat: data.nama_perangkat,
    alamat_ip: data.alamat_ip,
    port_pantau: data.port_pantau,
    tipe_perangkat: data.tipe_perangkat,
    lokasi_pasang: data.lokasi_pasang
  };
  return { ...stateMemori.perangkat[indeks] };
}

async function hapusPerangkat(id) {
  const idNumerik = Number(id);
  if (poolMysql) {
    const [hasil] = await poolMysql.query('DELETE FROM perangkat_ap WHERE id = ?', [idNumerik]);
    return hasil.affectedRows > 0;
  }

  const panjangAwal = stateMemori.perangkat.length;
  stateMemori.perangkat = stateMemori.perangkat.filter((item) => item.id !== idNumerik);
  stateMemori.riwayat = stateMemori.riwayat.filter((item) => item.perangkat_id !== idNumerik);
  return stateMemori.perangkat.length < panjangAwal;
}

async function simpanHasilPing(perangkatId, hasilPing) {
  const idNumerik = Number(perangkatId);
  const waktuSekarang = new Date().toISOString();

  if (poolMysql) {
    await poolMysql.query(
      'UPDATE perangkat_ap SET status_koneksi = ?, latency_terakhir_ms = ?, waktu_cek_terakhir = NOW() WHERE id = ?',
      [hasilPing.status_koneksi, hasilPing.latency_ms, idNumerik]
    );
    await poolMysql.query(
      'INSERT INTO riwayat_ping (perangkat_id, status_hasil, latency_ms, metode_cek) VALUES (?, ?, ?, ?)',
      [idNumerik, hasilPing.status_koneksi, hasilPing.latency_ms, hasilPing.metode_cek]
    );
    return ambilPerangkatBerdasarkanId(idNumerik);
  }

  const indeks = stateMemori.perangkat.findIndex((item) => item.id === idNumerik);
  if (indeks === -1) return null;

  stateMemori.perangkat[indeks] = {
    ...stateMemori.perangkat[indeks],
    status_koneksi: hasilPing.status_koneksi,
    latency_terakhir_ms: hasilPing.latency_ms,
    waktu_cek_terakhir: waktuSekarang
  };

  stateMemori.riwayat.unshift({
    id: stateMemori.idRiwayatBerikutnya++,
    perangkat_id: idNumerik,
    status_hasil: hasilPing.status_koneksi,
    latency_ms: hasilPing.latency_ms,
    metode_cek: hasilPing.metode_cek,
    dicatat_pada: waktuSekarang
  });

  if (stateMemori.riwayat.length > 100) {
    stateMemori.riwayat.length = 100;
  }

  return { ...stateMemori.perangkat[indeks] };
}

async function ambilRiwayatPing(perangkatId = null, batas = 20) {
  const limitAman = Math.min(Math.max(Number(batas) || 20, 1), 50);
  if (poolMysql) {
    if (perangkatId) {
      const [baris] = await poolMysql.query(
        'SELECT r.id, r.perangkat_id, p.nama_perangkat, p.alamat_ip, r.status_hasil, r.latency_ms, r.metode_cek, r.dicatat_pada FROM riwayat_ping r JOIN perangkat_ap p ON p.id = r.perangkat_id WHERE r.perangkat_id = ? ORDER BY r.id DESC LIMIT ?',
        [Number(perangkatId), limitAman]
      );
      return baris;
    }
    const [baris] = await poolMysql.query(
      'SELECT r.id, r.perangkat_id, p.nama_perangkat, p.alamat_ip, r.status_hasil, r.latency_ms, r.metode_cek, r.dicatat_pada FROM riwayat_ping r JOIN perangkat_ap p ON p.id = r.perangkat_id ORDER BY r.id DESC LIMIT ?',
      [limitAman]
    );
    return baris;
  }

  const petaPerangkat = new Map(stateMemori.perangkat.map((p) => [p.id, p]));
  const daftar = perangkatId
    ? stateMemori.riwayat.filter((r) => r.perangkat_id === Number(perangkatId))
    : stateMemori.riwayat;

  return daftar.slice(0, limitAman).map((r) => {
    const induk = petaPerangkat.get(r.perangkat_id);
    return {
      ...r,
      nama_perangkat: induk ? induk.nama_perangkat : 'Perangkat Dihapus',
      alamat_ip: induk ? induk.alamat_ip : '-'
    };
  });
}

module.exports = {
  inisialisasiDatabase,
  ambilModePenyimpanan,
  ambilSemuaPerangkat,
  ambilPerangkatBerdasarkanId,
  cekDuplikatIp,
  tambahPerangkat,
  perbaruiPerangkat,
  hapusPerangkat,
  simpanHasilPing,
  ambilRiwayatPing
};
