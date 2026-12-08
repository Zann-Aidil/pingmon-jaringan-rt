# Catatan Desain Antarmuka Pingmon Jaringan RT

Reading this as: halaman operasional pemantauan akses poin RT/RW Net untuk teknisi lapangan, dalam gaya panel instrumen yang ringkas dan kontras tinggi, dial ENERGY 1 / RHYTHM 2 / MOTION 1.

Dial: ENERGY 1 / RHYTHM 2 / MOTION 1

## Alasan Keputusan Visual

1. Palet warna memakai dasar kertas hangat (`#F6F5F0`) dan panel putih (`#FFFFFF`) agar nyaman dibaca saat teknisi memeriksa layar ponsel di bawah cahaya luar ruangan.
2. Tombol pengalih mode gelap (`#121619` dan `#1A2026`) disediakan penuh karena pemeriksaan gangguan sering dilakukan malam hari di ruang operator yang redup.
3. Satu warna aksen biru-hijau petugas (`#0B5D6B` pada mode terang, `#36A8BA` pada mode gelap) dikhususkan pada tombol tindakan utama dan cincin fokus keyboard agar titik aksi langsung terlihat tanpa dekorasi gradien.
4. Tipografi memadukan huruf sistem tanpa kait (`Segoe UI` / `system-ui`) untuk keterbacaan label bahasa Indonesia dan huruf lebar tetap (`Consolas`) khusus kolom alamat IPv4, port, serta kode blok distribusi.
5. Hierarki tata letak menempatkan tabel status perangkat dan filter jalur di urutan teratas supaya perangkat yang putus langsung terdeteksi, diikuti pembagian dua kolom asimetris antara formulir inventaris dan log riwayat ping (RHYTHM 2).
6. Sudut komponen dibatasi pada `4px` dan `6px` dengan garis tepi tegas berasio kontras minimal 3:1 untuk membedakan bidang input, tabel, dan lencana status tanpa bayangan melayang.
7. Setiap indikator status memadukan warna kontras WCAG AA (>= 7.1:1) dengan teks eksplisit (`Aktif Normal`, `Latency Tinggi`, `Tidak Merespons`) sehingga informasi tidak bergantung pada warna semata.
8. Gerakan dibatasi pada perubahan warna `:hover`, `:active`, dan fokus tanpa animasi berulang sesuai MOTION 1 serta menghormati pengaturan `prefers-reduced-motion`.
