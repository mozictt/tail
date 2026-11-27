<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from "vue";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  MapPin,
  RefreshCw,
  Search,
  Stethoscope,
  Users,
  X,
} from "lucide-vue-next";
import AppPagination from "@/components/ui/AppPagination.vue";
import { PendaftaranService } from "@/services/pendaftaran.service";
import { DokterService } from "@/services/dokter.service";
import { useToast } from "@/composables/useToast";
import { extractApiErrorMessage } from "@/utils/api-error.util";
import {
  formatNamaGelarDokter,
  getOptionLabel,
  getSesiPraktikBadgeClass,
  isInpatientLayanan,
  JENIS_DOKTER_OPTIONS,
  JenisDokter,
  JenisLayananPendaftaran,
  JenisPenjamin,
  REGISTRABLE_UNIT_JENIS_TO_LAYANAN,
  SESI_PRAKTIK_OPTIONS,
  SesiPraktik,
  type DokterItem,
  type JadwalDokterTersediaItem,
  type UnitOptionItem,
} from "@/types/simrs";

const props = withDefaults(
  defineProps<{
    unit?: UnitOptionItem | null;
    tanggal?: string;
    jenisPenjamin?: JenisPenjamin | string;
    selectedDokterId?: number | null;
    selectedJadwalId?: number | null;
    active?: boolean;
    maxHeightClass?: string;
    error?: string;
  }>(),
  {
    unit: null,
    tanggal: "",
    jenisPenjamin: JenisPenjamin.UMUM,
    selectedDokterId: null,
    selectedJadwalId: null,
    active: true,
    maxHeightClass: "max-h-[360px]",
    error: "",
  },
);

const emit = defineEmits<{
  (e: "select-jadwal", jadwal: JadwalDokterTersediaItem): void;
  (e: "select-dokter", dokter: DokterItem): void;
}>();

const pendaftaranService = PendaftaranService();
const dokterService = DokterService();
const { showToast } = useToast();

const activeTab = ref<"jadwal" | "dokter">("jadwal");
const searchQuery = ref("");
const sesiFilter = ref<SesiPraktik | "">("");
const jenisDokterFilter = ref<JenisDokter | "">("");
const filterByUnitDokter = ref(true);

const jadwalList = ref<JadwalDokterTersediaItem[]>([]);
const jadwalLoading = ref(false);

const dokterList = ref<DokterItem[]>([]);
const dokterLoading = ref(false);
const dokterPage = ref(1);
const dokterLimit = ref(8);
const dokterTotalItems = ref(0);
const dokterTotalPages = ref(1);

let searchTimer: ReturnType<typeof setTimeout> | null = null;

const unitLayanan = computed<JenisLayananPendaftaran | null>(() =>
  props.unit
    ? REGISTRABLE_UNIT_JENIS_TO_LAYANAN[props.unit.jenisUnit] ?? null
    : null,
);

const forceJadwalOnly = computed(
  () => unitLayanan.value === JenisLayananPendaftaran.RAWAT_JALAN,
);

const forceDokterOnly = computed(() =>
  Boolean(unitLayanan.value && isInpatientLayanan(unitLayanan.value)),
);

const showTabSwitcher = computed(
  () => Boolean(props.unit) && !forceJadwalOnly.value && !forceDokterOnly.value,
);

const isLoading = computed(() =>
  activeTab.value === "jadwal" ? jadwalLoading.value : dokterLoading.value,
);

const syncDefaultTabForUnit = () => {
  if (
    forceDokterOnly.value ||
    unitLayanan.value === JenisLayananPendaftaran.IGD
  ) {
    activeTab.value = "dokter";
  } else {
    activeTab.value = "jadwal";
  }
};

const loadSchedules = async () => {
  if (!props.unit?.id) {
    jadwalList.value = [];
    return;
  }
  jadwalLoading.value = true;
  try {
    jadwalList.value = await pendaftaranService.getJadwalDokterTersedia({
      tanggal: props.tanggal || undefined,
      unitId: props.unit.id,
      sesi: sesiFilter.value,
      jenisPenjamin: (props.jenisPenjamin as JenisPenjamin) || undefined,
      search: searchQuery.value.trim(),
    });
  } catch (err: unknown) {
    jadwalList.value = [];
    showToast(
      extractApiErrorMessage(err, "Gagal memuat jadwal praktik dokter"),
      "error",
    );
  } finally {
    jadwalLoading.value = false;
  }
};

const loadDokter = async () => {
  if (!props.unit?.id) {
    dokterList.value = [];
    dokterTotalItems.value = 0;
    dokterTotalPages.value = 1;
    return;
  }
  dokterLoading.value = true;
  try {
    const res = await dokterService.getDokter({
      page: dokterPage.value,
      limit: dokterLimit.value,
      search: searchQuery.value.trim(),
      jenisDokter: jenisDokterFilter.value,
      unitId: filterByUnitDokter.value ? props.unit.id : undefined,
      status: "Y",
      sortBy: "kodeDokter",
      sortType: "ASC",
    });
    dokterList.value = res.items;
    dokterTotalItems.value = res.meta.totalItems;
    dokterTotalPages.value = res.meta.totalPages || 1;
    dokterPage.value = res.meta.currentPage || dokterPage.value;
  } catch (err: unknown) {
    dokterList.value = [];
    dokterTotalItems.value = 0;
    dokterTotalPages.value = 1;
    showToast(
      extractApiErrorMessage(err, "Gagal memuat daftar dokter"),
      "error",
    );
  } finally {
    dokterLoading.value = false;
  }
};

const refreshActiveTab = () => {
  if (!props.active || !props.unit?.id) {
    if (!props.unit?.id) {
      jadwalList.value = [];
      dokterList.value = [];
      dokterTotalItems.value = 0;
      dokterTotalPages.value = 1;
    }
    return;
  }
  if (activeTab.value === "jadwal") {
    loadSchedules();
  } else {
    loadDokter();
  }
};

watch(
  () => props.active,
  (isActive) => {
    if (!isActive) return;
    searchQuery.value = "";
    sesiFilter.value = "";
    jenisDokterFilter.value = "";
    filterByUnitDokter.value = true;
    dokterPage.value = 1;
    syncDefaultTabForUnit();
    refreshActiveTab();
  },
  { immediate: true },
);

watch(
  () => [props.unit?.id, props.tanggal, props.jenisPenjamin],
  ([nextUnitId], [prevUnitId]) => {
    if (!props.active) return;
    if (nextUnitId !== prevUnitId) {
      searchQuery.value = "";
      sesiFilter.value = "";
      jenisDokterFilter.value = "";
      filterByUnitDokter.value = true;
      dokterPage.value = 1;
      syncDefaultTabForUnit();
    }
    refreshActiveTab();
  },
);

watch(activeTab, () => {
  if (!props.active) return;
  refreshActiveTab();
});

watch(searchQuery, () => {
  if (!props.active) return;
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    dokterPage.value = 1;
    refreshActiveTab();
  }, 350);
});

watch([sesiFilter, jenisDokterFilter, filterByUnitDokter], () => {
  if (!props.active) return;
  dokterPage.value = 1;
  refreshActiveTab();
});

const getJadwalDokterName = (item: JadwalDokterTersediaItem): string => {
  const d = item.dokter;
  if (!d) return `Dokter #${item.dokterId}`;
  return (
    d.namaTampilan ||
    formatNamaGelarDokter(
      d.gelarDepan,
      d.penduduk?.namaLengkap,
      d.gelarBelakang,
    ) ||
    d.kodeDokter
  );
};

const getMasterDokterName = (d: DokterItem): string =>
  d.namaTampilan ||
  formatNamaGelarDokter(d.gelarDepan, d.penduduk?.namaLengkap, d.gelarBelakang) ||
  d.kodeDokter;

const formatQuotaLabel = (sisa: number | null, total: number): string => {
  if (total === 0 && sisa === null) return "Tanpa batas";
  return `${sisa ?? 0}/${total}`;
};

const pickJadwal = (item: JadwalDokterTersediaItem) => {
  if (item.kuotaInfo.isPenuh) {
    showToast(
      item.kuotaInfo.alasanPenuh || "Kuota jadwal praktik dokter sudah penuh",
      "warning",
    );
    return;
  }
  emit("select-jadwal", item);
};

const pickDokter = (item: DokterItem) => {
  emit("select-dokter", item);
};

onUnmounted(() => {
  if (searchTimer) clearTimeout(searchTimer);
});

defineExpose({
  activeTab,
  refreshActiveTab,
});
</script>

<template>
  <div class="space-y-3">
    <!-- Placeholder bila Unit belum dipilih -->
    <div
      v-if="!unit"
      class="py-8 px-4 text-center rounded-2xl bg-base-200/40 border border-dashed border-base-content/20 text-base-content/65 text-xs space-y-1.5"
    >
      <Stethoscope class="w-7 h-7 mx-auto text-primary/60 mb-1" />
      <p class="font-bold text-sm text-base-content/80">
        Unit tujuan pelayanan belum dipilih
      </p>
      <p>
        Pilih <strong>Unit Tujuan Pelayanan</strong> di atas terlebih dahulu untuk menampilkan daftar jadwal praktik &amp; dokter yang tersedia.
      </p>
    </div>

    <template v-else>
      <!-- Toolbar Pencarian, Filter & Tab -->
      <div class="flex flex-col gap-2.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div
            v-if="showTabSwitcher"
            class="grid grid-cols-2 gap-1 p-1 rounded-xl bg-base-200/70 border border-base-content/10"
          >
            <button
              type="button"
              class="px-3 py-1.5 rounded-lg text-xs font-bold transition"
              :class="
                activeTab === 'jadwal'
                  ? 'bg-primary text-primary-content shadow-xs'
                  : 'text-base-content/70 hover:text-base-content'
              "
              @click="activeTab = 'jadwal'"
            >
              Jadwal Praktik
            </button>
            <button
              type="button"
              class="px-3 py-1.5 rounded-lg text-xs font-bold transition"
              :class="
                activeTab === 'dokter'
                  ? 'bg-primary text-primary-content shadow-xs'
                  : 'text-base-content/70 hover:text-base-content'
              "
              @click="activeTab = 'dokter'"
            >
              Daftar Dokter
            </button>
          </div>

          <div
            v-else
            class="text-[11px] font-bold text-base-content/65 flex items-center gap-1.5"
          >
            <Stethoscope class="w-3.5 h-3.5 text-primary" />
            <span>
              {{
                activeTab === "jadwal"
                  ? `Daftar Jadwal Praktik (${jadwalList.length})`
                  : `Daftar Dokter Aktif (${dokterTotalItems})`
              }}
            </span>
          </div>

          <button
            type="button"
            class="btn btn-xs btn-ghost border border-base-content/10 rounded-lg gap-1 font-semibold ml-auto"
            :disabled="isLoading"
            @click="refreshActiveTab"
          >
            <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': isLoading }" />
            <span>Segarkan</span>
          </button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <div class="relative sm:col-span-2">
            <Search class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/40" />
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Cari nama dokter, kode dokter, atau spesialisasi..."
              class="input input-bordered input-sm w-full pl-9 pr-8 rounded-xl text-xs h-10 bg-base-100"
            />
            <button
              v-if="searchQuery"
              type="button"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-error"
              aria-label="Hapus pencarian"
              @click="searchQuery = ''"
            >
              <X class="w-3.5 h-3.5" />
            </button>
          </div>

          <select
            v-if="activeTab === 'jadwal'"
            v-model="sesiFilter"
            class="select select-bordered select-sm w-full rounded-xl text-xs h-10 font-semibold"
          >
            <option value="">Semua Sesi Praktik</option>
            <option v-for="s in SESI_PRAKTIK_OPTIONS" :key="s.value" :value="s.value">
              Sesi {{ s.label }}
            </option>
          </select>

          <select
            v-else
            v-model="jenisDokterFilter"
            class="select select-bordered select-sm w-full rounded-xl text-xs h-10 font-semibold"
          >
            <option value="">Semua Jenis Dokter</option>
            <option v-for="jd in JENIS_DOKTER_OPTIONS" :key="jd.value" :value="jd.value">
              {{ jd.label }}
            </option>
          </select>
        </div>
      </div>

      <!-- LIST JADWAL PRAKTIK -->
      <template v-if="activeTab === 'jadwal'">
        <div v-if="jadwalLoading" class="space-y-2">
          <div v-for="i in 3" :key="i" class="h-16 rounded-xl bg-base-200 animate-pulse" />
        </div>

        <div
          v-else-if="jadwalList.length === 0"
          class="py-8 px-4 text-center rounded-2xl bg-amber-500/10 border border-dashed border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs space-y-1"
        >
          <AlertCircle class="w-6 h-6 mx-auto mb-1" />
          <p class="font-bold text-sm">Tidak ada jadwal praktik aktif yang tersedia</p>
          <p>
            Pastikan dokter pada unit <strong>{{ unit.nama }}</strong> sudah memiliki jadwal aktif pada tanggal yang dipilih.
          </p>
        </div>

        <div
          v-else
          class="rounded-2xl border bg-base-100 divide-y divide-base-content/10 overflow-y-auto"
          :class="[
            maxHeightClass,
            error ? 'border-error ring-1 ring-error/25' : 'border-base-content/15',
          ]"
        >
          <button
            v-for="item in jadwalList"
            :key="item.id"
            type="button"
            class="w-full text-left px-3.5 py-3 transition flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
            :class="
              item.kuotaInfo.isPenuh
                ? 'bg-base-200/45 opacity-60 cursor-not-allowed'
                : selectedJadwalId === item.id
                  ? 'bg-primary/10 ring-1 ring-inset ring-primary/40'
                  : 'hover:bg-base-200/45 cursor-pointer'
            "
            @click="pickJadwal(item)"
          >
            <div class="min-w-0 space-y-1">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="font-mono text-xs font-extrabold text-primary inline-flex items-center gap-1">
                  <Clock class="w-3.5 h-3.5" />
                  {{ item.jamMulai }} - {{ item.jamSelesai }}
                </span>
                <span
                  v-if="item.sesi"
                  class="text-[10px] font-bold px-1.5 py-0.5 rounded border"
                  :class="getSesiPraktikBadgeClass(item.sesi)"
                >
                  {{ getOptionLabel(SESI_PRAKTIK_OPTIONS, item.sesi) }}
                </span>
                <span
                  v-if="item.ruangan"
                  class="text-[11px] text-base-content/65 inline-flex items-center gap-0.5"
                >
                  <MapPin class="w-3 h-3" /> {{ item.ruangan }}
                </span>
              </div>

              <div class="font-bold text-sm text-base-content truncate">
                {{ getJadwalDokterName(item) }}
              </div>

              <div class="text-[11px] text-base-content/65 flex flex-wrap items-center gap-x-2">
                <span class="font-semibold text-base-content/80">{{ item.unit?.nama || "-" }}</span>
                <span v-if="item.dokter?.spesialisasi">• {{ item.dokter.spesialisasi }}</span>
              </div>

              <p
                v-if="item.kuotaInfo.isPenuh && item.kuotaInfo.alasanPenuh"
                class="text-[10px] text-error font-semibold"
              >
                {{ item.kuotaInfo.alasanPenuh }}
              </p>
            </div>

            <div class="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
              <div class="text-[11px] text-base-content/70 inline-flex items-center gap-1.5 flex-wrap">
                <Users class="w-3.5 h-3.5 text-base-content/45" />
                <template v-if="item.kuotaInfo.isUnlimited">
                  <span>Tanpa batas (Terisi {{ item.kuotaInfo.terpakaiTotal }})</span>
                </template>
                <template v-else>
                  <span>
                    JKN <strong class="text-emerald-600">{{ formatQuotaLabel(item.kuotaInfo.sisaKuotaJkn, item.kuotaInfo.kuotaJkn) }}</strong>
                  </span>
                  <span>•</span>
                  <span>
                    Non <strong class="text-sky-600">{{ formatQuotaLabel(item.kuotaInfo.sisaKuotaNonJkn, item.kuotaInfo.kuotaNonJkn) }}</strong>
                  </span>
                </template>
              </div>

              <span
                v-if="item.kuotaInfo.isPenuh"
                class="badge badge-xs badge-error text-white font-bold"
              >
                Kuota Penuh
              </span>
              <span
                v-else-if="selectedJadwalId === item.id"
                class="inline-flex items-center gap-1 text-[11px] font-extrabold text-primary bg-primary/15 px-2.5 py-1 rounded-lg"
              >
                <CheckCircle2 class="w-3.5 h-3.5" />
                <span>Dipilih</span>
              </span>
              <span
                v-else
                class="text-[11px] font-bold text-primary border border-primary/30 px-2.5 py-1 rounded-lg"
              >
                Pilih Jadwal
              </span>
            </div>
          </button>
        </div>
      </template>

      <!-- LIST DOKTER DPJP / JAGA -->
      <template v-else>
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3 py-2 rounded-xl bg-base-200/40 border border-base-content/10 text-xs">
          <span class="text-base-content/75">
            <template v-if="filterByUnitDokter">
              Dokter terjadwal pada unit <strong class="text-base-content">{{ unit.nama }}</strong>
            </template>
            <template v-else>
              Menampilkan seluruh dokter aktif rumah sakit (lintas unit)
            </template>
          </span>
          <label class="inline-flex items-center gap-2 cursor-pointer font-semibold shrink-0">
            <input
              v-model="filterByUnitDokter"
              type="checkbox"
              class="checkbox checkbox-xs checkbox-primary"
            />
            <span>Filter sesuai unit</span>
          </label>
        </div>

        <div v-if="dokterLoading" class="space-y-2">
          <div v-for="i in 3" :key="i" class="h-14 rounded-xl bg-base-200 animate-pulse" />
        </div>

        <div
          v-else-if="dokterList.length === 0"
          class="py-8 px-4 text-center rounded-2xl bg-base-200/25 border border-dashed border-base-content/15 text-xs text-base-content/60 space-y-2.5"
        >
          <p v-if="filterByUnitDokter">
            Belum ada dokter yang terjadwal pada unit <strong>{{ unit.nama }}</strong>.
          </p>
          <p v-else>
            Dokter aktif tidak ditemukan dengan kata kunci tersebut.
          </p>
          <button
            v-if="filterByUnitDokter"
            type="button"
            class="btn btn-outline btn-primary btn-xs rounded-xl font-bold"
            @click="filterByUnitDokter = false"
          >
            Tampilkan Semua Dokter Aktif (Lintas Unit)
          </button>
        </div>

        <div
          v-else
          class="rounded-2xl border bg-base-100 divide-y divide-base-content/10 overflow-y-auto"
          :class="[
            maxHeightClass,
            error ? 'border-error ring-1 ring-error/25' : 'border-base-content/15',
          ]"
        >
          <button
            v-for="d in dokterList"
            :key="d.id"
            type="button"
            class="w-full text-left px-3.5 py-3 transition flex items-center justify-between gap-3"
            :class="
              selectedDokterId === d.id && !selectedJadwalId
                ? 'bg-primary/10 ring-1 ring-inset ring-primary/40'
                : 'hover:bg-base-200/45 cursor-pointer'
            "
            @click="pickDokter(d)"
          >
            <div class="min-w-0 space-y-0.5 text-xs">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="font-mono font-bold text-primary">{{ d.kodeDokter }}</span>
                <span class="badge badge-xs badge-ghost font-semibold">
                  {{ getOptionLabel(JENIS_DOKTER_OPTIONS, d.jenisDokter) }}
                </span>
              </div>
              <div class="font-bold text-sm text-base-content truncate">
                {{ getMasterDokterName(d) }}
              </div>
              <div class="text-[11px] text-base-content/60 truncate">
                {{ d.spesialisasi || "Umum / Tanpa Spesialisasi Khusus" }}
                <span v-if="d.noSip"> • SIP: {{ d.noSip }}</span>
              </div>
            </div>

            <span
              v-if="selectedDokterId === d.id && !selectedJadwalId"
              class="inline-flex items-center gap-1 text-[11px] font-extrabold text-primary bg-primary/15 px-2.5 py-1 rounded-lg shrink-0"
            >
              <CheckCircle2 class="w-3.5 h-3.5" />
              <span>Dipilih</span>
            </span>
            <span
              v-else
              class="text-[11px] font-bold text-primary border border-primary/30 px-2.5 py-1 rounded-lg shrink-0"
            >
              Pilih Dokter
            </span>
          </button>
        </div>

        <AppPagination
          v-if="dokterTotalItems > 0"
          :current-page="dokterPage"
          :total-pages="dokterTotalPages"
          :total-items="dokterTotalItems"
          :limit="dokterLimit"
          class="pt-2 border-t border-base-content/10"
          @page-change="(p) => { dokterPage = p; loadDokter(); }"
        />
      </template>
    </template>
  </div>
</template>
