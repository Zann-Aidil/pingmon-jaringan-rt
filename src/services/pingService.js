'use strict';

const net = require('node:net');
const { execFile } = require('node:child_process');
const { performance } = require('node:perf_hooks');

const BATAS_LATENCY_NORMAL_MS = 80;

function validasiAlamatIpv4(alamatIp) {
  if (typeof alamatIp !== 'string') return false;
  const bagian = alamatIp.trim().split('.');
  if (bagian.length !== 4) return false;
  return bagian.every((oktet) => {
    if (!/^\d{1,3}$/.test(oktet)) return false;
    if (oktet.length > 1 && oktet.startsWith('0')) return false;
    const nilai = Number(oktet);
    return nilai >= 0 && nilai <= 255;
  });
}

function cekSoketTcp(alamatIp, port, batasWaktuMs = 1400) {
  return new Promise((resolve) => {
    const soket = new net.Socket();
    const mulai = performance.now();
    let selesai = false;

    const akhiri = (berhasil) => {
      if (selesai) return;
      selesai = true;
      soket.destroy();
      if (!berhasil) {
        resolve(null);
        return;
      }
      const durasi = Math.max(1, Math.round(performance.now() - mulai));
      resolve(durasi);
    };

    soket.setTimeout(batasWaktuMs);
    soket.once('connect', () => akhiri(true));
    soket.once('timeout', () => akhiri(false));
    soket.once('error', () => akhiri(false));
    soket.connect(Number(port), alamatIp);
  });
}

function cekPingIcmp(alamatIp, batasWaktuMs = 1200) {
  return new Promise((resolve) => {
    // Validasi ketat IPv4 mencegah injeksi argumen sebelum memanggil biner ping sistem operasi.
    if (!validasiAlamatIpv4(alamatIp)) {
      resolve(null);
      return;
    }

    const adalahWindows = process.platform === 'win32';
    const argumen = adalahWindows
      ? ['-n', '1', '-w', String(batasWaktuMs), alamatIp]
      : ['-c', '1', '-W', String(Math.max(1, Math.ceil(batasWaktuMs / 1000))), alamatIp];

    const mulai = performance.now();
    execFile('ping', argumen, { timeout: batasWaktuMs + 600 }, (galat, stdout) => {
      if (galat) {
        resolve(null);
        return;
      }
      const cocokWaktu = String(stdout).match(/time[=<]\s*(\d+(?:\.\d+)?)\s*ms/i);
      if (cocokWaktu) {
        resolve(Math.max(1, Math.round(Number(cocokWaktu[1]))));
        return;
      }
      resolve(Math.max(1, Math.round(performance.now() - mulai)));
    });
  });
}

function tentukanStatusDariLatency(latencyMs) {
  if (latencyMs === null || latencyMs === undefined) return 'timeout';
  return latencyMs <= BATAS_LATENCY_NORMAL_MS ? 'online' : 'gangguan';
}

async function ujiKoneksiPerangkat(alamatIp, portPantau = 80) {
  if (!validasiAlamatIpv4(alamatIp)) {
    throw new Error('Format alamat IPv4 tidak valid');
  }

  const latencyTcp = await cekSoketTcp(alamatIp, portPantau);
  if (latencyTcp !== null) {
    return {
      status_koneksi: tentukanStatusDariLatency(latencyTcp),
      latency_ms: latencyTcp,
      metode_cek: 'tcp'
    };
  }

  const latencyIcmp = await cekPingIcmp(alamatIp);
  if (latencyIcmp !== null) {
    return {
      status_koneksi: tentukanStatusDariLatency(latencyIcmp),
      latency_ms: latencyIcmp,
      metode_cek: 'icmp'
    };
  }

  return {
    status_koneksi: 'timeout',
    latency_ms: null,
    metode_cek: 'icmp'
  };
}

module.exports = {
  BATAS_LATENCY_NORMAL_MS,
  validasiAlamatIpv4,
  tentukanStatusDariLatency,
  ujiKoneksiPerangkat
};
