import { FlagHasilLab, TipeHasilLab } from "@/types/simrs";

export interface LabParameterBounds {
  nilaiMin: number | null;
  nilaiMax: number | null;
  kritisMin: number | null;
  kritisMax: number | null;
  nilaiNormalText?: string | null;
}

/**
 * Mengecek apakah parameter lab memiliki batas numerik atau kritis yang terkonfigurasi.
 */
export const hasLabParameterBounds = (bounds: {
  nilaiMin: number | null;
  nilaiMax: number | null;
  kritisMin: number | null;
  kritisMax: number | null;
}): boolean =>
  bounds.nilaiMin !== null ||
  bounds.nilaiMax !== null ||
  bounds.kritisMin !== null ||
  bounds.kritisMax !== null;

/**
 * Mengevaluasi flag hasil laboratorium (NORMAL / LOW / HIGH / CRITICAL / ABNORMAL) di sisi client
 * agar analis mendapat umpan balik instan saat menginput nilai parameter.
 */
export const evaluateLabHasilFlag = (
  rawVal: string,
  tipeHasil: TipeHasilLab,
  bounds: LabParameterBounds,
): FlagHasilLab | null => {
  const trimmed = rawVal.trim();
  if (!trimmed) return null;

  if (tipeHasil === TipeHasilLab.NUMERIC) {
    const num = Number(trimmed.replace(/,/g, "."));
    if (Number.isFinite(num)) {
      if (bounds.kritisMin !== null && num < bounds.kritisMin) {
        return FlagHasilLab.CRITICAL_LOW;
      }
      if (bounds.kritisMax !== null && num > bounds.kritisMax) {
        return FlagHasilLab.CRITICAL_HIGH;
      }
      if (bounds.nilaiMin !== null && num < bounds.nilaiMin) {
        return FlagHasilLab.LOW;
      }
      if (bounds.nilaiMax !== null && num > bounds.nilaiMax) {
        return FlagHasilLab.HIGH;
      }
      if (bounds.nilaiMin !== null || bounds.nilaiMax !== null) {
        return FlagHasilLab.NORMAL;
      }
      if (!bounds.nilaiNormalText?.trim()) return null;
    } else if (hasLabParameterBounds(bounds)) {
      return null;
    }
  }

  const normalText = bounds.nilaiNormalText?.trim();
  if (!normalText || normalText === "-") return null;
  const tokens = normalText
    .split(/[|/,]/)
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean);
  return tokens.includes(trimmed.toLowerCase()) ||
    normalText.toLowerCase() === trimmed.toLowerCase()
    ? FlagHasilLab.NORMAL
    : FlagHasilLab.ABNORMAL;
};
