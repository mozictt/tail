import type { MasterReferenceItem, MasterStatus } from "@/types/master-data";

/* =========================
   ENUMS & CONSTANTS (MIRROR BACKEND simrs.enum.ts)
========================= */
export enum JenisKelamin {
  LAKI_LAKI = "L",
  PEREMPUAN = "P",
}

export enum GolonganDarah {
  A = "A",
  B = "B",
  AB = "AB",
  O = "O",
  TIDAK_TAHU = "TIDAK_TAHU",
}

export enum RhesusDarah {
  POSITIF = "+",
  NEGATIF = "-",
}

export enum StatusPerkawinan {
  BELUM_KAWIN = "BELUM_KAWIN",
  KAWIN = "KAWIN",
  CERAI_HIDUP = "CERAI_HIDUP",
  CERAI_MATI = "CERAI_MATI",
}

export enum Kewarganegaraan {
  WNI = "WNI",
  WNA = "WNA",
}

export enum StatusKepegawaian {
  PNS = "PNS",
  PPPK = "PPPK",
  TETAP_RS = "TETAP_RS",
  KONTRAK = "KONTRAK",
  MITRA = "MITRA",
  HONORER = "HONORER",
  RESIDEN = "RESIDEN",
}

export enum StatusAktifPegawai {
  AKTIF = "AKTIF",
  CUTI = "CUTI",
  NONAKTIF = "NONAKTIF",
  PENSIUN = "PENSIUN",
  RESIGN = "RESIGN",
}

export enum JenisDokter {
  UMUM = "UMUM",
  SPESIALIS = "SPESIALIS",
  SUBSPESIALIS = "SUBSPESIALIS",
  GIGI = "GIGI",
  GIGI_SPESIALIS = "GIGI_SPESIALIS",
}

export enum JenisIdentitas {
  KTP = "KTP",
  PASPOR = "PASPOR",
  KITAS = "KITAS",
  KITAP = "KITAP",
  KIA = "KIA",
  TANPA_IDENTITAS = "TANPA_IDENTITAS",
}

export enum StatusHidup {
  HIDUP = "HIDUP",
  MENINGGAL = "MENINGGAL",
}

export enum JenisPenjamin {
  UMUM = "UMUM",
  BPJS = "BPJS",
  ASURANSI_SWASTA = "ASURANSI_SWASTA",
  PERUSAHAAN = "PERUSAHAAN",
  KEMENKES = "KEMENKES",
  LAINNYA = "LAINNYA",
}

export enum HubunganPenanggungJawab {
  DIRI_SENDIRI = "DIRI_SENDIRI",
  PASANGAN = "PASANGAN",
  ORANG_TUA = "ORANG_TUA",
  ANAK = "ANAK",
  SAUDARA = "SAUDARA",
  KERABAT = "KERABAT",
  LAINNYA = "LAINNYA",
}

export enum FormatNoRm {
  PLAIN_8 = "PLAIN_8",
  DASH_6 = "DASH_6",
}

export enum JenisUnit {
  RAWAT_JALAN = "RAWAT_JALAN",
  RAWAT_INAP = "RAWAT_INAP",
  IGD = "IGD",
  INTENSIVE = "INTENSIVE",
  OK = "OK",
  FARMASI = "FARMASI",
  LABORATORIUM = "LABORATORIUM",
  RADIOLOGI = "RADIOLOGI",
  PENUNJANG = "PENUNJANG",
  LAINNYA = "LAINNYA",
}

export enum StatusKetersediaanBed {
  KOSONG = "KOSONG",
  TERISI = "TERISI",
  BOOKING = "BOOKING",
  PEMBERSIHAN = "PEMBERSIHAN",
  PERBAIKAN = "PERBAIKAN",
}

export enum HariPraktik {
  SENIN = "SENIN",
  SELASA = "SELASA",
  RABU = "RABU",
  KAMIS = "KAMIS",
  JUMAT = "JUMAT",
  SABTU = "SABTU",
  MINGGU = "MINGGU",
}

export enum SesiPraktik {
  PAGI = "PAGI",
  SIANG = "SIANG",
  SORE = "SORE",
  MALAM = "MALAM",
}

export enum JenisTarif {
  BIASA = "BIASA",
  LABORATORIUM = "LABORATORIUM",
  RADIOLOGI = "RADIOLOGI",
}

export interface SelectOption<T = string> {
  value: T;
  label: string;
}

export const JENIS_KELAMIN_OPTIONS: SelectOption<JenisKelamin>[] = [
  { value: JenisKelamin.LAKI_LAKI, label: "Laki-laki (L)" },
  { value: JenisKelamin.PEREMPUAN, label: "Perempuan (P)" },
];

export const GOLONGAN_DARAH_OPTIONS: SelectOption<GolonganDarah>[] = [
  { value: GolonganDarah.A, label: "A" },
  { value: GolonganDarah.B, label: "B" },
  { value: GolonganDarah.AB, label: "AB" },
  { value: GolonganDarah.O, label: "O" },
  { value: GolonganDarah.TIDAK_TAHU, label: "Tidak Tahu" },
];

export const RHESUS_OPTIONS: SelectOption<RhesusDarah>[] = [
  { value: RhesusDarah.POSITIF, label: "Positif (+)" },
  { value: RhesusDarah.NEGATIF, label: "Negatif (-)" },
];

export const STATUS_PERKAWINAN_OPTIONS: SelectOption<StatusPerkawinan>[] = [
  { value: StatusPerkawinan.BELUM_KAWIN, label: "Belum Kawin" },
  { value: StatusPerkawinan.KAWIN, label: "Kawin" },
  { value: StatusPerkawinan.CERAI_HIDUP, label: "Cerai Hidup" },
  { value: StatusPerkawinan.CERAI_MATI, label: "Cerai Mati" },
];

export const KEWARGANEGARAAN_OPTIONS: SelectOption<Kewarganegaraan>[] = [
  { value: Kewarganegaraan.WNI, label: "WNI (Warga Negara Indonesia)" },
  { value: Kewarganegaraan.WNA, label: "WNA (Warga Negara Asing)" },
];

export const STATUS_KEPEGAWAIAN_OPTIONS: SelectOption<StatusKepegawaian>[] = [
  { value: StatusKepegawaian.TETAP_RS, label: "Tetap RS" },
  { value: StatusKepegawaian.PNS, label: "PNS" },
  { value: StatusKepegawaian.PPPK, label: "PPPK" },
  { value: StatusKepegawaian.KONTRAK, label: "Kontrak" },
  { value: StatusKepegawaian.MITRA, label: "Mitra" },
  { value: StatusKepegawaian.HONORER, label: "Honorer" },
  { value: StatusKepegawaian.RESIDEN, label: "Residen" },
];

export const STATUS_AKTIF_PEGAWAI_OPTIONS: SelectOption<StatusAktifPegawai>[] = [
  { value: StatusAktifPegawai.AKTIF, label: "Aktif" },
  { value: StatusAktifPegawai.CUTI, label: "Cuti" },
  { value: StatusAktifPegawai.NONAKTIF, label: "Nonaktif" },
  { value: StatusAktifPegawai.PENSIUN, label: "Pensiun" },
  { value: StatusAktifPegawai.RESIGN, label: "Resign" },
];

export const JENIS_DOKTER_OPTIONS: SelectOption<JenisDokter>[] = [
  { value: JenisDokter.UMUM, label: "Dokter Umum" },
  { value: JenisDokter.SPESIALIS, label: "Dokter Spesialis" },
  { value: JenisDokter.SUBSPESIALIS, label: "Dokter Subspesialis" },
  { value: JenisDokter.GIGI, label: "Dokter Gigi" },
  { value: JenisDokter.GIGI_SPESIALIS, label: "Dokter Gigi Spesialis" },
];

export const JENIS_IDENTITAS_OPTIONS: SelectOption<JenisIdentitas>[] = [
  { value: JenisIdentitas.KTP, label: "KTP (NIK)" },
  { value: JenisIdentitas.KIA, label: "KIA (Kartu Identitas Anak)" },
  { value: JenisIdentitas.PASPOR, label: "Paspor" },
  { value: JenisIdentitas.KITAS, label: "KITAS" },
  { value: JenisIdentitas.KITAP, label: "KITAP" },
  { value: JenisIdentitas.TANPA_IDENTITAS, label: "Tanpa Identitas" },
];

export const STATUS_HIDUP_OPTIONS: SelectOption<StatusHidup>[] = [
  { value: StatusHidup.HIDUP, label: "Hidup" },
  { value: StatusHidup.MENINGGAL, label: "Meninggal" },
];

export const JENIS_PENJAMIN_OPTIONS: SelectOption<JenisPenjamin>[] = [
  { value: JenisPenjamin.UMUM, label: "Umum / Pribadi" },
  { value: JenisPenjamin.BPJS, label: "BPJS Kesehatan" },
  { value: JenisPenjamin.ASURANSI_SWASTA, label: "Asuransi Swasta" },
  { value: JenisPenjamin.PERUSAHAAN, label: "Perusahaan / Korporasi" },
  { value: JenisPenjamin.KEMENKES, label: "Program Kemenkes" },
  { value: JenisPenjamin.LAINNYA, label: "Lainnya" },
];

export const HUBUNGAN_PJ_OPTIONS: SelectOption<HubunganPenanggungJawab>[] = [
  { value: HubunganPenanggungJawab.DIRI_SENDIRI, label: "Diri Sendiri" },
  { value: HubunganPenanggungJawab.PASANGAN, label: "Pasangan (Suami / Istri)" },
  { value: HubunganPenanggungJawab.ORANG_TUA, label: "Orang Tua" },
  { value: HubunganPenanggungJawab.ANAK, label: "Anak" },
  { value: HubunganPenanggungJawab.SAUDARA, label: "Saudara Kandung" },
  { value: HubunganPenanggungJawab.KERABAT, label: "Kerabat / Keluarga" },
  { value: HubunganPenanggungJawab.LAINNYA, label: "Lainnya" },
];

export const FORMAT_NO_RM_OPTIONS: SelectOption<FormatNoRm>[] = [
  { value: FormatNoRm.PLAIN_8, label: "8 Digit (00000001)" },
  { value: FormatNoRm.DASH_6, label: "6 Digit Strip (00-00-01)" },
];

export const JENIS_UNIT_OPTIONS: SelectOption<JenisUnit>[] = [
  { value: JenisUnit.RAWAT_JALAN, label: "Rawat Jalan / Poliklinik" },
  { value: JenisUnit.RAWAT_INAP, label: "Rawat Inap / Bangsal" },
  { value: JenisUnit.IGD, label: "IGD (Gawat Darurat)" },
  { value: JenisUnit.INTENSIVE, label: "Intensive (ICU / NICU / PICU)" },
  { value: JenisUnit.OK, label: "Kamar Operasi (OK)" },
  { value: JenisUnit.FARMASI, label: "Farmasi / Apotek" },
  { value: JenisUnit.LABORATORIUM, label: "Laboratorium" },
  { value: JenisUnit.RADIOLOGI, label: "Radiologi" },
  { value: JenisUnit.PENUNJANG, label: "Penunjang Medis Lainnya" },
  { value: JenisUnit.LAINNYA, label: "Lainnya" },
];

export const STATUS_KETERSEDIAAN_BED_OPTIONS: SelectOption<StatusKetersediaanBed>[] = [
  { value: StatusKetersediaanBed.KOSONG, label: "Kosong (Tersedia)" },
  { value: StatusKetersediaanBed.TERISI, label: "Terisi Pasien" },
  { value: StatusKetersediaanBed.BOOKING, label: "Booking / Dipesan" },
  { value: StatusKetersediaanBed.PEMBERSIHAN, label: "Pembersihan / Sterilisasi" },
  { value: StatusKetersediaanBed.PERBAIKAN, label: "Perbaikan / Maintenance" },
];

export const JENIS_TARIF_OPTIONS: SelectOption<JenisTarif>[] = [
  { value: JenisTarif.BIASA, label: "Tarif Biasa (Tindakan / Poli)" },
  { value: JenisTarif.LABORATORIUM, label: "Laboratorium" },
  { value: JenisTarif.RADIOLOGI, label: "Radiologi" },
];

export const MODALITAS_RADIOLOGI_OPTIONS: SelectOption<string>[] = [
  { value: "X-RAY", label: "X-Ray / Rontgen" },
  { value: "USG", label: "USG (Ultrasonografi)" },
  { value: "CT-SCAN", label: "CT-Scan" },
  { value: "MRI", label: "MRI" },
  { value: "PANORAMIK", label: "Panoramik / Dental" },
  { value: "MAMOGRAFI", label: "Mamografi" },
  { value: "LAINNYA", label: "Modalitas Lainnya" },
];

export const BED_CAPABLE_UNIT_TYPES: ReadonlySet<JenisUnit> = new Set([
  JenisUnit.RAWAT_INAP,
  JenisUnit.IGD,
  JenisUnit.INTENSIVE,
  JenisUnit.OK,
]);

export function isBedCapableUnitType(jenisUnit: JenisUnit): boolean {
  return BED_CAPABLE_UNIT_TYPES.has(jenisUnit);
}

export const HARI_PRAKTIK_OPTIONS: SelectOption<HariPraktik>[] = [
  { value: HariPraktik.SENIN, label: "Senin" },
  { value: HariPraktik.SELASA, label: "Selasa" },
  { value: HariPraktik.RABU, label: "Rabu" },
  { value: HariPraktik.KAMIS, label: "Kamis" },
  { value: HariPraktik.JUMAT, label: "Jumat" },
  { value: HariPraktik.SABTU, label: "Sabtu" },
  { value: HariPraktik.MINGGU, label: "Minggu" },
];

export const SESI_PRAKTIK_OPTIONS: SelectOption<SesiPraktik>[] = [
  { value: SesiPraktik.PAGI, label: "Pagi" },
  { value: SesiPraktik.SIANG, label: "Siang" },
  { value: SesiPraktik.SORE, label: "Sore" },
  { value: SesiPraktik.MALAM, label: "Malam" },
];

/* =========================
   FORMATTER HELPERS
========================= */
export function getOptionLabel<T extends string>(
  options: SelectOption<T>[],
  value?: string | null,
  fallback = "-",
): string {
  if (!value) return fallback;
  return options.find((opt) => opt.value === value)?.label ?? value;
}

export function getJenisUnitBadgeClass(jenis?: string | null): string {
  switch (jenis) {
    case JenisUnit.RAWAT_INAP:
      return "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25";
    case JenisUnit.RAWAT_JALAN:
      return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25";
    case JenisUnit.IGD:
      return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25";
    case JenisUnit.INTENSIVE:
      return "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/25";
    case JenisUnit.OK:
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25";
    case JenisUnit.FARMASI:
      return "bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/25";
    case JenisUnit.LABORATORIUM:
    case JenisUnit.RADIOLOGI:
      return "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/25";
    default:
      return "bg-base-200 text-base-content/70 border-base-content/15";
  }
}

export function getStatusKetersediaanBedBadgeClass(status?: string | null): string {
  switch (status) {
    case StatusKetersediaanBed.KOSONG:
      return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25";
    case StatusKetersediaanBed.TERISI:
      return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25";
    case StatusKetersediaanBed.BOOKING:
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25";
    case StatusKetersediaanBed.PEMBERSIHAN:
      return "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25";
    case StatusKetersediaanBed.PERBAIKAN:
      return "bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30";
    default:
      return "bg-base-200 text-base-content/70 border-base-content/15";
  }
}

export function getJenisPenjaminBadgeClass(jenis?: string | null): string {
  switch (jenis) {
    case JenisPenjamin.BPJS:
      return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25";
    case JenisPenjamin.ASURANSI_SWASTA:
      return "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25";
    case JenisPenjamin.PERUSAHAAN:
      return "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/25";
    case JenisPenjamin.KEMENKES:
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25";
    case JenisPenjamin.UMUM:
      return "bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/25";
    default:
      return "bg-base-200 text-base-content/70 border-base-content/15";
  }
}

export function getHariPraktikBadgeClass(hari?: string | null): string {
  switch (hari) {
    case HariPraktik.SENIN:
    case HariPraktik.SELASA:
      return "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25";
    case HariPraktik.RABU:
    case HariPraktik.KAMIS:
      return "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/25";
    case HariPraktik.JUMAT:
      return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25";
    case HariPraktik.SABTU:
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25";
    case HariPraktik.MINGGU:
      return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25";
    default:
      return "bg-base-200 text-base-content/70 border-base-content/15";
  }
}

export function getSesiPraktikBadgeClass(sesi?: string | null): string {
  switch (sesi) {
    case SesiPraktik.PAGI:
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25";
    case SesiPraktik.SIANG:
      return "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/25";
    case SesiPraktik.SORE:
      return "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/25";
    case SesiPraktik.MALAM:
      return "bg-slate-600/15 text-slate-700 dark:text-slate-300 border-slate-500/30";
    default:
      return "bg-base-200 text-base-content/70 border-base-content/15";
  }
}

export function getJenisTarifBadgeClass(jenis?: string | null): string {
  switch (jenis) {
    case JenisTarif.BIASA:
      return "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25";
    case JenisTarif.LABORATORIUM:
      return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25";
    case JenisTarif.RADIOLOGI:
      return "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/25";
    default:
      return "bg-base-200 text-base-content/70 border-base-content/15";
  }
}

export function getJenisTarifShortLabel(jenis?: string | null): string {
  switch (jenis) {
    case JenisTarif.BIASA:
      return "Tarif Biasa";
    case JenisTarif.LABORATORIUM:
      return "Laboratorium";
    case JenisTarif.RADIOLOGI:
      return "Radiologi";
    default:
      return jenis || "-";
  }
}

export function parseJamKeMenit(jam?: string | null): number | null {
  if (!jam || typeof jam !== "string") return null;
  const normalized = jam.trim().slice(0, 5);
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(normalized)) return null;
  const [hours, minutes] = normalized.split(":").map(Number);
  if (hours === undefined || minutes === undefined) return null;
  return hours * 60 + minutes;
}

export function hitungDurasiSesiMenit(
  jamMulai?: string | null,
  jamSelesai?: string | null,
): number | null {
  const mulai = parseJamKeMenit(jamMulai);
  const selesai = parseJamKeMenit(jamSelesai);
  if (mulai === null || selesai === null || selesai <= mulai) return null;
  return selesai - mulai;
}

export function formatDurasiMenitLabel(totalMenit?: number | null): string {
  if (!totalMenit || totalMenit <= 0) return "-";
  const jam = Math.floor(totalMenit / 60);
  const menit = totalMenit % 60;
  if (jam > 0 && menit > 0) return `${jam} jam ${menit} mnt`;
  if (jam > 0) return `${jam} jam`;
  return `${menit} menit`;
}

export function calculateAgeLabel(tanggalLahir?: string | null): string {
  if (!tanggalLahir) return "";
  const birth = new Date(tanggalLahir);
  if (Number.isNaN(birth.getTime())) return "";

  const now = new Date();
  if (birth > now) return "";

  let years = now.getFullYear() - birth.getFullYear();
  let months = now.getMonth() - birth.getMonth();
  let days = now.getDate() - birth.getDate();

  if (days < 0) {
    months -= 1;
    const prevMonthLastDay = new Date(now.getFullYear(), now.getMonth(), 0).getDate();
    days += prevMonthLastDay;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (years > 0) return `${years} thn`;
  if (months > 0) return `${months} bln`;
  return `${days} hr`;
}

export function formatNamaGelarDokter(
  gelarDepan?: string | null,
  namaLengkap?: string | null,
  gelarBelakang?: string | null,
): string {
  const namaUtama = [gelarDepan?.trim(), namaLengkap?.trim()]
    .filter(Boolean)
    .join(" ");
  if (!namaUtama) return "";
  return gelarBelakang?.trim()
    ? `${namaUtama}, ${gelarBelakang.trim()}`
    : namaUtama;
}

export function formatKelurahanLabel(kelurahan?: KelurahanRelation | null): string {
  if (!kelurahan) return "";
  return [
    kelurahan.nama,
    kelurahan.kecamatan?.nama,
    kelurahan.kecamatan?.kabupaten?.nama,
    kelurahan.kecamatan?.kabupaten?.provinsi?.nama,
  ]
    .filter(Boolean)
    .join(", ");
}

/* =========================
   WILAYAH RELATION
========================= */
export interface KelurahanRelation {
  id: string;
  nama: string;
  kodePos?: string | null;
  kecamatan?: {
    id: string;
    nama: string;
    kabupaten?: {
      id: string;
      nama: string;
      provinsi?: {
        id: string;
        nama: string;
      };
    };
  } | null;
}

/* =========================
   PENDUDUK TYPES
========================= */
export interface PendudukItem {
  id: number;
  jenisIdentitas?: JenisIdentitas;
  nik?: string | null;
  noIdentitasLain?: string | null;
  noKk?: string | null;
  namaLengkap: string;
  namaIbuKandung?: string | null;
  tempatLahir?: string | null;
  tanggalLahir?: string | null;
  jenisKelamin: JenisKelamin;
  golonganDarah?: GolonganDarah | null;
  rhesus?: RhesusDarah | null;
  statusPerkawinan?: StatusPerkawinan | null;
  kewarganegaraan?: Kewarganegaraan;
  statusHidup?: StatusHidup;
  tanggalMeninggal?: string | null;
  alamatKtp?: string | null;
  rt?: string | null;
  rw?: string | null;
  kodePos?: string | null;
  noTelepon?: string | null;
  email?: string | null;
  idKelurahan?: string | null;
  kelurahan?: KelurahanRelation | null;
  agamaId?: number | null;
  agama?: Pick<MasterReferenceItem, "id" | "nama"> | null;
  pendidikanId?: number | null;
  pendidikan?: Pick<MasterReferenceItem, "id" | "nama"> | null;
  pekerjaanId?: number | null;
  pekerjaan?: Pick<MasterReferenceItem, "id" | "nama"> | null;
  sukuId?: number | null;
  suku?: Pick<MasterReferenceItem, "id" | "nama"> | null;
  ihsPatientId?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreatePendudukPayload {
  jenisIdentitas?: JenisIdentitas;
  nik?: string;
  noIdentitasLain?: string;
  noKk?: string;
  namaLengkap: string;
  namaIbuKandung?: string;
  tempatLahir?: string;
  tanggalLahir?: string;
  jenisKelamin: JenisKelamin;
  golonganDarah?: GolonganDarah;
  rhesus?: RhesusDarah;
  statusPerkawinan?: StatusPerkawinan;
  kewarganegaraan?: Kewarganegaraan;
  statusHidup?: StatusHidup;
  tanggalMeninggal?: string;
  alamatKtp?: string;
  rt?: string;
  rw?: string;
  kodePos?: string;
  noTelepon?: string;
  email?: string;
  idKelurahan?: string;
  agamaId?: number;
  pendidikanId?: number;
  pekerjaanId?: number;
  sukuId?: number;
  ihsPatientId?: string;
}

export type UpdatePendudukPayload = Partial<CreatePendudukPayload>;

export interface QueryPendudukParams {
  page?: number;
  limit?: number;
  search?: string;
  jenisKelamin?: JenisKelamin | "";
  idKelurahan?: string;
  sortBy?: "id" | "namaLengkap" | "nik" | "createdAt";
  sortType?: "ASC" | "DESC";
}

/* =========================
   DOKTER TYPES
========================= */
export interface DokterPegawaiSummary {
  id: number;
  nip: string;
  name?: string;
  position?: string | null;
  statusKepegawaian?: StatusKepegawaian | null;
  statusAktif?: StatusAktifPegawai | null;
  unitKerja?: string | null;
  avatar?: string | null;
  pendudukId?: number | null;
  penduduk?: {
    id: number;
    nik?: string | null;
    namaLengkap: string;
  } | null;
}

export interface DokterItem {
  id: number;
  kodeDokter: string;
  pendudukId: number;
  penduduk?: PendudukItem | null;
  pegawaiId?: number | null;
  pegawai?: DokterPegawaiSummary | null;
  gelarDepan?: string | null;
  gelarBelakang?: string | null;
  namaTampilan?: string;
  jenisDokter: JenisDokter;
  spesialisasi?: string | null;
  noStr?: string | null;
  isStrSeumurHidup: boolean;
  strTerbitPada?: string | null;
  strBerlakuSampai?: string | null;
  noSip?: string | null;
  sipTerbitPada?: string | null;
  sipBerlakuSampai?: string | null;
  ihsPractitionerId?: string | null;
  kodeBpjs?: string | null;
  status: MasterStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreatePegawaiForDokterPayload {
  nip: string;
  name?: string;
  email?: string;
  phoneNumber?: string;
  position?: string;
  statusKepegawaian?: StatusKepegawaian;
  statusAktif?: StatusAktifPegawai;
  unitKerja?: string;
  tanggalMasuk?: string;
  tanggalKeluar?: string;
  bio?: string;
  address?: string;
  idKelurahan?: string;
}

export interface CreateDokterPayload {
  kodeDokter: string;
  pendudukId?: number;
  penduduk?: CreatePendudukPayload;
  pegawaiId?: number;
  pegawai?: CreatePegawaiForDokterPayload;
  gelarDepan?: string;
  gelarBelakang?: string;
  jenisDokter?: JenisDokter;
  spesialisasi?: string;
  noStr?: string;
  isStrSeumurHidup?: boolean;
  strTerbitPada?: string;
  strBerlakuSampai?: string;
  noSip?: string;
  sipTerbitPada?: string;
  sipBerlakuSampai?: string;
  ihsPractitionerId?: string;
  kodeBpjs?: string;
  status?: MasterStatus;
}

export type UpdateDokterPayload = Partial<
  Omit<CreateDokterPayload, "penduduk" | "pegawai">
>;

export interface QueryDokterParams {
  page?: number;
  limit?: number;
  search?: string;
  jenisDokter?: JenisDokter | "";
  spesialisasi?: string;
  unitId?: number;
  status?: MasterStatus | "";
  sortBy?: "id" | "kodeDokter" | "jenisDokter" | "spesialisasi" | "createdAt";
  sortType?: "ASC" | "DESC";
}

export interface AvailablePendudukOption {
  id: number;
  nik?: string | null;
  namaLengkap: string;
  jenisKelamin: JenisKelamin;
  tanggalLahir?: string | null;
}

export interface AvailablePegawaiOption {
  id: number;
  nip: string;
  name: string;
  position?: string | null;
  statusKepegawaian?: StatusKepegawaian | null;
  statusAktif?: StatusAktifPegawai | null;
  pendudukId?: number | null;
  penduduk?: {
    id: number;
    nik?: string | null;
    namaLengkap: string;
  } | null;
}


/* =========================
   PENJAMIN TYPES
========================= */
export interface PenjaminItem {
  id: number;
  kode: string;
  nama: string;
  jenisPenjamin: JenisPenjamin;
  perusahaanInduk?: string | null;
  noTelepon?: string | null;
  email?: string | null;
  alamat?: string | null;
  picNama?: string | null;
  picTelepon?: string | null;
  noPks?: string | null;
  pksBerlakuSampai?: string | null;
  kodeEksternalBpjs?: string | null;
  butuhNoKartu: boolean;
  status: MasterStatus;
  tenantId?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface PenjaminOptionItem {
  id: number;
  kode: string;
  nama: string;
  jenisPenjamin: JenisPenjamin;
  butuhNoKartu: boolean;
  status: MasterStatus;
}

export interface CreatePenjaminPayload {
  kode: string;
  nama: string;
  jenisPenjamin: JenisPenjamin;
  perusahaanInduk?: string;
  noTelepon?: string;
  email?: string;
  alamat?: string;
  picNama?: string;
  picTelepon?: string;
  noPks?: string;
  pksBerlakuSampai?: string;
  kodeEksternalBpjs?: string;
  butuhNoKartu?: boolean;
  status?: MasterStatus;
}

export type UpdatePenjaminPayload = Partial<CreatePenjaminPayload>;

export interface QueryPenjaminParams {
  page?: number;
  limit?: number;
  search?: string;
  jenisPenjamin?: JenisPenjamin | "";
  status?: MasterStatus | "";
  sortBy?: "id" | "kode" | "nama" | "jenisPenjamin" | "createdAt";
  sortType?: "ASC" | "DESC";
}

/* =========================
   PASIEN & PASIEN PENJAMIN TYPES
========================= */
export interface PasienPenjaminItem {
  id: number;
  pasienId: number;
  penjaminId: number;
  penjamin?: PenjaminItem | PenjaminOptionItem | null;
  noKartu?: string | null;
  kelasHakId?: number | null;
  kelasHak?: KelasItem | KelasOptionItem | null;
  faskesPerujuk?: string | null;
  berlakuSampai?: string | null;
  isUtama: boolean;
  keterangan?: string | null;
  status: MasterStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreatePasienPenjaminPayload {
  penjaminId: number;
  noKartu?: string;
  kelasHakId?: number | null;
  faskesPerujuk?: string;
  berlakuSampai?: string;
  isUtama?: boolean;
  keterangan?: string;
  status?: MasterStatus;
}

export type UpdatePasienPenjaminPayload = Partial<CreatePasienPenjaminPayload>;

export interface PasienItem {
  id: number;
  noRm: string;
  pendudukId: number;
  penduduk?: PendudukItem | null;
  pendudukIbuId?: number | null;
  pendudukIbu?: Partial<PendudukItem> | null;
  isBayiBaruLahir: boolean;
  isIdentitasTidakDiketahui: boolean;
  alamatSamaKtp: boolean;
  alamatDomisili?: string | null;
  idKelurahanDomisili?: string | null;
  kelurahanDomisili?: KelurahanRelation | null;
  rtDomisili?: string | null;
  rwDomisili?: string | null;
  namaPj?: string | null;
  hubunganPj?: HubunganPenanggungJawab | null;
  noHpPj?: string | null;
  alamatPj?: string | null;
  catatanPenting?: string | null;
  status: MasterStatus;
  penjaminList?: PasienPenjaminItem[];
  penjaminUtama?: PasienPenjaminItem | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface PasienLookupItem {
  id: number;
  noRm: string;
  pendudukId: number;
  isBayiBaruLahir: boolean;
  isIdentitasTidakDiketahui: boolean;
  status: MasterStatus;
  penduduk?: Pick<
    PendudukItem,
    | "id"
    | "jenisIdentitas"
    | "nik"
    | "noIdentitasLain"
    | "namaLengkap"
    | "tanggalLahir"
    | "jenisKelamin"
    | "noTelepon"
    | "statusHidup"
  > | null;
  penjaminList?: PasienPenjaminItem[];
  penjaminUtama?: PasienPenjaminItem | null;
}

export interface CreatePasienPayload {
  noRm?: string;
  formatNoRm?: FormatNoRm | string;
  pendudukId?: number;
  penduduk?: CreatePendudukPayload;
  pendudukIbuId?: number;
  isBayiBaruLahir?: boolean;
  isIdentitasTidakDiketahui?: boolean;
  alamatSamaKtp?: boolean;
  alamatDomisili?: string;
  idKelurahanDomisili?: string;
  rtDomisili?: string;
  rwDomisili?: string;
  namaPj?: string;
  hubunganPj?: HubunganPenanggungJawab;
  noHpPj?: string;
  alamatPj?: string;
  catatanPenting?: string;
  status?: MasterStatus;
  penjaminList?: CreatePasienPenjaminPayload[];
}

export type UpdatePasienPayload = Partial<
  Omit<CreatePasienPayload, "penduduk" | "formatNoRm" | "penjaminList">
>;

export interface QueryPasienParams {
  page?: number;
  limit?: number;
  search?: string;
  penjaminId?: number;
  jenisPenjamin?: JenisPenjamin | "";
  kelasHakId?: number;
  isBayiBaruLahir?: boolean | "";
  status?: MasterStatus | "";
  sortBy?: "id" | "noRm" | "createdAt";
  sortType?: "ASC" | "DESC";
}

/* =========================
   TENANT SETTINGS TYPES
========================= */
export type TenantNoRmPresetKode = "PLAIN_8" | "PLAIN_4" | "DASH_6" | "CUSTOM";

export interface TenantNoRmSetting {
  mode: "PRESET" | "CUSTOM";
  presetKode: TenantNoRmPresetKode;
  jumlahDigit: number;
  prefix: string | null;
  suffix: string | null;
  panjangBlok: number | null;
  pemisahBlok: "-" | "." | "/" | null;
  izinkanPilihFormatDiPendaftaran: boolean;
}

export interface TenantPendaftaranSetting {
  judulHalaman: string;
  subjudulHalaman: string;
  judulHalamanSukses: string;
  subjudulHalamanSukses: string;
}

export interface TenantSettingsConfig {
  noRm: TenantNoRmSetting;
  pendaftaran: TenantPendaftaranSetting;
  noRmFormat?: FormatNoRm;
  [key: string]: unknown;
}

export interface TenantSettingsResponse {
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  settings: TenantSettingsConfig;
  previewNoRm: string;
}

export interface UpdateTenantSettingsPayload {
  noRm?: Partial<TenantNoRmSetting>;
  pendaftaran?: Partial<TenantPendaftaranSetting>;
}

export const DEFAULT_TENANT_SETTINGS: TenantSettingsConfig = {
  noRm: {
    mode: "PRESET",
    presetKode: "PLAIN_8",
    jumlahDigit: 8,
    prefix: null,
    suffix: null,
    panjangBlok: null,
    pemisahBlok: null,
    izinkanPilihFormatDiPendaftaran: false,
  },
  pendaftaran: {
    judulHalaman: "Pendaftaran Kunjungan Pasien",
    subjudulHalaman:
      "Formulir terpadu pendaftaran pasien baru maupun pasien lama (pilih pasien lama & dokter melalui popup)",
    judulHalamanSukses: "Informasi Pasien yang Didaftarkan",
    subjudulHalamanSukses:
      "Ringkasan hasil registrasi kunjungan pasien beserta opsi cetak nomor antrean dan slip pendaftaran",
  },
};

/* =========================
   KELAS PERAWATAN TYPES
========================= */
export interface KelasItem {
  id: number;
  kode: string;
  nama: string;
  urutan: number;
  kodeBpjsAplicare?: string | null;
  tarifAkomodasi?: string | number | null;
  keterangan?: string | null;
  status: MasterStatus;
  tenantId?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface KelasOptionItem {
  id: number;
  kode: string;
  nama: string;
  urutan: number;
  kodeBpjsAplicare?: string | null;
  tarifAkomodasi?: string | number | null;
}

export interface CreateKelasPayload {
  kode: string;
  nama: string;
  urutan?: number;
  kodeBpjsAplicare?: string;
  tarifAkomodasi?: number;
  keterangan?: string;
  status?: MasterStatus;
}

export type UpdateKelasPayload = Partial<CreateKelasPayload>;

export interface QueryKelasParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: MasterStatus | "";
  sortBy?: "id" | "kode" | "nama" | "urutan" | "createdAt";
  sortType?: "ASC" | "DESC";
}

/* =========================
   UNIT PELAYANAN TYPES
========================= */
export interface UnitParentSummary {
  id: number;
  kode: string;
  nama: string;
}

export interface UnitKelasSummary {
  id: number;
  kode: string;
  nama: string;
}

export interface UnitItem {
  id: number;
  kode: string;
  nama: string;
  jenisUnit: JenisUnit;
  parentId?: number | null;
  parent?: UnitParentSummary | null;
  kelasDefaultId?: number | null;
  kelasDefault?: UnitKelasSummary | null;
  gedung?: string | null;
  lantai?: string | null;
  noTeleponEkstensi?: string | null;
  kodeBpjsPoli?: string | null;
  ihsLocationId?: string | null;
  isTersediaBed: boolean;
  keterangan?: string | null;
  status: MasterStatus;
  tenantId?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface UnitOptionItem {
  id: number;
  kode: string;
  nama: string;
  jenisUnit: JenisUnit;
  parentId?: number | null;
  kelasDefaultId?: number | null;
  isTersediaBed: boolean;
  kelasDefault?: UnitKelasSummary | null;
}

export interface QueryUnitOptionsParams {
  search?: string;
  jenisUnit?: JenisUnit | "";
  isTersediaBed?: boolean;
}

export interface CreateUnitPayload {
  kode: string;
  nama: string;
  jenisUnit: JenisUnit;
  parentId?: number | null;
  kelasDefaultId?: number | null;
  gedung?: string;
  lantai?: string;
  noTeleponEkstensi?: string;
  kodeBpjsPoli?: string;
  ihsLocationId?: string;
  isTersediaBed?: boolean;
  keterangan?: string;
  status?: MasterStatus;
}

export type UpdateUnitPayload = Partial<CreateUnitPayload>;

export interface QueryUnitParams {
  page?: number;
  limit?: number;
  search?: string;
  jenisUnit?: JenisUnit | "";
  isTersediaBed?: boolean | "";
  status?: MasterStatus | "";
  sortBy?: "id" | "kode" | "nama" | "jenisUnit" | "createdAt";
  sortType?: "ASC" | "DESC";
}

/* =========================
   BED (TEMPAT TIDUR) TYPES
========================= */
export interface BedUnitSummary {
  id: number;
  kode: string;
  nama: string;
  jenisUnit?: JenisUnit;
}

export interface BedKelasSummary {
  id: number;
  kode: string;
  nama: string;
  urutan?: number;
  kodeBpjsAplicare?: string | null;
}

export interface BedItem {
  id: number;
  kode: string;
  nama: string;
  unitId: number;
  unit?: BedUnitSummary | null;
  kelasId: number;
  kelas?: BedKelasSummary | null;
  namaKamar?: string | null;
  statusKetersediaan: StatusKetersediaanBed;
  isIsolasi: boolean;
  ihsLocationId?: string | null;
  keterangan?: string | null;
  status: MasterStatus;
  tenantId?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface BedOptionItem {
  id: number;
  kode: string;
  nama: string;
  namaKamar?: string | null;
  unitId: number;
  kelasId: number;
  isIsolasi: boolean;
  statusKetersediaan: StatusKetersediaanBed;
  unit?: BedUnitSummary | null;
  kelas?: BedKelasSummary | null;
}

export interface BedSummaryItem {
  unitId: number;
  unitKode: string;
  unitNama: string;
  kelasId: number;
  kelasKode: string;
  kelasNama: string;
  totalBed: number;
  kosong: number;
  terisi: number;
  booking: number;
  pembersihan: number;
  perbaikan: number;
}

export interface CreateBedPayload {
  kode: string;
  nama: string;
  unitId: number;
  kelasId: number;
  namaKamar?: string;
  statusKetersediaan?: StatusKetersediaanBed;
  isIsolasi?: boolean;
  ihsLocationId?: string;
  keterangan?: string;
  status?: MasterStatus;
}

export type UpdateBedPayload = Partial<CreateBedPayload>;

export interface UpdateBedStatusPayload {
  statusKetersediaan: StatusKetersediaanBed;
  keterangan?: string;
}

export interface QueryBedParams {
  page?: number;
  limit?: number;
  search?: string;
  unitId?: number;
  kelasId?: number;
  statusKetersediaan?: StatusKetersediaanBed | "";
  isIsolasi?: boolean | "";
  status?: MasterStatus | "";
  sortBy?: "id" | "kode" | "nama" | "namaKamar" | "statusKetersediaan" | "createdAt";
  sortType?: "ASC" | "DESC";
}

/* =========================
   JADWAL DOKTER TYPES
========================= */
export interface JadwalDokterDokterSummary {
  id: number;
  kodeDokter: string;
  gelarDepan?: string | null;
  gelarBelakang?: string | null;
  namaTampilan?: string;
  jenisDokter: JenisDokter;
  spesialisasi?: string | null;
  kodeBpjs?: string | null;
  ihsPractitionerId?: string | null;
  status?: MasterStatus;
  penduduk?: {
    id: number;
    namaLengkap: string;
  } | null;
}

export interface JadwalDokterUnitSummary {
  id: number;
  kode: string;
  nama: string;
  jenisUnit: JenisUnit;
  kodeBpjsPoli?: string | null;
  ihsLocationId?: string | null;
  status?: MasterStatus;
}

export interface JadwalDokterItem {
  id: number;
  dokterId: number;
  dokter?: JadwalDokterDokterSummary | null;
  unitId: number;
  unit?: JadwalDokterUnitSummary | null;
  hari: HariPraktik;
  hariLabel?: string;
  hariUrutan?: number | null;
  kodeHariBpjs?: number | null;
  jamMulai: string;
  jamSelesai: string;
  sesi?: SesiPraktik | null;
  ruangan?: string | null;
  kuotaJkn: number;
  kuotaNonJkn: number;
  kuotaTotal: number;
  durasiPerPasien?: number | null;
  estimasiSlot?: number | null;
  kodeJadwalBpjs?: string | null;
  ihsScheduleId?: string | null;
  keterangan?: string | null;
  status: MasterStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface JadwalDokterWeeklyGroup {
  hari: HariPraktik;
  label: string;
  urutan: number;
  kodeBpjs: number;
  totalJadwal: number;
  items: JadwalDokterItem[];
}

export interface BaseJadwalDokterPayload {
  dokterId: number;
  unitId: number;
  jamMulai: string;
  jamSelesai: string;
  sesi?: SesiPraktik;
  ruangan?: string;
  kuotaJkn?: number;
  kuotaNonJkn?: number;
  kuotaTotal?: number;
  durasiPerPasien?: number;
  kodeJadwalBpjs?: string;
  ihsScheduleId?: string;
  keterangan?: string;
  status?: MasterStatus;
}

export interface CreateJadwalDokterPayload extends BaseJadwalDokterPayload {
  hari: HariPraktik;
}

export interface BulkCreateJadwalDokterPayload extends BaseJadwalDokterPayload {
  hariList: HariPraktik[];
}

export type UpdateJadwalDokterPayload = Partial<CreateJadwalDokterPayload>;

export interface UpdateStatusJadwalDokterPayload {
  status: MasterStatus;
  keterangan?: string;
}

export type JadwalDokterSortField =
  | "id"
  | "hari"
  | "jamMulai"
  | "jamSelesai"
  | "kuotaTotal"
  | "createdAt";

export interface QueryJadwalDokterParams {
  page?: number;
  limit?: number;
  search?: string;
  dokterId?: number;
  unitId?: number;
  hari?: HariPraktik | "";
  sesi?: SesiPraktik | "";
  status?: MasterStatus | "";
  sortBy?: JadwalDokterSortField;
  sortType?: "ASC" | "DESC";
}

export interface QueryJadwalDokterOptionsParams {
  unitId?: number;
  dokterId?: number;
  hari?: HariPraktik | "";
  tanggal?: string;
  sesi?: SesiPraktik | "";
  search?: string;
}

export interface QueryJadwalDokterMingguanParams {
  unitId?: number;
  dokterId?: number;
  sesi?: SesiPraktik | "";
  search?: string;
}

/* =========================
   TRANSAKSI PENDAFTARAN TYPES
========================= */
export enum JenisLayananPendaftaran {
  RAWAT_JALAN = "RAWAT_JALAN",
  RAWAT_INAP = "RAWAT_INAP",
  IGD = "IGD",
  INTENSIVE = "INTENSIVE",
}

export enum StatusKunjungan {
  TERDAFTAR = "TERDAFTAR",
  DALAM_PELAYANAN = "DALAM_PELAYANAN",
  DIRAWAT = "DIRAWAT",
  SELESAI = "SELESAI",
  BATAL = "BATAL",
}

export enum StatusPembayaranKunjungan {
  BELUM_BAYAR = "BELUM_BAYAR",
  SEBAGIAN = "SEBAGIAN",
  LUNAS = "LUNAS",
  DITANGGUNG_PENJAMIN = "DITANGGUNG_PENJAMIN",
}

export enum TipeHasilLab {
  NUMERIC = "NUMERIC",
  OPTION = "OPTION",
  TEXT = "TEXT",
}

export enum JenisKelaminRujukanLab {
  ALL = "ALL",
  LAKI_LAKI = "L",
  PEREMPUAN = "P",
}

export enum FlagHasilLab {
  NORMAL = "NORMAL",
  LOW = "LOW",
  HIGH = "HIGH",
  CRITICAL_LOW = "CRITICAL_LOW",
  CRITICAL_HIGH = "CRITICAL_HIGH",
  ABNORMAL = "ABNORMAL",
}

export enum StatusPenunjangLab {
  DIPROSES = "DIPROSES",
  SELESAI_INPUT = "SELESAI_INPUT",
  TERVERIFIKASI = "TERVERIFIKASI",
  BATAL = "BATAL",
}

export enum StatusPenempatanUnit {
  AKTIF = "AKTIF",
  SELESAI = "SELESAI",
  BATAL = "BATAL",
}

export enum JenisPerpindahanUnit {
  PENDAFTARAN_AWAL = "PENDAFTARAN_AWAL",
  MUTASI_RAJAL = "MUTASI_RAJAL",
  ADMISI_RANAP = "ADMISI_RANAP",
  MUTASI_RANAP = "MUTASI_RANAP",
  PINDAH_BED = "PINDAH_BED",
  GANTI_DPJP = "GANTI_DPJP",
  BATAL_RANAP = "BATAL_RANAP",
}

export enum SkemaKelasRanap {
  SESUAI_HAK = "SESUAI_HAK",
  TITIP_KELAS = "TITIP_KELAS",
  NAIK_KELAS_APS = "NAIK_KELAS_APS",
  NAIK_KELAS_MEDIS = "NAIK_KELAS_MEDIS",
  TURUN_KELAS = "TURUN_KELAS",
}

export type MutasiFlowMode =
  | "MUTASI_RAJAL"
  | "ADMISI_RANAP"
  | "PINDAH_BED"
  | "MUTASI_RANAP"
  | "GANTI_DPJP";

export type RajalMutasiIntensi = "KONSUL" | "KOREKSI";

export type StatusBedAsalKeluar =
  | StatusKetersediaanBed.PEMBERSIHAN
  | StatusKetersediaanBed.KOSONG;

export enum CaraMasukPasien {
  DATANG_SENDIRI = "DATANG_SENDIRI",
  RUJUKAN_FKTP = "RUJUKAN_FKTP",
  RUJUKAN_RS_LAIN = "RUJUKAN_RS_LAIN",
  IGD = "IGD",
  KONTROL = "KONTROL",
  LAINNYA = "LAINNYA",
}

export enum CaraKeluarPasien {
  PULANG_SEMBUH = "PULANG_SEMBUH",
  PULANG_PAKSA = "PULANG_PAKSA",
  DIRUJUK = "DIRUJUK",
  MENINGGAL = "MENINGGAL",
  LAINNYA = "LAINNYA",
}

export const JENIS_LAYANAN_PENDAFTARAN_OPTIONS: SelectOption<JenisLayananPendaftaran>[] = [
  { value: JenisLayananPendaftaran.RAWAT_JALAN, label: "Rawat Jalan" },
  { value: JenisLayananPendaftaran.RAWAT_INAP, label: "Rawat Inap" },
  { value: JenisLayananPendaftaran.IGD, label: "IGD (Gawat Darurat)" },
  { value: JenisLayananPendaftaran.INTENSIVE, label: "Intensive (ICU/NICU)" },
];

export const STATUS_KUNJUNGAN_OPTIONS: SelectOption<StatusKunjungan>[] = [
  { value: StatusKunjungan.TERDAFTAR, label: "Terdaftar" },
  { value: StatusKunjungan.DALAM_PELAYANAN, label: "Dalam Pelayanan" },
  { value: StatusKunjungan.DIRAWAT, label: "Sedang Dirawat" },
  { value: StatusKunjungan.SELESAI, label: "Selesai / Pulang" },
  { value: StatusKunjungan.BATAL, label: "Dibatalkan" },
];

export const CARA_MASUK_PASIEN_OPTIONS: SelectOption<CaraMasukPasien>[] = [
  { value: CaraMasukPasien.DATANG_SENDIRI, label: "Datang Sendiri" },
  { value: CaraMasukPasien.RUJUKAN_FKTP, label: "Rujukan FKTP / Puskesmas" },
  { value: CaraMasukPasien.RUJUKAN_RS_LAIN, label: "Rujukan Rumah Sakit Lain" },
  { value: CaraMasukPasien.IGD, label: "Masuk Melalui IGD" },
  { value: CaraMasukPasien.KONTROL, label: "Kontrol Ulang" },
  { value: CaraMasukPasien.LAINNYA, label: "Lainnya" },
];

export const CARA_KELUAR_PASIEN_OPTIONS: SelectOption<CaraKeluarPasien>[] = [
  { value: CaraKeluarPasien.PULANG_SEMBUH, label: "Pulang / Sembuh" },
  { value: CaraKeluarPasien.PULANG_PAKSA, label: "Pulang Atas Permintaan Sendiri" },
  { value: CaraKeluarPasien.DIRUJUK, label: "Dirujuk ke Fasilitas Lain" },
  { value: CaraKeluarPasien.MENINGGAL, label: "Meninggal Dunia" },
  { value: CaraKeluarPasien.LAINNYA, label: "Lainnya" },
];

export const JENIS_PERPINDAHAN_UNIT_OPTIONS: SelectOption<JenisPerpindahanUnit>[] = [
  { value: JenisPerpindahanUnit.PENDAFTARAN_AWAL, label: "Pendaftaran Awal" },
  { value: JenisPerpindahanUnit.MUTASI_RAJAL, label: "Mutasi Poliklinik" },
  { value: JenisPerpindahanUnit.ADMISI_RANAP, label: "Admisi Rawat Inap" },
  { value: JenisPerpindahanUnit.MUTASI_RANAP, label: "Mutasi Ruang Ranap" },
  { value: JenisPerpindahanUnit.PINDAH_BED, label: "Pindah Tempat Tidur" },
  { value: JenisPerpindahanUnit.GANTI_DPJP, label: "Ganti DPJP" },
  { value: JenisPerpindahanUnit.BATAL_RANAP, label: "Batal Rawat Inap" },
];

export const SKEMA_KELAS_RANAP_OPTIONS: SelectOption<SkemaKelasRanap>[] = [
  { value: SkemaKelasRanap.SESUAI_HAK, label: "Sesuai Hak Kelas Penjamin" },
  { value: SkemaKelasRanap.TITIP_KELAS, label: "Titip Kelas (Hak Penjamin Tetap)" },
  { value: SkemaKelasRanap.NAIK_KELAS_APS, label: "Naik Kelas (Atas Permintaan Sendiri / APS)" },
  { value: SkemaKelasRanap.NAIK_KELAS_MEDIS, label: "Indikasi Medis (ICU / Isolasi / Khusus)" },
  { value: SkemaKelasRanap.TURUN_KELAS, label: "Turun Kelas Perawatan" },
];

export const ACTIVE_KUNJUNGAN_STATUSES: ReadonlySet<string> = new Set([
  StatusKunjungan.TERDAFTAR,
  StatusKunjungan.DALAM_PELAYANAN,
  StatusKunjungan.DIRAWAT,
]);

export const INPATIENT_LAYANAN_SET: ReadonlySet<string> = new Set([
  JenisLayananPendaftaran.RAWAT_INAP,
  JenisLayananPendaftaran.INTENSIVE,
]);

export const REGISTRABLE_UNIT_JENIS_TO_LAYANAN: Partial<
  Record<JenisUnit, JenisLayananPendaftaran>
> = {
  [JenisUnit.RAWAT_JALAN]: JenisLayananPendaftaran.RAWAT_JALAN,
  [JenisUnit.RAWAT_INAP]: JenisLayananPendaftaran.RAWAT_INAP,
  [JenisUnit.IGD]: JenisLayananPendaftaran.IGD,
  [JenisUnit.INTENSIVE]: JenisLayananPendaftaran.INTENSIVE,
};

export function isActiveKunjunganStatus(status?: string | null): boolean {
  return Boolean(status && ACTIVE_KUNJUNGAN_STATUSES.has(status));
}

export function isInpatientLayanan(jenis?: string | null): boolean {
  return Boolean(jenis && INPATIENT_LAYANAN_SET.has(jenis));
}

export function getJenisLayananBadgeClass(jenis?: string | null): string {
  switch (jenis) {
    case JenisLayananPendaftaran.RAWAT_JALAN:
      return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25";
    case JenisLayananPendaftaran.RAWAT_INAP:
      return "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25";
    case JenisLayananPendaftaran.IGD:
      return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25";
    case JenisLayananPendaftaran.INTENSIVE:
      return "bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/25";
    default:
      return "bg-base-200 text-base-content/70 border-base-content/15";
  }
}

export function getStatusKunjunganBadgeClass(status?: string | null): string {
  switch (status) {
    case StatusKunjungan.TERDAFTAR:
      return "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25";
    case StatusKunjungan.DALAM_PELAYANAN:
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25";
    case StatusKunjungan.DIRAWAT:
      return "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/25";
    case StatusKunjungan.SELESAI:
      return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25";
    case StatusKunjungan.BATAL:
      return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25";
    default:
      return "bg-base-200 text-base-content/70 border-base-content/15";
  }
}

export function getStatusPenempatanBadgeClass(status?: string | null): string {
  switch (status) {
    case StatusPenempatanUnit.AKTIF:
      return "bg-primary/10 text-primary border-primary/25";
    case StatusPenempatanUnit.SELESAI:
      return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25";
    case StatusPenempatanUnit.BATAL:
      return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25";
    default:
      return "bg-base-200 text-base-content/70 border-base-content/15";
  }
}

export interface JadwalDokterKuotaInfo {
  kuotaJkn: number;
  terpakaiJkn: number;
  sisaKuotaJkn: number | null;
  kuotaNonJkn: number;
  terpakaiNonJkn: number;
  sisaKuotaNonJkn: number | null;
  kuotaTotal: number;
  terpakaiTotal: number;
  sisaKuotaTotal: number | null;
  isUnlimited: boolean;
  isPenuh: boolean;
  alasanPenuh: string | null;
}

export interface JadwalDokterTersediaItem extends JadwalDokterItem {
  tanggal: string;
  kuotaInfo: JadwalDokterKuotaInfo;
}

export interface PendaftaranPasienSummary {
  id: number;
  noRm: string;
  isBayiBaruLahir: boolean;
  isIdentitasTidakDiketahui: boolean;
  alamatSamaKtp?: boolean;
  alamatDomisili?: string | null;
  namaPj?: string | null;
  hubunganPj?: HubunganPenanggungJawab | null;
  noHpPj?: string | null;
  penduduk?: {
    id: number;
    nik?: string | null;
    noIdentitasLain?: string | null;
    namaLengkap: string;
    tempatLahir?: string | null;
    tanggalLahir?: string | null;
    jenisKelamin?: JenisKelamin;
    noTelepon?: string | null;
    alamatKtp?: string | null;
  } | null;
}

export interface PendaftaranUnitSummary {
  id: number;
  kode: string;
  nama: string;
  jenisUnit: JenisUnit;
}

export interface PendaftaranDokterSummary {
  id: number;
  kodeDokter: string;
  gelarDepan?: string | null;
  gelarBelakang?: string | null;
  namaTampilan?: string;
  spesialisasi?: string | null;
  penduduk?: {
    id: number;
    namaLengkap: string;
  } | null;
}

export interface PendaftaranJadwalSummary {
  id: number;
  hari: HariPraktik;
  jamMulai: string;
  jamSelesai: string;
  sesi?: SesiPraktik | null;
  ruangan?: string | null;
}

export interface PendaftaranKelasSummary {
  id: number;
  kode: string;
  nama: string;
  urutan?: number;
}

export interface PendaftaranBedSummary {
  id: number;
  kode: string;
  nama: string;
  namaKamar?: string | null;
  statusKetersediaan?: StatusKetersediaanBed;
}

export interface PendaftaranPenjaminSummary {
  id: number;
  kode: string;
  nama: string;
  jenisPenjamin: JenisPenjamin;
}

export interface PendaftaranPenjaminItem {
  id: number;
  pendaftaranId: number;
  urutan: number;
  isUtama: boolean;
  jenisPenjamin: JenisPenjamin;
  penjaminId?: number | null;
  penjamin?: PendaftaranPenjaminSummary | null;
  pasienPenjaminId?: number | null;
  pasienPenjamin?: PasienPenjaminItem | null;
  namaPenjaminSnapshot: string;
  noKartuSnapshot?: string | null;
  kelasHakIdSnapshot?: number | null;
  kelasHakSnapshot?: PendaftaranKelasSummary | null;
  noSep?: string | null;
  noRujukan?: string | null;
  keterangan?: string | null;
}

export interface CreatePendaftaranPenjaminItemPayload {
  urutan?: number;
  isUtama?: boolean;
  jenisPenjamin?: JenisPenjamin;
  penjaminId?: number;
  pasienPenjaminId?: number;
  noKartu?: string;
  kelasHakId?: number;
  faskesPerujuk?: string;
  berlakuSampai?: string;
  simpanKeProfilPasien?: boolean;
  noSep?: string;
  noRujukan?: string;
  keterangan?: string;
}

export interface UpdatePenjaminPendaftaranPayload {
  penjaminList: CreatePendaftaranPenjaminItemPayload[];
}

export interface PendaftaranUnitHistoryItem {
  id: number;
  pendaftaranId: number;
  urutan: number;
  tanggalKunjungan: string;
  jenisPerpindahan: JenisPerpindahanUnit;
  unitAsalId?: number | null;
  unitAsal?: PendaftaranUnitSummary | null;
  kelasAsalId?: number | null;
  kelasAsal?: PendaftaranKelasSummary | null;
  bedAsalId?: number | null;
  bedAsal?: PendaftaranBedSummary | null;
  dokterAsalId?: number | null;
  dokterAsal?: PendaftaranDokterSummary | null;
  unitTujuanId: number;
  unitTujuan?: PendaftaranUnitSummary | null;
  jenisLayananTujuan: JenisLayananPendaftaran;
  kelasTujuanId?: number | null;
  kelasTujuan?: PendaftaranKelasSummary | null;
  bedTujuanId?: number | null;
  bedTujuan?: PendaftaranBedSummary | null;
  dokterTujuanId: number;
  dokterTujuan?: PendaftaranDokterSummary | null;
  jadwalDokterId?: number | null;
  jadwalDokter?: PendaftaranJadwalSummary | null;
  noAntrean?: number | null;
  kodeAntrean?: string | null;
  waktuMasuk: string;
  waktuKeluar?: string | null;
  durasiMenit?: number;
  statusPenempatan: StatusPenempatanUnit;
  alasan?: string | null;
  catatan?: string | null;
  diprosesOlehId?: number | null;
}

export interface PendaftaranItem {
  id: number;
  noRegistrasi: string;
  pasienId: number;
  pasien?: PendaftaranPasienSummary | null;
  tanggalKunjungan: string;
  waktuDaftar: string;
  jenisLayananAwal: JenisLayananPendaftaran;
  jenisLayananSaatIni: JenisLayananPendaftaran;
  unitSaatIniId: number;
  unitSaatIni?: PendaftaranUnitSummary | null;
  dokterSaatIniId: number;
  dokterSaatIni?: PendaftaranDokterSummary | null;
  jadwalDokterSaatIniId?: number | null;
  jadwalDokterSaatIni?: PendaftaranJadwalSummary | null;
  kelasSaatIniId?: number | null;
  kelasSaatIni?: PendaftaranKelasSummary | null;
  bedSaatIniId?: number | null;
  bedSaatIni?: PendaftaranBedSummary | null;
  noAntreanSaatIni?: number | null;
  kodeAntreanSaatIni?: string | null;
  caraMasuk: CaraMasukPasien;
  asalRujukan?: string | null;
  keluhanUtama?: string | null;
  jenisPenjamin: JenisPenjamin;
  penjaminId?: number | null;
  penjamin?: PendaftaranPenjaminSummary | null;
  pasienPenjaminId?: number | null;
  pasienPenjamin?: PasienPenjaminItem | null;
  namaPenjaminSnapshot: string;
  noKartuSnapshot?: string | null;
  kelasHakIdSnapshot?: number | null;
  kelasHakSnapshot?: PendaftaranKelasSummary | null;
  noSep?: string | null;
  noRujukan?: string | null;
  statusKunjungan: StatusKunjungan;
  statusPembayaran?: StatusPembayaranKunjungan;
  waktuKeluar?: string | null;
  caraKeluar?: CaraKeluarPasien | null;
  alasanBatal?: string | null;
  catatan?: string | null;
  ihsEncounterId?: string | null;
  createdAt?: string;
  updatedAt?: string;
  historyUnit?: PendaftaranUnitHistoryItem[];
  penjaminList?: PendaftaranPenjaminItem[];
}

export interface CreatePendaftaranPayload {
  pasienId?: number;
  pasienBaru?: CreatePasienPayload;
  tanggalKunjungan?: string;
  unitId: number;
  jadwalDokterId?: number;
  dokterId?: number;
  bedId?: number;
  jenisPenjamin?: JenisPenjamin;
  penjaminId?: number;
  pasienPenjaminId?: number;
  noKartu?: string;
  kelasHakId?: number;
  faskesPerujuk?: string;
  berlakuSampai?: string;
  simpanKeProfilPasien?: boolean;
  noSep?: string;
  noRujukan?: string;
  penjaminList?: CreatePendaftaranPenjaminItemPayload[];
  caraMasuk?: CaraMasukPasien;
  asalRujukan?: string;
  keluhanUtama?: string;
  catatan?: string;
  ihsEncounterId?: string;
}

export interface MutasiPendaftaranPayload {
  unitTujuanId: number;
  jadwalDokterId?: number;
  dokterTujuanId?: number;
  bedTujuanId?: number;
  tanggalMutasi?: string;
  alasan?: string;
  catatan?: string;
}

export interface SelesaiPendaftaranPayload {
  caraKeluar?: CaraKeluarPasien;
  waktuKeluar?: string;
  catatan?: string;
}

export interface BatalPendaftaranPayload {
  alasan: string;
  catatan?: string;
}

export interface BatalRanapPayload {
  alasan: string;
  catatan?: string;
}

export type PendaftaranSortField =
  | "id"
  | "noRegistrasi"
  | "tanggalKunjungan"
  | "waktuDaftar"
  | "createdAt";

export interface QueryPendaftaranParams {
  page?: number;
  limit?: number;
  search?: string;
  pasienId?: number;
  tanggalDari?: string;
  tanggalSampai?: string;
  jenisLayanan?: JenisLayananPendaftaran | "";
  unitId?: number;
  dokterId?: number;
  penjaminId?: number;
  jenisPenjamin?: JenisPenjamin | "";
  statusKunjungan?: StatusKunjungan | "";
  excludeStatusKunjungan?: StatusKunjungan | "";
  statusPembayaran?: StatusPembayaranKunjungan | "";
  aktifSaja?: boolean | "";
  sortBy?: PendaftaranSortField;
  sortType?: "ASC" | "DESC";
}

export interface QueryJadwalTersediaPendaftaranParams {
  tanggal?: string;
  unitId?: number;
  dokterId?: number;
  sesi?: SesiPraktik | "";
  jenisPenjamin?: JenisPenjamin | "";
  search?: string;
}

/* =========================
   MASTER TARIF TINDAKAN & MATRIKS HARGA TYPES
========================= */
export interface TarifAtributLab {
  spesimen?: string;
  metode?: string;
  butuhPuasa?: boolean;
  estimasiHasilJam?: number;
}

export interface TarifAtributRadiologi {
  modalitas?: string;
  proyeksi?: string;
  butuhKontras?: boolean;
}

export interface TarifAtributKhusus
  extends TarifAtributLab,
    TarifAtributRadiologi {
  catatanTeknis?: string;
}

export interface TarifUnitSummary {
  id: number;
  kode: string;
  nama: string;
  jenisUnit: JenisUnit;
}

export interface TarifPenjaminSummary {
  id: number;
  kode: string;
  nama: string;
  jenisPenjamin: JenisPenjamin;
}

export interface TarifKelasSummary {
  id: number;
  kode: string;
  nama: string;
  urutan: number;
}

export interface TarifLayananItem {
  id: number;
  tindakanId: number;
  unitId: number | null;
  penjaminId: number | null;
  kelasId: number | null;
  unit?: TarifUnitSummary | null;
  penjamin?: TarifPenjaminSummary | null;
  kelas?: TarifKelasSummary | null;
  jasaSarana: number;
  bhp: number;
  jasaDokter: number;
  jasaNakes: number;
  totalTarif: number;
  berlakuMulai: string;
  berlakuSampai?: string | null;
  keterangan?: string | null;
  status: MasterStatus;
  specificityScore: number;
  specificityLabel: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TarifTindakanItem {
  id: number;
  kode: string;
  nama: string;
  jenisTarif: JenisTarif;
  kelompokTarif?: string | null;
  satuan: string;
  kodeEksternal?: string | null;
  atributKhusus?: TarifAtributKhusus | null;
  keterangan?: string | null;
  status: MasterStatus;
  tenantId?: string | null;
  jumlahTarif?: number;
  jumlahTarifAktif?: number;
  tarifTerendah?: number | null;
  tarifTertinggi?: number | null;
  jasaDokterMin?: number | null;
  jasaDokterMax?: number | null;
  jasaNakesMin?: number | null;
  jasaNakesMax?: number | null;
  daftarHarga?: TarifLayananItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface TarifOptionItem {
  id: number;
  kode: string;
  nama: string;
  jenisTarif: JenisTarif;
  kelompokTarif?: string | null;
  satuan: string;
}

export interface TarifKomponenPayload {
  jasaSarana?: number;
  bhp?: number;
  jasaDokter?: number;
  jasaNakes?: number;
}

export interface CreateTarifTindakanPayload {
  kode: string;
  nama: string;
  jenisTarif: JenisTarif;
  kelompokTarif?: string;
  satuan?: string;
  kodeEksternal?: string;
  atributKhusus?: TarifAtributKhusus;
  keterangan?: string;
  status?: MasterStatus;
  tarifDefault?: TarifKomponenPayload;
  berlakuMulaiDefault?: string;
}

export type UpdateTarifTindakanPayload = Partial<
  Omit<CreateTarifTindakanPayload, "tarifDefault" | "berlakuMulaiDefault">
>;

export interface CreateTarifLayananPayload extends TarifKomponenPayload {
  unitId?: number | null;
  penjaminId?: number | null;
  kelasId?: number | null;
  berlakuMulai?: string;
  berlakuSampai?: string | null;
  keterangan?: string | null;
  status?: MasterStatus;
}

export type UpdateTarifLayananPayload = CreateTarifLayananPayload;

export interface BulkCreateTarifLayananPayload extends TarifKomponenPayload {
  unitIds?: number[];
  penjaminIds?: number[];
  kelasIds?: number[];
  modeDuplikat?: "SKIP" | "OVERWRITE";
  berlakuMulai?: string;
  berlakuSampai?: string | null;
  keterangan?: string | null;
  status?: MasterStatus;
}

export interface BulkCreateTarifLayananResponse {
  createdCount: number;
  updatedCount: number;
  skippedCount: number;
  totalCombos: number;
  tindakan: TarifTindakanItem;
}

export interface QueryTarifParams {
  page?: number;
  limit?: number;
  search?: string;
  jenisTarif?: JenisTarif | "";
  unitId?: number;
  penjaminId?: number;
  kelasId?: number;
  status?: MasterStatus | "";
  sortBy?: "id" | "kode" | "nama" | "jenisTarif" | "createdAt";
  sortType?: "ASC" | "DESC";
}

export interface ResolveTarifParams {
  tindakanId: number;
  unitId?: number;
  penjaminId?: number;
  kelasId?: number;
  tanggal?: string;
}

export interface QueryKatalogTarifParams {
  page?: number;
  limit?: number;
  search?: string;
  jenisTarif?: JenisTarif | "";
  unitId?: number;
  penjaminId?: number;
  kelasId?: number;
  tanggal?: string;
}

export interface TarifKatalogItem {
  id: number;
  kode: string;
  nama: string;
  jenisTarif: JenisTarif;
  kelompokTarif?: string | null;
  satuan: string;
  atributKhusus?: TarifAtributKhusus | null;
  tarifTersedia: boolean;
  tarifEfektif: {
    jasaSarana: number;
    bhp: number;
    jasaDokter: number;
    jasaNakes: number;
    totalTarif: number;
  } | null;
  skorKecocokan: number | null;
  keteranganKecocokan: string;
  ruleMatched?: {
    id: number;
    unitId?: number | null;
    unit?: { id: number; kode: string; nama: string } | null;
    penjaminId?: number | null;
    penjamin?: { id: number; kode: string; nama: string } | null;
    kelasId?: number | null;
    kelas?: { id: number; kode: string; nama: string } | null;
  } | null;
}

export interface TarifResolveResult {
  found: boolean;
  prioritas: string;
  skorKecocokan: number | null;
  keteranganKecocokan: string;
  rule: TarifLayananItem | null;
  rincian: {
    jasaSarana: number;
    bhp: number;
    jasaDokter: number;
    jasaNakes: number;
    totalTarif: number;
  } | null;
  kandidatTerurut: TarifLayananItem[];
  tindakan: TarifOptionItem;
  konteks: {
    tanggal: string;
    unit: { id: number; kode: string; nama: string } | null;
    penjamin: { id: number; kode: string; nama: string } | null;
    kelas: { id: number; kode: string; nama: string } | null;
  };
}

/* =========================
   MASTER PARAMETER LAB & TRANSAKSI PENUNJANG LAB TYPES
========================= */
export const STATUS_PEMBAYARAN_KUNJUNGAN_OPTIONS: SelectOption<StatusPembayaranKunjungan>[] =
  [
    { value: StatusPembayaranKunjungan.BELUM_BAYAR, label: "Belum Bayar" },
    { value: StatusPembayaranKunjungan.SEBAGIAN, label: "Bayar Sebagian" },
    { value: StatusPembayaranKunjungan.LUNAS, label: "Lunas" },
    {
      value: StatusPembayaranKunjungan.DITANGGUNG_PENJAMIN,
      label: "Ditanggung Penjamin",
    },
  ];

export const TIPE_HASIL_LAB_OPTIONS: SelectOption<TipeHasilLab>[] = [
  { value: TipeHasilLab.NUMERIC, label: "Angka (Numerik)" },
  { value: TipeHasilLab.OPTION, label: "Pilihan (Kualitatif)" },
  { value: TipeHasilLab.TEXT, label: "Teks Bebas" },
];

export const STATUS_PENUNJANG_LAB_OPTIONS: SelectOption<StatusPenunjangLab>[] = [
  { value: StatusPenunjangLab.DIPROSES, label: "Diproses" },
  { value: StatusPenunjangLab.SELESAI_INPUT, label: "Selesai Input Hasil" },
  { value: StatusPenunjangLab.TERVERIFIKASI, label: "Terverifikasi" },
  { value: StatusPenunjangLab.BATAL, label: "Dibatalkan" },
];

export function getStatusPembayaranBadgeClass(status?: string | null): string {
  switch (status) {
    case StatusPembayaranKunjungan.BELUM_BAYAR:
      return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25";
    case StatusPembayaranKunjungan.SEBAGIAN:
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25";
    case StatusPembayaranKunjungan.LUNAS:
      return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25";
    case StatusPembayaranKunjungan.DITANGGUNG_PENJAMIN:
      return "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25";
    default:
      return "bg-base-200 text-base-content/70 border-base-content/15";
  }
}

export function getStatusPenunjangLabBadgeClass(status?: string | null): string {
  switch (status) {
    case StatusPenunjangLab.DIPROSES:
      return "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25";
    case StatusPenunjangLab.SELESAI_INPUT:
      return "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/25";
    case StatusPenunjangLab.TERVERIFIKASI:
      return "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/25";
    case StatusPenunjangLab.BATAL:
      return "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/25";
    default:
      return "bg-base-200 text-base-content/70 border-base-content/15";
  }
}

export function getFlagHasilLabBadgeClass(flag?: string | null): string {
  switch (flag) {
    case FlagHasilLab.NORMAL:
      return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30";
    case FlagHasilLab.LOW:
      return "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30";
    case FlagHasilLab.HIGH:
      return "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30";
    case FlagHasilLab.CRITICAL_LOW:
    case FlagHasilLab.CRITICAL_HIGH:
    case FlagHasilLab.ABNORMAL:
      return "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30";
    default:
      return "bg-base-200 text-base-content/70 border-base-content/15";
  }
}

export function getFlagHasilLabLabel(flag?: string | null): string {
  switch (flag) {
    case FlagHasilLab.NORMAL:
      return "Normal";
    case FlagHasilLab.LOW:
      return "Rendah (L)";
    case FlagHasilLab.HIGH:
      return "Tinggi (H)";
    case FlagHasilLab.CRITICAL_LOW:
      return "Kritis Rendah (!)";
    case FlagHasilLab.CRITICAL_HIGH:
      return "Kritis Tinggi (!)";
    case FlagHasilLab.ABNORMAL:
      return "Abnormal";
    default:
      return "-";
  }
}

export interface LabParameterRujukanItem {
  id?: number;
  parameterId?: number;
  jenisKelamin: JenisKelaminRujukanLab;
  usiaMinHari: number;
  usiaMaxHari: number;
  labelUsia?: string | null;
  nilaiMin?: string | number | null;
  nilaiMax?: string | number | null;
  kritisMin?: string | number | null;
  kritisMax?: string | number | null;
  nilaiNormalText?: string | null;
  keterangan?: string | null;
}

export interface LabParameterItem {
  id: number;
  kode: string;
  nama: string;
  grup?: string | null;
  satuan?: string | null;
  tipeHasil: TipeHasilLab;
  opsiPilihan?: string[] | null;
  desimal: number;
  metode?: string | null;
  loincCode?: string | null;
  urutanDefault: number;
  keterangan?: string | null;
  status: MasterStatus;
  rujukanList?: LabParameterRujukanItem[];
  jumlahTindakan?: number;
}

export interface CreateLabParameterPayload {
  kode: string;
  nama: string;
  grup?: string;
  satuan?: string;
  tipeHasil?: TipeHasilLab;
  opsiPilihan?: string[];
  desimal?: number;
  metode?: string;
  loincCode?: string;
  urutanDefault?: number;
  keterangan?: string;
  status?: MasterStatus;
  rujukanList?: LabParameterRujukanItem[];
}

export type UpdateLabParameterPayload = Partial<CreateLabParameterPayload>;

export interface QueryLabParameterParams {
  page?: number;
  limit?: number;
  search?: string;
  grup?: string;
  tipeHasil?: TipeHasilLab | "";
  status?: MasterStatus | "";
  sortBy?: "id" | "kode" | "nama" | "grup" | "urutanDefault" | "createdAt";
  sortType?: "ASC" | "DESC";
}

export interface LabTindakanOverviewItem {
  id: number;
  kode: string;
  nama: string;
  kelompokTarif?: string | null;
  satuan: string;
  status: MasterStatus;
  jumlahParameter: number;
}

export interface LabTindakanParameterMappingItem {
  id?: number;
  tindakanId?: number;
  parameterId: number;
  urutan: number;
  subGrupLabel?: string | null;
  isWajib: boolean;
  parameter?: LabParameterItem;
}

export interface LabTindakanMappingResponse {
  tindakan: TarifTindakanItem;
  items: LabTindakanParameterMappingItem[];
}

export interface QuickAddParameterToTindakanPayload
  extends CreateLabParameterPayload {
  subGrupLabel?: string;
  isWajib?: boolean;
}

export interface PenunjangLabEligibleKunjunganItem extends PendaftaranItem {
  jumlahOrderLab: number;
}

export interface PreviewTindakanParameterItem {
  parameterId: number | null;
  kode: string;
  nama: string;
  grup?: string | null;
  satuan?: string | null;
  tipeHasil: TipeHasilLab;
  opsiPilihan?: string[] | null;
  desimal: number;
  isWajib: boolean;
  urutan: number;
  isStandaloneDirect?: boolean;
  rujukan?: {
    id: number | null;
    jenisKelamin: string;
    labelUsia?: string | null;
    nilaiMin: number | null;
    nilaiMax: number | null;
    kritisMin: number | null;
    kritisMax: number | null;
    nilaiNormalText?: string | null;
    displayText: string;
  } | null;
}

export interface PreviewTindakanLabBlock {
  tindakan: {
    id: number;
    kode: string;
    nama: string;
    satuan: string;
    kelompokTarif?: string | null;
  };
  tarifResolved: boolean;
  tarifLayananId: number | null;
  skorKecocokan: number | null;
  keteranganTarif: string;
  rincianTarif: {
    jasaSarana: number;
    bhp: number;
    jasaDokter: number;
    jasaNakes: number;
    totalTarif: number;
  };
  parameters: PreviewTindakanParameterItem[];
}

export interface PenunjangLabPreviewResponse {
  pendaftaran: PendaftaranItem;
  totalTarif: number;
  totalJasaDokter: number;
  totalJasaNakes: number;
  items: PreviewTindakanLabBlock[];
}

export interface PenunjangLabItemDetail {
  id: number;
  tindakanId: number;
  tarifLayananId?: number | null;
  kodeTindakanSnapshot: string;
  namaTindakanSnapshot: string;
  kelompokTarifSnapshot?: string | null;
  satuanSnapshot: string;
  jasaSarana: number;
  bhp: number;
  jasaDokter: number;
  jasaNakes: number;
  tarifSatuan: number;
  qty: number;
  subtotalTarif: number;
  keteranganTarifSnapshot?: string | null;
  urutan: number;
}

export interface PenunjangLabHasilDetail {
  id: number;
  penunjangLabId: number;
  penunjangLabItemId: number;
  parameterId: number | null;
  kodeParameterSnapshot: string;
  namaParameterSnapshot: string;
  grupSnapshot?: string | null;
  satuanSnapshot?: string | null;
  tipeHasilSnapshot: TipeHasilLab;
  opsiPilihanSnapshot?: string[] | null;
  desimalSnapshot: number;
  nilaiRujukanMinSnapshot: number | null;
  nilaiRujukanMaxSnapshot: number | null;
  kritisMinSnapshot: number | null;
  kritisMaxSnapshot: number | null;
  nilaiNormalTextSnapshot?: string | null;
  isWajib: boolean;
  urutan: number;
  hasilNilai?: string | null;
  hasilAngka: number | null;
  flagAbnormal?: FlagHasilLab | null;
  isKritis: boolean;
  catatan?: string | null;
  diinputPada?: string | null;
}

export interface PenunjangLabOrderItem {
  id: number;
  noLab: string;
  pendaftaranId: number;
  pasienId: number;
  pendaftaran?: PendaftaranItem | null;
  pasien?: PendaftaranPasienSummary | null;
  unitPengirim?: { id: number; nama: string } | null;
  unitLabId?: number | null;
  unitLab?: { id: number; nama: string } | null;
  dokterPengirimId?: number | null;
  dokterPengirimNama?: string | null;
  dokterLabId?: number | null;
  dokterLabNama?: string | null;
  petugasLabId?: number | null;
  petugasLab?: {
    id: number;
    name: string;
    nip?: string | null;
    position?: string | null;
  } | null;
  waktuOrder: string;
  waktuSampelDiambil?: string | null;
  waktuHasilSelesai?: string | null;
  waktuVerifikasi?: string | null;
  statusLab: StatusPenunjangLab;
  statusPembayaran: StatusPembayaranKunjungan;
  isCito: boolean;
  diagnosaKlinis?: string | null;
  catatanKlinis?: string | null;
  kesanLab?: string | null;
  alasanBatal?: string | null;
  totalTarif: number;
  totalJasaDokter: number;
  totalJasaNakes: number;
  itemNames?: string[];
  jumlahItem?: number;
  jumlahParameter?: number;
  jumlahTerisi?: number;
  jumlahAbnormal?: number;
  jumlahKritis?: number;
  items?: PenunjangLabItemDetail[];
  hasilList?: PenunjangLabHasilDetail[];
}

export interface CreatePenunjangLabPayload {
  pendaftaranId: number;
  unitLabId?: number | null;
  dokterLabId?: number | null;
  petugasLabId?: number | null;
  isCito?: boolean;
  diagnosaKlinis?: string;
  catatanKlinis?: string;
  kesanLab?: string;
  tindakanIds: number[];
  hasilInputs?: Array<{
    tindakanId: number;
    parameterId?: number | null;
    hasilNilai?: string | null;
    catatan?: string | null;
  }>;
  tandaiSelesaiInput?: boolean;
  idempotencyKey?: string;
  expectedBillingVersion?: number;
}

export interface SaveHasilPenunjangLabPayload {
  dokterLabId?: number | null;
  petugasLabId?: number | null;
  waktuSampelDiambil?: string | null;
  kesanLab?: string | null;
  tandaiSelesaiInput?: boolean;
  hasilList: Array<{
    id: number;
    hasilNilai?: string | null;
    catatan?: string | null;
  }>;
}

export interface QueryEligibleKunjunganLabParams {
  page?: number;
  limit?: number;
  search?: string;
  tanggalDari?: string;
  tanggalSampai?: string;
  filterEligible?: "ALL" | "DIPERIKSA" | "BELUM_BAYAR";
  unitId?: number;
}

export interface QueryPenunjangLabParams {
  page?: number;
  limit?: number;
  search?: string;
  tanggalDari?: string;
  tanggalSampai?: string;
  statusLab?: StatusPenunjangLab | "";
  pendaftaranId?: number;
  isCito?: boolean | "";
  sortBy?: "id" | "noLab" | "waktuOrder" | "statusLab" | "totalTarif";
  sortType?: "ASC" | "DESC";
}

/* =========================
   PELAYANAN KLINIS (ASESMEN PERAWAT & SOAP DOKTER) TYPES
========================= */
export enum TingkatKesadaran {
  COMPOS_MENTIS = "COMPOS_MENTIS",
  APATIS = "APATIS",
  SOMNOLEN = "SOMNOLEN",
  SOPOR = "SOPOR",
  COMA = "COMA",
}

export enum RisikoJatuh {
  TIDAK_BERISIKO = "TIDAK_BERISIKO",
  RENDAH = "RENDAH",
  SEDANG = "SEDANG",
  TINGGI = "TINGGI",
}

export const TINGKAT_KESADARAN_OPTIONS: SelectOption<TingkatKesadaran>[] = [
  { value: TingkatKesadaran.COMPOS_MENTIS, label: "Compos Mentis (Sadar Penuh)" },
  { value: TingkatKesadaran.APATIS, label: "Apatis" },
  { value: TingkatKesadaran.SOMNOLEN, label: "Somnolen" },
  { value: TingkatKesadaran.SOPOR, label: "Sopor" },
  { value: TingkatKesadaran.COMA, label: "Koma" },
];

export const RISIKO_JATUH_OPTIONS: SelectOption<RisikoJatuh>[] = [
  { value: RisikoJatuh.TIDAK_BERISIKO, label: "Tidak Berisiko" },
  { value: RisikoJatuh.RENDAH, label: "Risiko Rendah" },
  { value: RisikoJatuh.SEDANG, label: "Risiko Sedang" },
  { value: RisikoJatuh.TINGGI, label: "Risiko Tinggi" },
];

export interface AsesmenPerawatItem {
  id: number;
  pendaftaranId: number;
  perawatId?: number | null;
  namaPerawat?: string | null;
  waktuAsesmen?: string | null;
  keluhanUtama?: string | null;
  riwayatPenyakitSekarang?: string | null;
  riwayatAlergi?: string | null;
  tekananDarahSistolik?: number | null;
  tekananDarahDiastolik?: number | null;
  nadi?: number | null;
  suhuTubuh?: number | null;
  pernapasan?: number | null;
  spo2?: number | null;
  beratBadan?: number | null;
  tinggiBadan?: number | null;
  kesadaran?: TingkatKesadaran | null;
  skalaNyeri?: number | null;
  risikoJatuh?: RisikoJatuh | null;
  catatanKeperawatan?: string | null;
  updatedAt?: string | null;
}

export interface SaveAsesmenPerawatPayload {
  keluhanUtama?: string;
  riwayatPenyakitSekarang?: string;
  riwayatAlergi?: string;
  tekananDarahSistolik?: number | null;
  tekananDarahDiastolik?: number | null;
  nadi?: number | null;
  suhuTubuh?: number | null;
  pernapasan?: number | null;
  spo2?: number | null;
  beratBadan?: number | null;
  tinggiBadan?: number | null;
  kesadaran?: TingkatKesadaran | "";
  skalaNyeri?: number | null;
  risikoJatuh?: RisikoJatuh | "";
  catatanKeperawatan?: string;
}

export interface SoapDokterItem {
  id: number;
  pendaftaranId: number;
  dokterId?: number | null;
  namaDokter?: string | null;
  waktuPemeriksaan?: string | null;
  subjective: string;
  objective: string;
  assessment: string;
  kodeIcd10?: string | null;
  plan: string;
  instruksiTindakLanjut?: string | null;
  createdAt?: string | null;
}

export interface SaveSoapDokterPayload {
  subjective: string;
  objective: string;
  assessment: string;
  kodeIcd10?: string;
  plan: string;
  instruksiTindakLanjut?: string;
  tandaiDalamPelayanan?: boolean;
}

export interface PelayananKlinisDetailResponse {
  pendaftaranId: number;
  asesmenPerawat?: AsesmenPerawatItem | null;
  soapList: SoapDokterItem[];
}

export interface RiwayatKunjunganPasienItem extends PendaftaranItem {
  ringkasanDiagnosa?: string | null;
  ringkasanKeluhan?: string | null;
}

/* =========================
   BILLING & KASIR TYPES
========================= */
export enum KategoriBillingItem {
  REGISTRASI = "REGISTRASI",
  TINDAKAN = "TINDAKAN",
  LAB = "LAB",
  RADIOLOGI = "RADIOLOGI",
  FARMASI = "FARMASI",
  AKOMODASI = "AKOMODASI",
  BHP = "BHP",
  ADMINISTRASI = "ADMINISTRASI",
  LAINNYA = "LAINNYA",
}

export enum StatusBillingTagihan {
  TERBUKA = "TERBUKA",
  SEBAGIAN = "SEBAGIAN",
  LUNAS = "LUNAS",
  DITANGGUNG_PENJAMIN = "DITANGGUNG_PENJAMIN",
  TUTUP = "TUTUP",
}

export enum StatusBillingItem {
  AKTIF = "AKTIF",
  VOID = "VOID",
}

export enum JenisTransaksiBilling {
  PEMBAYARAN = "PEMBAYARAN",
  DEPOSIT = "DEPOSIT",
  REFUND = "REFUND",
  PELUNASAN_KLAIM = "PELUNASAN_KLAIM",
}

export enum MetodePembayaranBilling {
  TUNAI = "TUNAI",
  QRIS = "QRIS",
  TRANSFER = "TRANSFER",
  EDC_DEBIT = "EDC_DEBIT",
  EDC_KREDIT = "EDC_KREDIT",
  PIUTANG_PENJAMIN = "PIUTANG_PENJAMIN",
}

export enum StatusBillingPembayaran {
  SUKSES = "SUKSES",
  BATAL = "BATAL",
}

export const KATEGORI_BILLING_OPTIONS: SelectOption<KategoriBillingItem>[] = [
  { value: KategoriBillingItem.REGISTRASI, label: "Registrasi" },
  { value: KategoriBillingItem.TINDAKAN, label: "Tindakan Medis" },
  { value: KategoriBillingItem.LAB, label: "Laboratorium" },
  { value: KategoriBillingItem.RADIOLOGI, label: "Radiologi" },
  { value: KategoriBillingItem.FARMASI, label: "Farmasi / Obat" },
  { value: KategoriBillingItem.AKOMODASI, label: "Akomodasi Kamar" },
  { value: KategoriBillingItem.BHP, label: "BHP / Alkes" },
  { value: KategoriBillingItem.ADMINISTRASI, label: "Administrasi" },
  { value: KategoriBillingItem.LAINNYA, label: "Lainnya" },
];

export const STATUS_BILLING_TAGIHAN_OPTIONS: SelectOption<StatusBillingTagihan>[] = [
  { value: StatusBillingTagihan.TERBUKA, label: "Terbuka (Belum Bayar)" },
  { value: StatusBillingTagihan.SEBAGIAN, label: "Dibayar Sebagian" },
  { value: StatusBillingTagihan.LUNAS, label: "Lunas" },
  { value: StatusBillingTagihan.DITANGGUNG_PENJAMIN, label: "Ditanggung Penjamin" },
  { value: StatusBillingTagihan.TUTUP, label: "Billing Dikunci" },
];

export const JENIS_TRANSAKSI_BILLING_OPTIONS: SelectOption<JenisTransaksiBilling>[] = [
  { value: JenisTransaksiBilling.PEMBAYARAN, label: "Pembayaran Tagihan" },
  { value: JenisTransaksiBilling.DEPOSIT, label: "Uang Muka / Deposit" },
  { value: JenisTransaksiBilling.REFUND, label: "Pengembalian / Refund" },
  { value: JenisTransaksiBilling.PELUNASAN_KLAIM, label: "Pelunasan Klaim" },
];

export const METODE_PEMBAYARAN_BILLING_OPTIONS: SelectOption<MetodePembayaranBilling>[] = [
  { value: MetodePembayaranBilling.TUNAI, label: "Tunai (Cash)" },
  { value: MetodePembayaranBilling.QRIS, label: "QRIS" },
  { value: MetodePembayaranBilling.TRANSFER, label: "Transfer Bank" },
  { value: MetodePembayaranBilling.EDC_DEBIT, label: "Kartu Debit (EDC)" },
  { value: MetodePembayaranBilling.EDC_KREDIT, label: "Kartu Kredit (EDC)" },
  { value: MetodePembayaranBilling.PIUTANG_PENJAMIN, label: "Piutang Penjamin" },
];

export interface MetodePembayaranConfig {
  label: string;
  shortLabel: string;
  isNonTunai: boolean;
  requiresCashReceived: boolean;
  requiresReference: boolean;
  referenceLabel: string;
  referencePlaceholder: string;
  supportsProvider: boolean;
  supportsCardLast4: boolean;
  providerOptions: string[];
  allowedTransactionTypes: JenisTransaksiBilling[];
}

export const METODE_PEMBAYARAN_CONFIG: Record<
  MetodePembayaranBilling,
  MetodePembayaranConfig
> = {
  [MetodePembayaranBilling.TUNAI]: {
    label: "Tunai (Cash)",
    shortLabel: "Tunai",
    isNonTunai: false,
    requiresCashReceived: true,
    requiresReference: false,
    referenceLabel: "No. Referensi (Opsional)",
    referencePlaceholder: "Opsional...",
    supportsProvider: false,
    supportsCardLast4: false,
    providerOptions: [],
    allowedTransactionTypes: [
      JenisTransaksiBilling.PEMBAYARAN,
      JenisTransaksiBilling.DEPOSIT,
      JenisTransaksiBilling.REFUND,
      JenisTransaksiBilling.PELUNASAN_KLAIM,
    ],
  },
  [MetodePembayaranBilling.QRIS]: {
    label: "QRIS",
    shortLabel: "QRIS",
    isNonTunai: true,
    requiresCashReceived: false,
    requiresReference: true,
    referenceLabel: "No. Referensi / RRN QRIS",
    referencePlaceholder: "Contoh: RRN / ID Transaksi QRIS",
    supportsProvider: true,
    supportsCardLast4: false,
    providerOptions: ["QRIS BRI", "QRIS BCA", "QRIS Mandiri", "QRIS BNI", "Lainnya"],
    allowedTransactionTypes: [
      JenisTransaksiBilling.PEMBAYARAN,
      JenisTransaksiBilling.DEPOSIT,
      JenisTransaksiBilling.PELUNASAN_KLAIM,
    ],
  },
  [MetodePembayaranBilling.TRANSFER]: {
    label: "Transfer Bank",
    shortLabel: "Transfer",
    isNonTunai: true,
    requiresCashReceived: false,
    requiresReference: true,
    referenceLabel: "No. Referensi / Kode Mutasi",
    referencePlaceholder: "Nomor bukti transfer / mutasi bank",
    supportsProvider: true,
    supportsCardLast4: false,
    providerOptions: ["BCA", "BRI", "Mandiri", "BNI", "BSI", "Lainnya"],
    allowedTransactionTypes: [
      JenisTransaksiBilling.PEMBAYARAN,
      JenisTransaksiBilling.DEPOSIT,
      JenisTransaksiBilling.REFUND,
      JenisTransaksiBilling.PELUNASAN_KLAIM,
    ],
  },
  [MetodePembayaranBilling.EDC_DEBIT]: {
    label: "Kartu Debit (EDC)",
    shortLabel: "EDC Debit",
    isNonTunai: true,
    requiresCashReceived: false,
    requiresReference: true,
    referenceLabel: "Approval Code / Trace No. EDC",
    referencePlaceholder: "Contoh: APPR 123456 / Trace 0041",
    supportsProvider: true,
    supportsCardLast4: true,
    providerOptions: ["EDC BCA", "EDC BRI", "EDC Mandiri", "EDC BNI", "Lainnya"],
    allowedTransactionTypes: [
      JenisTransaksiBilling.PEMBAYARAN,
      JenisTransaksiBilling.DEPOSIT,
    ],
  },
  [MetodePembayaranBilling.EDC_KREDIT]: {
    label: "Kartu Kredit (EDC)",
    shortLabel: "EDC Kredit",
    isNonTunai: true,
    requiresCashReceived: false,
    requiresReference: true,
    referenceLabel: "Approval Code / Trace No. EDC",
    referencePlaceholder: "Contoh: APPR 654321 / Trace 0088",
    supportsProvider: true,
    supportsCardLast4: true,
    providerOptions: ["EDC BCA", "EDC BRI", "EDC Mandiri", "EDC BNI", "Lainnya"],
    allowedTransactionTypes: [
      JenisTransaksiBilling.PEMBAYARAN,
      JenisTransaksiBilling.DEPOSIT,
    ],
  },
  [MetodePembayaranBilling.PIUTANG_PENJAMIN]: {
    label: "Piutang Penjamin",
    shortLabel: "Piutang",
    isNonTunai: true,
    requiresCashReceived: false,
    requiresReference: true,
    referenceLabel: "No. Klaim / Surat Jaminan",
    referencePlaceholder: "Nomor pengajuan klaim / FPK",
    supportsProvider: false,
    supportsCardLast4: false,
    providerOptions: [],
    allowedTransactionTypes: [JenisTransaksiBilling.PELUNASAN_KLAIM],
  },
};

export function getMetodePembayaranConfig(
  metode?: string | null,
): MetodePembayaranConfig {
  if (metode && metode in METODE_PEMBAYARAN_CONFIG) {
    return METODE_PEMBAYARAN_CONFIG[metode as MetodePembayaranBilling];
  }
  return METODE_PEMBAYARAN_CONFIG[MetodePembayaranBilling.TUNAI];
}

export interface SplitPaymentLegDraft {
  tempId: string;
  metodeBayar: MetodePembayaranBilling;
  nominal: number;
  uangDiterima: number;
  noReferensi: string;
  providerNonTunai: string;
  customProvider: string;
  cardLast4: string;
  keterangan: string;
  idempotencyKey: string;
}

export function getStatusBillingBadgeClass(status?: string | null): string {
  switch (status) {
    case StatusBillingTagihan.LUNAS:
      return "bg-success/10 text-success border-success/25";
    case StatusBillingTagihan.SEBAGIAN:
      return "bg-warning/15 text-warning border-warning/30";
    case StatusBillingTagihan.DITANGGUNG_PENJAMIN:
      return "bg-info/10 text-info border-info/25";
    case StatusBillingTagihan.TUTUP:
      return "bg-secondary/10 text-secondary border-secondary/25";
    case StatusBillingTagihan.TERBUKA:
    default:
      return "bg-error/10 text-error border-error/25";
  }
}

export interface BillingItemRow {
  id: number;
  billingTagihanId: number;
  pendaftaranId: number;
  kategoriItem: KategoriBillingItem | string;
  sourceModule: string;
  sourceId?: number | null;
  sourceDetailId?: number | null;
  tindakanId?: number | null;
  tarifLayananId?: number | null;
  kodeItemSnapshot: string;
  namaItemSnapshot: string;
  satuanSnapshot: string;
  unitId?: number | null;
  namaUnitSnapshot?: string | null;
  kelasId?: number | null;
  namaKelasSnapshot?: string | null;
  dokterPelaksanaId?: number | null;
  namaDokterSnapshot?: string | null;
  waktuTransaksi: string;
  jasaSarana: number;
  bhp: number;
  jasaDokter: number;
  jasaNakes: number;
  hargaSatuan: number;
  qty: number;
  subtotalBruto: number;
  diskonNominal: number;
  subtotalNetto: number;
  porsiPenjamin: number;
  porsiPasien: number;
  statusItem: StatusBillingItem | string;
  alasanVoid?: string | null;
  voidAt?: string | null;
  keterangan?: string | null;
}

export interface BillingPembayaranItem {
  id: number;
  noKwitansi: string;
  billingTagihanId: number;
  pendaftaranId: number;
  jenisTransaksi: JenisTransaksiBilling | string;
  metodeBayar: MetodePembayaranBilling | string;
  nominal: number;
  uangDiterima: number;
  uangKembalian: number;
  noReferensi?: string | null;
  keterangan?: string | null;
  idempotencyKey?: string | null;
  kasirId?: number | null;
  namaKasirSnapshot?: string | null;
  waktuBayar: string;
  statusPembayaran: StatusBillingPembayaran | string;
  alasanBatal?: string | null;
  batalAt?: string | null;
}

export interface BillingTagihanItem {
  id: number;
  noBilling: string;
  pendaftaranId: number;
  pasienId: number;
  totalBruto: number;
  totalDiskon: number;
  diskonHeader: number;
  totalAdministrasi: number;
  totalNetto: number;
  totalDitanggungPenjamin: number;
  totalBebanPasien: number;
  totalDeposit: number;
  totalTerbayarPasien: number;
  sisaTagihanPasien: number;
  statusBilling: StatusBillingTagihan | string;
  isLocked: boolean;
  waktuTutupBilling?: string | null;
  catatan?: string | null;
  version: number;
  createdAt?: string;
  updatedAt?: string;
  pendaftaran?: PendaftaranItem | null;
  pasien?: PendaftaranPasienSummary | null;
  items?: BillingItemRow[];
  pembayaranList?: BillingPembayaranItem[];
  penjaminList?: PendaftaranPenjaminItem[];
  pembayaranTerakhir?: BillingPembayaranItem;
  idempotentReplay?: boolean;
}

export interface BillingSummaryStats {
  totalTagihan: number;
  jumlahBelumLunas: number;
  jumlahLunas: number;
  totalSisaPiutangPasien: number;
  pendapatanHariIni: number;
}

export interface QueryBillingTagihanParams {
  page?: number;
  limit?: number;
  search?: string;
  statusBilling?: StatusBillingTagihan | "";
  tanggalDari?: string;
  tanggalSampai?: string;
  unitId?: number;
  sortBy?: "id" | "noBilling" | "totalNetto" | "sisaTagihanPasien" | "updatedAt";
  sortType?: "ASC" | "DESC";
}

export interface PostBillingTindakanPayload {
  items: Array<{
    tindakanId: number;
    qty?: number;
    dokterPelaksanaId?: number;
    diskonNominal?: number;
    overridePorsiPenjamin?: number;
    keterangan?: string;
  }>;
  expectedVersion?: number;
  idempotencyKey?: string;
}

export interface PostBillingCustomItemPayload {
  kategoriItem: KategoriBillingItem;
  kodeItem?: string;
  namaItem: string;
  satuan?: string;
  hargaSatuan: number;
  qty?: number;
  diskonNominal?: number;
  overridePorsiPenjamin?: number;
  keterangan?: string;
  expectedVersion?: number;
  idempotencyKey?: string;
}

export interface UpdateBillingSummaryPayload {
  totalDiskonHeader?: number;
  totalAdministrasi?: number;
  isLocked?: boolean;
  catatan?: string;
  expectedVersion?: number;
}

export interface CreateBillingPembayaranPayload {
  jenisTransaksi: JenisTransaksiBilling;
  metodeBayar: MetodePembayaranBilling;
  nominal: number;
  uangDiterima?: number;
  noReferensi?: string;
  keterangan?: string;
  idempotencyKey: string;
  expectedVersion?: number;
  billingItemIds?: number[];
}
