import { computed } from "vue";
import { useAuthStore } from "@/stores/auth";

export function useAuth() {
  const authStore = useAuthStore();

  const token = computed(() => authStore.token);
  const refreshToken = computed(() => authStore.refreshToken);
  const id_user = computed(() => authStore.id_user);
  const userRole = computed(() => authStore.userRole);
  const userName = computed(() => authStore.userName);
  const isLoggedIn = computed(() => authStore.isLoggedIn);

  const isTokenExpired = (targetToken: string | null) => authStore.isTokenExpired(targetToken);
  const refreshTokenAsync = () => authStore.refreshTokenAsync();
  const login = (usernameInput: string, passwordInput: string) =>
    authStore.login(usernameInput, passwordInput);
  const logout = () => authStore.logout();

  return {
    token,
    refreshToken,
    userRole,
    id_user,
    userName,
    isLoggedIn,
    login,
    logout,
    isTokenExpired,
    refreshTokenAsync,
  };
}
