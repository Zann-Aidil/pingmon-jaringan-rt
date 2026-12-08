'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  pecahOktetIpv4,
  tentukanPeranHost,
  terjemahkanBlokJalurIp,
  terjemahkanLabelStatus,
  formatBarisPerangkat
} = require('../src/utils/polaBlokIp');
const { tentukanStatusDariLatency, validasiAlamatIpv4 } = require('../src/services/pingService');

test('pecahOktetIpv4 menerima IPv4 valid dan menolak oktet di luar batas atau nol di depan', () => {
  assert.deepEqual(pecahOktetIpv4('192.168.11.10'), [192, 168, 11, 10]);
  assert.equal(pecahOktetIpv4('192.168.011.10'), null);
  assert.equal(pecahOktetIpv4('192.168.256.1'), null);
  assert.equal(pecahOktetIpv4('192.168.11'), null);
  assert.equal(validasiAlamatIpv4('10.0.0.1'), true);
  assert.equal(validasiAlamatIpv4('abc.def.ghi.jkl'), false);
});

test('terjemahkanBlokJalurIp memetakan oktet ketiga 10 sampai 14 ke blok jalur warga RT', () => {
  const induk = terjemahkanBlokJalurIp('192.168.10.1');
  assert.equal(induk.kode_blok, 'BLOK-INDUK');
  assert.equal(induk.peran_host, 'Gateway Segmen');

  const melati = terjemahkanBlokJalurIp('192.168.11.12');
  assert.equal(melati.kode_blok, 'GANG-MELATI');
  assert.equal(melati.nama_jalur, 'Jalur Distribusi Timur Gang Melati');
  assert.equal(melati.peran_host, 'Akses Poin Tiang dan Switch');

  const cempaka = terjemahkanBlokJalurIp('192.168.14.45');
  assert.equal(cempaka.kode_blok, 'GANG-CEMPAKA');
  assert.equal(cempaka.peran_host, 'Repeater dan CPE Rumah Warga');
});

test('terjemahkanBlokJalurIp mengenali loopback lokal dan segmen cadangan privat', () => {
  const lokal = terjemahkanBlokJalurIp('127.0.0.1');
  assert.equal(lokal.kode_blok, 'LOKAL-UJI');
  assert.equal(lokal.valid, true);

  const cadangan = terjemahkanBlokJalurIp('192.168.25.10');
  assert.equal(cadangan.kode_blok, 'SEGMEN-25');
});

test('terjemahkanBlokJalurIp mengelompokkan alamat publik sebagai jalur uplink eksternal', () => {
  const uplink = terjemahkanBlokJalurIp('103.18.44.2');
  assert.equal(uplink.kode_blok, 'PUBLIK-UPLINK');
  assert.equal(uplink.peran_host, 'Target Uplink Publik');
});

test('tentukanPeranHost membedakan gateway, infrastruktur tiang, warga, dan cadangan teknisi', () => {
  assert.equal(tentukanPeranHost(1), 'Gateway Segmen');
  assert.equal(tentukanPeranHost(15), 'Akses Poin Tiang dan Switch');
  assert.equal(tentukanPeranHost(120), 'Repeater dan CPE Rumah Warga');
  assert.equal(tentukanPeranHost(252), 'Cadangan Manajemen Teknisi');
  assert.equal(tentukanPeranHost(255), 'Alamat Jaringan atau Broadcast');
});

test('tentukanStatusDariLatency memisahkan batas normal 80 ms, gangguan, dan timeout', () => {
  assert.equal(tentukanStatusDariLatency(12), 'online');
  assert.equal(tentukanStatusDariLatency(80), 'online');
  assert.equal(tentukanStatusDariLatency(81), 'gangguan');
  assert.equal(tentukanStatusDariLatency(null), 'timeout');
  assert.equal(terjemahkanLabelStatus('gangguan', 138), 'Latency Tinggi (138 ms)');
});

test('formatBarisPerangkat menyisipkan kode blok dan label status pada baris database', () => {
  const barisMentah = {
    id: 9,
    nama_perangkat: 'AP-Warung-Kenanga',
    alamat_ip: '192.168.12.8',
    port_pantau: 80,
    tipe_perangkat: 'akses_poin',
    lokasi_pasang: 'Tiang Lampu Gang Kenanga',
    status_koneksi: 'online',
    latency_terakhir_ms: 14
  };

  const hasil = formatBarisPerangkat(barisMentah);
  assert.equal(hasil.kode_blok, 'GANG-KENANGA');
  assert.equal(hasil.nama_jalur, 'Jalur Distribusi Tengah Gang Kenanga');
  assert.equal(hasil.label_status, 'Aktif Normal (14 ms)');
});
