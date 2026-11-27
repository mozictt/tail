# Panduan Penggunaan Dynamic Workspace Layout (1–3 Panel)

Dokumen ini menjadi acuan standar untuk membangun halaman dengan pembagian layout dinamis (1, 2, atau 3 panel) menggunakan komponen [ThreePanelWorkspace.vue](../app/components/layout/ThreePanelWorkspace.vue) dan composable [useThreePanelWorkspace.ts](../app/composables/useThreePanelWorkspace.ts).

Contoh implementasi penuh dapat dilihat pada halaman [dashboard-dokter-perawat/index.vue](../app/pages/%5Bslug%5D/transaksi/dashboard-dokter-perawat/index.vue).

---

## 1. Konsep Pembagian Zona Layout

Layout membagi area kerja (di dalam `layout: "admin"`) menjadi 3 zona responsif:

| Zona | Mode `browse` (Daftar) | Mode `detail` (Fokus Item) | Perilaku di Mobile / Tablet |
|---|---|---|---|
| **Zona 1 (Kiri)** | `#filter` (Filter / Pencarian) | `#list-switcher` (Quick switcher item lain; fallback ke `#filter` jika tidak diisi) | Tersembunyi di `< lg`, dibuka lewat slide-over drawer dari tombol toolbar |
| **Zona 2 (Tengah)** | `#main` (Tabel / Card / Konten utama) | `#main-detail` (atau `#empty-detail` jika `hasSelection = false`) | Selalu tampil utama; bergantian dengan Zona 3 lewat tab segmented di `< xl` |
| **Zona 3 (Kanan)** | `#right-browse` (hanya tampil jika `rightVisibility="always"`) | `#detail` (Panel pendukung, mis. riwayat/kwitansi/catatan) | Di `< xl` diakses lewat tab segmented di atas konten |

### Otomatis Beradaptasi (1, 2, atau 3 Panel)
- **1 Panel**: Jangan isi slot kiri (`#filter`, `#list-switcher`) dan slot kanan (`#right-browse`, `#detail`).
- **2 Panel (Kiri + Tengah)**: Isi `#filter` dan `#main` (tanpa slot kanan). Cocok untuk halaman daftar dengan filter kompleks.
- **2 Panel (Tengah + Kanan)**: Isi `#main` + `#right-browse` (dengan `rightVisibility="always"`), atau `#main` + `#main-detail` + `#detail` tanpa slot kiri.
- **3 Panel Dinamis**: Isi seluruh zona sesuai kebutuhan di mode `browse` dan/atau `detail`.

---

## 2. API Composable `useThreePanelWorkspace`

Lokasi: [useThreePanelWorkspace.ts](../app/composables/useThreePanelWorkspace.ts)

```ts
const workspace = useThreePanelWorkspace<ItemType, KeyType>(
  (item) => item.id,
  {
    defaultLeftOpen: true,
    defaultRightOpen: false,
    autoOpenRightOnDetail: true,
    persistKey: "nama-modul-unik",       // Opsional: simpan preferensi panel di localStorage
    querySyncKey: "itemId",              // Opsional: sinkronisasi item terpilih ke URL (?itemId=...)
    resolveItemByKey: async (rawKey) => {
      // Opsional: dipanggil otomatis saat reload (F5) jika querySyncKey ada di URL
      return await MyService().getById(Number(rawKey));
    },
    onRestoreNotFound: () => {
      showToast("Data tidak ditemukan", "warning");
    },
  },
);
```

### State & Method yang Dikembalikan

| Properti / Method | Tipe / Fungsi | Kegunaan |
|---|---|---|
| `mode` | `Ref<"browse" \| "detail">` | Mode layout aktif saat ini |
| `selectedItem` | `Ref<TItem \| null>` | Objek item yang sedang dibuka |
| `selectedKey` | `ComputedRef<TKey \| null>` | Key dari `selectedItem` |
| `isLeftPanelOpen` | `Ref<boolean>` | Visibilitas Zona 1 di desktop (`lg+`) |
| `isRightPanelOpen` | `Ref<boolean>` | Visibilitas Zona 3 di desktop (`xl+`) |
| `isFocusMode` | `ComputedRef<boolean>` | `true` bila panel kiri & kanan sedang tertutup |
| `mobileLeftDrawerOpen` | `Ref<boolean>` | Kontrol slide-over drawer Zona 1 di `< lg` |
| `mobileDetailSection` | `Ref<"main" \| "detail">` | Tab aktif di `< xl` ketika panel kanan tersedia |
| `restoringFromQuery` | `Ref<boolean>` | `true` saat sedang memulihkan detail dari URL query |
| `openDetail(item)` | `(item: TItem) => void` | Masuk ke mode `detail`, buka panel kanan sesuai `autoOpenRightOnDetail`, update URL |
| `switchDetailItem(item)` | `(item: TItem) => void` | Pindah item aktif dari `#list-switcher` tanpa menutup konteks `detail` |
| `backToBrowse()` | `() => void` | Kembali ke mode `browse`, reset `selectedItem` & query URL |
| `toggleLeftPanel()` | `() => void` | Toggle panel kiri (tersimpan ke `localStorage` jika `persistKey` diisi) |
| `toggleRightPanel()` | `() => void` | Toggle panel kanan (tersimpan ke `localStorage` jika `persistKey` diisi) |
| `toggleFocusMode()` | `() => void` | Tutup kedua panel samping dalam 1 klik & pulihkan kondisi sebelumnya saat diklik lagi |
| `resetPanelLayout()` | `() => void` | Kembalikan visibilitas panel ke default dan hapus preferensi `localStorage` |

---

## 3. API Komponen `ThreePanelWorkspace.vue`

Lokasi: [ThreePanelWorkspace.vue](../app/components/layout/ThreePanelWorkspace.vue)

### Props

| Prop | Default | Keterangan |
|---|---|---|
| `mode` *(wajib)* | - | `"browse"` atau `"detail"` |
| `showLeftPanel` | `true` | Hubungkan ke `workspace.isLeftPanelOpen.value` |
| `showRightPanel` | `true` | Hubungkan ke `workspace.isRightPanelOpen.value` |
| `rightVisibility` | `"detail-only"` | `"detail-only"` (hanya saat `detail`) atau `"always"` (tampil di `browse` & `detail`) |
| `hasSelection` | `true` | Set `false` untuk menampilkan slot `#empty-detail` saat mode `detail` belum memilih item |
| `leftWidth` | `"md"` | `"sm"` (`256–288px`), `"md"` (`288–320px`), `"lg"` (`320–384px`), `"xl"` (`384–420px`) |
| `rightWidth` | `"md"` | `"sm"` (`288–320px`), `"md"` (`320–384px`), `"lg"` (`384–440px`), `"xl"` (`420–480px`) |
| `leftTitleBrowse` | `"Filter Data"` | Judul header panel kiri saat `browse` |
| `leftTitleDetail` | `"Daftar Sebelumnya"` | Judul header panel kiri saat `detail` |
| `rightTitleBrowse` | `"Ringkasan"` | Judul header panel kanan saat `browse` (`rightVisibility="always"`) |
| `rightTitle` | `"Panel Detail"` | Judul header panel kanan saat `detail` |
| `backLabel` | `"Kembali ke Daftar"` | Label tombol kembali di toolbar mode `detail` |
| `mobileMainTabLabel` | `"Utama"` | Label tab panel tengah pada viewport `< xl` |
| `mobileBrowseRightTabLabel` | `"Ringkasan"` | Label tab panel kanan pada viewport `< xl` di mode `browse` |
| `mobileRightTabLabel` | `"Riwayat"` | Label tab panel kanan pada viewport `< xl` di mode `detail` |
| `leftBadgeCount` | `null` | Angka badge opsional di tombol/header panel kiri |
| `rightBadgeCount` | `null` | Angka badge opsional di tombol/header panel kanan |
| `stickyMaxHeightClass` | `"max-h-[calc(100vh-7.5rem)]"` | Kelas batas tinggi sticky panel samping di desktop |
| `hideToolbar` | `false` | Sembunyikan toolbar kontrol workspace |
| `showFocusToggle` | `true` | Tampilkan tombol **Mode Fokus** 1-klik |

### Events & Models
- `v-model:mobile-left-open="workspace.mobileLeftDrawerOpen.value"`
- `v-model:mobile-detail-section="workspace.mobileDetailSection.value"`
- `@toggle-left="workspace.toggleLeftPanel"`
- `@toggle-right="workspace.toggleRightPanel"`
- `@toggle-focus="workspace.toggleFocusMode"`
- `@back-to-browse="workspace.backToBrowse"`

### Slots Tersedia
- `#header`: Header halaman di atas toolbar workspace.
- `#toolbar-left` / `#toolbar-right`: Tombol aksi tambahan di toolbar workspace.
- `#left-actions` / `#right-actions`: Tombol kecil di header panel kiri / kanan (misal tombol Segarkan).
- `#filter`: Isi Zona 1 saat `mode === "browse"`.
- `#list-switcher`: Isi Zona 1 saat `mode === "detail"`.
- `#main`: Isi Zona 2 saat `mode === "browse"`.
- `#main-detail`: Isi Zona 2 saat `mode === "detail"`.
- `#empty-detail`: Placeholder saat `mode === "detail"` dan `hasSelection === false`.
- `#right-browse`: Isi Zona 3 saat `mode === "browse"` (memerlukan `rightVisibility="always"`).
- `#detail`: Isi Zona 3 saat `mode === "detail"`.

---

## 4. Contoh Pola Penggunaan

### Pola A: Filter + Daftar + Detail 3 Panel (Seperti Dashboard Dokter & Perawat)
Cocok untuk modul dengan daftar antrean dan form pemeriksaan/detail mendalam.

```vue
<script setup lang="ts">
import ThreePanelWorkspace from "@/components/layout/ThreePanelWorkspace.vue";
import { useThreePanelWorkspace } from "@/composables/useThreePanelWorkspace";

const workspace = useThreePanelWorkspace<OrderItem, number>((item) => item.id, {
  defaultLeftOpen: true,
  autoOpenRightOnDetail: true,
  persistKey: "penunjang-lab",
  querySyncKey: "orderId",
});
</script>

<template>
  <ThreePanelWorkspace
    :mode="workspace.mode.value"
    :show-left-panel="workspace.isLeftPanelOpen.value"
    :show-right-panel="workspace.isRightPanelOpen.value"
    v-model:mobile-left-open="workspace.mobileLeftDrawerOpen.value"
    v-model:mobile-detail-section="workspace.mobileDetailSection.value"
    left-width="md"
    right-width="lg"
    left-title-browse="Filter Order Lab"
    left-title-detail="Antrean Order"
    right-title="Riwayat Hasil Lab"
    @toggle-left="workspace.toggleLeftPanel"
    @toggle-right="workspace.toggleRightPanel"
    @toggle-focus="workspace.toggleFocusMode"
    @back-to-browse="workspace.backToBrowse"
  >
    <template #filter><!-- Form filter --></template>
    <template #list-switcher><!-- List cepat order --></template>
    <template #main><!-- Tabel daftar order --></template>
    <template #main-detail><!-- Form input hasil --></template>
    <template #detail><!-- Riwayat hasil pasien --></template>
  </ThreePanelWorkspace>
</template>
```

### Pola B: 3 Panel Aktif Sejak Awal (`rightVisibility="always"`)
Cocok untuk halaman **Kasir/Billing** atau **Monitoring** yang memerlukan ringkasan statistik/preview di sisi kanan saat `browse`, lalu berganti menjadi form aksi di sisi kanan saat `detail`.

```vue
<script setup lang="ts">
const workspace = useThreePanelWorkspace<TagihanItem, number>((item) => item.id, {
  defaultLeftOpen: true,
  defaultRightOpen: true,
  autoOpenRightOnDetail: true,
  persistKey: "billing-kasir",
  querySyncKey: "billingId",
});
</script>

<template>
  <ThreePanelWorkspace
    :mode="workspace.mode.value"
    :show-left-panel="workspace.isLeftPanelOpen.value"
    :show-right-panel="workspace.isRightPanelOpen.value"
    v-model:mobile-left-open="workspace.mobileLeftDrawerOpen.value"
    v-model:mobile-detail-section="workspace.mobileDetailSection.value"
    right-visibility="always"
    left-width="sm"
    right-width="xl"
    right-title-browse="Statistik Shift Kasir"
    right-title="Loket Pembayaran"
    @toggle-left="workspace.toggleLeftPanel"
    @toggle-right="workspace.toggleRightPanel"
    @toggle-focus="workspace.toggleFocusMode"
    @back-to-browse="workspace.backToBrowse"
  >
    <template #filter><!-- Filter tagihan --></template>
    <template #main><!-- Daftar tagihan --></template>
    <template #right-browse><!-- Ringkasan penerimaan shift --></template>
    <template #list-switcher><!-- Daftar cepat tagihan --></template>
    <template #main-detail><!-- Rincian ledger item --></template>
    <template #detail><!-- Form pembayaran & kwitansi --></template>
  </ThreePanelWorkspace>
</template>
```

### Pola C: Layout 2 Panel (Tanpa Panel Kiri)
Cukup **tidak mengisi** slot `#filter` dan `#list-switcher`. Panel kiri dan tombol drawer/toggle kiri akan otomatis disembunyikan.

---

## 5. Praktik Terbaik (Best Practices)

1. **Hindari N+1 Query saat Pindah Item (`switchDetailItem`)**:
   - Komponen di `#main-detail` dan `#detail` sebaiknya melakukan 1 request agregat per item (atau memakai `AbortController` / pembatalan request lama jika user berpindah item dengan cepat).
2. **Gunakan `querySyncKey` + `resolveItemByKey` untuk Keamanan Reload (`F5`)**:
   - Pastikan `resolveItemByKey` memvalidasi kelayakan/otorisasi item sebelum memanggil `openDetail`, dan kembalikan `null` jika data tidak valid agar URL otomatis dibersihkan.
3. **Kontrol Akses (RBAC) per Zona**:
   - Tetap bungkus tombol aksi di `#main-detail` dan `#detail` dengan `usePermission()` (`canWrite` / `canDelete`) agar pengguna read-only tetap aman.
4. **Kepatuhan Format Nominal**:
   - Jika panel menampilkan atau menerima input nominal uang (mis. Billing/Tarif), gunakan komponen `InputRupiah.vue` dan rata kanan (`text-right`) pada nilai nominal.
