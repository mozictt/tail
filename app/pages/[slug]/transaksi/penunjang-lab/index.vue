<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import Swal from "sweetalert2";
import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  Lock,
  Microscope,
  Plus,
  Printer,
  RefreshCw,
  UserCheck,
  XCircle,
} from "lucide-vue-next";
import ThreePanelWorkspace from "@/components/layout/ThreePanelWorkspace.vue";
import PenunjangLabBrowseSummaryPanel from "@/components/transaksi/PenunjangLabBrowseSummaryPanel.vue";
import PenunjangLabContextPanel, {
  type LabLiveProgressStats,
} from "@/components/transaksi/PenunjangLabContextPanel.vue";
import PenunjangLabFilterPanel, {
  type PenunjangLabTab,
} from "@/components/transaksi/PenunjangLabFilterPanel.vue";
import PenunjangLabOrderWorkspace from "@/components/transaksi/PenunjangLabOrderWorkspace.vue";
import PenunjangLabQuickListPanel from "@/components/transaksi/PenunjangLabQuickListPanel.vue";
import AppPagination from "@/components/ui/AppPagination.vue";
import { useCurrency } from "@/composables/useCurrency";
import { useDate } from "@/composables/useDate";
import { usePermission } from "@/composables/usePermission";
import { useThreePanelWorkspace } from "@/composables/useThreePanelWorkspace";
import { useToast } from "@/composables/useToast";
import { PenunjangLabService } from "@/services/penunjang-lab.service";
import { UnitService } from "@/services/unit.service";
import { useAuthStore } from "@/stores/auth";
import { useCompanyProfileStore } from "@/stores/company-profile";
import {
  calculateAgeLabel,
  getJenisLayananBadgeClass,
  getOptionLabel,
  getStatusKunjunganBadgeClass,
  getStatusPembayaranBadgeClass,
  getStatusPenunjangLabBadgeClass,
  JENIS_LAYANAN_PENDAFTARAN_OPTIONS,
  STATUS_KUNJUNGAN_OPTIONS,
  STATUS_PEMBAYARAN_KUNJUNGAN_OPTIONS,
  STATUS_PENUNJANG_LAB_OPTIONS,
  StatusPenunjangLab,
  type PenunjangLabEligibleKunjunganItem,
  type PenunjangLabOrderItem,
  type UnitOptionItem,
} from "@/types/simrs";
import { extractApiErrorMessage } from "@/utils/api-error.util";
import { printHasilPenunjangLab } from "@/utils/penunjang-lab-print.util";
import { resolvePrintClinicHeaderWithLogo } from "@/utils/print-document.util";

type PenunjangLabSelection =
  | { kind: "create"; kunjungan: PenunjangLabEligibleKunjunganItem }
  | { kind: "order"; order: PenunjangLabOrderItem };

definePageMeta({
  layout: "admin",
});

useHead({
  title: "Penunjang Laboratorium",
});

const penunjangLabService = PenunjangLabService();
const unitService = UnitService();
const authStore = useAuthStore();
const companyProfileStore = useCompanyProfileStore();
const { formatRupiah } = useCurrency();
const { formatDateForInput, formatDateTime } = useDate();
const { canWrite } = usePermission();
const { showToast } = useToast();

const canManage = computed(() =>
  canWrite("/transaksi/penunjang-lab", "Penunjang Lab"),
);

const getTodayDate = () => formatDateForInput(new Date());
const initialToday = getTodayDate();

const isInitializing = ref(true);
const activeTab = ref<PenunjangLabTab>("eligible");
const unitOptions = ref<UnitOptionItem[]>([]);

// State Tab 1: Pasien Eligible
const loadingEligible = ref(false);
const eligibleItems = ref<PenunjangLabEligibleKunjunganItem[]>([]);
const eligiblePage = ref(1);
const eligibleLimit = ref(10);
const eligibleTotalItems = ref(0);
const eligibleTotalPages = ref(1);
const eligibleSearch = ref("");
const eligibleFilterMode = ref<"ALL" | "DIPERIKSA" | "BELUM_BAYAR">("ALL");
const eligibleUnitId = ref<number | "">("");
const eligibleTanggalDari = ref(initialToday);
const eligibleTanggalSampai = ref(initialToday);

// State Tab 2: Daftar Order Lab
const loadingOrders = ref(false);
const orderItems = ref<PenunjangLabOrderItem[]>([]);
const orderPage = ref(1);
const orderLimit = ref(10);
const orderTotalItems = ref(0);
const orderTotalPages = ref(1);
const orderSearch = ref("");
const orderStatusFilter = ref<StatusPenunjangLab | "">("");
const orderOnlyCito = ref(false);
const orderTanggalDari = ref(initialToday);
const orderTanggalSampai = ref(initialToday);

// State Detail Workspace (Zona 2B & 3B)
const orderWorkspaceRef = ref<InstanceType<typeof PenunjangLabOrderWorkspace> | null>(
  null,
);
const visitHistoryOrders = ref<PenunjangLabOrderItem[]>([]);
const liveStats = ref<LabLiveProgressStats>({
  totalParameters: 0,
  filledParameters: 0,
  abnormalCount: 0,
  criticalCount: 0,
  totalTarif: 0,
  totalJasaDokter: 0,
  totalJasaNakes: 0,
});
const verifying = ref(false);
const printing = ref(false);
const cancelling = ref(false);

// Guard race condition & debounce
let eligibleSearchTimer: ReturnType<typeof setTimeout> | null = null;
let orderSearchTimer: ReturnType<typeof setTimeout> | null = null;
let eligibleReqSeq = 0;
let ordersReqSeq = 0;
let historyReqSeq = 0;

// ThreePanelWorkspace setup
const getSelectionKey = (sel: PenunjangLabSelection): string =>
  sel.kind === "order" ? String(sel.order.id) : "";

const workspace = useThreePanelWorkspace<PenunjangLabSelection, string>(
  getSelectionKey,
  {
    defaultLeftOpen: true,
    defaultRightOpen: true,
    autoOpenRightOnDetail: true,
    persistKey: "penunjang-lab",
    querySyncKey: "orderId",
    resolveItemByKey: async (rawKey) => {
      const id = Number(rawKey);
      if (!Number.isFinite(id) || id <= 0) return null;
      const order = await penunjangLabService.getOrderById(id);
      return { kind: "order", order };
    },
    onRestoreNotFound: () => {
      showToast("Order laboratorium dari tautan tidak ditemukan", "warning");
    },
  },
);

const selection = computed(() => workspace.selectedItem.value);

const selectedOrder = computed(() =>
  selection.value?.kind === "order" ? selection.value.order : null,
);

const selectedKunjungan = computed(() =>
  selection.value?.kind === "create" ? selection.value.kunjungan : null,
);

const activeRefreshing = computed(() =>
  activeTab.value === "eligible" ? loadingEligible.value : loadingOrders.value,
);

const hasActiveEligibleFilter = computed(() => {
  const today = getTodayDate();
  return Boolean(
    eligibleSearch.value.trim() ||
      eligibleFilterMode.value !== "ALL" ||
      eligibleUnitId.value ||
      eligibleTanggalDari.value !== today ||
      eligibleTanggalSampai.value !== today,
  );
});

const hasActiveOrderFilter = computed(() => {
  const today = getTodayDate();
  return Boolean(
    orderSearch.value.trim() ||
      orderStatusFilter.value ||
      orderOnlyCito.value ||
      orderTanggalDari.value !== today ||
      orderTanggalSampai.value !== today,
  );
});

const hasEligibleDateFilter = computed(() =>
  Boolean(eligibleTanggalDari.value || eligibleTanggalSampai.value),
);

const hasOrderDateFilter = computed(() =>
  Boolean(orderTanggalDari.value || orderTanggalSampai.value),
);

// =========================
// DATA FETCHERS
// =========================

const loadUnitOptions = async () => {
  try {
    unitOptions.value = await unitService.getUnitOptions();
  } catch (err) {
    showToast(
      extractApiErrorMessage(err, "Gagal memuat daftar unit layanan"),
      "error",
    );
  }
};

const fetchEligible = async () => {
  const seq = ++eligibleReqSeq;
  loadingEligible.value = true;
  try {
    const res = await penunjangLabService.getEligibleKunjungan({
      page: eligiblePage.value,
      limit: eligibleLimit.value,
      search: eligibleSearch.value.trim() || undefined,
      filterEligible: eligibleFilterMode.value,
      unitId: eligibleUnitId.value ? Number(eligibleUnitId.value) : undefined,
      tanggalDari: eligibleTanggalDari.value || undefined,
      tanggalSampai: eligibleTanggalSampai.value || undefined,
    });
    if (seq !== eligibleReqSeq) return;
    eligibleItems.value = res.items;
    eligibleTotalItems.value = res.meta.totalItems;
    eligibleTotalPages.value = Math.max(1, res.meta.totalPages || 1);
  } catch (err) {
    if (seq !== eligibleReqSeq) return;
    showToast(
      extractApiErrorMessage(err, "Gagal memuat antrean pasien eligible lab"),
      "error",
    );
  } finally {
    if (seq === eligibleReqSeq) {
      loadingEligible.value = false;
    }
  }
};

const fetchOrders = async () => {
  const seq = ++ordersReqSeq;
  loadingOrders.value = true;
  try {
    const res = await penunjangLabService.getOrders({
      page: orderPage.value,
      limit: orderLimit.value,
      search: orderSearch.value.trim() || undefined,
      statusLab: orderStatusFilter.value || undefined,
      isCito: orderOnlyCito.value ? true : undefined,
      tanggalDari: orderTanggalDari.value || undefined,
      tanggalSampai: orderTanggalSampai.value || undefined,
      sortBy: "waktuOrder",
      sortType: "DESC",
    });
    if (seq !== ordersReqSeq) return;
    orderItems.value = res.items;
    orderTotalItems.value = res.meta.totalItems;
    orderTotalPages.value = Math.max(1, res.meta.totalPages || 1);
  } catch (err) {
    if (seq !== ordersReqSeq) return;
    showToast(
      extractApiErrorMessage(err, "Gagal memuat daftar order laboratorium"),
      "error",
    );
  } finally {
    if (seq === ordersReqSeq) {
      loadingOrders.value = false;
    }
  }
};

const loadVisitHistory = async (pendaftaranId?: number | null) => {
  if (!pendaftaranId) {
    visitHistoryOrders.value = [];
    return;
  }
  const seq = ++historyReqSeq;
  try {
    const res = await penunjangLabService.getOrders({
      pendaftaranId,
      page: 1,
      limit: 10,
      sortBy: "waktuOrder",
      sortType: "DESC",
    });
    if (seq !== historyReqSeq) return;
    visitHistoryOrders.value = res.items;
  } catch {
    if (seq !== historyReqSeq) return;
    visitHistoryOrders.value = [];
  }
};

const refreshAllData = () => Promise.all([fetchEligible(), fetchOrders()]);

// =========================
// FILTER WATCHERS
// =========================

watch(eligibleSearch, () => {
  if (isInitializing.value) return;
  if (eligibleSearchTimer) clearTimeout(eligibleSearchTimer);
  eligibleSearchTimer = setTimeout(() => {
    eligiblePage.value = 1;
    fetchEligible();
  }, 350);
});

watch(
  [eligibleFilterMode, eligibleUnitId, eligibleTanggalDari, eligibleTanggalSampai],
  () => {
    if (isInitializing.value) return;
    eligiblePage.value = 1;
    fetchEligible();
  },
);

watch(orderSearch, () => {
  if (isInitializing.value) return;
  if (orderSearchTimer) clearTimeout(orderSearchTimer);
  orderSearchTimer = setTimeout(() => {
    orderPage.value = 1;
    fetchOrders();
  }, 350);
});

watch(
  [orderStatusFilter, orderOnlyCito, orderTanggalDari, orderTanggalSampai],
  () => {
    if (isInitializing.value) return;
    orderPage.value = 1;
    fetchOrders();
  },
);

// =========================
// HANDLERS WORKSPACE & AKSI
// =========================

const handleResetActiveFilter = () => {
  const today = getTodayDate();
  if (activeTab.value === "eligible") {
    if (eligibleSearchTimer) clearTimeout(eligibleSearchTimer);
    const watchedChanged =
      eligibleFilterMode.value !== "ALL" ||
      eligibleUnitId.value !== "" ||
      eligibleTanggalDari.value !== today ||
      eligibleTanggalSampai.value !== today;
    eligibleSearch.value = "";
    eligibleFilterMode.value = "ALL";
    eligibleUnitId.value = "";
    eligibleTanggalDari.value = today;
    eligibleTanggalSampai.value = today;
    eligiblePage.value = 1;
    if (!watchedChanged) {
      fetchEligible();
    }
    return;
  }

  if (orderSearchTimer) clearTimeout(orderSearchTimer);
  const watchedChanged =
    orderStatusFilter.value !== "" ||
    orderOnlyCito.value !== false ||
    orderTanggalDari.value !== today ||
    orderTanggalSampai.value !== today;
  orderSearch.value = "";
  orderStatusFilter.value = "";
  orderOnlyCito.value = false;
  orderTanggalDari.value = today;
  orderTanggalSampai.value = today;
  orderPage.value = 1;
  if (!watchedChanged) {
    fetchOrders();
  }
};

const clearActiveDateFilter = () => {
  if (activeTab.value === "eligible") {
    eligibleTanggalDari.value = "";
    eligibleTanggalSampai.value = "";
    return;
  }
  orderTanggalDari.value = "";
  orderTanggalSampai.value = "";
};

const handleQuickOrderStatus = (status: StatusPenunjangLab | "") => {
  activeTab.value = "orders";
  orderStatusFilter.value = status;
};

const handleSelectEligible = (item: PenunjangLabEligibleKunjunganItem) => {
  activeTab.value = "eligible";
  liveStats.value = {
    totalParameters: 0,
    filledParameters: 0,
    abnormalCount: 0,
    criticalCount: 0,
    totalTarif: 0,
    totalJasaDokter: 0,
    totalJasaNakes: 0,
  };
  workspace.openDetail({ kind: "create", kunjungan: item });
  loadVisitHistory(item.id);
};

const handleSelectOrder = (ord: PenunjangLabOrderItem) => {
  activeTab.value = "orders";
  workspace.openDetail({ kind: "order", order: ord });
  loadVisitHistory(ord.pendaftaranId);
};

const handleBackToBrowse = () => {
  visitHistoryOrders.value = [];
  workspace.backToBrowse();
};

const handleOrderLoaded = (fullOrder: PenunjangLabOrderItem) => {
  if (
    workspace.mode.value === "detail" &&
    selection.value?.kind === "order" &&
    selection.value.order.id === fullOrder.id
  ) {
    workspace.switchDetailItem({ kind: "order", order: fullOrder });
  }
  const idx = orderItems.value.findIndex((item) => item.id === fullOrder.id);
  if (idx >= 0) {
    orderItems.value[idx] = { ...orderItems.value[idx], ...fullOrder };
  }
  loadVisitHistory(fullOrder.pendaftaranId);
};

const handleOrderSaved = async (savedOrder: PenunjangLabOrderItem) => {
  activeTab.value = "orders";
  workspace.switchDetailItem({ kind: "order", order: savedOrder });
  await Promise.all([
    fetchOrders(),
    fetchEligible(),
    loadVisitHistory(savedOrder.pendaftaranId),
  ]);
};

const handleLiveStatsUpdate = (stats: LabLiveProgressStats) => {
  liveStats.value = stats;
};

const resolveTargetOrder = (
  explicitOrder?: PenunjangLabOrderItem,
): PenunjangLabOrderItem | null => explicitOrder ?? selectedOrder.value;

const handlePrintOrder = async (explicitOrder?: PenunjangLabOrderItem) => {
  const target = resolveTargetOrder(explicitOrder);
  if (!target) return;

  printing.value = true;
  try {
    const [detail] = await Promise.all([
      penunjangLabService.getOrderById(target.id),
      companyProfileStore.hasFetched
        ? Promise.resolve()
        : companyProfileStore.fetchProfile(),
    ]);
    const header = await resolvePrintClinicHeaderWithLogo(
      companyProfileStore.profile,
      authStore.username,
    );
    const opened = printHasilPenunjangLab(detail, header);
    if (!opened) {
      showToast(
        "Popup cetak diblokir browser. Izinkan popup untuk mencetak hasil lab.",
        "warning",
      );
    }
  } catch (err) {
    showToast(
      extractApiErrorMessage(err, "Gagal menyiapkan cetakan hasil lab"),
      "error",
    );
  } finally {
    printing.value = false;
  }
};

const handleVerifyOrder = async (explicitOrder?: PenunjangLabOrderItem) => {
  const target = resolveTargetOrder(explicitOrder);
  if (!target || !canManage.value) return;

  const criticalCount =
    explicitOrder ? target.jumlahKritis ?? 0 : liveStats.value.criticalCount;
  const warningText =
    criticalCount > 0
      ? `Terdapat ${criticalCount} nilai KRITIS pada hasil ini. Pastikan hasil sudah dikonfirmasi sebelum verifikasi.`
      : `Setelah diverifikasi, hasil order ${target.noLab} bersifat final dan terkunci secara elektronik.`;

  const confirm = await Swal.fire({
    title: "Verifikasi Hasil Laboratorium?",
    text: warningText,
    icon: criticalCount > 0 ? "warning" : "question",
    showCancelButton: true,
    confirmButtonText: "Ya, Verifikasi Hasil",
    cancelButtonText: "Batal",
    reverseButtons: true,
  });
  if (!confirm.isConfirmed) return;

  verifying.value = true;
  try {
    const updated = await penunjangLabService.verifyOrder(target.id);
    showToast(`Order ${updated.noLab} berhasil diverifikasi`, "success");

    if (
      workspace.mode.value === "detail" &&
      selectedOrder.value?.id === updated.id
    ) {
      workspace.switchDetailItem({ kind: "order", order: updated });
      await orderWorkspaceRef.value?.reloadOrder();
    }
    await Promise.all([
      fetchOrders(),
      loadVisitHistory(updated.pendaftaranId),
    ]);
  } catch (err) {
    showToast(
      extractApiErrorMessage(err, "Gagal memverifikasi order laboratorium"),
      "error",
    );
  } finally {
    verifying.value = false;
  }
};

const handleCancelOrder = async (explicitOrder?: PenunjangLabOrderItem) => {
  const target = resolveTargetOrder(explicitOrder);
  if (!target || !canManage.value) return;

  const confirm = await Swal.fire({
    title: `Batalkan Order ${target.noLab}?`,
    input: "textarea",
    inputLabel: "Alasan pembatalan order",
    inputPlaceholder: "Cth: Permintaan dibatalkan dokter / salah input...",
    inputValidator: (val) => {
      if (!val || !val.trim()) {
        return "Alasan pembatalan wajib diisi";
      }
      return undefined;
    },
    icon: "warning",
    showCancelButton: true,
    confirmButtonText: "Ya, Batalkan Order",
    cancelButtonText: "Kembali",
    reverseButtons: true,
  });

  if (!confirm.isConfirmed || !confirm.value) return;

  cancelling.value = true;
  try {
    const updated = await penunjangLabService.cancelOrder(
      target.id,
      String(confirm.value).trim(),
    );
    showToast(`Order ${updated.noLab} telah dibatalkan`, "success");

    if (
      workspace.mode.value === "detail" &&
      selectedOrder.value?.id === updated.id
    ) {
      workspace.switchDetailItem({ kind: "order", order: updated });
      await orderWorkspaceRef.value?.reloadOrder();
    }
    await Promise.all([
      fetchOrders(),
      fetchEligible(),
      loadVisitHistory(updated.pendaftaranId),
    ]);
  } catch (err) {
    showToast(
      extractApiErrorMessage(err, "Gagal membatalkan order laboratorium"),
      "error",
    );
  } finally {
    cancelling.value = false;
  }
};

onMounted(async () => {
  await Promise.all([loadUnitOptions(), fetchEligible(), fetchOrders()]);
  isInitializing.value = false;
});

onUnmounted(() => {
  if (eligibleSearchTimer) clearTimeout(eligibleSearchTimer);
  if (orderSearchTimer) clearTimeout(orderSearchTimer);
});
</script>

<template>
  <div class="max-w-[1600px] mx-auto">
    <ThreePanelWorkspace
      :mode="workspace.mode.value"
      :show-left-panel="workspace.isLeftPanelOpen.value"
      :show-right-panel="workspace.isRightPanelOpen.value"
      v-model:mobile-left-open="workspace.mobileLeftDrawerOpen.value"
      v-model:mobile-detail-section="workspace.mobileDetailSection.value"
      right-visibility="always"
      left-width="sm"
      right-width="lg"
      left-title-browse="Filter Antrean Lab"
      left-title-detail="Antrean & Order Lab"
      right-title-browse="Ringkasan Antrean Lab"
      right-title="Ringkasan & Aksi Lab"
      back-label="Daftar Pasien & Order"
      mobile-main-tab-label="Workspace Lab"
      mobile-browse-right-tab-label="Ringkasan"
      mobile-right-tab-label="Ringkasan & Aksi"
      :left-badge-count="
        workspace.mode.value === 'detail'
          ? selection?.kind === 'create'
            ? eligibleItems.length
            : orderItems.length
          : null
      "
      :right-badge-count="
        workspace.mode.value === 'detail'
          ? liveStats.criticalCount > 0
            ? liveStats.criticalCount
            : liveStats.filledParameters
          : eligibleTotalItems
      "
      sticky-max-height-class="max-h-[calc(100vh-8rem)]"
      @toggle-left="workspace.toggleLeftPanel"
      @toggle-right="workspace.toggleRightPanel"
      @toggle-focus="workspace.toggleFocusMode"
      @back-to-browse="handleBackToBrowse"
    >
      <!-- HEADER HALAMAN -->
      <template #header>
        <div class="bg-base-100 border border-base-content/10 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex items-start sm:items-center gap-3.5 min-w-0">
            <div class="w-11 h-11 rounded-2xl border bg-primary/10 text-primary border-primary/20 flex items-center justify-center shrink-0">
              <Microscope class="w-5 h-5" />
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <h1 class="text-base sm:text-xl font-extrabold text-base-content tracking-tight">
                  Laboratorium &amp; Penunjang Medis
                </h1>
                <span class="bg-primary/10 text-primary text-xs font-bold px-2.5 py-0.5 rounded-lg">
                  {{ eligibleTotalItems }} Pasien Siap Order
                </span>
                <span class="bg-info/10 text-info text-xs font-bold px-2.5 py-0.5 rounded-lg">
                  {{ orderTotalItems }} Order Lab
                </span>
              </div>
              <p class="text-xs sm:text-sm text-base-content/60 mt-0.5">
                Order pemeriksaan, input parameter nilai normal/kritis, verifikasi, dan cetak lembar hasil standar LIS dalam satu workspace
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0 self-start sm:self-auto">
            <span
              v-if="!canManage"
              class="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-xl bg-warning/15 text-warning border border-warning/30"
            >
              <Lock class="w-3.5 h-3.5" />
              Baca Saja
            </span>
            <button
              type="button"
              class="btn btn-sm btn-outline rounded-xl font-bold gap-1.5"
              :disabled="activeRefreshing"
              @click="refreshAllData"
            >
              <RefreshCw
                class="w-3.5 h-3.5"
                :class="{ 'animate-spin': activeRefreshing }"
              />
              <span>Muat Ulang</span>
            </button>
          </div>
        </div>
      </template>

      <!-- ZONA 1A: PANEL FILTER BROWSE -->
      <template #filter>
        <PenunjangLabFilterPanel
          :active-tab="activeTab"
          :unit-options="unitOptions"
          :loading="activeRefreshing"
          v-model:eligible-search="eligibleSearch"
          v-model:eligible-filter-mode="eligibleFilterMode"
          v-model:eligible-unit-id="eligibleUnitId"
          v-model:eligible-tanggal-dari="eligibleTanggalDari"
          v-model:eligible-tanggal-sampai="eligibleTanggalSampai"
          v-model:order-search="orderSearch"
          v-model:order-status-filter="orderStatusFilter"
          v-model:order-only-cito="orderOnlyCito"
          v-model:order-tanggal-dari="orderTanggalDari"
          v-model:order-tanggal-sampai="orderTanggalSampai"
          @reset="handleResetActiveFilter"
        />
      </template>

      <!-- ZONA 1B: QUICK SWITCHER MODE DETAIL -->
      <template #list-switcher>
        <PenunjangLabQuickListPanel
          :mode-type="selection?.kind === 'create' ? 'create' : 'order'"
          :eligible-items="eligibleItems"
          :order-items="orderItems"
          :selected-kunjungan-id="selectedKunjungan?.id ?? null"
          :selected-order-id="selectedOrder?.id ?? null"
          @select-eligible="handleSelectEligible"
          @select-order="handleSelectOrder"
          @back-to-filter="handleBackToBrowse"
        />
      </template>

      <!-- ZONA 2A: DAFTAR UTAMA (MODE BROWSE) -->
      <template #main>
        <div class="bg-base-100 border border-base-content/10 rounded-2xl shadow-sm overflow-hidden">
          <!-- Tab Switcher Header -->
          <div class="p-3 sm:p-4 border-b border-base-content/10 bg-base-200/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div class="join bg-base-100 p-1 rounded-xl border border-base-content/10">
              <button
                type="button"
                class="btn btn-xs sm:btn-sm join-item rounded-lg gap-1.5 border-0"
                :class="
                  activeTab === 'eligible'
                    ? 'btn-primary shadow-xs font-bold'
                    : 'btn-ghost text-base-content/70'
                "
                @click="activeTab = 'eligible'"
              >
                <UserCheck class="w-3.5 h-3.5" />
                <span>Antrean Pasien Lab</span>
                <span
                  class="badge badge-xs font-mono"
                  :class="activeTab === 'eligible' ? 'bg-primary-content/20 text-primary-content border-0' : ''"
                >
                  {{ eligibleTotalItems }}
                </span>
              </button>

              <button
                type="button"
                class="btn btn-xs sm:btn-sm join-item rounded-lg gap-1.5 border-0"
                :class="
                  activeTab === 'orders'
                    ? 'btn-primary shadow-xs font-bold'
                    : 'btn-ghost text-base-content/70'
                "
                @click="activeTab = 'orders'"
              >
                <FlaskConical class="w-3.5 h-3.5" />
                <span>Daftar Order &amp; Hasil</span>
                <span
                  class="badge badge-xs font-mono"
                  :class="activeTab === 'orders' ? 'bg-primary-content/20 text-primary-content border-0' : ''"
                >
                  {{ orderTotalItems }}
                </span>
              </button>
            </div>

            <div class="text-[11px] text-base-content/60 font-medium">
              Klik baris pasien/order untuk membuka workspace 3-panel inline
            </div>
          </div>

          <!-- ========== TAB 1: ANTREAN PASIEN ELIGIBLE ========== -->
          <div v-if="activeTab === 'eligible'" class="p-3 sm:p-4">
            <div
              v-if="loadingEligible && eligibleItems.length === 0"
              class="py-12 flex flex-col items-center justify-center gap-2 text-xs text-base-content/60"
            >
              <span class="loading loading-spinner loading-md text-primary" />
              <span>Memuat daftar kunjungan pasien...</span>
            </div>

            <div
              v-else-if="eligibleItems.length === 0"
              class="py-12 px-4 text-center rounded-xl border border-dashed border-base-content/15 space-y-2"
            >
              <UserCheck class="w-9 h-9 text-base-content/30 mx-auto" />
              <div class="font-bold text-sm text-base-content">
                Tidak ada kunjungan pasien ditemukan
              </div>
              <p class="text-xs text-base-content/55">
                Sesuaikan filter unit, tanggal, atau pencarian di panel kiri.
              </p>
              <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  v-if="hasEligibleDateFilter"
                  type="button"
                  class="btn btn-xs btn-primary btn-outline rounded-lg"
                  @click="clearActiveDateFilter"
                >
                  Tampilkan Semua Tanggal
                </button>
                <button
                  v-if="hasActiveEligibleFilter"
                  type="button"
                  class="btn btn-xs btn-outline rounded-lg"
                  @click="handleResetActiveFilter"
                >
                  Reset ke Hari Ini
                </button>
              </div>
            </div>

            <template v-else>
              <!-- Desktop Table -->
              <div class="hidden md:block overflow-x-auto">
                <table class="table table-sm w-full">
                  <thead>
                    <tr class="text-[11px] uppercase text-base-content/60 border-b border-base-content/10">
                      <th>No. Registrasi &amp; Waktu</th>
                      <th>Pasien</th>
                      <th>Unit &amp; Dokter Pengirim</th>
                      <th>Status Kunjungan</th>
                      <th class="text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr
                      v-for="k in eligibleItems"
                      :key="k.id"
                      class="hover:bg-base-200/45 cursor-pointer transition"
                      @click="handleSelectEligible(k)"
                    >
                      <td>
                        <div class="font-mono font-extrabold text-xs text-primary">
                          {{ k.noRegistrasi }}
                        </div>
                        <div class="text-[11px] text-base-content/55">
                          {{ formatDateTime(k.waktuDaftar) }}
                        </div>
                        <span
                          class="mt-1 inline-block px-1.5 py-0.5 rounded border text-[10px] font-bold"
                          :class="getJenisLayananBadgeClass(k.jenisLayananSaatIni)"
                        >
                          {{
                            getOptionLabel(
                              JENIS_LAYANAN_PENDAFTARAN_OPTIONS,
                              k.jenisLayananSaatIni,
                            )
                          }}
                        </span>
                      </td>

                      <td>
                        <div class="font-bold text-xs text-base-content">
                          {{ k.pasien?.penduduk?.namaLengkap || "-" }}
                        </div>
                        <div class="text-[11px] text-base-content/60 font-mono">
                          RM: {{ k.pasien?.noRm || "-" }} •
                          {{ calculateAgeLabel(k.pasien?.penduduk?.tanggalLahir) }}
                        </div>
                        <div class="text-[11px] text-base-content/55">
                          {{ k.namaPenjaminSnapshot || "Umum" }} •
                          {{ k.kelasSaatIni?.nama || "Non-Kelas" }}
                        </div>
                      </td>

                      <td>
                        <div class="font-semibold text-xs">
                          {{ k.unitSaatIni?.nama || "-" }}
                        </div>
                        <div class="text-[11px] text-base-content/60">
                          {{
                            k.dokterSaatIni?.namaTampilan ||
                            k.dokterSaatIni?.penduduk?.namaLengkap ||
                            "-"
                          }}
                        </div>
                      </td>

                      <td>
                        <div class="flex flex-col items-start gap-1">
                          <span
                            class="px-2 py-0.5 rounded-md border text-[10px] font-bold"
                            :class="getStatusKunjunganBadgeClass(k.statusKunjungan)"
                          >
                            {{
                              getOptionLabel(
                                STATUS_KUNJUNGAN_OPTIONS,
                                k.statusKunjungan,
                              )
                            }}
                          </span>
                          <span
                            class="px-2 py-0.5 rounded-md border text-[10px] font-bold"
                            :class="
                              getStatusPembayaranBadgeClass(
                                k.statusPembayaran || 'BELUM_BAYAR',
                              )
                            "
                          >
                            {{
                              getOptionLabel(
                                STATUS_PEMBAYARAN_KUNJUNGAN_OPTIONS,
                                k.statusPembayaran || "BELUM_BAYAR",
                              )
                            }}
                          </span>
                          <span
                            v-if="k.jumlahOrderLab > 0"
                            class="badge badge-xs badge-info badge-outline font-bold"
                          >
                            {{ k.jumlahOrderLab }} order lab
                          </span>
                        </div>
                      </td>

                      <td class="text-right" @click.stop>
                        <button
                          type="button"
                          class="btn btn-xs btn-primary rounded-lg font-bold gap-1"
                          @click="handleSelectEligible(k)"
                        >
                          <Plus class="w-3.5 h-3.5" />
                          <span>Input Lab</span>
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <!-- Mobile Card List -->
              <div class="md:hidden space-y-2.5">
                <div
                  v-for="k in eligibleItems"
                  :key="k.id"
                  class="rounded-xl border border-base-content/10 bg-base-100 p-3 space-y-2 shadow-2xs"
                  @click="handleSelectEligible(k)"
                >
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <span class="font-mono text-xs font-extrabold text-primary">
                        {{ k.noRegistrasi }}
                      </span>
                      <div class="font-bold text-sm text-base-content truncate">
                        {{ k.pasien?.penduduk?.namaLengkap || "-" }}
                      </div>
                      <div class="text-[11px] text-base-content/60 font-mono">
                        RM: {{ k.pasien?.noRm || "-" }} •
                        {{ k.unitSaatIni?.nama || "-" }}
                      </div>
                    </div>
                    <span
                      v-if="k.jumlahOrderLab > 0"
                      class="badge badge-xs badge-info badge-outline font-bold shrink-0"
                    >
                      {{ k.jumlahOrderLab }} order
                    </span>
                  </div>

                  <div class="flex flex-wrap gap-1">
                    <span
                      class="px-2 py-0.5 rounded border text-[10px] font-bold"
                      :class="getStatusKunjunganBadgeClass(k.statusKunjungan)"
                    >
                      {{
                        getOptionLabel(
                          STATUS_KUNJUNGAN_OPTIONS,
                          k.statusKunjungan,
                        )
                      }}
                    </span>
                    <span
                      class="px-2 py-0.5 rounded border text-[10px] font-bold"
                      :class="
                        getStatusPembayaranBadgeClass(
                          k.statusPembayaran || 'BELUM_BAYAR',
                        )
                      "
                    >
                      {{
                        getOptionLabel(
                          STATUS_PEMBAYARAN_KUNJUNGAN_OPTIONS,
                          k.statusPembayaran || "BELUM_BAYAR",
                        )
                      }}
                    </span>
                  </div>

                  <div class="pt-1 flex justify-end">
                    <button
                      type="button"
                      class="btn btn-xs btn-primary rounded-lg font-bold gap-1"
                      @click.stop="handleSelectEligible(k)"
                    >
                      <Plus class="w-3.5 h-3.5" />
                      <span>Input Pemeriksaan Lab</span>
                    </button>
                  </div>
                </div>
              </div>

              <AppPagination
                :current-page="eligiblePage"
                :total-pages="eligibleTotalPages"
                :total-items="eligibleTotalItems"
                :limit="eligibleLimit"
                item-unit="Pasien"
                @change-page="
                  (page) => {
                    eligiblePage = page;
                    fetchEligible();
                  }
                "
              />
            </template>
          </div>

          <!-- ========== TAB 2: DAFTAR ORDER & HASIL LAB ========== -->
          <div v-else class="p-3 sm:p-4">
            <div
              v-if="loadingOrders && orderItems.length === 0"
              class="py-12 flex flex-col items-center justify-center gap-2 text-xs text-base-content/60"
            >
              <span class="loading loading-spinner loading-md text-primary" />
              <span>Memuat daftar order &amp; hasil laboratorium...</span>
            </div>

            <div
              v-else-if="orderItems.length === 0"
              class="py-12 px-4 text-center rounded-xl border border-dashed border-base-content/15 space-y-2"
            >
              <FlaskConical class="w-9 h-9 text-base-content/30 mx-auto" />
              <div class="font-bold text-sm text-base-content">
                Belum ada order laboratorium ditemukan
              </div>
              <p class="text-xs text-base-content/55">
                Coba ubah filter status, tanggal, atau kata kunci di panel kiri.
              </p>
              <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  v-if="hasOrderDateFilter"
                  type="button"
                  class="btn btn-xs btn-primary btn-outline rounded-lg"
                  @click="clearActiveDateFilter"
                >
                  Tampilkan Semua Tanggal
                </button>
                <button
                  v-if="hasActiveOrderFilter"
                  type="button"
                  class="btn btn-xs btn-outline rounded-lg"
                  @click="handleResetActiveFilter"
                >
                  Reset ke Hari Ini
                </button>
              </div>
            </div>

            <template v-else>
              <!-- Desktop Table -->
              <div class="hidden md:block overflow-x-auto">
                <table class="table table-sm w-full">
                  <thead>
                    <tr class="text-[11px] uppercase text-base-content/60 border-b border-base-content/10">
                      <th>No. Lab &amp; Waktu</th>
                      <th>Pasien &amp; Pengirim</th>
                      <th>Pemeriksaan &amp; Progress</th>
                      <th class="text-right">Tarif Lab</th>
                      <th class="text-right">Jasa Medis</th>
                      <th>Status</th>
                      <th class="text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr
                      v-for="ord in orderItems"
                      :key="ord.id"
                      class="hover:bg-base-200/45 cursor-pointer transition"
                      @click="handleSelectOrder(ord)"
                    >
                      <td>
                        <div class="flex items-center gap-1.5 flex-wrap">
                          <span class="font-mono font-extrabold text-xs text-primary">
                            {{ ord.noLab }}
                          </span>
                          <span
                            v-if="ord.isCito"
                            class="badge badge-xs badge-error font-bold"
                          >
                            CITO
                          </span>
                        </div>
                        <div class="text-[11px] text-base-content/55">
                          {{ formatDateTime(ord.waktuOrder) }}
                        </div>
                      </td>

                      <td>
                        <div class="font-bold text-xs text-base-content">
                          {{ ord.pasien?.penduduk?.namaLengkap || "-" }}
                        </div>
                        <div class="text-[11px] text-base-content/60 font-mono">
                          RM: {{ ord.pasien?.noRm || "-" }} •
                          {{ ord.pendaftaran?.noRegistrasi || "-" }}
                        </div>
                        <div class="text-[11px] text-base-content/55">
                          {{ ord.unitPengirim?.nama || "-" }}
                        </div>
                      </td>

                      <td class="max-w-[260px]">
                        <div class="text-xs font-semibold truncate">
                          {{ (ord.itemNames || []).join(", ") || "-" }}
                        </div>
                        <div class="flex items-center gap-1.5 mt-1 flex-wrap">
                          <span class="text-[11px] font-mono text-base-content/60">
                            {{ ord.jumlahTerisi ?? 0 }}/{{ ord.jumlahParameter ?? 0 }} param
                          </span>
                          <span
                            v-if="(ord.jumlahKritis ?? 0) > 0"
                            class="badge badge-xs badge-error font-bold gap-0.5"
                          >
                            <AlertTriangle class="w-2.5 h-2.5" />
                            {{ ord.jumlahKritis }} kritis
                          </span>
                          <span
                            v-else-if="(ord.jumlahAbnormal ?? 0) > 0"
                            class="badge badge-xs badge-warning font-bold"
                          >
                            {{ ord.jumlahAbnormal }} abnormal
                          </span>
                        </div>
                      </td>

                      <td class="text-right font-mono font-extrabold text-xs text-primary">
                        {{ formatRupiah(ord.totalTarif) }}
                      </td>

                      <td class="text-right font-mono text-[11px] text-base-content/75">
                        <div>Dr: {{ formatRupiah(ord.totalJasaDokter) }}</div>
                        <div>Nks: {{ formatRupiah(ord.totalJasaNakes) }}</div>
                      </td>

                      <td>
                        <div class="flex flex-col items-start gap-1">
                          <span
                            class="px-2 py-0.5 rounded-md border text-[10px] font-bold"
                            :class="getStatusPenunjangLabBadgeClass(ord.statusLab)"
                          >
                            {{
                              getOptionLabel(
                                STATUS_PENUNJANG_LAB_OPTIONS,
                                ord.statusLab,
                              )
                            }}
                          </span>
                          <span
                            class="px-2 py-0.5 rounded-md border text-[10px] font-bold"
                            :class="
                              getStatusPembayaranBadgeClass(ord.statusPembayaran)
                            "
                          >
                            {{
                              getOptionLabel(
                                STATUS_PEMBAYARAN_KUNJUNGAN_OPTIONS,
                                ord.statusPembayaran,
                              )
                            }}
                          </span>
                        </div>
                      </td>

                      <td class="text-right" @click.stop>
                        <div class="inline-flex items-center gap-1">
                          <button
                            type="button"
                            class="btn btn-xs btn-primary rounded-lg font-bold"
                            @click="handleSelectOrder(ord)"
                          >
                            Buka
                          </button>
                          <button
                            type="button"
                            class="btn btn-xs btn-ghost btn-square rounded-lg"
                            title="Cetak Hasil LIS"
                            @click="handlePrintOrder(ord)"
                          >
                            <Printer class="w-3.5 h-3.5" />
                          </button>
                          <button
                            v-if="
                              canManage &&
                              (ord.statusLab === StatusPenunjangLab.SELESAI_INPUT ||
                                ord.statusLab === StatusPenunjangLab.DIPROSES)
                            "
                            type="button"
                            class="btn btn-xs btn-ghost text-success btn-square rounded-lg"
                            title="Verifikasi Hasil Lab"
                            @click="handleVerifyOrder(ord)"
                          >
                            <CheckCircle2 class="w-3.5 h-3.5" />
                          </button>
                          <button
                            v-if="
                              canManage &&
                              ord.statusLab !== StatusPenunjangLab.TERVERIFIKASI &&
                              ord.statusLab !== StatusPenunjangLab.BATAL
                            "
                            type="button"
                            class="btn btn-xs btn-ghost text-error btn-square rounded-lg"
                            title="Batalkan Order"
                            @click="handleCancelOrder(ord)"
                          >
                            <XCircle class="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <!-- Mobile Cards -->
              <div class="md:hidden space-y-2.5">
                <div
                  v-for="ord in orderItems"
                  :key="ord.id"
                  class="rounded-xl border border-base-content/10 bg-base-100 p-3 space-y-2 shadow-2xs"
                  @click="handleSelectOrder(ord)"
                >
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <div class="flex items-center gap-1.5 flex-wrap">
                        <span class="font-mono text-xs font-extrabold text-primary">
                          {{ ord.noLab }}
                        </span>
                        <span
                          v-if="ord.isCito"
                          class="badge badge-xs badge-error font-bold"
                        >
                          CITO
                        </span>
                      </div>
                      <div class="font-bold text-sm text-base-content truncate">
                        {{ ord.pasien?.penduduk?.namaLengkap || "-" }}
                      </div>
                      <div class="text-[11px] text-base-content/60 truncate">
                        {{ (ord.itemNames || []).join(", ") || "-" }}
                      </div>
                    </div>

                    <div class="text-right shrink-0">
                      <div class="font-mono text-xs font-extrabold text-primary text-right">
                        {{ formatRupiah(ord.totalTarif) }}
                      </div>
                      <div class="text-[10px] font-mono text-base-content/55">
                        {{ ord.jumlahTerisi ?? 0 }}/{{ ord.jumlahParameter ?? 0 }} param
                      </div>
                    </div>
                  </div>

                  <div class="flex items-center justify-between gap-2 pt-1">
                    <div class="flex flex-wrap gap-1">
                      <span
                        class="px-2 py-0.5 rounded border text-[10px] font-bold"
                        :class="getStatusPenunjangLabBadgeClass(ord.statusLab)"
                      >
                        {{
                          getOptionLabel(
                            STATUS_PENUNJANG_LAB_OPTIONS,
                            ord.statusLab,
                          )
                        }}
                      </span>
                      <span
                        v-if="(ord.jumlahKritis ?? 0) > 0"
                        class="badge badge-xs badge-error font-bold"
                      >
                        {{ ord.jumlahKritis }} kritis
                      </span>
                    </div>

                    <div class="flex items-center gap-1" @click.stop>
                      <button
                        type="button"
                        class="btn btn-xs btn-ghost btn-square rounded-lg"
                        title="Cetak Hasil"
                        @click="handlePrintOrder(ord)"
                      >
                        <Printer class="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        class="btn btn-xs btn-primary rounded-lg font-bold"
                        @click="handleSelectOrder(ord)"
                      >
                        Buka
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <AppPagination
                :current-page="orderPage"
                :total-pages="orderTotalPages"
                :total-items="orderTotalItems"
                :limit="orderLimit"
                item-unit="Order"
                @change-page="
                  (page) => {
                    orderPage = page;
                    fetchOrders();
                  }
                "
              />
            </template>
          </div>
        </div>
      </template>

      <!-- ZONA 2B: WORKSPACE EDITOR / HASIL LAB INLINE -->
      <template #main-detail>
        <PenunjangLabOrderWorkspace
          v-if="selection"
          ref="orderWorkspaceRef"
          :mode-type="selection.kind === 'create' ? 'create' : 'order'"
          :kunjungan="selectedKunjungan"
          :order-id="selectedOrder?.id ?? null"
          :can-manage="canManage"
          :submitting-external="verifying || printing || cancelling"
          @saved="handleOrderSaved"
          @order-loaded="handleOrderLoaded"
          @live-stats="handleLiveStatsUpdate"
          @verify="handleVerifyOrder()"
          @print="handlePrintOrder()"
          @cancel-order="handleCancelOrder()"
        />
      </template>

      <template #empty-detail>
        <div class="rounded-2xl border border-dashed border-base-content/20 bg-base-100 p-10 text-center space-y-2">
          <FlaskConical class="w-10 h-10 text-primary/40 mx-auto" />
          <div class="font-bold text-sm">Pilih Pasien atau Order Lab</div>
          <p class="text-xs text-base-content/60">
            Pilih item dari panel antrean kiri atau kembali ke daftar utama.
          </p>
          <button
            type="button"
            class="btn btn-sm btn-primary rounded-xl mt-2"
            @click="handleBackToBrowse"
          >
            Kembali ke Daftar
          </button>
        </div>
      </template>

      <!-- ZONA 3A: RINGKASAN ANTREAN BROWSE -->
      <template #right-browse>
        <PenunjangLabBrowseSummaryPanel
          :active-tab="activeTab"
          :eligible-total-items="eligibleTotalItems"
          :order-total-items="orderTotalItems"
          :order-items="orderItems"
          :active-order-status="orderStatusFilter"
          @switch-tab="(tab) => (activeTab = tab)"
          @quick-order-status="handleQuickOrderStatus"
        />
      </template>

      <!-- ZONA 3B: RINGKASAN KONTEKSTUAL & AKSI CEPAT -->
      <template #detail>
        <PenunjangLabContextPanel
          v-if="selection"
          :mode-type="selection.kind === 'create' ? 'create' : 'order'"
          :kunjungan="selectedKunjungan"
          :order="selectedOrder"
          :live-stats="liveStats"
          :visit-history-orders="visitHistoryOrders"
          :can-manage="canManage"
          :verifying="verifying"
          :printing="printing"
          @print="handlePrintOrder()"
          @verify="handleVerifyOrder()"
          @cancel-order="handleCancelOrder()"
          @select-history-order="handleSelectOrder"
        />
      </template>
    </ThreePanelWorkspace>
  </div>
</template>
