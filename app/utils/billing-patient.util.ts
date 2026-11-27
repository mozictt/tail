import type {
  BillingTagihanItem,
  PendaftaranPasienSummary,
} from "@/types/simrs";

/**
 * Mengambil objek ringkasan pasien dari relasi `pendaftaran.pasien`
 * atau fallback langsung ke `pasien` pada header tagihan billing.
 */
export const resolveBillingPatient = (
  tagihan?: BillingTagihanItem | null,
): PendaftaranPasienSummary | null =>
  tagihan?.pendaftaran?.pasien ?? tagihan?.pasien ?? null;

/**
 * Mengambil nama lengkap pasien pada tagihan billing dengan fallback aman.
 */
export const getBillingPatientName = (
  tagihan?: BillingTagihanItem | null,
): string =>
  tagihan?.pendaftaran?.pasien?.penduduk?.namaLengkap?.trim() ||
  tagihan?.pasien?.penduduk?.namaLengkap?.trim() ||
  "-";

/**
 * Mengambil nomor rekam medis (No. RM) pasien pada tagihan billing dengan fallback aman.
 */
export const getBillingPatientNoRm = (
  tagihan?: BillingTagihanItem | null,
): string =>
  tagihan?.pendaftaran?.pasien?.noRm?.trim() ||
  tagihan?.pasien?.noRm?.trim() ||
  "-";
