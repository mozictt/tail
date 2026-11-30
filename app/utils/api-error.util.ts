/**
 * Mengekstrak pesan error yang ramah pengguna dari respons NestJS ($fetch / AllExceptionsFilter).
 */
export function extractApiErrorMessage(err: any, fallback = "Terjadi kesalahan pada server"): string {
  const rawMessage = err?.data?.message ?? err?.response?._data?.message ?? err?.message;

  if (Array.isArray(rawMessage)) {
    const joined = rawMessage
      .map((item) => String(item).trim())
      .filter(Boolean)
      .join(", ");
    return joined || fallback;
  }

  if (typeof rawMessage === "string" && rawMessage.trim()) {
    return rawMessage.trim();
  }

  return fallback;
}

/**
 * Mengambil HTTP status code dari error respons ($fetch / FetchError).
 */
export function getApiErrorStatus(err: any): number | undefined {
  const status = err?.statusCode ?? err?.status ?? err?.response?.status;
  return typeof status === "number" ? status : undefined;
}

/**
 * Menentukan apakah error berasal dari penolakan otorisasi (401/403),
 * bukan gangguan jaringan sementara atau error server 5xx.
 */
export function isAuthRejectedError(err: any): boolean {
  const status = getApiErrorStatus(err);
  return status === 401 || status === 403;
}

/**
 * Menentukan apakah endpoint /auth/refresh secara eksplisit menolak refresh token
 * (400, 401, atau 403), membedakannya dari network error / timeout / 5xx.
 */
export function isRefreshRejectedError(err: any): boolean {
  const status = getApiErrorStatus(err);
  return status === 400 || status === 401 || status === 403;
}

