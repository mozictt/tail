import { defineStore } from "pinia";
import { nextTick } from "vue";
import { useRuntimeConfig, navigateTo, useCookie, useRequestURL } from "#app";
import { useTenantMasterStore } from "@/stores/tenantMaster";
import { useMenuStore } from "@/stores/menu";
import { useCompanyProfileStore } from "@/stores/company-profile";
import { useTenantSettingsStore } from "@/stores/tenant-settings";
import { isSuperAdminRole } from "@/utils/role.util";

const COOKIE_MAX_AGE = 60 * 60 * 24 * 7; // 7 hari dalam detik

const getIsHttps = (): boolean => {
  if (import.meta.client) {
    return window.location.protocol === "https:";
  }
  try {
    return useRequestURL({ xForwardedProto: true }).protocol === "https:";
  } catch {
    return false;
  }
};

const getCookieOptions = () => ({
  maxAge: COOKIE_MAX_AGE,
  path: "/",
  sameSite: "lax" as const,
  secure: getIsHttps(),
});

const parseImpersonatorCookie = (val: unknown) => {
  if (!val) return null;
  try {
    return typeof val === "string" ? JSON.parse(val) : val;
  } catch {
    return null;
  }
};

const createAuthError = (message: string, statusCode = 401) => {
  const err = new Error(message) as Error & { statusCode?: number };
  err.statusCode = statusCode;
  return err;
};

export const useAuthStore = defineStore("auth", {
  state: () => {
    const opts = getCookieOptions();
    return {
      token: useCookie<string | null>("token", opts).value || null,
      refreshToken: useCookie<string | null>("refreshToken", opts).value || null,
      id_user: useCookie<string | null>("id_user", opts).value || null,
      id_role: useCookie<string | null>("id_role", opts).value || null,
      role: useCookie<string | null>("role", opts).value || null,
      username: useCookie<string | null>("username", opts).value || null,
      slug: useCookie<string | null>("slug", opts).value || null,
      tenant_id: useCookie<string | null>("tenant_id", opts).value || null,
      isMasterTenant: String(useCookie("is_master_tenant", opts).value) === "true",
      isImpersonated: String(useCookie("is_impersonated", opts).value) === "true",
      impersonator: parseImpersonatorCookie(useCookie<any>("impersonator_info", opts).value),
      refreshing: null as Promise<string> | null,
      loggingOut: null as Promise<any> | null,
    };
  },

  getters: {
    userRole: (state) => state.role || "guest",
    userName: (state) => state.username || "",
    isLoggedIn: (state) => !!state.token,
    isSuperAdmin: (state) => isSuperAdminRole(state.role),
  },

  actions: {
    syncCookies() {
      const opts = getCookieOptions();
      this.token = useCookie<string | null>("token", opts).value || null;
      this.refreshToken = useCookie<string | null>("refreshToken", opts).value || null;
      this.id_user = useCookie<string | null>("id_user", opts).value || null;
      this.id_role = useCookie<string | null>("id_role", opts).value || null;
      this.role = useCookie<string | null>("role", opts).value || null;
      this.username = useCookie<string | null>("username", opts).value || null;
      this.slug = useCookie<string | null>("slug", opts).value || null;
      this.tenant_id = useCookie<string | null>("tenant_id", opts).value || null;
      this.isMasterTenant = String(useCookie("is_master_tenant", opts).value) === "true";
      this.isImpersonated = String(useCookie("is_impersonated", opts).value) === "true";
      this.impersonator = parseImpersonatorCookie(useCookie<any>("impersonator_info", opts).value);
    },

    saveCookies() {
      const opts = getCookieOptions();
      useCookie("token", opts).value = this.token;
      useCookie("refreshToken", opts).value = this.refreshToken;
      useCookie("id_user", opts).value = this.id_user;
      useCookie("id_role", opts).value = this.id_role;
      useCookie("role", opts).value = this.role;
      useCookie("username", opts).value = this.username;
      useCookie("slug", opts).value = this.slug;
      useCookie("tenant_id", opts).value = this.tenant_id;
      useCookie("is_master_tenant", opts).value = this.isMasterTenant ? "true" : "false";
      useCookie("is_impersonated", opts).value = this.isImpersonated ? "true" : "false";
      useCookie("impersonator_info", opts).value = this.impersonator
        ? JSON.stringify(this.impersonator)
        : null;
    },

    clearAllCookies() {
      const opts = getCookieOptions();
      const cookieKeys = [
        "token",
        "refreshToken",
        "id_user",
        "id_role",
        "role",
        "username",
        "slug",
        "tenant_id",
        "is_master_tenant",
        "is_impersonated",
        "impersonator_info",
        "target_tenant_id",
        "target_tenant_name",
        "target_tenant_slug",
      ];

      for (const key of cookieKeys) {
        const cookie = useCookie(key, opts);
        cookie.value = null;
      }

      if (import.meta.client) {
        const cookies = document.cookie.split(";");
        for (let i = 0; i < cookies.length; i++) {
          const cookie = cookies[i];
          if (!cookie) continue;
          const eqPos = cookie.indexOf("=");
          const name = eqPos > -1 ? cookie.substring(0, eqPos).trim() : cookie.trim();
          if (name) {
            document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/;`;
            document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=${window.location.hostname};`;
          }
        }
      }
    },

    resetLocalSession() {
      this.token = null;
      this.refreshToken = null;
      this.role = null;
      this.id_role = null;
      this.username = null;
      this.id_user = null;
      this.slug = null;
      this.tenant_id = null;
      this.isMasterTenant = false;
      this.isImpersonated = false;
      this.impersonator = null;

      try {
        const masterStore = useTenantMasterStore();
        masterStore.clearTargetTenant();

        const menuStore = useMenuStore();
        if (typeof menuStore.$reset === "function") {
          menuStore.$reset();
        }

        const companyProfileStore = useCompanyProfileStore();
        if (typeof companyProfileStore.$reset === "function") {
          companyProfileStore.$reset();
        }

        const settingsStore = useTenantSettingsStore();
        settingsStore.clearSettings();
      } catch (e) {
        console.error("Error resetting stores on logout:", e);
      }

      this.clearAllCookies();
    },

    isTokenExpired(token: string | null) {
      if (!token) return true;
      try {
        const payloadBase64 = token.split(".")[1];
        if (!payloadBase64) return true;
        // Fix base64url format & padding, serta dekode UTF-8 secara aman
        let base64 = payloadBase64.replace(/-/g, "+").replace(/_/g, "/");
        const pad = base64.length % 4;
        if (pad) {
          base64 += "=".repeat(4 - pad);
        }
        const binary = atob(base64);
        const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
        const payloadJson = new TextDecoder().decode(bytes);
        const payload = JSON.parse(payloadJson);
        if (typeof payload.exp !== "number") return true;
        const now = Math.floor(Date.now() / 1000);
        return payload.exp < now + 15; // Buffer 15 detik agar refresh token terjadi SEBELUM hit API jika hampir expired
      } catch {
        return true;
      }
    },

    async ensureValidToken(): Promise<string | null> {
      if (import.meta.client) {
        this.syncCookies();
      }
      if (!this.token) return null;
      if (this.isTokenExpired(this.token)) {
        return await this.refreshTokenAsync();
      }
      return this.token;
    },

    async login(usernameInput: string, passwordInput: string) {
      const config = useRuntimeConfig();

      try {
        const res: any = await $fetch(`${config.public.apiBase}/auth/login`, {
          method: "POST",
          body: {
            username: usernameInput,
            password: passwordInput,
          },
        });

        const data = res?.data || res;
        const user = data?.user || {};
        const accessToken = data?.accessToken || res?.accessToken;
        const refreshToken = data?.refreshToken || res?.refreshToken;

        this.token = accessToken;
        this.refreshToken = refreshToken;
        this.role = user?.role || "guest";
        this.id_role = user?.id_role || "";
        this.username = user?.username || "";
        this.id_user = user?.id || "";
        this.slug = user?.tenant?.slug || user?.tenantSlug || null;
        this.tenant_id = user?.tenantId || user?.tenant?.id || null;
        this.isMasterTenant = Boolean(user?.isMaster || user?.tenant?.isMaster || user?.tenantId === '00000000-0000-0000-0000-000000000000');
        this.isImpersonated = false;
        this.impersonator = null;

        // ✅ PENTING: sync ke cookie (FIX refresh issue)
        this.saveCookies();

        // ✅ Reset target tenant cookies jika pengguna baru adalah non-master
        if (!this.isMasterTenant) {
          const resetOpts = { path: "/" };
          useCookie("target_tenant_id", resetOpts).value = null;
          useCookie("target_tenant_name", resetOpts).value = null;
          useCookie("target_tenant_slug", resetOpts).value = null;
        }

        return true;
      } catch (error) {
        console.error("Login error:", error);
        return false;
      }
    },

    async refreshTokenAsync(failedToken?: string | null): Promise<string> {
      const config = useRuntimeConfig();
      const opts = getCookieOptions();

      // Tangkap referensi cookie sebelum await agar tetap aman di SSR maupun client
      const ssrTokenCookie = useCookie<string | null>("token", opts);
      const ssrRefreshCookie = useCookie<string | null>("refreshToken", opts);
      const ssrUserIdCookie = useCookie<string | null>("id_user", opts);

      if (this.refreshing) return this.refreshing;

      const executeRefresh = async (): Promise<string> => {
        if (this.loggingOut) {
          throw createAuthError("Sesi sedang diakhiri", 401);
        }

        // Di client, baca langsung dari document.cookie agar selalu mendapat hasil update tab lain
        const latestToken = import.meta.client
          ? useCookie<string | null>("token", opts).value || null
          : ssrTokenCookie.value || null;
        const latestRefreshToken = import.meta.client
          ? useCookie<string | null>("refreshToken", opts).value || null
          : ssrRefreshCookie.value || null;
        const latestUserId = import.meta.client
          ? useCookie<string | null>("id_user", opts).value || null
          : ssrUserIdCookie.value || null;

        // Jika token di cookie sudah diperbarui oleh tab/request lain dan belum expired, pakai langsung
        const isDifferentFromFailed = !failedToken || (latestToken && latestToken !== failedToken);
        if (latestToken && isDifferentFromFailed && !this.isTokenExpired(latestToken)) {
          if (import.meta.client) {
            this.syncCookies();
          } else {
            this.token = latestToken;
            this.refreshToken = latestRefreshToken ?? this.refreshToken;
          }
          return latestToken;
        }

        const activeRefreshToken = latestRefreshToken || this.refreshToken;
        const activeUserId = latestUserId || this.id_user;

        if (!activeRefreshToken) {
          throw createAuthError("Refresh token tidak tersedia", 401);
        }

        const res: any = await $fetch(
          `${config.public.apiBase}/auth/refresh`,
          {
            method: "POST",
            body: {
              userId: activeUserId,
              refreshToken: activeRefreshToken,
            },
          }
        );

        if (this.loggingOut) {
          throw createAuthError("Sesi sedang diakhiri", 401);
        }

        // Backend mengembalikan { accessToken, refreshToken } langsung
        // Fallback ke res.data untuk kompatibilitas respons yang terbungkus
        const data = res?.data ?? res;
        const newAccessToken = data?.accessToken;
        const newRefreshToken = data?.refreshToken;

        if (!newAccessToken) {
          throw createAuthError("Refresh token gagal: accessToken tidak ditemukan pada respons", 401);
        }

        this.token = newAccessToken;
        this.refreshToken = newRefreshToken ?? activeRefreshToken;

        if (import.meta.client) {
          useCookie<string | null>("token", opts).value = this.token;
          useCookie<string | null>("refreshToken", opts).value = this.refreshToken;
          // Pastikan watcher useCookie menulis document.cookie sebelum Web Lock dilepas ke tab lain
          await nextTick();
        } else {
          ssrTokenCookie.value = this.token;
          ssrRefreshCookie.value = this.refreshToken;
        }

        return this.token;
      };

      this.refreshing = (async () => {
        try {
          // Gunakan Web Locks API agar antar-tab antre dan tidak mengirim refreshToken yang sama bersamaan
          if (import.meta.client && typeof navigator !== "undefined" && navigator.locks) {
            return await navigator.locks.request("auth_refresh_token_lock", executeRefresh);
          }
          return await executeRefresh();
        } finally {
          this.refreshing = null;
        }
      })();

      return this.refreshing;
    },

    async switchUser(targetUserId: number | string) {
      const config = useRuntimeConfig();
      try {
        const res: any = await $fetch(`${config.public.apiBase}/auth/switch-user`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${this.token}`,
          },
          body: { targetUserId },
        });

        const data = res?.data || res;
        const user = data?.user || res?.user || {};
        const accessToken = data?.accessToken || res?.accessToken;
        const refreshToken = data?.refreshToken || res?.refreshToken;

        if (accessToken || res?.success) {
          this.token = accessToken;
          this.refreshToken = refreshToken;
          this.role = user?.role || "guest";
          this.id_role = user?.id_role || "";
          this.username = user?.username || "";
          this.id_user = user?.id || "";
          this.slug = user?.tenantSlug || user?.tenant?.slug || null;
          this.tenant_id = user?.tenantId || null;
          this.isMasterTenant = false;
          this.isImpersonated = Boolean(data?.isImpersonated ?? res?.isImpersonated ?? true);
          this.impersonator = data?.impersonator || res?.impersonator || null;

          this.saveCookies();

          try {
            const masterStore = useTenantMasterStore();
            masterStore.clearTargetTenant();
            const settingsStore = useTenantSettingsStore();
            settingsStore.clearSettings();
          } catch (e) {}

          const menuStore = useMenuStore();
          menuStore.clearMenus();
          await menuStore.fetchMenus();

          return res;
        }
        return false;
      } catch (error: any) {
        console.error("Error switch user:", error);
        throw error;
      }
    },

    async switchBackToMaster() {
      const config = useRuntimeConfig();
      try {
        const res: any = await $fetch(`${config.public.apiBase}/auth/switch-back`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${this.token}`,
          },
        });

        const data = res?.data || res;
        const user = data?.user || res?.user || {};
        const accessToken = data?.accessToken || res?.accessToken;
        const refreshToken = data?.refreshToken || res?.refreshToken;

        if (accessToken || res?.success) {
          this.token = accessToken;
          this.refreshToken = refreshToken;
          this.role = user?.role || "guest";
          this.id_role = user?.id_role || "";
          this.username = user?.username || "";
          this.id_user = user?.id || "";
          this.slug = user?.tenant?.slug || user?.tenantSlug || null;
          this.tenant_id = user?.tenantId || null;
          this.isMasterTenant = Boolean(user?.isMaster || user?.tenant?.isMaster || true);
          this.isImpersonated = false;
          this.impersonator = null;

          useCookie("is_impersonated").value = null;
          useCookie("impersonator_info").value = null;

          this.saveCookies();

          try {
            const settingsStore = useTenantSettingsStore();
            settingsStore.clearSettings();
          } catch (e) {}

          const menuStore = useMenuStore();
          menuStore.clearMenus();
          await menuStore.fetchMenus();

          return res;
        }
        return false;
      } catch (error: any) {
        console.error("Error switch back:", error);
        throw error;
      }
    },

    async logout() {
      if (this.loggingOut) return this.loggingOut;

      const config = useRuntimeConfig();
      const currentToken = this.token;
      const currentRefreshToken = this.refreshToken;
      const currentUserId = this.id_user;

      this.loggingOut = (async () => {
        try {
          if (currentToken) {
            await $fetch(`${config.public.apiBase}/auth/logout`, {
              method: "POST",
              headers: {
                Authorization: `Bearer ${currentToken}`,
              },
              body: {
                refreshToken: currentRefreshToken,
                userId: currentUserId,
              },
            });
          }
        } catch (error) {
          console.error("Logout API error:", error);
        } finally {
          this.resetLocalSession();
          this.loggingOut = null;
        }

        return navigateTo("/login");
      })();

      return this.loggingOut;
    },
  },
});