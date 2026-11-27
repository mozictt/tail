import { computed, onMounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";

export type WorkspaceMode = "browse" | "detail";
export type MobileDetailSection = "main" | "detail";
export type WorkspacePanelWidth = "sm" | "md" | "lg" | "xl";
export type WorkspaceRightVisibility = "detail-only" | "always";

export interface UseThreePanelWorkspaceOptions<TItem, TKey = number | string> {
  /** Membuka panel kiri secara default di desktop */
  defaultLeftOpen?: boolean;
  /** Membuka panel kanan secara default pada mode browse (jika rightVisibility = 'always') */
  defaultRightOpen?: boolean;
  /** Otomatis menampilkan panel kanan (panel ke-3) saat masuk mode detail */
  autoOpenRightOnDetail?: boolean;
  /** Kunci localStorage opsional untuk menyimpan preferensi buka/tutup panel user */
  persistKey?: string;
  /** Nama query param URL opsional untuk menyinkronkan item terpilih (aman saat reload F5) */
  querySyncKey?: string;
  /** Callback opsional untuk memulihkan item saat halaman dibuka dengan querySyncKey di URL */
  resolveItemByKey?: (rawKey: string) => Promise<TItem | null> | TItem | null;
  /** Callback opsional saat querySyncKey ada di URL namun gagal dipulihkan */
  onRestoreNotFound?: (rawKey: string) => void;
  /** Penyimpan default preferensi key jika ingin membandingkan perubahan */
  _keyTypeHint?: TKey;
}

/**
 * Composable pengelola state layout dinamis 1–3 panel (Filter/List / Utama / Detail).
 * Bersifat generik agar dapat digunakan ulang di berbagai modul menu SIMRS.
 */
export function useThreePanelWorkspace<TItem, TKey = number | string>(
  getItemKey: (item: TItem) => TKey,
  options: UseThreePanelWorkspaceOptions<TItem, TKey> = {},
) {
  const {
    defaultLeftOpen = true,
    defaultRightOpen = false,
    autoOpenRightOnDetail = true,
    persistKey,
    querySyncKey,
    resolveItemByKey,
    onRestoreNotFound,
  } = options;

  const route = useRoute();
  const router = useRouter();

  const mode = ref<WorkspaceMode>("browse");
  const selectedItem = ref<TItem | null>(null);
  const isLeftPanelOpen = ref(defaultLeftOpen);
  const isRightPanelOpen = ref(defaultRightOpen);
  const mobileLeftDrawerOpen = ref(false);
  const mobileDetailSection = ref<MobileDetailSection>("main");
  const restoringFromQuery = ref(false);

  // Melacak state sebelum Mode Fokus diaktifkan agar bisa dipulihkan 1-klik
  const focusBackup = ref<{ left: boolean; right: boolean } | null>(null);

  const selectedKey = computed<TKey | null>(() =>
    selectedItem.value ? getItemKey(selectedItem.value as TItem) : null,
  );

  const isFocusMode = computed(
    () => !isLeftPanelOpen.value && !isRightPanelOpen.value,
  );

  const syncUrlQuery = (key: TKey | null) => {
    if (!querySyncKey) return;
    const currentRaw = route.query[querySyncKey];
    const nextStr =
      key === null || key === undefined || key === "" ? undefined : String(key);

    if ((currentRaw ? String(currentRaw) : undefined) === nextStr) return;

    const nextQuery = { ...route.query };
    if (nextStr === undefined) {
      delete nextQuery[querySyncKey];
    } else {
      nextQuery[querySyncKey] = nextStr;
    }
    router.replace({ query: nextQuery });
  };

  const openDetail = (item: TItem) => {
    selectedItem.value = item;
    mode.value = "detail";
    isRightPanelOpen.value = autoOpenRightOnDetail;
    mobileDetailSection.value = "main";
    mobileLeftDrawerOpen.value = false;
    focusBackup.value = null;
    syncUrlQuery(getItemKey(item));
  };

  const switchDetailItem = (item: TItem) => {
    selectedItem.value = item;
    mode.value = "detail";
    mobileDetailSection.value = "main";
    mobileLeftDrawerOpen.value = false;
    syncUrlQuery(getItemKey(item));
  };

  const backToBrowse = () => {
    mode.value = "browse";
    selectedItem.value = null;
    isRightPanelOpen.value = defaultRightOpen;
    mobileDetailSection.value = "main";
    mobileLeftDrawerOpen.value = false;
    focusBackup.value = null;
    syncUrlQuery(null);
  };

  const toggleLeftPanel = () => {
    focusBackup.value = null;
    isLeftPanelOpen.value = !isLeftPanelOpen.value;
  };

  const toggleRightPanel = () => {
    focusBackup.value = null;
    isRightPanelOpen.value = !isRightPanelOpen.value;
  };

  const toggleFocusMode = () => {
    if (isFocusMode.value) {
      const backup = focusBackup.value;
      isLeftPanelOpen.value = backup ? backup.left : defaultLeftOpen;
      isRightPanelOpen.value = backup
        ? backup.right
        : mode.value === "detail"
          ? autoOpenRightOnDetail
          : defaultRightOpen;
      focusBackup.value = null;
      return;
    }

    focusBackup.value = {
      left: isLeftPanelOpen.value,
      right: isRightPanelOpen.value,
    };
    isLeftPanelOpen.value = false;
    isRightPanelOpen.value = false;
  };

  const resetPanelLayout = () => {
    focusBackup.value = null;
    isLeftPanelOpen.value = defaultLeftOpen;
    isRightPanelOpen.value =
      mode.value === "detail" ? autoOpenRightOnDetail : defaultRightOpen;
    if (typeof window !== "undefined" && persistKey) {
      try {
        window.localStorage.removeItem(`ws_pref:${persistKey}`);
      } catch {
        // Abaikan error storage
      }
    }
  };

  onMounted(async () => {
    if (typeof window !== "undefined" && persistKey) {
      try {
        const raw = window.localStorage.getItem(`ws_pref:${persistKey}`);
        if (raw) {
          const parsed = JSON.parse(raw) as {
            left?: boolean;
            right?: boolean;
          };
          if (typeof parsed.left === "boolean") {
            isLeftPanelOpen.value = parsed.left;
          }
          if (typeof parsed.right === "boolean") {
            isRightPanelOpen.value = parsed.right;
          }
        }
      } catch {
        // Abaikan JSON corrupt / storage blocked
      }
    }

    if (querySyncKey && resolveItemByKey) {
      const rawQuery = route.query[querySyncKey];
      const rawStr = Array.isArray(rawQuery) ? rawQuery[0] : rawQuery;
      if (rawStr && String(rawStr).trim() !== "") {
        restoringFromQuery.value = true;
        try {
          const resolved = await resolveItemByKey(String(rawStr));
          if (resolved) {
            openDetail(resolved);
          } else {
            syncUrlQuery(null);
            onRestoreNotFound?.(String(rawStr));
          }
        } finally {
          restoringFromQuery.value = false;
        }
      }
    }
  });

  if (persistKey) {
    watch([isLeftPanelOpen, isRightPanelOpen], ([left, right]) => {
      if (typeof window === "undefined") return;
      try {
        window.localStorage.setItem(
          `ws_pref:${persistKey}`,
          JSON.stringify({ left, right }),
        );
      } catch {
        // Abaikan quota exceeded
      }
    });
  }

  return {
    mode,
    selectedItem,
    selectedKey,
    isLeftPanelOpen,
    isRightPanelOpen,
    isFocusMode,
    mobileLeftDrawerOpen,
    mobileDetailSection,
    restoringFromQuery,
    openDetail,
    switchDetailItem,
    backToBrowse,
    toggleLeftPanel,
    toggleRightPanel,
    toggleFocusMode,
    resetPanelLayout,
  };
}
