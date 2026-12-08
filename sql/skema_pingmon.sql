CREATE DATABASE IF NOT EXISTS db_pingmon_rt
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE db_pingmon_rt;

CREATE TABLE IF NOT EXISTS perangkat_ap (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama_perangkat VARCHAR(100) NOT NULL,
  alamat_ip VARCHAR(15) NOT NULL UNIQUE,
  port_pantau INT NOT NULL DEFAULT 80,
  tipe_perangkat ENUM('router_utama', 'akses_poin', 'repeater_warga', 'switch_distribusi') NOT NULL DEFAULT 'akses_poin',
  lokasi_pasang VARCHAR(120) NOT NULL,
  status_koneksi ENUM('online', 'gangguan', 'timeout', 'belum_dicek') NOT NULL DEFAULT 'belum_dicek',
  latency_terakhir_ms INT NULL,
  waktu_cek_terakhir DATETIME NULL,
  dibuat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS riwayat_ping (
  id INT AUTO_INCREMENT PRIMARY KEY,
  perangkat_id INT NOT NULL,
  status_hasil ENUM('online', 'gangguan', 'timeout') NOT NULL,
  latency_ms INT NULL,
  metode_cek VARCHAR(16) NOT NULL DEFAULT 'tcp',
  dicatat_pada TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_riwayat_perangkat
    FOREIGN KEY (perangkat_id) REFERENCES perangkat_ap(id)
    ON DELETE CASCADE
);

INSERT INTO perangkat_ap (nama_perangkat, alamat_ip, port_pantau, tipe_perangkat, lokasi_pasang, status_koneksi, latency_terakhir_ms, waktu_cek_terakhir)
VALUES
  ('MikroTik-RB750Gr3-Utama', '192.168.10.1', 8291, 'router_utama', 'Rumah Operator Blok Induk No. 2', 'online', 3, NOW()),
  ('LiteBeam-Pos-Ronda-Timur', '192.168.11.10', 80, 'akses_poin', 'Tiang Besi Pos Ronda Gang Melati', 'online', 11, NOW()),
  ('TP-Link-EAP110-Warung', '192.168.12.14', 80, 'akses_poin', 'Teras Warung Kelontong Gang Kenanga', 'gangguan', 138, NOW()),
  ('Switch-HTB-Mushola', '192.168.13.5', 80, 'switch_distribusi', 'Box Panel Mushola Al-Ikhlas', 'online', 7, NOW()),
  ('Totolink-N200RE-Warga08', '192.168.14.22', 80, 'repeater_warga', 'Rumah Ketua RT 04 Gang Cempaka', 'timeout', NULL, NOW());

CREATE OR REPLACE VIEW v_perangkat_blok_jalur AS
SELECT
  id,
  nama_perangkat,
  alamat_ip,
  port_pantau,
  tipe_perangkat,
  lokasi_pasang,
  status_koneksi,
  latency_terakhir_ms,
  waktu_cek_terakhir,
  CAST(SUBSTRING_INDEX(SUBSTRING_INDEX(alamat_ip, '.', 3), '.', -1) AS UNSIGNED) AS oktet_segmen,
  CASE
    WHEN alamat_ip LIKE '192.168.10.%' THEN 'BLOK-INDUK'
    WHEN alamat_ip LIKE '192.168.11.%' THEN 'GANG-MELATI'
    WHEN alamat_ip LIKE '192.168.12.%' THEN 'GANG-KENANGA'
    WHEN alamat_ip LIKE '192.168.13.%' THEN 'FASUM-MUSHOLA'
    WHEN alamat_ip LIKE '192.168.14.%' THEN 'GANG-CEMPAKA'
    WHEN alamat_ip LIKE '127.%' THEN 'LOKAL-UJI'
    ELSE CONCAT('SEGMEN-', SUBSTRING_INDEX(SUBSTRING_INDEX(alamat_ip, '.', 3), '.', -1))
  END AS kode_blok,
  CASE
    WHEN alamat_ip LIKE '192.168.10.%' THEN 'Jalur Backbone Rumah Operator'
    WHEN alamat_ip LIKE '192.168.11.%' THEN 'Jalur Distribusi Timur Gang Melati'
    WHEN alamat_ip LIKE '192.168.12.%' THEN 'Jalur Distribusi Tengah Gang Kenanga'
    WHEN alamat_ip LIKE '192.168.13.%' THEN 'Jalur Fasilitas Umum dan Mushola'
    WHEN alamat_ip LIKE '192.168.14.%' THEN 'Jalur Rumah Warga Gang Cempaka'
    WHEN alamat_ip LIKE '127.%' THEN 'Antarmuka Loopback Pengujian Lokal'
    ELSE 'Segmen Tambahan Jaringan'
  END AS nama_jalur
FROM perangkat_ap;
