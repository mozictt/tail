import { useRuntimeConfig, useCookie, navigateTo } from "#app";
import { useAuthStore } from "@/stores/auth";
import { isRefreshRejectedError } from "@/utils/api-error.util";
import Swal from "sweetalert2";

let clientSessionModalPromise: Promise<any> | null = null;

export const useApi = () => {
  const config = useRuntimeConfig();
  const auth = useAuthStore();

  const setHeader = (options: any, key: string, val: string) => {
    if (!options.headers) {
      options.headers = {};
    }
    if (options.headers instanceof Headers) {
      options.headers.set(key, val);
    } else if (Array.isArray(options.headers)) {
      options.headers = options.headers.filter(([k]) => k.toLowerCase() !== key.toLowerCase());
      options.headers.push([key, val]);
    } else if (typeof options.headers === "object") {
      options.headers[key] = val;
    }
  };

  const getBearerTokenFromHeaders = (headers: any): string | null => {
    if (!headers) return null;
    let authHeader: string | null = null;
    if (headers instanceof Headers) {
      authHeader = headers.get("Authorization") || headers.get("authorization");
    } else if (Array.isArray(headers)) {
      const pair = headers.find(([k]) => String(k).toLowerCase() === "authorization");
      authHeader = pair ? String(pair[1]) : null;
    } else if (typeof headers === "object") {
      authHeader = headers.Authorization || headers.authorization || null;
    }
    if (!authHeader) return null;
    return authHeader.replace(/^Bearer\s+/i, "").trim() || null;
  };

  const notifySessionExpiredAndLogout = async (
    title: string,
    text: string,
    icon: "error" | "warning" = "error"
  ) => {
    if (import.meta.client) {
      if (!clientSessionModalPromise) {
        clientSessionModalPromise = Swal.fire({
          icon,
          title,
          text,
          confirmButtonText: "OK",
        })
          .then(() => auth.logout())
          .finally(() => {
            clientSessionModalPromise = null;
          });
      }
      await clientSessionModalPromise;
    } else {
      await auth.logout();
    }
  };

  const api = $fetch.create({
    baseURL: config.public.apiBase,
    retry: 1,
    retryStatusCodes: [401],
    retryMethods: ["GET", "POST", "PUT", "PATCH", "DELETE"],

    async onRequest({ options }) {
      // Tangkap target tenant cookie sebelum operasi await agar aman di SSR
      const targetTenantId = useCookie<string | null>("target_tenant_id").value;

      // Sinkronkan state tab ini dengan cookie terbaru (mis. jika tab lain baru refresh atau logout)
      if (import.meta.client) {
        const latestCookieToken = useCookie<string | null>("token").value || null;
        if (auth.token && !latestCookieToken) {
          auth.resetLocalSession();
          await navigateTo("/login");
          throw new Error("Sesi Anda telah berakhir");
        }
        if (latestCookieToken && latestCookieToken !== auth.token) {
          auth.syncCookies();
        }
      }

      // 1. Validasi proaktif: Jika access token expired, lakukan refresh token terlebih dahulu sebelum hit API
      if (auth.token && auth.isTokenExpired(auth.token)) {
        try {
          await auth.refreshTokenAsync();
        } catch (err: any) {
          // Hanya paksa logout jika server menolak refresh token (400/401/403),
          // jangan logout saat gangguan jaringan sementara atau error 5xx.
          if (isRefreshRejectedError(err)) {
            await notifySessionExpiredAndLogout(
              "Session Berakhir",
              "Sesi Anda telah kedaluwarsa, silakan login kembali",
              "error"
            );
          }
          throw err;
        }
      }

      // 2. Pasang Authorization header dengan token terbaru
      if (auth.token) {
        setHeader(options, "Authorization", `Bearer ${auth.token}`);
      }

      // 3. Pasang target tenant header hanya jika pengguna adalah Master Tenant
      if (targetTenantId && auth.isMasterTenant) {
        setHeader(options, "X-Target-Tenant-Id", targetTenantId);
      }
    },

    async onResponseError({ response, options }) {
      if (!response) return; // network error

      if (response.status === 401) {
        const sentToken = getBearerTokenFromHeaders(options.headers);

        if (import.meta.client) {
          auth.syncCookies();
        }

        // Jika token/refreshToken sudah hilang (mis. tab lain logout), akhiri sesi secara bersih
        if (!auth.token || !auth.refreshToken) {
          options.retry = 0;
          await notifySessionExpiredAndLogout(
            "Sesi Berakhir",
            "Sesi Anda telah berakhir, silakan login kembali",
            "warning"
          );
          return;
        }

        // Jika request ini dikirim dengan token lama sementara token baru sudah ada (dari tab/request lain),
        // cukup pasang token terbaru agar ofetch retry tanpa memanggil /auth/refresh lagi.
        if (sentToken && sentToken !== auth.token && !auth.isTokenExpired(auth.token)) {
          setHeader(options, "Authorization", `Bearer ${auth.token}`);
          return;
        }

        const errorData = response._data;
        const rawMsg =
          typeof errorData?.message === "string"
            ? errorData.message
            : typeof errorData?.message?.message === "string"
              ? errorData.message.message
              : "";

        // Hanya anggap blacklisted jika backend eksplisit menyatakan token logged out / tidak berlaku
        const isBlacklisted =
          rawMsg.includes("Logged out") ||
          rawMsg.includes("tidak berlaku");

        if (isBlacklisted) {
          options.retry = 0;
          await notifySessionExpiredAndLogout(
            "Sesi Berakhir",
            rawMsg || "Token sudah tidak berlaku (Logged out)",
            "warning"
          );
          return;
        }

        // Coba refresh token jika terjadi 401 saat request berlangsung
        try {
          const newToken = await auth.refreshTokenAsync(sentToken);
          if (newToken) {
            // Perbarui header Authorization pada options agar retry request menggunakan token baru
            setHeader(options, "Authorization", `Bearer ${newToken}`);
          }
        } catch (err: any) {
          options.retry = 0;
          if (isRefreshRejectedError(err)) {
            await notifySessionExpiredAndLogout(
              "Sesi Berakhir",
              "Sesi anda telah berakhir, silakan login kembali",
              "error"
            );
          }
          throw err; // propagasi error ke caller agar request gagal secara eksplisit
        }
      }
    },
  });

  return api;
};
