<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import {
  Eye,
  RefreshCw,
  Stethoscope,
  Ticket,
  UserRound,
} from "lucide-vue-next";
import ThreePanelWorkspace from "@/components/layout/ThreePanelWorkspace.vue";
import KunjunganRajalFilterPanel from "@/components/pelayanan/KunjunganRajalFilterPanel.vue";
import PasienKlinisWorkspace, {
  type KlinisTab,
} from "@/components/pelayanan/PasienKlinisWorkspace.vue";
import PasienQuickListPanel from "@/components/pelayanan/PasienQuickListPanel.vue";
import RiwayatKunjunganPanel from "@/components/pelayanan/RiwayatKunjunganPanel.vue";
import AppPagination from "@/components/ui/AppPagination.vue";
import { useThreePanelWorkspace } from "@/composables/useThreePanelWorkspace";
import { useDate } from "@/composables/useDate";
import { usePermission } from "@/composables/usePermission";
import { useToast } from "@/composables/useToast";
import { DokterService } from "@/services/dokter.service";
import { PendaftaranService } from "@/services/pendaftaran.service";
import { UnitService } from "@/services/unit.service";
import { UserService } from "@/services/user.service";
import { useAuthStore } from "@/stores/auth";
import { extractApiErrorMessage } from "@/utils/api-error.util";
import {
  calculateAgeLabel,
  formatNamaGelarDokter,
  getJenisPenjaminBadgeClass,
  getOptionLabel,
  getStatusKunjunganBadgeClass,
  getStatusPembayaranBadgeClass,
  JenisLayananPendaftaran,
  JenisUnit,
  STATUS_KUNJUNGAN_OPTIONS,
  STATUS_PEMBAYARAN_KUNJUNGAN_OPTIONS,
  StatusKunjungan,
  StatusPembayaranKunjungan,
  type DokterItem,
  type PendaftaranItem,
  type PendaftaranSortField,
  type UnitOptionItem,
} from "@/types/simrs";

definePageMeta({
  layout: "admin",
});

useHead({
  title: "Dashboard Dokter & Perawat",
});

const pendaftaranService = PendaftaranService();
const dokterService = DokterService();
const unitService = UnitService();
const userService = UserService();
const authStore = useAuthStore();
const { formatDate, formatDateForInput } = useDate();
const { canWrite } = usePermission();
const { showToast } = useToast();

const ROUTE_PATH = "/transaksi/dashboard-dokter-perawat";
const RESOURCE_NAME = "Dashboard Dokter & Perawat";

const canManageData = computed(
  () =>
    canWrite(ROUTE_PATH, RESOURCE_NAME) ||
    canWrite("/transaksi/pendaftaran", "Pendaftaran") ||
    canWrite("/transaksi/informasi-kunjungan", "Informasi Kunjungan") ||
    canWrite("/transaksi/billing", "Billing"),
);

const workspace = useThreePanelWorkspace<PendaftaranItem, number>(
  (item) => item.id,
  {
    defaultLeftOpen: true,
    autoOpenRightOnDetail: true,
    persistKey: "dashboard-dokter-perawat",
    querySyncKey: "pendaftaranId",
    resolveItemByKey: async (rawKey) => {
      const id = Number(rawKey);
      if (!Number.isFinite(id) || id <= 0) return null;
      try {
        const detail = await pendaftaranService.getPendaftaranById(id);
        return isEligibleDashboardVisit(detail) ? detail : null;
      } catch {
        return null;
      }
    },
    onRestoreNotFound: () => {
      showToast(
        "Kunjungan yang dipilih sudah lunas, dibatalkan, atau tidak ditemukan",
        "warning",
      );
    },
  },
);

// ===== DATA MASTER & USER LOGIN =====
const unitOptions = ref<UnitOptionItem[]>([]);
const dokterOptions = ref<DokterItem[]>([]);
const loggedInDokterId = ref<number | null>(null);
const isInitializing = ref(true);

const unitRajalOptions = computed(() =>
  unitOptions.value.filter((u) => u.jenisUnit === JenisUnit.RAWAT_JALAN),
);

const defaultKlinisTab = computed<KlinisTab>(() => {
  const roleName = String(authStore.userRole || "").toLowerCase();
  if (loggedInDokterId.value || roleName.includes("dokter")) {
    return "dokter";
  }
  return "perawat";
});

// ===== FILTER STATE =====
const todayStr = formatDateForInput(new Date());
const searchQuery = ref("");
const dokterIdFilter = ref<number | undefined>(undefined);
const unitIdFilter = ref<number | undefined>(undefined);
const tanggalDari = ref(todayStr);
const tanggalSampai = ref(todayStr);

// ===== LIST & PAGINATION STATE =====
const items = ref<PendaftaranItem[]>([]);
const loading = ref(false);
const currentPage = ref(1);
const limit = ref(10);
const totalItems = ref(0);
const totalPages = ref(1);
const sortBy = ref<PendaftaranSortField>("waktuDaftar");
const sortType = ref<"ASC" | "DESC">("ASC");

const sortPreset = computed({
  get: () => `${sortBy.value}:${sortType.value}`,
  set: (value: string) => {
    const [field, order] = value.split(":");
    const allowed: PendaftaranSortField[] = [
      "id",
      "noRegistrasi",
      "tanggalKunjungan",
      "waktuDaftar",
      "createdAt",
    ];
    sortBy.value = allowed.includes(field as PendaftaranSortField)
      ? (field as PendaftaranSortField)
      : "waktuDaftar";
    sortType.value = order === "DESC" ? "DESC" : "ASC";
    currentPage.value = 1;
    fetchItems();
  },
});

const getDokterName = (item: PendaftaranItem): string => {
  const d = item.dokterSaatIni;
  if (!d) return "-";
  return (
    d.namaTampilan ||
    formatNamaGelarDokter(d.gelarDepan, d.penduduk?.namaLengkap, d.gelarBelakang) ||
    d.kodeDokter
  );
};

const getRowNumber = (index: number) =>
  (currentPage.value - 1) * limit.value + index + 1;

const resolveLoggedInDokter = (profilePayload: unknown, doctors: DokterItem[]): number | null => {
  if (!profilePayload || typeof profilePayload !== "object") return null;
  const p = profilePayload as {
    dokterId?: number | null;
    dokter?: { id?: number | null } | null;
    pegawaiId?: number | null;
    pegawai?: { id?: number | null } | null;
  };

  if (p.dokter?.id) return Number(p.dokter.id);
  if (p.dokterId) return Number(p.dokterId);

  const pegawaiId = p.pegawai?.id ?? p.pegawaiId;
  if (pegawaiId) {
    const matched = doctors.find(
      (d) => d.pegawaiId !== null && d.pegawaiId !== undefined && Number(d.pegawaiId) === Number(pegawaiId),
    );
    if (matched) return matched.id;
  }
  return null;
};

const loadInitialReferences = async () => {
  const [unitRes, dokterRes, profileRes] = await Promise.allSettled([
    unitService.getUnitOptions(),
    dokterService.getDokter({
      page: 1,
      limit: 100,
      status: "Y",
      sortBy: "kodeDokter",
      sortType: "ASC",
    }),
    userService.getProfile(),
  ]);

  if (unitRes.status === "fulfilled") {
    unitOptions.value = unitRes.value;
  }
  if (dokterRes.status === "fulfilled") {
    dokterOptions.value = dokterRes.value.items;
  }
  if (profileRes.status === "fulfilled") {
    const rawProfile = (profileRes.value as { data?: unknown })?.data ?? profileRes.value;
    const matchedDokterId = resolveLoggedInDokter(rawProfile, dokterOptions.value);
    loggedInDokterId.value = matchedDokterId;
    if (matchedDokterId) {
      dokterIdFilter.value = matchedDokterId;
    }
  }
};

const isEligibleDashboardVisit = (item: PendaftaranItem): boolean => {
  const isRajal = item.jenisLayananSaatIni === JenisLayananPendaftaran.RAWAT_JALAN;
  const isNotCancelled = item.statusKunjungan !== StatusKunjungan.BATAL;
  const isUnpaid =
    !item.statusPembayaran ||
    item.statusPembayaran === StatusPembayaranKunjungan.BELUM_BAYAR;
  return isRajal && isNotCancelled && isUnpaid;
};

const fetchItems = async () => {
  loading.value = true;
  try {
    const res = await pendaftaranService.getPendaftaran({
      page: currentPage.value,
      limit: limit.value,
      search: searchQuery.value.trim(),
      dokterId: dokterIdFilter.value ? Number(dokterIdFilter.value) : undefined,
      unitId: unitIdFilter.value ? Number(unitIdFilter.value) : undefined,
      tanggalDari: tanggalDari.value,
      tanggalSampai: tanggalSampai.value,
      // Kriteria tetap: Pasien Rajal, Belum Bayar, Tidak Batal Kunjungan
      jenisLayanan: JenisLayananPendaftaran.RAWAT_JALAN,
      statusPembayaran: StatusPembayaranKunjungan.BELUM_BAYAR,
      excludeStatusKunjungan: StatusKunjungan.BATAL,
      sortBy: sortBy.value,
      sortType: sortType.value,
    });

    // Guard defensif jika backend belum menerapkan filter statusPembayaran / excludeStatusKunjungan
    const filtered = res.items.filter(isEligibleDashboardVisit);
    items.value = filtered;
    totalItems.value =
      filtered.length === res.items.length
        ? res.meta.totalItems
        : filtered.length;
    totalPages.value = res.meta.totalPages || 1;
    currentPage.value = res.meta.currentPage || currentPage.value;
  } catch (err: unknown) {
    items.value = [];
    totalItems.value = 0;
    totalPages.value = 1;
    showToast(
      extractApiErrorMessage(err, "Gagal memuat daftar pasien dashboard klinis"),
      "error",
    );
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
    fetchItems();
  }, 400);
});

watch([dokterIdFilter, unitIdFilter, tanggalDari, tanggalSampai], () => {
  if (isInitializing.value) return;
  currentPage.value = 1;
  fetchItems();
});

const handleImmediateSearch = () => {
  if (searchTimer) clearTimeout(searchTimer);
  currentPage.value = 1;
  fetchItems();
};

const handleResetFilter = () => {
  if (searchTimer) clearTimeout(searchTimer);
  searchQuery.value = "";
  dokterIdFilter.value = loggedInDokterId.value ?? undefined;
  unitIdFilter.value = undefined;
  tanggalDari.value = todayStr;
  tanggalSampai.value = todayStr;
  currentPage.value = 1;
  fetchItems();
};

const handleSelectMyDokter = () => {
  if (!loggedInDokterId.value) return;
  dokterIdFilter.value = loggedInDokterId.value;
};

const handleLimitChange = () => {
  currentPage.value = 1;
  fetchItems();
};

const handlePageChange = (page: number) => {
  currentPage.value = page;
  fetchItems();
};

const handleBackToFilterFromQuickList = () => {
  workspace.backToBrowse();
  workspace.isLeftPanelOpen.value = true;
};

onMounted(async () => {
  await loadInitialReferences();
  isInitializing.value = false;
  await fetchItems();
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
      left-title-browse="Filter Pasien Rajal"
      left-title-detail="Daftar Pasien"
      right-title="Riwayat Kunjungan"
      mobile-main-tab-label="Asesmen & SOAP"
      mobile-right-tab-label="Riwayat Kunjungan"
      :left-badge-count="workspace.mode.value === 'detail' ? items.length : null"
      sticky-max-height-class="max-h-[calc(100vh-8rem)]"
      @toggle-left="workspace.toggleLeftPanel"
      @toggle-right="workspace.toggleRightPanel"
      @toggle-focus="workspace.toggleFocusMode"
      @back-to-browse="workspace.backToBrowse"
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
              <Stethoscope class="w-5 h-5" />
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <h1 class="text-base sm:text-xl font-extrabold text-base-content tracking-tight">
                  Dashboard Pelayanan Dokter &amp; Perawat
                </h1>
                <span class="bg-primary/10 text-primary text-xs font-bold px-2.5 py-0.5 rounded-lg">
                  {{ totalItems }} Pasien Rajal
                </span>
              </div>
              <p class="text-xs sm:text-sm text-base-content/60 mt-0.5">
                Antrean Rawat Jalan aktif (Belum Bayar &amp; Tidak Batal) untuk asesmen perawat dan SOAP dokter
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2 self-end sm:self-center">
            <button
              type="button"
              class="btn btn-ghost btn-sm rounded-xl border border-base-content/10 gap-1.5 font-semibold"
              :disabled="loading"
              @click="fetchItems"
            >
              <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': loading }" />
              <span>Muat Ulang</span>
            </button>
          </div>
        </div>
      </template>

      <!-- ZONA 1A: FILTER SAAT MODE BROWSE -->
      <template #filter>
        <KunjunganRajalFilterPanel
          v-model:search="searchQuery"
          v-model:dokter-id="dokterIdFilter"
          v-model:unit-id="unitIdFilter"
          v-model:tanggal-dari="tanggalDari"
          v-model:tanggal-sampai="tanggalSampai"
          :dokter-options="dokterOptions"
          :unit-options="unitRajalOptions"
          :logged-in-dokter-id="loggedInDokterId"
          :loading="loading"
          @search-submit="handleImmediateSearch"
          @reset="handleResetFilter"
          @select-my-dokter="handleSelectMyDokter"
        />
      </template>

      <!-- ZONA 1B: DAFTAR PASIEN SEBELUMNYA SAAT MODE DETAIL -->
      <template #list-switcher>
        <PasienQuickListPanel
          :items="items"
          :selected-id="workspace.selectedKey.value"
          @select="workspace.switchDetailItem"
          @back-to-filter="handleBackToFilterFromQuickList"
        />
      </template>

      <!-- ZONA 2A: HALAMAN UTAMA DAFTAR PASIEN -->
      <template #main>
        <div class="bg-base-100 border border-base-content/10 rounded-2xl shadow-sm p-4 sm:p-5 space-y-4">
          <!-- Toolbar Sorting & Limit -->
          <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-base-content/10">
            <div class="text-xs font-bold text-base-content/70">
              Menampilkan {{ items.length }} dari {{ totalItems }} kunjungan
            </div>
            <div class="flex items-center gap-2">
              <select
                v-model="sortPreset"
                aria-label="Urutkan pasien"
                class="select select-bordered select-sm rounded-xl text-xs font-semibold"
              >
                <option value="waktuDaftar:ASC">Antrean Terawal</option>
                <option value="waktuDaftar:DESC">Waktu Daftar Terbaru</option>
                <option value="tanggalKunjungan:DESC">Tanggal Kunjungan Terbaru</option>
                <option value="noRegistrasi:ASC">No. Registrasi (A → Z)</option>
              </select>

              <select
                v-model.number="limit"
                aria-label="Jumlah per halaman"
                class="select select-bordered select-sm rounded-xl text-xs font-semibold w-24"
                @change="handleLimitChange"
              >
                <option :value="10">10 / hal</option>
                <option :value="20">20 / hal</option>
                <option :value="50">50 / hal</option>
              </select>
            </div>
          </div>

          <!-- Loading -->
          <div v-if="loading" class="space-y-3">
            <div v-for="i in 5" :key="i" class="h-16 bg-base-200/70 rounded-xl animate-pulse" />
          </div>

          <!-- Empty State -->
          <div
            v-else-if="items.length === 0"
            class="py-14 px-4 text-center bg-base-200/20 rounded-2xl border border-dashed border-base-content/15"
          >
            <div
              class="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-3"
            >
              <UserRound class="w-7 h-7" />
            </div>
            <h3 class="font-bold text-base text-base-content mb-1">
              Tidak ada pasien Rajal yang sesuai filter
            </h3>
            <p class="text-xs sm:text-sm text-base-content/60 max-w-md mx-auto mb-4">
              Pastikan tanggal kunjungan, dokter DPJP, atau unit poliklinik sesuai dengan pasien yang berstatus Belum Bayar dan Tidak Batal.
            </p>
            <button
              type="button"
              class="btn btn-ghost btn-sm rounded-xl font-bold"
              @click="handleResetFilter"
            >
              Reset Filter
            </button>
          </div>

          <!-- Data Table Desktop & Card List Mobile -->
          <template v-else>
            <!-- Desktop Table -->
            <div class="hidden md:block overflow-x-auto">
              <table class="table w-full text-left border-collapse">
                <thead>
                  <tr class="bg-base-200/50 text-base-content/60 text-[11px] font-bold uppercase tracking-wider">
                    <th class="py-3 px-3 w-10 rounded-l-xl">No</th>
                    <th class="py-3 px-3">Antrean &amp; Registrasi</th>
                    <th class="py-3 px-3">Pasien &amp; No. RM</th>
                    <th class="py-3 px-3">Poliklinik &amp; Dokter</th>
                    <th class="py-3 px-3">Penjamin &amp; Bayar</th>
                    <th class="py-3 px-3">Status</th>
                    <th class="py-3 px-3 text-right rounded-r-xl">Aksi</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-base-content/5 text-sm">
                  <tr
                    v-for="(item, index) in items"
                    :key="item.id"
                    class="hover:bg-base-200/40 transition-colors cursor-pointer"
                    @click="workspace.openDetail(item)"
                  >
                    <td class="py-3 px-3 text-xs font-semibold text-base-content/50">
                      {{ getRowNumber(index) }}
                    </td>
                    <td class="py-3 px-3 text-xs space-y-1">
                      <div class="font-mono font-extrabold text-primary">
                        {{ item.noRegistrasi }}
                      </div>
                      <div class="text-[11px] text-base-content/60">
                        {{ formatDate(item.tanggalKunjungan) }}
                      </div>
                      <div
                        v-if="item.kodeAntreanSaatIni"
                        class="inline-flex items-center gap-1 font-mono text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-warning/20 text-base-content border border-warning/40"
                      >
                        <Ticket class="w-3 h-3 text-warning shrink-0" />
                        <span>{{ item.kodeAntreanSaatIni }}</span>
                      </div>
                    </td>
                    <td class="py-3 px-3">
                      <div class="font-bold text-base-content">
                        {{ item.pasien?.penduduk?.namaLengkap || "-" }}
                      </div>
                      <div class="text-[11px] text-base-content/60 font-mono mt-0.5">
                        RM: {{ item.pasien?.noRm || "-" }}
                        <span v-if="item.pasien?.penduduk?.tanggalLahir" class="font-sans">
                          • {{ calculateAgeLabel(item.pasien.penduduk.tanggalLahir) }}
                        </span>
                      </div>
                      <div
                        v-if="item.keluhanUtama"
                        class="text-[11px] text-base-content/65 truncate max-w-[220px] mt-0.5"
                        :title="item.keluhanUtama"
                      >
                        {{ item.keluhanUtama }}
                      </div>
                    </td>
                    <td class="py-3 px-3 text-xs space-y-0.5">
                      <div class="font-bold text-base-content">
                        {{ item.unitSaatIni?.nama || "-" }}
                      </div>
                      <div class="text-[11px] text-base-content/65">
                        {{ getDokterName(item) }}
                      </div>
                    </td>
                    <td class="py-3 px-3 text-xs space-y-1">
                      <span
                        class="text-[10px] font-bold px-2 py-0.5 rounded border inline-block"
                        :class="getJenisPenjaminBadgeClass(item.jenisPenjamin)"
                      >
                        {{ item.namaPenjaminSnapshot }}
                      </span>
                      <div v-if="item.statusPembayaran">
                        <span
                          class="text-[10px] font-bold px-2 py-0.5 rounded border inline-block"
                          :class="getStatusPembayaranBadgeClass(item.statusPembayaran)"
                        >
                          {{
                            getOptionLabel(
                              STATUS_PEMBAYARAN_KUNJUNGAN_OPTIONS,
                              item.statusPembayaran,
                            )
                          }}
                        </span>
                      </div>
                    </td>
                    <td class="py-3 px-3">
                      <span
                        class="text-[11px] font-bold px-2.5 py-1 rounded-lg border inline-block"
                        :class="getStatusKunjunganBadgeClass(item.statusKunjungan)"
                      >
                        {{ getOptionLabel(STATUS_KUNJUNGAN_OPTIONS, item.statusKunjungan) }}
                      </span>
                    </td>
                    <td class="py-3 px-3 text-right" @click.stop>
                      <button
                        type="button"
                        class="btn btn-primary btn-xs rounded-lg font-bold gap-1"
                        @click="workspace.openDetail(item)"
                      >
                        <Eye class="w-3.5 h-3.5" />
                        <span>Detail</span>
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Mobile Card List -->
            <div class="md:hidden space-y-3">
              <div
                v-for="item in items"
                :key="item.id"
                class="p-3.5 rounded-2xl border border-base-content/10 bg-base-100 space-y-2.5 shadow-xs"
              >
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <div class="font-bold text-sm text-base-content truncate">
                      {{ item.pasien?.penduduk?.namaLengkap || "-" }}
                    </div>
                    <div class="text-[11px] font-mono text-base-content/60">
                      {{ item.noRegistrasi }} • RM: {{ item.pasien?.noRm || "-" }}
                    </div>
                  </div>
                  <span
                    v-if="item.kodeAntreanSaatIni"
                    class="inline-flex items-center gap-1 font-mono text-[10px] font-extrabold px-2 py-0.5 rounded bg-warning/20 border border-warning/40 shrink-0"
                  >
                    <Ticket class="w-3 h-3 text-warning" />
                    {{ item.kodeAntreanSaatIni }}
                  </span>
                </div>

                <div class="text-xs text-base-content/75 space-y-0.5">
                  <div class="font-semibold">{{ item.unitSaatIni?.nama || "-" }}</div>
                  <div class="text-[11px] text-base-content/60">{{ getDokterName(item) }}</div>
                </div>

                <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-base-content/10">
                  <div class="flex flex-wrap items-center gap-1">
                    <span
                      class="text-[10px] font-bold px-2 py-0.5 rounded border"
                      :class="getStatusKunjunganBadgeClass(item.statusKunjungan)"
                    >
                      {{ getOptionLabel(STATUS_KUNJUNGAN_OPTIONS, item.statusKunjungan) }}
                    </span>
                    <span
                      v-if="item.statusPembayaran"
                      class="text-[10px] font-bold px-2 py-0.5 rounded border"
                      :class="getStatusPembayaranBadgeClass(item.statusPembayaran)"
                    >
                      {{
                        getOptionLabel(
                          STATUS_PEMBAYARAN_KUNJUNGAN_OPTIONS,
                          item.statusPembayaran,
                        )
                      }}
                    </span>
                  </div>

                  <button
                    type="button"
                    class="btn btn-primary btn-xs rounded-lg font-bold gap-1"
                    @click="workspace.openDetail(item)"
                  >
                    <Eye class="w-3.5 h-3.5" />
                    <span>Detail</span>
                  </button>
                </div>
              </div>
            </div>

            <!-- Pagination -->
            <AppPagination
              :current-page="currentPage"
              :total-pages="totalPages"
              :total-items="totalItems"
              @page-change="handlePageChange"
            />
          </template>
        </div>
      </template>

      <!-- ZONA 2B: DETAIL PASIEN & FORM ASESMEN PERAWAT / SOAP DOKTER -->
      <template #main-detail>
        <PasienKlinisWorkspace
          v-if="workspace.selectedItem.value"
          :pendaftaran-id="workspace.selectedItem.value.id"
          :preview-item="workspace.selectedItem.value"
          :default-tab="defaultKlinisTab"
          :can-manage="canManageData"
          @updated="fetchItems"
        />
      </template>

      <!-- ZONA 3: RIWAYAT KUNJUNGAN -->
      <template #detail>
        <RiwayatKunjunganPanel
          v-if="workspace.selectedItem.value"
          :pendaftaran-id="workspace.selectedItem.value.id"
          :pasien-id="workspace.selectedItem.value.pasienId"
          :no-rm="workspace.selectedItem.value.pasien?.noRm"
        />
      </template>
    </ThreePanelWorkspace>
  </div>
</template>

