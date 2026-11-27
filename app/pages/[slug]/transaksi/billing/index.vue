<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { Eye, Lock, ReceiptText, RefreshCw } from "lucide-vue-next";
import ThreePanelWorkspace from "@/components/layout/ThreePanelWorkspace.vue";
import BillingDetailPanel from "@/components/billing/BillingDetailPanel.vue";
import BillingFilterPanel from "@/components/billing/BillingFilterPanel.vue";
import BillingKasirPaymentCard from "@/components/billing/BillingKasirPaymentCard.vue";
import BillingKwitansiList from "@/components/billing/BillingKwitansiList.vue";
import BillingQuickListPanel from "@/components/billing/BillingQuickListPanel.vue";
import BillingShiftSummaryPanel from "@/components/billing/BillingShiftSummaryPanel.vue";
import AppPagination from "@/components/ui/AppPagination.vue";
import { useBillingSession } from "@/composables/useBillingSession";
import { useThreePanelWorkspace } from "@/composables/useThreePanelWorkspace";
import { useCurrency } from "@/composables/useCurrency";
import { useDate } from "@/composables/useDate";
import { usePermission } from "@/composables/usePermission";
import { useToast } from "@/composables/useToast";
import { BillingService } from "@/services/billing.service";
import { DokterService } from "@/services/dokter.service";
import { UnitService } from "@/services/unit.service";
import { extractApiErrorMessage } from "@/utils/api-error.util";
import {
  getBillingPatientName,
  getBillingPatientNoRm,
} from "@/utils/billing-patient.util";
import {
  getJenisLayananBadgeClass,
  getJenisPenjaminBadgeClass,
  getOptionLabel,
  getStatusBillingBadgeClass,
  JENIS_LAYANAN_PENDAFTARAN_OPTIONS,
  STATUS_BILLING_TAGIHAN_OPTIONS,
  StatusBillingTagihan,
  type BillingSummaryStats,
  type BillingTagihanItem,
  type CreateBillingPembayaranPayload,
  type DokterItem,
  type PostBillingCustomItemPayload,
  type PostBillingTindakanPayload,
  type UnitOptionItem,
  type UpdateBillingSummaryPayload,
} from "@/types/simrs";

definePageMeta({
  layout: "admin",
});

useHead({
  title: "Billing & Kasir Pasien",
});

const route = useRoute();
const router = useRouter();
const billingService = BillingService();
const unitService = UnitService();
const dokterService = DokterService();
const { formatRupiah } = useCurrency();
const { formatDate, formatDateForInput } = useDate();
const { canWrite } = usePermission();
const { showToast } = useToast();

const canManage = computed(() => canWrite("/transaksi/billing", "Billing"));
const getTodayDate = () => formatDateForInput(new Date());
const initialToday = getTodayDate();

const loading = ref(false);
const isInitializing = ref(true);
const items = ref<BillingTagihanItem[]>([]);
const stats = ref<BillingSummaryStats>({
  totalTagihan: 0,
  jumlahBelumLunas: 0,
  jumlahLunas: 0,
  totalSisaPiutangPasien: 0,
  pendapatanHariIni: 0,
});

const unitOptions = ref<UnitOptionItem[]>([]);
const dokterOptions = ref<DokterItem[]>([]);

// Filter & pagination
const searchQuery = ref("");
const statusFilter = ref<StatusBillingTagihan | "">("");
const unitFilter = ref<number | undefined>(undefined);
const tanggalDari = ref(initialToday);
const tanggalSampai = ref(initialToday);
const currentPage = ref(1);
const limit = ref(10);
const totalItems = ref(0);
const totalPages = ref(1);
const sortBy = ref<
  "id" | "noBilling" | "totalNetto" | "sisaTagihanPasien" | "updatedAt"
>("updatedAt");
const sortType = ref<"ASC" | "DESC">("DESC");

const sortPreset = computed({
  get: () => `${sortBy.value}:${sortType.value}`,
  set: (value: string) => {
    const [field, order] = value.split(":");
    const allowed = [
      "id",
      "noBilling",
      "totalNetto",
      "sisaTagihanPasien",
      "updatedAt",
    ];
    sortBy.value = allowed.includes(field || "")
      ? (field as typeof sortBy.value)
      : "updatedAt";
    sortType.value = order === "ASC" ? "ASC" : "DESC";
    currentPage.value = 1;
    fetchListAndStats();
  },
});

const detailPanelRef = ref<InstanceType<typeof BillingDetailPanel> | null>(null);
const paymentCardRef = ref<InstanceType<typeof BillingKasirPaymentCard> | null>(
  null,
);

const refreshStatsQuietly = async () => {
  try {
    stats.value = await billingService.getSummaryStats();
  } catch {
    // Abaikan error statistik sekunder
  }
};

const syncItemInList = (updated: BillingTagihanItem) => {
  const idx = items.value.findIndex((row) => row.id === updated.id);
  if (idx !== -1) {
    items.value.splice(idx, 1, {
      ...items.value[idx],
      ...updated,
    });
  }
};

const session = useBillingSession({
  onMutated: (updated) => {
    syncItemInList(updated);
    refreshStatsQuietly();
  },
});

const workspace = useThreePanelWorkspace<BillingTagihanItem, number>(
  (row) => row.id,
  {
    defaultLeftOpen: true,
    defaultRightOpen: true,
    autoOpenRightOnDetail: true,
    persistKey: "billing-kasir",
    querySyncKey: "billingId",
    resolveItemByKey: async (rawKey) => {
      const id = Number(rawKey);
      if (!Number.isFinite(id) || id <= 0) return null;
      return await session.loadByBillingId(id);
    },
    onRestoreNotFound: () => {
      showToast("Data billing tidak ditemukan", "warning");
    },
  },
);

const fetchReferences = async () => {
  const [unitRes, dokterRes] = await Promise.allSettled([
    unitService.getUnitOptions(),
    dokterService.getDokter({ page: 1, limit: 100, status: "Y" }),
  ]);
  if (unitRes.status === "fulfilled") unitOptions.value = unitRes.value;
  if (dokterRes.status === "fulfilled") dokterOptions.value = dokterRes.value.items;
};

const fetchListAndStats = async () => {
  loading.value = true;
  try {
    const [listRes, statsRes] = await Promise.all([
      billingService.getTagihanList({
        page: currentPage.value,
        limit: limit.value,
        search: searchQuery.value.trim(),
        statusBilling: statusFilter.value,
        unitId: unitFilter.value,
        tanggalDari: tanggalDari.value || undefined,
        tanggalSampai: tanggalSampai.value || undefined,
        sortBy: sortBy.value,
        sortType: sortType.value,
      }),
      billingService.getSummaryStats().catch(() => stats.value),
    ]);

    items.value = listRes.items;
    totalItems.value = listRes.meta.totalItems;
    totalPages.value = listRes.meta.totalPages || 1;
    currentPage.value = listRes.meta.currentPage || currentPage.value;
    stats.value = statsRes;
  } catch (err: unknown) {
    items.value = [];
    showToast(extractApiErrorMessage(err, "Gagal memuat daftar billing"), "error");
  } finally {
    loading.value = false;
  }
};

let searchTimer: ReturnType<typeof setTimeout> | null = null;
watch(searchQuery, () => {
  if (isInitializing.value) return;
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    currentPage.value = 1;
    fetchListAndStats();
  }, 400);
});

watch([statusFilter, unitFilter, tanggalDari, tanggalSampai], () => {
  if (isInitializing.value) return;
  currentPage.value = 1;
  fetchListAndStats();
});

const handleImmediateSearch = () => {
  if (searchTimer) clearTimeout(searchTimer);
  currentPage.value = 1;
  fetchListAndStats();
};

const handleOpenBilling = async (row: BillingTagihanItem) => {
  workspace.openDetail(row);
  const full = await session.loadByBillingId(row.id);
  if (full) {
    workspace.switchDetailItem(full);
    syncItemInList(full);
  }
};

const handleSwitchQuickItem = async (row: BillingTagihanItem) => {
  workspace.switchDetailItem(row);
  const full = await session.loadByBillingId(row.id);
  if (full) {
    workspace.switchDetailItem(full);
    syncItemInList(full);
  }
};

const handleBackToBrowse = async () => {
  session.clearSession();
  if (route.query.pendaftaranId) {
    const nextQuery = { ...route.query };
    delete nextQuery.pendaftaranId;
    await router.replace({ query: nextQuery });
  }
  workspace.backToBrowse();
  fetchListAndStats();
};

const handleBackToFilterFromQuickList = async () => {
  await handleBackToBrowse();
  workspace.isLeftPanelOpen.value = true;
};

const hasDateFilter = computed(() =>
  Boolean(tanggalDari.value || tanggalSampai.value),
);

const hasActiveFilter = computed(() => {
  const today = getTodayDate();
  return Boolean(
    searchQuery.value.trim() ||
      statusFilter.value ||
      unitFilter.value ||
      tanggalDari.value !== today ||
      tanggalSampai.value !== today,
  );
});

const handleResetFilter = () => {
  if (searchTimer) clearTimeout(searchTimer);
  const today = getTodayDate();
  const watchedChanged =
    statusFilter.value !== "" ||
    unitFilter.value !== undefined ||
    tanggalDari.value !== today ||
    tanggalSampai.value !== today;
  searchQuery.value = "";
  statusFilter.value = "";
  unitFilter.value = undefined;
  tanggalDari.value = today;
  tanggalSampai.value = today;
  currentPage.value = 1;
  if (!watchedChanged) {
    fetchListAndStats();
  }
};

const clearDateFilter = () => {
  tanggalDari.value = "";
  tanggalSampai.value = "";
};

const handleQuickStatus = (status: StatusBillingTagihan | "") => {
  statusFilter.value = status;
};

const handlePageChange = (page: number) => {
  currentPage.value = page;
  fetchListAndStats();
};

// Handler mutasi Zona 2 & Zona 3
const handlePostTindakan = async (payload: PostBillingTindakanPayload) => {
  const updated = await session.postTindakan(payload);
  if (updated) {
    detailPanelRef.value?.resetChargeForms();
    workspace.switchDetailItem(updated);
  }
};

const handlePostCustomItem = async (payload: PostBillingCustomItemPayload) => {
  const updated = await session.postCustomItem(payload);
  if (updated) {
    detailPanelRef.value?.resetChargeForms();
    workspace.switchDetailItem(updated);
  }
};

const handleUpdateSummary = async (payload: UpdateBillingSummaryPayload) => {
  const updated = await session.updateSummary(payload);
  if (updated) {
    detailPanelRef.value?.resetChargeForms();
    workspace.switchDetailItem(updated);
  }
};

const handleToggleLock = async () => {
  const updated = await session.toggleLock();
  if (updated) {
    workspace.switchDetailItem(updated);
  }
};

const handleSubmitSinglePayment = async (
  payload: CreateBillingPembayaranPayload,
) => {
  const updated = await session.submitSinglePayment(payload, {
    onSuccess: () => paymentCardRef.value?.resetAfterSingleSuccess(),
    onError: () => paymentCardRef.value?.refreshSingleIdempotencyKey(),
  });
  if (updated) {
    workspace.switchDetailItem(updated);
  }
};

const handleSubmitSplitPayment = async (
  legs: CreateBillingPembayaranPayload[],
) => {
  await session.submitSplitPayment(legs, {
    onLegSuccess: (key) => paymentCardRef.value?.markSplitLegSucceeded(key),
    onFailure: () => paymentCardRef.value?.refreshSplitIdempotencyKeys(),
  });
  if (session.detail.value) {
    workspace.switchDetailItem(session.detail.value);
  }
};

const handleConfirmVoid = async () => {
  const updated = await session.confirmVoid();
  if (updated) {
    workspace.switchDetailItem(updated);
  }
};

onMounted(async () => {
  await Promise.all([fetchReferences(), fetchListAndStats()]);

  // Dukung deep-link dari modul klinis: /transaksi/billing?pendaftaranId=...
  const qBilling = Number(route.query.billingId);
  const qPendaftaran = Number(route.query.pendaftaranId);
  if (!qBilling && Number.isFinite(qPendaftaran) && qPendaftaran > 0) {
    const resolved = await session.loadByPendaftaranId(qPendaftaran);
    if (resolved) {
      const nextQuery = { ...route.query };
      delete nextQuery.pendaftaranId;
      await router.replace({ query: nextQuery });
      workspace.openDetail(resolved);
    }
  }

  isInitializing.value = false;
});

onUnmounted(() => {
  if (searchTimer) clearTimeout(searchTimer);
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
      right-width="xl"
      left-title-browse="Filter Tagihan"
      left-title-detail="Antrean Kasir"
      right-title-browse="Ringkasan Kasir"
      right-title="Loket Pembayaran & Kwitansi"
      back-label="Daftar Billing"
      mobile-main-tab-label="Rincian Tagihan"
      mobile-browse-right-tab-label="Ringkasan"
      mobile-right-tab-label="Kasir & Kwitansi"
      :left-badge-count="workspace.mode.value === 'detail' ? items.length : null"
      :right-badge-count="
        workspace.mode.value === 'detail'
          ? (session.detail.value?.pembayaranList?.length ?? 0)
          : stats.jumlahBelumLunas
      "
      sticky-max-height-class="max-h-[calc(100vh-8rem)]"
      @toggle-left="workspace.toggleLeftPanel"
      @toggle-right="workspace.toggleRightPanel"
      @toggle-focus="workspace.toggleFocusMode"
      @back-to-browse="handleBackToBrowse"
    >
      <!-- HEADER HALAMAN -->
      <template #header>
        <div
          class="bg-base-100 border border-base-content/10 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div class="flex items-start sm:items-center gap-3.5 min-w-0">
            <div
              class="w-11 h-11 rounded-2xl border bg-primary/10 text-primary border-primary/20 flex items-center justify-center shrink-0"
            >
              <ReceiptText class="w-5 h-5" />
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <h1 class="text-base sm:text-xl font-extrabold text-base-content tracking-tight">
                  Billing &amp; Kasir Pasien
                </h1>
                <span class="bg-primary/10 text-primary text-xs font-bold px-2.5 py-0.5 rounded-lg">
                  {{ totalItems }} Tagihan
                </span>
              </div>
              <p class="text-xs sm:text-sm text-base-content/60 mt-0.5">
                Sentralisasi ledger tagihan kunjungan (Poli, Lab, Tindakan, Farmasi) dan loket kasir partial &amp; non-tunai
              </p>
            </div>
          </div>

          <button
            type="button"
            class="btn btn-ghost btn-sm rounded-xl border border-base-content/10 gap-1.5 font-semibold self-end sm:self-center"
            :disabled="loading"
            @click="fetchListAndStats"
          >
            <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': loading }" />
            <span>Muat Ulang</span>
          </button>
        </div>
      </template>

      <!-- ZONA 1A: FILTER SAAT MODE BROWSE -->
      <template #filter>
        <BillingFilterPanel
          v-model:search="searchQuery"
          v-model:status-billing="statusFilter"
          v-model:unit-id="unitFilter"
          v-model:tanggal-dari="tanggalDari"
          v-model:tanggal-sampai="tanggalSampai"
          :unit-options="unitOptions"
          :loading="loading"
          @search-submit="handleImmediateSearch"
          @reset="handleResetFilter"
        />
      </template>

      <!-- ZONA 1B: QUICK LIST ANTREAN KASIR SAAT MODE DETAIL -->
      <template #list-switcher>
        <BillingQuickListPanel
          :items="items"
          :selected-id="workspace.selectedKey.value"
          @select="handleSwitchQuickItem"
          @back-to-filter="handleBackToFilterFromQuickList"
        />
      </template>

      <!-- ZONA 2A: DAFTAR TAGIHAN BILLING -->
      <template #main>
        <div class="bg-base-100 border border-base-content/10 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
          <!-- Toolbar Sort & Limit -->
          <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-base-content/10">
            <div class="text-xs font-bold text-base-content/70">
              Menampilkan {{ items.length }} dari {{ totalItems }} tagihan
            </div>
            <div class="flex items-center gap-2">
              <select
                v-model="sortPreset"
                aria-label="Urutkan billing"
                class="select select-bordered select-sm rounded-xl text-xs font-semibold"
              >
                <option value="updatedAt:DESC">Terbaru Diperbarui</option>
                <option value="sisaTagihanPasien:DESC">Sisa Tagihan Terbesar</option>
                <option value="totalNetto:DESC">Total Netto Terbesar</option>
                <option value="noBilling:ASC">No. Billing (A → Z)</option>
              </select>

              <select
                v-model.number="limit"
                aria-label="Jumlah per halaman"
                class="select select-bordered select-sm rounded-xl text-xs font-semibold w-24"
                @change="currentPage = 1; fetchListAndStats()"
              >
                <option :value="10">10 / hal</option>
                <option :value="20">20 / hal</option>
                <option :value="50">50 / hal</option>
              </select>
            </div>
          </div>

          <!-- Loading -->
          <div v-if="loading" class="space-y-3">
            <div v-for="i in 5" :key="i" class="h-14 bg-base-200/70 rounded-xl animate-pulse" />
          </div>

          <!-- Empty -->
          <div
            v-else-if="items.length === 0"
            class="py-14 text-center rounded-2xl border border-dashed border-base-content/15 text-xs text-base-content/60 space-y-3"
          >
            <p>Belum ada data billing yang sesuai filter.</p>
            <div class="flex flex-wrap items-center justify-center gap-2">
              <button
                v-if="hasDateFilter"
                type="button"
                class="btn btn-outline btn-primary btn-xs rounded-xl font-bold"
                @click="clearDateFilter"
              >
                Tampilkan Semua Tanggal
              </button>
              <button
                v-if="hasActiveFilter"
                type="button"
                class="btn btn-ghost btn-xs rounded-xl font-bold"
                @click="handleResetFilter"
              >
                Reset ke Hari Ini
              </button>
            </div>
          </div>

          <!-- Desktop Table & Mobile Cards -->
          <template v-else>
            <div class="hidden md:block overflow-x-auto">
              <table class="table w-full text-left">
                <thead>
                  <tr class="bg-base-200/50 text-[11px] font-bold uppercase text-base-content/65">
                    <th>No. Billing &amp; Reg</th>
                    <th>Pasien</th>
                    <th>Unit &amp; Penjamin</th>
                    <th class="text-right">Total Netto</th>
                    <th class="text-right">Porsi Penjamin</th>
                    <th class="text-right">Sisa Pasien</th>
                    <th>Status</th>
                    <th class="text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-base-content/5 text-xs">
                  <tr
                    v-for="row in items"
                    :key="row.id"
                    class="hover:bg-base-200/40 cursor-pointer transition-colors"
                    @click="handleOpenBilling(row)"
                  >
                    <td>
                      <div class="font-mono font-extrabold text-primary flex items-center gap-1">
                        <span>{{ row.noBilling }}</span>
                        <Lock v-if="row.isLocked" class="w-3 h-3 text-secondary" />
                      </div>
                      <div class="text-[11px] text-base-content/60 font-mono">
                        {{ row.pendaftaran?.noRegistrasi || "-" }} •
                        {{ formatDate(row.pendaftaran?.tanggalKunjungan) }}
                      </div>
                    </td>
                    <td class="min-w-[140px]">
                      <div class="font-bold text-base-content">
                        {{ getBillingPatientName(row) }}
                      </div>
                      <div class="text-[11px] text-base-content/60 font-mono whitespace-nowrap">
                        RM: {{ getBillingPatientNoRm(row) }}
                      </div>
                    </td>
                    <td>
                      <div class="font-semibold">
                        {{ row.pendaftaran?.unitSaatIni?.nama || "-" }}
                      </div>
                      <div class="flex items-center gap-1 mt-0.5">
                        <span
                          class="text-[10px] font-bold px-1.5 py-0.5 rounded border"
                          :class="getJenisLayananBadgeClass(row.pendaftaran?.jenisLayananSaatIni)"
                        >
                          {{
                            getOptionLabel(
                              JENIS_LAYANAN_PENDAFTARAN_OPTIONS,
                              row.pendaftaran?.jenisLayananSaatIni,
                            )
                          }}
                        </span>
                        <span
                          class="text-[10px] font-bold px-1.5 py-0.5 rounded border"
                          :class="getJenisPenjaminBadgeClass(row.pendaftaran?.jenisPenjamin)"
                        >
                          {{ row.pendaftaran?.namaPenjaminSnapshot || "Umum" }}
                        </span>
                      </div>
                    </td>
                    <td class="text-right font-mono font-bold">
                      {{ formatRupiah(row.totalNetto) }}
                    </td>
                    <td class="text-right font-mono text-info font-semibold">
                      {{ formatRupiah(row.totalDitanggungPenjamin) }}
                    </td>
                    <td
                      class="text-right font-mono font-extrabold"
                      :class="Number(row.sisaTagihanPasien) > 0 ? 'text-error' : 'text-success'"
                    >
                      {{ formatRupiah(row.sisaTagihanPasien) }}
                    </td>
                    <td>
                      <span
                        class="text-[10px] font-bold px-2 py-0.5 rounded-lg border inline-block"
                        :class="getStatusBillingBadgeClass(row.statusBilling)"
                      >
                        {{ getOptionLabel(STATUS_BILLING_TAGIHAN_OPTIONS, row.statusBilling) }}
                      </span>
                    </td>
                    <td class="text-right whitespace-nowrap" @click.stop>
                      <button
                        type="button"
                        class="btn btn-primary btn-xs rounded-lg font-bold gap-1 flex-nowrap whitespace-nowrap shrink-0"
                        @click="handleOpenBilling(row)"
                      >
                        <Eye class="w-3.5 h-3.5 shrink-0" />
                        <span>Kasir</span>
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Mobile Cards -->
            <div class="md:hidden space-y-3">
              <div
                v-for="row in items"
                :key="row.id"
                class="p-3.5 rounded-2xl border border-base-content/10 bg-base-100 space-y-2 shadow-xs"
                @click="handleOpenBilling(row)"
              >
                <div class="flex items-start justify-between gap-2">
                  <div>
                    <div class="font-mono font-extrabold text-xs text-primary">
                      {{ row.noBilling }}
                    </div>
                    <div class="font-bold text-sm">
                      {{ getBillingPatientName(row) }}
                    </div>
                    <div class="text-[11px] text-base-content/60 font-mono">
                      RM: {{ getBillingPatientNoRm(row) }} •
                      {{ row.pendaftaran?.noRegistrasi || "-" }}
                    </div>
                  </div>
                  <span
                    class="text-[10px] font-bold px-2 py-0.5 rounded-lg border shrink-0"
                    :class="getStatusBillingBadgeClass(row.statusBilling)"
                  >
                    {{ getOptionLabel(STATUS_BILLING_TAGIHAN_OPTIONS, row.statusBilling) }}
                  </span>
                </div>

                <div class="flex items-center justify-between pt-2 border-t border-base-content/10 text-xs">
                  <div>
                    <span class="text-base-content/60">Sisa Pasien: </span>
                    <span
                      class="font-mono font-extrabold"
                      :class="Number(row.sisaTagihanPasien) > 0 ? 'text-error' : 'text-success'"
                    >
                      {{ formatRupiah(row.sisaTagihanPasien) }}
                    </span>
                  </div>
                  <button
                    type="button"
                    class="btn btn-primary btn-xs rounded-lg font-bold gap-1 flex-nowrap whitespace-nowrap shrink-0"
                  >
                    <Eye class="w-3.5 h-3.5 shrink-0" />
                    <span>Kasir</span>
                  </button>
                </div>
              </div>
            </div>

            <AppPagination
              :current-page="currentPage"
              :total-pages="totalPages"
              :total-items="totalItems"
              @page-change="handlePageChange"
            />
          </template>
        </div>
      </template>

      <!-- ZONA 3A: RINGKASAN SHIFT KASIR SAAT MODE BROWSE -->
      <template #right-browse>
        <BillingShiftSummaryPanel
          :stats="stats"
          :active-status-filter="statusFilter"
          @quick-status="handleQuickStatus"
        />
      </template>

      <!-- ZONA 2B: RINCIAN TAGIHAN & LEDGER ITEM -->
      <template #main-detail>
        <BillingDetailPanel
          ref="detailPanelRef"
          v-model:selected-item-ids="session.selectedItemIds.value"
          :detail="session.detail.value"
          :loading="session.loading.value"
          :submitting-charge="session.submittingCharge.value"
          :submitting-summary="session.submittingSummary.value"
          :dokter-options="dokterOptions"
          :can-manage="canManage"
          @reload="session.reloadDetail"
          @toggle-lock="handleToggleLock"
          @print="session.printDocument(null)"
          @post-tindakan="handlePostTindakan"
          @post-custom-item="handlePostCustomItem"
          @update-summary="handleUpdateSummary"
          @void-item="(item) => session.openVoidDialog('item', item.id, item.namaItemSnapshot)"
        />
      </template>

      <!-- ZONA 3B: LOKET PEMBAYARAN KASIR & RIWAYAT KWITANSI -->
      <template #detail>
        <div v-if="session.loading.value && !session.detail.value" class="space-y-3">
          <div class="h-64 bg-base-200/70 rounded-2xl animate-pulse" />
          <div class="h-40 bg-base-200/70 rounded-2xl animate-pulse" />
        </div>
        <div v-else-if="session.detail.value" class="space-y-4">
          <BillingKasirPaymentCard
            ref="paymentCardRef"
            :detail="session.detail.value"
            :can-manage="canManage"
            :submitting="session.submittingPayment.value"
            :selected-items="session.selectedBillingItems.value"
            @submit-single="handleSubmitSinglePayment"
            @submit-split="handleSubmitSplitPayment"
            @clear-selected-items="session.selectedItemIds.value = []"
          />

          <BillingKwitansiList
            :pembayaran-list="session.detail.value.pembayaranList ?? []"
            :can-manage="canManage"
            @print="(pay) => session.printDocument(pay)"
            @void="(pay) => session.openVoidDialog('payment', pay.id, pay.noKwitansi)"
          />
        </div>
      </template>
    </ThreePanelWorkspace>

    <!-- Modal Konfirmasi Void Item / Kwitansi -->
    <div
      v-if="session.voidDialog.open"
      class="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        class="bg-base-100 border border-base-content/10 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4"
      >
        <h4 class="font-extrabold text-base text-base-content">
          {{
            session.voidDialog.targetType === "item"
              ? "Void Item Billing"
              : "Batalkan Kwitansi Pembayaran"
          }}
        </h4>
        <p class="text-xs text-base-content/70">
          Item/Kwitansi <strong>{{ session.voidDialog.label }}</strong> akan ditandai
          batal untuk keperluan audit trail tanpa menghapus catatan historis.
        </p>
        <div class="space-y-1">
          <label class="text-xs font-bold text-base-content/80">
            Alasan Pembatalan <span class="text-error">*</span>
          </label>
          <textarea
            v-model="session.voidDialog.alasan"
            rows="3"
            placeholder="Tuliskan alasan pembatalan..."
            class="textarea textarea-bordered w-full rounded-xl text-xs"
          />
        </div>
        <div class="flex justify-end gap-2">
          <button
            type="button"
            class="btn btn-sm btn-ghost rounded-xl"
            @click="session.voidDialog.open = false"
          >
            Tutup
          </button>
          <button
            type="button"
            class="btn btn-sm btn-error text-white rounded-xl font-bold"
            :disabled="!session.voidDialog.alasan.trim() || session.submittingVoid.value"
            @click="handleConfirmVoid"
          >
            {{ session.submittingVoid.value ? "Memproses..." : "Konfirmasi Batal" }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
