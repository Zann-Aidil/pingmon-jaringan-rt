# Pingmon Jaringan RT

Aplikasi web dan REST API untuk memantau status koneksi perangkat akses poin RT/RW Net menggunakan soket TCP dan fallback ping ICMP. Sistem ini mencatat inventaris alamat IP statis perangkat, menyimpan riwayat latency dalam milidetik, serta menerjemahkan oktet ketiga alamat IPv4 menjadi kode blok jalur distribusi warga secara otomatis. Jika server MySQL belum aktif, aplikasi tetap berjalan menggunakan penyimpanan memori lokal agar pengujian tetap bisa dilakukan tanpa hambatan.

## Teknologi yang Digunakan

- Backend: Node.js, Express, `mysql2/promise`, modul bawaan `node:net` dan `node:child_process`
- Penyimpanan: MySQL 8.0 (otomatis beralih ke penyimpanan memori lokal saat MySQL tidak terjangkau)
- Antarmuka: HTML5 semantik, CSS3 variabel tema terang/gelap, Vanilla JavaScript
- Pengujian dan Kontainer: `node:test`, Docker, Docker Compose, koleksi Postman v2.1

## Daftar Endpoint Utama

| Metode | Endpoint | Fungsi |
| --- | --- | --- |
| `GET` | `/api/kesehatan` | Memeriksa status server dan mode penyimpanan aktif (`mysql` atau `memori`) |
| `GET` | `/api/perangkat` | Mengambil daftar perangkat beserta terjemahan blok jalur distribusi |
| `GET` | `/api/blok-jalur/pratinjau?ip=...` | Menerjemahkan alamat IPv4 menjadi kode blok jalur dan peran host |
| `POST` | `/api/perangkat` | Menambahkan perangkat IP statis baru dengan validasi duplikasi IP |
| `PUT` | `/api/perangkat/:id` | Memperbarui nama, IP, port pantau, tipe, atau lokasi perangkat |
| `DELETE` | `/api/perangkat/:id` | Menghapus perangkat beserta catatan riwayat ping terkait |
| `POST` | `/api/perangkat/:id/ping` | Mengukur latency satu perangkat lewat TCP port pantau atau ICMP |
| `POST` | `/api/perangkat/ping-semua` | Menjalankan pengecekan koneksi serentak untuk seluruh perangkat |
| `GET` | `/api/riwayat-ping` | Mengambil log riwayat hasil uji ping terbaru |

## Cara Menjalankan secara Lokal

Menjalankan langsung dengan Node.js (otomatis memakai memori lokal bila MySQL belum dinyalakan):

```bash
npm install
npm test
npm start
```

Buka `http://localhost:3020` pada peramban. Jika ingin menghubungkan ke MySQL lokal, impor berkas `sql/skema_pingmon.sql` terlebih dahulu lalu atur variabel `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, dan `DB_NAME`.

Menjalankan paket lengkap beserta database MySQL menggunakan Docker Compose:

```bash
docker compose up -d --build
```

Koleksi pengujian endpoint API siap pakai tersedia di `postman/pingmon_rt.postman_collection.json`.

## Lisensi

Proyek ini dilisensikan di bawah Lisensi MIT. Lihat berkas `LICENSE` untuk rincian hak cipta Fauzan Aidil Luthfi (2026).
