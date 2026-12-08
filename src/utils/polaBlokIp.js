'use strict';

const PETA_SEGMEN_RT = Object.freeze({
  10: {
    kode_blok: 'BLOK-INDUK',
    nama_jalur: 'Jalur Backbone Rumah Operator'
  },
  11: {
    kode_blok: 'GANG-MELATI',
    nama_jalur: 'Jalur Distribusi Timur Gang Melati'
  },
  12: {
    kode_blok: 'GANG-KENANGA',
    nama_jalur: 'Jalur Distribusi Tengah Gang Kenanga'
  },
  13: {
    kode_blok: 'FASUM-MUSHOLA',
    nama_jalur: 'Jalur Fasilitas Umum dan Mushola'
  },
  14: {
    kode_blok: 'GANG-CEMPAKA',
    nama_jalur: 'Jalur Rumah Warga Gang Cempaka'
  }
});

function pecahOktetIpv4(alamatIp) {
  if (typeof alamatIp !== 'string') return null;
  const bagian = alamatIp.trim().split('.');
  if (bagian.length !== 4) return null;

  const angka = [];
  for (const segmen of bagian) {
    if (!/^\d{1,3}$/.test(segmen)) return null;
    if (segmen.length > 1 && segmen.startsWith('0')) return null;
    const nilai = Number(segmen);
    if (nilai < 0 || nilai > 255) return null;
    angka.push(nilai);
  }
  return angka;
}

function tentukanPeranHost(oktetKeempat) {
  if (oktetKeempat === 0 || oktetKeempat === 255) {
    return 'Alamat Jaringan atau Broadcast';
  }
  if (oktetKeempat === 1) {
    return 'Gateway Segmen';
  }
  if (oktetKeempat >= 2 && oktetKeempat <= 19) {
    return 'Akses Poin Tiang dan Switch';
  }
  if (oktetKeempat >= 20 && oktetKeempat <= 249) {
    return 'Repeater dan CPE Rumah Warga';
  }
  return 'Cadangan Manajemen Teknisi';
}

function adalahIpPrivatRfc1918(oktet) {
  if (oktet[0] === 10) return true;
  if (oktet[0] === 172 && oktet[1] >= 16 && oktet[1] <= 31) return true;
  if (oktet[0] === 192 && oktet[1] === 168) return true;
  return false;
}

function terjemahkanBlokJalurIp(alamatIp) {
  const oktet = pecahOktetIpv4(alamatIp);
  if (!oktet) {
    return {
      valid: false,
      kode_blok: 'IP-TIDAK-VALID',
      nama_jalur: 'Format alamat IP tidak dikenali',
      oktet_segmen: null,
      nomor_host: null,
      peran_host: 'Tidak Diketahui'
    };
  }

  const [o1, o2, o3, o4] = oktet;
  const peranHost = tentukanPeranHost(o4);

  if (o1 === 127) {
    return {
      valid: true,
      kode_blok: 'LOKAL-UJI',
      nama_jalur: 'Antarmuka Loopback Pengujian Lokal',
      oktet_segmen: o3,
      nomor_host: o4,
      peran_host: 'Host Pengujian Lokal'
    };
  }

  if (o1 === 192 && o2 === 168 && PETA_SEGMEN_RT[o3]) {
    return {
      valid: true,
      kode_blok: PETA_SEGMEN_RT[o3].kode_blok,
      nama_jalur: PETA_SEGMEN_RT[o3].nama_jalur,
      oktet_segmen: o3,
      nomor_host: o4,
      peran_host: peranHost
    };
  }

  if (adalahIpPrivatRfc1918(oktet)) {
    return {
      valid: true,
      kode_blok: `SEGMEN-${o3}`,
      nama_jalur: `Segmen Cadangan Internal Sub-Jaringan ${o3}`,
      oktet_segmen: o3,
      nomor_host: o4,
      peran_host: peranHost
    };
  }

  return {
    valid: true,
    kode_blok: 'PUBLIK-UPLINK',
    nama_jalur: 'Jalur Uplink ISP Eksternal',
    oktet_segmen: o3,
    nomor_host: o4,
    peran_host: 'Target Uplink Publik'
  };
}

function terjemahkanLabelStatus(statusKoneksi, latencyMs) {
  if (statusKoneksi === 'online') {
    const teksLatency = Number.isFinite(latencyMs) ? ` (${latencyMs} ms)` : '';
    return `Aktif Normal${teksLatency}`;
  }
  if (statusKoneksi === 'gangguan') {
    const teksLatency = Number.isFinite(latencyMs) ? ` (${latencyMs} ms)` : '';
    return `Latency Tinggi${teksLatency}`;
  }
  if (statusKoneksi === 'timeout') {
    return 'Tidak Merespons';
  }
  return 'Belum Diuji';
}

function formatBarisPerangkat(barisDb) {
  const infoBlok = terjemahkanBlokJalurIp(barisDb.alamat_ip);
  return {
    ...barisDb,
    kode_blok: infoBlok.kode_blok,
    nama_jalur: infoBlok.nama_jalur,
    peran_host: infoBlok.peran_host,
    label_status: terjemahkanLabelStatus(barisDb.status_koneksi, barisDb.latency_terakhir_ms)
  };
}

module.exports = {
  PETA_SEGMEN_RT,
  pecahOktetIpv4,
  tentukanPeranHost,
  terjemahkanBlokJalurIp,
  terjemahkanLabelStatus,
  formatBarisPerangkat
};
