import { getVisitPenjaminList } from "@/utils/pendaftaran-penjamin.util";
import {
  formatNamaGelarDokter,
  getOptionLabel,
  JenisPenjamin,
  JenisUnit,
  SKEMA_KELAS_RANAP_OPTIONS,
  SkemaKelasRanap,
  StatusKetersediaanBed,
  type BedKelasSummary,
  type DokterItem,
  type KelasOptionItem,
  type MutasiFlowMode,
  type PendaftaranDokterSummary,
  type PendaftaranItem,
  type PendaftaranKelasSummary,
  type PendaftaranPenjaminItem,
  type RajalMutasiIntensi,
  type StatusBedAsalKeluar,
} from "@/types/simrs";

export type KelasComparisonStatus =
  | "NO_HAK"
  | "SESUAI_HAK"
  | "NAIK_KELAS"
  | "TURUN_KELAS"
  | "BERBEDA_KELAS";

export interface KelasComparisonResult {
  status: KelasComparisonStatus;
  isMismatch: boolean;
  badgeLabel: string;
  badgeClass: string;
  hakKelasNama: string;
  bedKelasNama: string;
  hakTarif: number | null;
  bedTarif: number | null;
}

export interface MutasiModeMeta {
  mode: MutasiFlowMode;
  label: string;
  shortDesc: string;
  requiresInpatientTarget: boolean;
  locksCurrentUnit: boolean;
  locksCurrentBed: boolean;
  locksCurrentDokter: boolean;
}

const MUTASI_MODE_CONFIG: Record<MutasiFlowMode, MutasiModeMeta> = {
  MUTASI_RAJAL: {
    mode: "MUTASI_RAJAL",
    label: "Mutasi / Konsul Rajal & IGD",
    shortDesc: "Pindah poliklinik (konsul / koreksi poli) atau alih ke IGD",
    requiresInpatientTarget: false,
    locksCurrentUnit: false,
    locksCurrentBed: false,
    locksCurrentDokter: false,
  },
  ADMISI_RANAP: {
    mode: "ADMISI_RANAP",
    label: "Admisi Rawat Inap / ICU",
    shortDesc: "Alih rawat dari Rajal/IGD ke ruang Rawat Inap atau Intensive",
    requiresInpatientTarget: true,
    locksCurrentUnit: false,
    locksCurrentBed: false,
    locksCurrentDokter: false,
  },
  PINDAH_BED: {
    mode: "PINDAH_BED",
    label: "Pindah Bed (Satu Bangsal)",
    shortDesc: "Pindah tempat tidur di bangsal saat ini dengan DPJP tetap",
    requiresInpatientTarget: true,
    locksCurrentUnit: true,
    locksCurrentBed: false,
    locksCurrentDokter: true,
  },
  MUTASI_RANAP: {
    mode: "MUTASI_RANAP",
    label: "Mutasi Ruang / Bangsal",
    shortDesc: "Pindah antar ruang rawat inap atau alih ke/dari ICU",
    requiresInpatientTarget: true,
    locksCurrentUnit: false,
    locksCurrentBed: false,
    locksCurrentDokter: false,
  },
  GANTI_DPJP: {
    mode: "GANTI_DPJP",
    label: "Ganti DPJP",
    shortDesc: "Alih Dokter Penanggung Jawab Pelayanan tanpa pindah kamar/bed",
    requiresInpatientTarget: true,
    locksCurrentUnit: true,
    locksCurrentBed: true,
    locksCurrentDokter: false,
  },
};

const RAJAL_MODE_ORDER: readonly MutasiFlowMode[] = [
  "MUTASI_RAJAL",
  "ADMISI_RANAP",
];

const RANAP_MODE_ORDER: readonly MutasiFlowMode[] = [
  "PINDAH_BED",
  "MUTASI_RANAP",
  "GANTI_DPJP",
];

/**
 * Mengembalikan daftar mode alur mutasi yang tersedia sesuai status rawat saat ini.
 */
export function getAllowedMutasiModeMetas(
  currentlyInpatient: boolean,
): MutasiModeMeta[] {
  const keys = currentlyInpatient ? RANAP_MODE_ORDER : RAJAL_MODE_ORDER;
  return keys.map((key) => MUTASI_MODE_CONFIG[key]);
}

/**
 * Mengembalikan konfigurasi metadata untuk satu mode mutasi tertentu.
 */
export function getMutasiModeMeta(mode: MutasiFlowMode): MutasiModeMeta {
  return MUTASI_MODE_CONFIG[mode];
}

/**
 * Memformat label dokter standar (`KODE — Nama Gelar`) secara konsisten.
 */
export function resolveDokterDisplayLabel(
  dokter?: DokterItem | PendaftaranDokterSummary | null,
): string {
  if (!dokter) return "";
  const nama =
    dokter.namaTampilan ||
    formatNamaGelarDokter(
      dokter.gelarDepan,
      dokter.penduduk?.namaLengkap,
      dokter.gelarBelakang,
    ) ||
    dokter.kodeDokter ||
    `Dokter #${dokter.id}`;

  return dokter.kodeDokter ? `${dokter.kodeDokter} — ${nama}` : nama;
}

/**
 * Mengambil ringkasan penjamin utama kunjungan beserta hak kelas perawatannya.
 */
export function getPrimaryPenjaminInfo(
  pendaftaran?: PendaftaranItem | null,
): {
  primaryPenjamin: PendaftaranPenjaminItem | null;
  jenisPenjamin: JenisPenjamin;
  namaPenjamin: string;
  isBpjs: boolean;
  kelasHakId: number | null;
  kelasHak: PendaftaranKelasSummary | null;
  noSep: string;
} {
  if (!pendaftaran) {
    return {
      primaryPenjamin: null,
      jenisPenjamin: JenisPenjamin.UMUM,
      namaPenjamin: "Umum / Pribadi",
      isBpjs: false,
      kelasHakId: null,
      kelasHak: null,
      noSep: "",
    };
  }

  const list = getVisitPenjaminList(pendaftaran);
  const primary = list.find((item) => item.isUtama) ?? list[0] ?? null;
  const jenisPenjamin = primary?.jenisPenjamin ?? pendaftaran.jenisPenjamin;
  const kelasHakId =
    primary?.kelasHakIdSnapshot ?? pendaftaran.kelasHakIdSnapshot ?? null;
  const kelasHak =
    primary?.kelasHakSnapshot ?? pendaftaran.kelasHakSnapshot ?? null;

  return {
    primaryPenjamin: primary,
    jenisPenjamin,
    namaPenjamin: primary?.namaPenjaminSnapshot || pendaftaran.namaPenjaminSnapshot,
    isBpjs: jenisPenjamin === JenisPenjamin.BPJS,
    kelasHakId,
    kelasHak,
    noSep: primary?.noSep || pendaftaran.noSep || "",
  };
}

const parsePositiveTarif = (val: string | number | null | undefined): number | null => {
  if (val === null || val === undefined || val === "") return null;
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? num : null;
};

/**
 * Membandingkan kelas bed tujuan dengan hak kelas perawatan penjamin pasien.
 */
export function compareBedKelasWithHak(params: {
  bedKelasId?: number | null;
  bedKelas?: BedKelasSummary | PendaftaranKelasSummary | null;
  hakKelasId?: number | null;
  hakKelas?: PendaftaranKelasSummary | null;
  kelasOptions?: KelasOptionItem[];
}): KelasComparisonResult {
  const { bedKelasId, bedKelas, hakKelasId, hakKelas, kelasOptions = [] } = params;
  const resolvedBedKelasId = bedKelasId ?? bedKelas?.id ?? null;
  const resolvedHakKelasId = hakKelasId ?? hakKelas?.id ?? null;

  const bedMaster = resolvedBedKelasId
    ? kelasOptions.find((k) => k.id === Number(resolvedBedKelasId))
    : undefined;
  const hakMaster = resolvedHakKelasId
    ? kelasOptions.find((k) => k.id === Number(resolvedHakKelasId))
    : undefined;

  const bedKelasNama = bedKelas?.nama || bedMaster?.nama || "-";
  const hakKelasNama = hakKelas?.nama || hakMaster?.nama || "-";
  const bedTarif = parsePositiveTarif(bedMaster?.tarifAkomodasi);
  const hakTarif = parsePositiveTarif(hakMaster?.tarifAkomodasi);

  if (!resolvedHakKelasId || !resolvedBedKelasId) {
    return {
      status: "NO_HAK",
      isMismatch: false,
      badgeLabel: "",
      badgeClass: "",
      hakKelasNama,
      bedKelasNama,
      hakTarif,
      bedTarif,
    };
  }

  if (Number(resolvedBedKelasId) === Number(resolvedHakKelasId)) {
    return {
      status: "SESUAI_HAK",
      isMismatch: false,
      badgeLabel: "Sesuai Hak",
      badgeClass:
        "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25",
      hakKelasNama,
      bedKelasNama,
      hakTarif,
      bedTarif,
    };
  }

  if (bedTarif !== null && hakTarif !== null && bedTarif !== hakTarif) {
    if (bedTarif > hakTarif) {
      return {
        status: "NAIK_KELAS",
        isMismatch: true,
        badgeLabel: "Naik Kelas",
        badgeClass:
          "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
        hakKelasNama,
        bedKelasNama,
        hakTarif,
        bedTarif,
      };
    }
    return {
      status: "TURUN_KELAS",
      isMismatch: true,
      badgeLabel: "Turun Kelas",
      badgeClass:
        "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/25",
      hakKelasNama,
      bedKelasNama,
      hakTarif,
      bedTarif,
    };
  }

  return {
    status: "BERBEDA_KELAS",
    isMismatch: true,
    badgeLabel: "Beda Kelas",
    badgeClass:
      "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
    hakKelasNama,
    bedKelasNama,
    hakTarif,
    bedTarif,
  };
}

/**
 * Menyarankan default skema penempatan kelas saat memilih bed rawat inap.
 */
export function resolveDefaultSkemaKelas(
  comparisonStatus: KelasComparisonStatus,
  options?: { jenisUnit?: JenisUnit | null; isIsolasi?: boolean },
): SkemaKelasRanap {
  if (comparisonStatus === "SESUAI_HAK" || comparisonStatus === "NO_HAK") {
    return SkemaKelasRanap.SESUAI_HAK;
  }
  if (options?.jenisUnit === JenisUnit.INTENSIVE || options?.isIsolasi) {
    return SkemaKelasRanap.NAIK_KELAS_MEDIS;
  }
  if (comparisonStatus === "NAIK_KELAS") {
    return SkemaKelasRanap.NAIK_KELAS_APS;
  }
  if (comparisonStatus === "TURUN_KELAS") {
    return SkemaKelasRanap.TURUN_KELAS;
  }
  return SkemaKelasRanap.TITIP_KELAS;
}

/**
 * Mengembalikan jam lokal saat ini dalam format HH:mm.
 */
export function currentTimeHHMM(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

/**
 * Mengubah pasangan tanggal (YYYY-MM-DD) dan jam (HH:mm) menjadi timestamp menit bulat.
 */
export function parseLocalDateTimeMinutes(
  dateStr?: string | null,
  hhmm?: string | null,
): number | null {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) return null;
  const normalizedTime =
    hhmm && /^([01]\d|2[0-3]):[0-5]\d$/.test(hhmm.trim())
      ? hhmm.trim()
      : "00:00";
  const parsed = new Date(`${dateStr.trim()}T${normalizedTime}:00`);
  if (Number.isNaN(parsed.getTime())) return null;
  return Math.floor(parsed.getTime() / 60000);
}

/**
 * Mengubah ISO datetime string menjadi timestamp menit bulat untuk perbandingan presisi menit.
 */
export function parseIsoToMinutes(isoStr?: string | null): number | null {
  if (!isoStr) return null;
  const parsed = new Date(isoStr);
  if (Number.isNaN(parsed.getTime())) return null;
  return Math.floor(parsed.getTime() / 60000);
}

const truncateMax = (text: string, maxLength: number): string | undefined => {
  const cleaned = text.trim();
  if (!cleaned) return undefined;
  return cleaned.length > maxLength ? cleaned.slice(0, maxLength) : cleaned;
};

/**
 * Menyusun `alasan` dan `catatan` mutasi terstruktur yang kompatibel dengan batas panjang backend.
 */
export function buildMutasiSubmissionTexts(params: {
  mode: MutasiFlowMode;
  rajalIntensi?: RajalMutasiIntensi;
  jamMutasi: string;
  skemaKelas?: SkemaKelasRanap;
  hasKelasMismatch?: boolean;
  statusBedAsalKeluar?: StatusBedAsalKeluar | null;
  noSepRanap?: string;
  previousSep?: string;
  userAlasan: string;
  userCatatan: string;
}): { alasan?: string; catatan?: string } {
  const modeMeta = getMutasiModeMeta(params.mode);
  const prefixAlasan =
    params.mode === "MUTASI_RAJAL" && params.rajalIntensi
      ? params.rajalIntensi === "KOREKSI"
        ? "[Koreksi Poli]"
        : "[Konsul Internal]"
      : "";

  const combinedAlasan = [prefixAlasan, params.userAlasan.trim()]
    .filter(Boolean)
    .join(" ");

  const tags: string[] = [`Mode: ${modeMeta.label}`];
  if (/^([01]\d|2[0-3]):[0-5]\d$/.test(params.jamMutasi.trim())) {
    tags.push(`Jam Efektif: ${params.jamMutasi.trim()}`);
  }
  if (
    params.skemaKelas &&
    (params.hasKelasMismatch || params.skemaKelas !== SkemaKelasRanap.SESUAI_HAK)
  ) {
    tags.push(
      `Skema Kelas: ${getOptionLabel(SKEMA_KELAS_RANAP_OPTIONS, params.skemaKelas)}`,
    );
  }
  if (params.statusBedAsalKeluar) {
    tags.push(
      `Bed Asal: ${
        params.statusBedAsalKeluar === StatusKetersediaanBed.PEMBERSIHAN
          ? "Pembersihan / Sterilisasi"
          : "Langsung Kosong"
      }`,
    );
  }
  if (params.noSepRanap?.trim()) {
    tags.push(`SEP Ranap: ${params.noSepRanap.trim()}`);
    if (
      params.previousSep?.trim() &&
      params.previousSep.trim() !== params.noSepRanap.trim()
    ) {
      tags.push(`SEP Sebelumnya: ${params.previousSep.trim()}`);
    }
  }

  const metaLine = `[${tags.join(" | ")}]`;
  const combinedCatatan = [params.userCatatan.trim(), metaLine]
    .filter(Boolean)
    .join("\n");

  return {
    alasan: truncateMax(combinedAlasan, 500),
    catatan: truncateMax(combinedCatatan, 1000),
  };
}

