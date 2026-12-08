'use strict';

const stateAplikasi = {
  daftarPerangkat: [],
  filterRiwayatPerangkatId: null,
  sedangPingMassal: false
};

const LABEL_TIPE = {
  router_utama: 'Router Utama',
  akses_poin: 'Akses Poin Tiang',
  switch_distribusi: 'Switch / HTB',
  repeater_warga: 'Repeater Warga'
};

const PETA_BLOK_LOKAL = {
  10: ['BLOK-INDUK', 'Jalur Backbone Rumah Operator'],
  11: ['GANG-MELATI', 'Jalur Distribusi Timur Gang Melati'],
  12: ['GANG-KENANGA', 'Jalur Distribusi Tengah Gang Kenanga'],
  13: ['FASUM-MUSHOLA', 'Jalur Fasilitas Umum dan Mushola'],
  14: ['GANG-CEMPAKA', 'Jalur Rumah Warga Gang Cempaka']
};

const el = {
  indikatorPenyimpanan: document.getElementById('indikator-penyimpanan'),
  tombolTema: document.getElementById('tombol-tema'),
  ringkasanJumlah: document.getElementById('ringkasan-jumlah'),
  tombolMuatUlang: document.getElementById('tombol-muat-ulang'),
  tombolPingSemua: document.getElementById('tombol-ping-semua'),
  cariPerangkat: document.getElementById('cari-perangkat'),
  saringBlok: document.getElementById('saring-blok'),
  saringStatus: document.getElementById('saring-status'),
  pesanUmpanBalik: document.getElementById('pesan-umpan-balik'),
  statusTabelMemuat: document.getElementById('status-tabel-memuat'),
  statusTabelGalat: document.getElementById('status-tabel-galat'),
  teksGalatTabel: document.getElementById('teks-galat-tabel'),
  tombolCobaLagi: document.getElementById('tombol-coba-lagi'),
  statusTabelKosong: document.getElementById('status-tabel-kosong'),
  teksKosongTabel: document.getElementById('teks-kosong-tabel'),
  tombolResetSaring: document.getElementById('tombol-reset-saring'),
  wadahTabel: document.getElementById('wadah-tabel-perangkat'),
  isiTabel: document.getElementById('isi-tabel-perangkat'),
  judulFormulir: document.getElementById('judul-formulir'),
  formulir: document.getElementById('formulir-perangkat'),
  idEdit: document.getElementById('id-edit-perangkat'),
  inputNama: document.getElementById('input-nama'),
  inputIp: document.getElementById('input-ip'),
  inputPort: document.getElementById('input-port'),
  inputTipe: document.getElementById('input-tipe'),
  inputLokasi: document.getElementById('input-lokasi'),
  pratinjauBlok: document.getElementById('pratinjau-blok'),
  galatFormulir: document.getElementById('galat-formulir'),
  tombolSimpan: document.getElementById('tombol-simpan'),
  tombolBatalEdit: document.getElementById('tombol-batal-edit'),
  keteranganFilterRiwayat: document.getElementById('keterangan-filter-riwayat'),
  tombolSemuaRiwayat: document.getElementById('tombol-semua-riwayat'),
  statusRiwayatMemuat: document.getElementById('status-riwayat-memuat'),
  statusRiwayatGalat: document.getElementById('status-riwayat-galat'),
  statusRiwayatKosong: document.getElementById('status-riwayat-kosong'),
  daftarRiwayat: document.getElementById('daftar-riwayat-ping')
};

function terapkanTema(tema) {
  const temaValid = tema === 'gelap' ? 'gelap' : 'terang';
  document.documentElement.setAttribute('data-tema', temaValid);
  const adalahGelap = temaValid === 'gelap';
  el.tombolTema.setAttribute('aria-pressed', String(adalahGelap));
  el.tombolTema.textContent = adalahGelap ? 'Gunakan Mode Terang' : 'Gunakan Mode Gelap';
  try {
    localStorage.setItem('pingmon_tema', temaValid);
  } catch {
    // Abaikan jika browser membatasi akses localStorage.
  }
}

function inisialisasiTema() {
  let tersimpan = null;
  try {
    tersimpan = localStorage.getItem('pingmon_tema');
  } catch {
    tersimpan = null;
  }
  if (tersimpan === 'gelap' || tersimpan === 'terang') {
    terapkanTema(tersimpan);
    return;
  }
  const sukaGelap = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  terapkanTema(sukaGelap ? 'gelap' : 'terang');
}

function tampilkanUmpanBalik(pesan) {
  el.pesanUmpanBalik.textContent = pesan;
  el.pesanUmpanBalik.classList.remove('tersembunyi');
}

function sembunyikanUmpanBalik() {
  el.pesanUmpanBalik.classList.add('tersembunyi');
}

function kelasLencanaStatus(status) {
  if (status === 'online') return 'lencana-status status-online';
  if (status === 'gangguan') return 'lencana-status status-gangguan';
  if (status === 'timeout') return 'lencana-status status-timeout';
  return 'lencana-status status-belum';
}

function formatWaktuLokal(isoString) {
  if (!isoString) return 'Belum pernah dicek';
  const tgl = new Date(isoString);
  if (Number.isNaN(tgl.getTime())) return String(isoString);
  return tgl.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

function hitungPratinjauBlok(teksIp) {
  const bagian = String(teksIp || '').trim().split('.');
  if (bagian.length !== 4) return null;
  const angka = [];
  for (const segmen of bagian) {
    if (!/^\d{1,3}$/.test(segmen)) return null;
    if (segmen.length > 1 && segmen.startsWith('0')) return null;
    const nilai = Number(segmen);
    if (nilai < 0 || nilai > 255) return null;
    angka.push(nilai);
  }
  if (angka[0] === 127) {
    return { kode: 'LOKAL-UJI', jalur: 'Antarmuka Loopback Pengujian Lokal' };
  }
  if (angka[0] === 192 && angka[1] === 168 && PETA_BLOK_LOKAL[angka[2]]) {
    return {
      kode: PETA_BLOK_LOKAL[angka[2]][0],
      jalur: PETA_BLOK_LOKAL[angka[2]][1]
    };
  }
  return {
    kode: `SEGMEN-${angka[2]}`,
    jalur: `Segmen Tambahan Sub-Jaringan ${angka[2]}`
  };
}

function perbaruiRingkasanAtas(daftar) {
  const total = daftar.length;
  const aktif = daftar.filter((p) => p.status_koneksi === 'online').length;
  const bermasalah = daftar.filter(
    (p) => p.status_koneksi === 'gangguan' || p.status_koneksi === 'timeout'
  ).length;
  el.ringkasanJumlah.textContent = `${total} perangkat terdaftar: ${aktif} aktif normal, ${bermasalah} perlu pemeriksaan.`;
}

function saringDaftarLokal() {
  const kataKunci = el.cariPerangkat.value.trim().toLowerCase();
  const blok = el.saringBlok.value;
  const status = el.saringStatus.value;

  return stateAplikasi.daftarPerangkat.filter((item) => {
    if (blok && item.kode_blok !== blok) return false;
    if (status && item.status_koneksi !== status) return false;
    if (!kataKunci) return true;
    return (
      item.nama_perangkat.toLowerCase().includes(kataKunci) ||
      item.alamat_ip.toLowerCase().includes(kataKunci) ||
      item.lokasi_pasang.toLowerCase().includes(kataKunci)
    );
  });
}

function renderTabelPerangkat() {
  el.statusTabelMemuat.classList.add('tersembunyi');
  el.statusTabelGalat.classList.add('tersembunyi');

  perbaruiRingkasanAtas(stateAplikasi.daftarPerangkat);
  const tersaring = saringDaftarLokal();

  if (tersaring.length === 0) {
    el.wadahTabel.classList.add('tersembunyi');
    el.statusTabelKosong.classList.remove('tersembunyi');
    if (stateAplikasi.daftarPerangkat.length === 0) {
      el.teksKosongTabel.textContent =
        'Belum ada perangkat terdaftar. Tambahkan akses poin pertama melalui formulir di bawah.';
      el.tombolResetSaring.classList.add('tersembunyi');
    } else {
      el.teksKosongTabel.textContent =
        'Tidak ada perangkat yang cocok dengan kata kunci atau filter blok saat ini.';
      el.tombolResetSaring.classList.remove('tersembunyi');
    }
    return;
  }

  el.statusTabelKosong.classList.add('tersembunyi');
  el.wadahTabel.classList.remove('tersembunyi');
  el.isiTabel.textContent = '';

  for (const item of tersaring) {
    const tr = document.createElement('tr');

    const tdNama = document.createElement('td');
    const spanNama = document.createElement('span');
    spanNama.className = 'nama-tabel';
    spanNama.textContent = item.nama_perangkat;
    const spanMeta = document.createElement('span');
    spanMeta.className = 'meta-tabel';
    spanMeta.textContent = `${LABEL_TIPE[item.tipe_perangkat] || item.tipe_perangkat} | ${item.lokasi_pasang}`;
    tdNama.append(spanNama, spanMeta);

    const tdIp = document.createElement('td');
    const spanIp = document.createElement('span');
    spanIp.className = 'teks-ip';
    spanIp.textContent = `${item.alamat_ip}:${item.port_pantau}`;
    const spanPeran = document.createElement('span');
    spanPeran.className = 'meta-tabel';
    spanPeran.textContent = item.peran_host || '';
    tdIp.append(spanIp, spanPeran);

    const tdBlok = document.createElement('td');
    const spanKode = document.createElement('span');
    spanKode.className = 'lencana-blok';
    spanKode.textContent = item.kode_blok;
    const spanJalur = document.createElement('span');
    spanJalur.className = 'meta-tabel';
    spanJalur.textContent = item.nama_jalur;
    tdBlok.append(spanKode, spanJalur);

    const tdStatus = document.createElement('td');
    const spanStatus = document.createElement('span');
    spanStatus.className = kelasLencanaStatus(item.status_koneksi);
    spanStatus.textContent = item.label_status;
    const spanWaktu = document.createElement('span');
    spanWaktu.className = 'meta-tabel';
    spanWaktu.textContent = `Cek: ${formatWaktuLokal(item.waktu_cek_terakhir)}`;
    tdStatus.append(spanStatus, spanWaktu);

    const tdAksi = document.createElement('td');
    const divAksi = document.createElement('div');
    divAksi.className = 'aksi-baris';

    const btnPing = document.createElement('button');
    btnPing.type = 'button';
    btnPing.className = 'tombol-utama';
    btnPing.textContent = 'Ping';
    btnPing.setAttribute('aria-label', `Uji ping ${item.nama_perangkat}`);
    btnPing.addEventListener('click', () => jalankanPingSatu(item.id, btnPing));

    const btnLog = document.createElement('button');
    btnLog.type = 'button';
    btnLog.className = 'tombol-sekunder';
    btnLog.textContent = 'Log';
    btnLog.setAttribute('aria-label', `Lihat log ping ${item.nama_perangkat}`);
    btnLog.addEventListener('click', () => saringRiwayatPerangkat(item));

    const btnUbah = document.createElement('button');
    btnUbah.type = 'button';
    btnUbah.className = 'tombol-sekunder';
    btnUbah.textContent = 'Ubah';
    btnUbah.setAttribute('aria-label', `Ubah data ${item.nama_perangkat}`);
    btnUbah.addEventListener('click', () => mulaiEditPerangkat(item));

    const btnHapus = document.createElement('button');
    btnHapus.type = 'button';
    btnHapus.className = 'tombol-bahaya';
    btnHapus.textContent = 'Hapus';
    btnHapus.setAttribute('aria-label', `Hapus ${item.nama_perangkat}`);
    btnHapus.addEventListener('click', () => hapusPerangkatPilihan(item));

    divAksi.append(btnPing, btnLog, btnUbah, btnHapus);
    tdAksi.appendChild(divAksi);

    tr.append(tdNama, tdIp, tdBlok, tdStatus, tdAksi);
    el.isiTabel.appendChild(tr);
  }
}

async function muatDaftarPerangkat() {
  el.statusTabelMemuat.classList.remove('tersembunyi');
  el.statusTabelGalat.classList.add('tersembunyi');
  el.statusTabelKosong.classList.add('tersembunyi');
  el.wadahTabel.classList.add('tersembunyi');

  try {
    const respons = await fetch('/api/perangkat');
    if (!respons.ok) {
      throw new Error(`Kode HTTP ${respons.status}`);
    }
    const hasil = await respons.json();
    stateAplikasi.daftarPerangkat = Array.isArray(hasil.data) ? hasil.data : [];
    const labelMode = hasil.mode_penyimpanan === 'mysql' ? 'MySQL Aktif' : 'Memori Lokal';
    el.indikatorPenyimpanan.textContent = `Penyimpanan: ${labelMode}`;
    renderTabelPerangkat();
  } catch (err) {
    el.statusTabelMemuat.classList.add('tersembunyi');
    el.teksGalatTabel.textContent =
      `Gagal memuat daftar perangkat (${err.message}). Pastikan proses server Node.js aktif lalu klik Coba Muat Ulang.`;
    el.statusTabelGalat.classList.remove('tersembunyi');
  }
}

async function muatRiwayatPing() {
  el.statusRiwayatMemuat.classList.remove('tersembunyi');
  el.statusRiwayatGalat.classList.add('tersembunyi');
  el.statusRiwayatKosong.classList.add('tersembunyi');
  el.daftarRiwayat.classList.add('tersembunyi');

  const kueri = stateAplikasi.filterRiwayatPerangkatId
    ? `?perangkat_id=${encodeURIComponent(stateAplikasi.filterRiwayatPerangkatId)}&batas=15`
    : '?batas=15';

  try {
    const respons = await fetch(`/api/riwayat-ping${kueri}`);
    if (!respons.ok) throw new Error(`HTTP ${respons.status}`);
    const hasil = await respons.json();
    const daftar = Array.isArray(hasil.data) ? hasil.data : [];

    el.statusRiwayatMemuat.classList.add('tersembunyi');
    if (daftar.length === 0) {
      el.statusRiwayatKosong.classList.remove('tersembunyi');
      return;
    }

    el.daftarRiwayat.textContent = '';
    for (const log of daftar) {
      const li = document.createElement('li');
      li.className = 'item-riwayat';

      const infoKiri = document.createElement('div');
      const judul = document.createElement('strong');
      judul.textContent = `${log.nama_perangkat} (${log.alamat_ip})`;
      const waktu = document.createElement('span');
      waktu.className = 'meta-tabel';
      waktu.textContent = `${formatWaktuLokal(log.dicatat_pada)} | Metode ${String(log.metode_cek).toUpperCase()}`;
      infoKiri.append(judul, waktu);

      const badge = document.createElement('span');
      badge.className = kelasLencanaStatus(log.status_hasil);
      badge.textContent =
        log.latency_ms !== null && log.latency_ms !== undefined
          ? `${log.status_hasil.toUpperCase()} (${log.latency_ms} ms)`
          : 'TIMEOUT';

      li.append(infoKiri, badge);
      el.daftarRiwayat.appendChild(li);
    }
    el.daftarRiwayat.classList.remove('tersembunyi');
  } catch {
    el.statusRiwayatMemuat.classList.add('tersembunyi');
    el.statusRiwayatGalat.classList.remove('tersembunyi');
  }
}

async function jalankanPingSatu(id, tombol) {
  const teksAwal = tombol.textContent;
  tombol.disabled = true;
  tombol.textContent = 'Menguji...';
  sembunyikanUmpanBalik();

  try {
    const respons = await fetch(`/api/perangkat/${id}/ping`, { method: 'POST' });
    const hasil = await respons.json();
    if (!respons.ok) {
      throw new Error(hasil.galat || 'Gagal menjalankan ping');
    }

    stateAplikasi.daftarPerangkat = stateAplikasi.daftarPerangkat.map((p) =>
      p.id === hasil.data.id ? hasil.data : p
    );
    renderTabelPerangkat();
    tampilkanUmpanBalik(`${hasil.pesan} Status: ${hasil.data.label_status}.`);
    await muatRiwayatPing();
  } catch (err) {
    tampilkanUmpanBalik(`Pengujian gagal: ${err.message}`);
  } finally {
    tombol.disabled = false;
    tombol.textContent = teksAwal;
  }
}

async function jalankanPingSemua() {
  if (stateAplikasi.sedangPingMassal) return;
  stateAplikasi.sedangPingMassal = true;
  el.tombolPingSemua.disabled = true;
  el.tombolPingSemua.textContent = 'Menguji Semua Jalur...';
  sembunyikanUmpanBalik();

  try {
    const respons = await fetch('/api/perangkat/ping-semua', { method: 'POST' });
    const hasil = await respons.json();
    if (!respons.ok) {
      throw new Error(hasil.galat || 'Gagal menguji semua perangkat');
    }
    stateAplikasi.daftarPerangkat = Array.isArray(hasil.data) ? hasil.data : [];
    renderTabelPerangkat();
    tampilkanUmpanBalik(hasil.pesan);
    await muatRiwayatPing();
  } catch (err) {
    tampilkanUmpanBalik(`Gagal menjalankan uji massal: ${err.message}`);
  } finally {
    stateAplikasi.sedangPingMassal = false;
    el.tombolPingSemua.disabled = false;
    el.tombolPingSemua.textContent = 'Uji Ping Semua Perangkat';
  }
}

function mulaiEditPerangkat(item) {
  el.idEdit.value = String(item.id);
  el.inputNama.value = item.nama_perangkat;
  el.inputIp.value = item.alamat_ip;
  el.inputPort.value = String(item.port_pantau);
  el.inputTipe.value = item.tipe_perangkat;
  el.inputLokasi.value = item.lokasi_pasang;
  el.judulFormulir.textContent = `Ubah Perangkat: ${item.nama_perangkat}`;
  el.tombolSimpan.textContent = 'Perbarui Perangkat';
  el.tombolBatalEdit.classList.remove('tersembunyi');
  el.galatFormulir.classList.add('tersembunyi');
  perbaruiPratinjauIp();
  el.inputNama.focus();
}

function resetFormulir() {
  el.formulir.reset();
  el.idEdit.value = '';
  el.inputPort.value = '80';
  el.judulFormulir.textContent = 'Tambah Perangkat IP Statis';
  el.tombolSimpan.textContent = 'Simpan Perangkat';
  el.tombolBatalEdit.classList.add('tersembunyi');
  el.galatFormulir.classList.add('tersembunyi');
  el.pratinjauBlok.textContent =
    'Pratinjau jalur: ketik alamat IPv4 untuk melihat pemetaan blok distribusi.';
}

function perbaruiPratinjauIp() {
  const nilai = el.inputIp.value.trim();
  if (!nilai) {
    el.pratinjauBlok.textContent =
      'Pratinjau jalur: ketik alamat IPv4 untuk melihat pemetaan blok distribusi.';
    return;
  }
  const info = hitungPratinjauBlok(nilai);
  if (!info) {
    el.pratinjauBlok.textContent =
      'Format IPv4 belum lengkap atau tidak valid (gunakan empat oktet 0 sampai 255).';
    return;
  }
  el.pratinjauBlok.textContent = `Pemetaan otomatis: [${info.kode}] ${info.jalur}`;
}

async function tanganiSimpanFormulir(event) {
  event.preventDefault();
  el.galatFormulir.classList.add('tersembunyi');

  const muatan = {
    nama_perangkat: el.inputNama.value.trim(),
    alamat_ip: el.inputIp.value.trim(),
    port_pantau: Number(el.inputPort.value),
    tipe_perangkat: el.inputTipe.value,
    lokasi_pasang: el.inputLokasi.value.trim()
  };

  const idSedangEdit = el.idEdit.value;
  const url = idSedangEdit ? `/api/perangkat/${idSedangEdit}` : '/api/perangkat';
  const metode = idSedangEdit ? 'PUT' : 'POST';

  el.tombolSimpan.disabled = true;
  try {
    const respons = await fetch(url, {
      method: metode,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(muatan)
    });
    const hasil = await respons.json();
    if (!respons.ok) {
      el.galatFormulir.textContent = hasil.galat || 'Data perangkat ditolak oleh server.';
      el.galatFormulir.classList.remove('tersembunyi');
      return;
    }

    tampilkanUmpanBalik(hasil.pesan);
    resetFormulir();
    await muatDaftarPerangkat();
  } catch (err) {
    el.galatFormulir.textContent = `Gagal menghubungi server: ${err.message}`;
    el.galatFormulir.classList.remove('tersembunyi');
  } finally {
    el.tombolSimpan.disabled = false;
  }
}

async function hapusPerangkatPilihan(item) {
  const setuju = window.confirm(
    `Hapus perangkat ${item.nama_perangkat} (${item.alamat_ip}) beserta riwayat pingnya?`
  );
  if (!setuju) return;

  try {
    const respons = await fetch(`/api/perangkat/${item.id}`, { method: 'DELETE' });
    const hasil = await respons.json();
    if (!respons.ok) {
      throw new Error(hasil.galat || 'Gagal menghapus perangkat');
    }
    if (el.idEdit.value === String(item.id)) {
      resetFormulir();
    }
    tampilkanUmpanBalik(hasil.pesan);
    await muatDaftarPerangkat();
    await muatRiwayatPing();
  } catch (err) {
    tampilkanUmpanBalik(`Gagal menghapus: ${err.message}`);
  }
}

function saringRiwayatPerangkat(item) {
  stateAplikasi.filterRiwayatPerangkatId = item.id;
  el.keteranganFilterRiwayat.textContent = `Menampilkan log khusus ${item.nama_perangkat} (${item.alamat_ip}).`;
  el.tombolSemuaRiwayat.classList.remove('tersembunyi');
  muatRiwayatPing();
  document.getElementById('bagian-riwayat').scrollIntoView({ behavior: 'smooth' });
}

el.tombolTema.addEventListener('click', () => {
  const sekarang = document.documentElement.getAttribute('data-tema');
  terapkanTema(sekarang === 'gelap' ? 'terang' : 'gelap');
});

el.tombolMuatUlang.addEventListener('click', () => {
  sembunyikanUmpanBalik();
  muatDaftarPerangkat();
  muatRiwayatPing();
});

el.tombolCobaLagi.addEventListener('click', () => {
  muatDaftarPerangkat();
  muatRiwayatPing();
});

el.tombolResetSaring.addEventListener('click', () => {
  el.cariPerangkat.value = '';
  el.saringBlok.value = '';
  el.saringStatus.value = '';
  renderTabelPerangkat();
});

el.tombolPingSemua.addEventListener('click', jalankanPingSemua);
el.cariPerangkat.addEventListener('input', renderTabelPerangkat);
el.saringBlok.addEventListener('change', renderTabelPerangkat);
el.saringStatus.addEventListener('change', renderTabelPerangkat);
el.inputIp.addEventListener('input', perbaruiPratinjauIp);
el.formulir.addEventListener('submit', tanganiSimpanFormulir);
el.tombolBatalEdit.addEventListener('click', resetFormulir);

el.tombolSemuaRiwayat.addEventListener('click', () => {
  stateAplikasi.filterRiwayatPerangkatId = null;
  el.keteranganFilterRiwayat.textContent = 'Menampilkan 15 catatan pengecekan terbaru.';
  el.tombolSemuaRiwayat.classList.add('tersembunyi');
  muatRiwayatPing();
});

inisialisasiTema();
muatDaftarPerangkat();
muatRiwayatPing();
