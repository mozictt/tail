# Spesifikasi Penyesuaian API — Dashboard Dokter & Perawat

Dokumen ini merinci penyesuaian endpoint yang sudah ada (`/transaksi/pendaftaran`) serta kontrak endpoint baru (`/transaksi/pelayanan-klinis`) untuk mendukung halaman **Dashboard Dokter & Perawat** terpadu.

---

## 1. Penyesuaian Endpoint Existing: `GET /transaksi/pendaftaran`

### Kebutuhan Bisnis
Halaman Dashboard Dokter & Perawat menampilkan antrean/daftar pasien dengan kriteria wajib:
- Layanan **Rawat Jalan** (`jenisLayanan = RAWAT_JALAN`)
- Status pembayaran **Belum Bayar** (`statusPembayaran = BELUM_BAYAR`)
- Kunjungan **tidak dibatalkan** (`statusKunjungan != BATAL`)
- Dapat difilter berdasarkan **Dokter DPJP** (`dokterId`), **Unit/Poliklinik** (`unitId`), **Tanggal Kunjungan Rajal** (`tanggalDari`, `tanggalSampai`), serta **Riwayat Pasien** (`pasienId`).

### Penyesuaian Query Parameters
Tambahkan dukungan query parameter berikut pada DTO `QueryPendaftaranDto` di backend:

| Parameter | Tipe | Wajib | Keterangan |
|---|---|---|---|
| `jenisLayanan` | `RAWAT_JALAN \| RAWAT_INAP \| IGD \| INTENSIVE` | Opsional | Sudah tersedia; pada dashboard klinis dikirim `RAWAT_JALAN`. |
| `statusPembayaran` | `BELUM_BAYAR \| SEBAGIAN \| LUNAS \| DITANGGUNG_PENJAMIN` | **Baru** | Filter status pembayaran kunjungan. Dashboard klinis menggunakan `BELUM_BAYAR`. |
| `excludeStatusKunjungan` | `TERDAFTAR \| DALAM_PELAYANAN \| DIRAWAT \| SELESAI \| BATAL` | **Baru** | Mengecualikan status tertentu (contoh: `BATAL`) tanpa membuang status `SELESAI` yang belum dibayar. |
| `pasienId` | `number` | **Baru** | Memfilter daftar kunjungan milik satu pasien tertentu (dipakai oleh Panel Kanan *Riwayat Kunjungan*). |
| `dokterId` | `number` | Opsional | Sudah tersedia; otomatis terisi saat akun login terhubung dengan data dokter. |
| `unitId` | `number` | Opsional | Sudah tersedia; disaring untuk unit Rawat Jalan. |
| `tanggalDari` | `YYYY-MM-DD` | Opsional | Filter awal `tanggalKunjungan` (Rawat Jalan). |
| `tanggalSampai` | `YYYY-MM-DD` | Opsional | Filter akhir `tanggalKunjungan` (Rawat Jalan). |

### Catatan Query & Performa Backend (Anti N+1)
1. **Eager Loading / Join Terkontrol**:
   Pastikan query list melakukan `leftJoinAndSelect` / eager loading seperlunya hanya untuk kolom ringkas: `pasien.penduduk`, `unitSaatIni`, `dokterSaatIni.penduduk`, `penjamin`, dan `kelasSaatIni`. Hindari lazy-load di dalam loop per baris.
2. **Indexing Database**:
   Disarankan indeks komposit pada tabel pendaftaran:
   - `(tenant_id, jenis_layanan_saat_ini, status_pembayaran, status_kunjungan, tanggal_kunjungan)`
   - `(tenant_id, dokter_saat_ini_id, tanggal_kunjungan)`
   - `(tenant_id, pasien_id, tanggal_kunjungan)`
3. **Validasi Server-Side**:
   Jangan hanya menyaring `BELUM_BAYAR` atau `BATAL` di frontend, karena akan membuat `meta.totalItems` dan `meta.totalPages` pagination tidak akurat.

---

## 2. Penyesuaian Profil User Login (`GET /users/profile`)

Untuk mendukung fitur *"ketika login sebagai dokter, filter dokter langsung terpilih pasien dari dokternya"*:
- Pastikan respons `GET /users/profile` menyertakan relasi `pegawai` (`id`, `nip`, `name`, `position`) dan bila tersedia `dokter` (`id`, `kodeDokter`, `namaTampilan`) atau `dokterId`.
- Pada frontend, jika `dokterId` tidak dikirim langsung, sistem mencocokkan `profile.pegawai.id` dengan field `pegawaiId` pada master dokter (`/master/dokter`).

---

## 3. Spesifikasi Endpoint Modul Pelayanan Klinis (`/transaksi/pelayanan-klinis`)

Endpoint berikut digunakan oleh **Panel Tengah (Form Asesmen Perawat & SOAP Dokter)** dan **Panel Kanan (Riwayat Kunjungan)** saat detail pasien dibuka.

### 3.1. Ambil Detail Klinis Kunjungan Aktif
- **Method & Path**: `GET /transaksi/pelayanan-klinis/kunjungan/:pendaftaranId`
- **Otorisasi**: Role dengan akses baca menu Dashboard Dokter & Perawat (mis. Dokter, Perawat, Admin Klinis).
- **Response (`200 OK`)**:
```json
{
  "data": {
    "pendaftaranId": 1024,
    "asesmenPerawat": {
      "id": 45,
      "pendaftaranId": 1024,
      "perawatId": 12,
      "namaPerawat": "Ns. Sari, S.Kep",
      "waktuAsesmen": "2026-11-12T08:15:00.000Z",
      "keluhanUtama": "Demam sejak 3 hari",
      "riwayatPenyakitSekarang": "Demam naik turun disertai mual",
      "riwayatAlergi": "Tidak ada alergi obat",
      "tekananDarahSistolik": 120,
      "tekananDarahDiastolik": 80,
      "nadi": 84,
      "suhuTubuh": 38.1,
      "pernapasan": 20,
      "spo2": 98,
      "beratBadan": 62.5,
      "tinggiBadan": 168,
      "kesadaran": "COMPOS_MENTIS",
      "skalaNyeri": 3,
      "risikoJatuh": "RENDAH",
      "catatanKeperawatan": "Pasien tampak lemah, anjurkan hidrasi cukup"
    },
    "soapList": [
      {
        "id": 78,
        "pendaftaranId": 1024,
        "dokterId": 5,
        "namaDokter": "dr. Andi, Sp.PD",
        "waktuPemeriksaan": "2026-11-12T08:30:00.000Z",
        "subjective": "Demam 3 hari, pusing ringan",
        "objective": "TD 120/80 mmHg, S 38.1 C, faring hiperemis (-)",
        "assessment": "Observasi Febris Hari ke-3 (R50.9)",
        "kodeIcd10": "R50.9",
        "plan": "Paracetamol 500mg 3x1, cek darah lengkap bila demam menetap",
        "instruksiTindakLanjut": "Kontrol ulang 3 hari atau segera jika muncul bintik merah"
      }
    ]
  }
}
```

### 3.2. Simpan / Perbarui Asesmen Awal Perawat
- **Method & Path**: `PUT /transaksi/pelayanan-klinis/kunjungan/:pendaftaranId/asesmen-perawat`
- **Otorisasi**: Perawat / Dokter / Super Admin (`canWrite` + Guard RBAC backend).
- **Validasi Bisnis**:
  - Tolak (`400 Bad Request`) bila kunjungan berstatus `BATAL` atau sudah `LUNAS` (jika kebijakan klinik melarang ubah pasca-lunas).
  - Validasi rentang nilai numerik TTV (contoh: `sistolik` 40-300, `diastolik` 20-200, `suhuTubuh` 30-45, `spo2` 40-100, `skalaNyeri` 0-10).
- **Request Body**:
```json
{
  "keluhanUtama": "Demam sejak 3 hari",
  "riwayatPenyakitSekarang": "Demam naik turun",
  "riwayatAlergi": "Tidak ada",
  "tekananDarahSistolik": 120,
  "tekananDarahDiastolik": 80,
  "nadi": 84,
  "suhuTubuh": 38.1,
  "pernapasan": 20,
  "spo2": 98,
  "beratBadan": 62.5,
  "tinggiBadan": 168,
  "kesadaran": "COMPOS_MENTIS",
  "skalaNyeri": 3,
  "risikoJatuh": "RENDAH",
  "catatanKeperawatan": "Observasi TTV berkala"
}
```

### 3.3. Tambah / Simpan SOAP Dokter
- **Method & Path**: `POST /transaksi/pelayanan-klinis/kunjungan/:pendaftaranId/soap-dokter`
- **Otorisasi**: Dokter DPJP / Super Admin (Guard RBAC backend).
- **Request Body**:
```json
{
  "subjective": "Keluhan demam berkurang, nafsu makan membaik",
  "objective": "Kesadaran CM, TD 118/78 mmHg, S 37.2 C",
  "assessment": "Suspek Demam Tifoid (A01.0)",
  "kodeIcd10": "A01.0",
  "plan": "Terapi oral lanjut, edukasi diet lunak",
  "instruksiTindakLanjut": "Kontrol poli dalam 3 hari",
  "tandaiDalamPelayanan": true
}
```
- **Side-Effect Terkontrol**:
  - Bila `tandaiDalamPelayanan: true` dan status kunjungan masih `TERDAFTAR`, backend dapat menaikkan status kunjungan menjadi `DALAM_PELAYANAN`.

### 3.4. Ambil Riwayat Kunjungan Pasien (Panel Kanan)
- **Method & Path**: `GET /transaksi/pelayanan-klinis/pasien/:pasienId/riwayat-kunjungan`
  *(Alternatif bila memakai endpoint existing: `GET /transaksi/pendaftaran?pasienId=:pasienId&limit=20&sortBy=tanggalKunjungan&sortType=DESC`)*
- **Query Params**: `excludePendaftaranId` (opsional), `limit` (default `20`).
- **Response (`200 OK`)**: Array daftar kunjungan pasien beserta ringkasan dokter, unit, keluhan utama, status kunjungan, status pembayaran, dan ringkasan asesmen/diagnosa terakhir (eager loaded tanpa N+1).

