<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import {
  ArrowLeft,
  BadgeDollarSign,
  Ban,
  Lock,
  LockOpen,
  Plus,
  Printer,
  RefreshCw,
  Unlock,
} from "lucide-vue-next";
import InputRupiah from "@/components/ui/InputRupiah.vue";
import { createBillingIdempotencyKey } from "@/services/billing.service";
import { TarifService } from "@/services/tarif.service";
import { useCurrency } from "@/composables/useCurrency";
import { useDate } from "@/composables/useDate";
import {
  getBillingPatientName,
  getBillingPatientNoRm,
} from "@/utils/billing-patient.util";
import {
  formatNamaGelarDokter,
  getJenisPenjaminBadgeClass,
  getOptionLabel,
  getStatusBillingBadgeClass,
  KATEGORI_BILLING_OPTIONS,
  KategoriBillingItem,
  STATUS_BILLING_TAGIHAN_OPTIONS,
  StatusBillingItem,
  StatusBillingTagihan,
  type BillingItemRow,
  type BillingTagihanItem,
  type DokterItem,
  type PostBillingCustomItemPayload,
  type PostBillingTindakanPayload,
  type TarifOptionItem,
  type TarifResolveResult,
  type UpdateBillingSummaryPayload,
} from "@/types/simrs";

const props = withDefaults(
  defineProps<{
    detail?: BillingTagihanItem | null;
    loading?: boolean;
    submittingCharge?: boolean;
    submittingSummary?: boolean;
    dokterOptions?: DokterItem[];
    canManage?: boolean;
    showBackButton?: boolean;
  }>(),
  {
    detail: null,
    loading: false,
    submittingCharge: false,
    submittingSummary: false,
    dokterOptions: () => [],
    canManage: false,
    showBackButton: false,
  },
);

const selectedItemIds = defineModel<number[]>("selectedItemIds", {
  default: () => [],
});

const emit = defineEmits<{
  (e: "back"): void;
  (e: "reload"): void;
  (e: "toggle-lock"): void;
  (e: "print"): void;
  (e: "post-tindakan", payload: PostBillingTindakanPayload): void;
  (e: "post-custom-item", payload: PostBillingCustomItemPayload): void;
  (e: "update-summary", payload: UpdateBillingSummaryPayload): void;
  (e: "void-item", item: BillingItemRow): void;
}>();

const tarifService = TarifService();
const { formatRupiah } = useCurrency();
const { formatDate, formatDateTime } = useDate();

const activeItemCategory = ref<string>("ALL");
const showVoidedItems = ref(false);
const activeChargeTab = ref<"none" | "tindakan" | "custom" | "summary">("none");

// Katalog Tarif untuk Tambah Tindakan
const tarifOptions = ref<TarifOptionItem[]>([]);
const loadingTarifOptions = ref(false);
const resolvedTarifPreview = ref<TarifResolveResult | null>(null);
const loadingTarifPreview = ref(false);

const tindakanForm = reactive({
  tindakanId: undefined as number | undefined,
  qty: 1,
  dokterPelaksanaId: undefined as number | undefined,
  diskonNominal: 0,
  keterangan: "",
});

const customItemForm = reactive({
  kategoriItem: KategoriBillingItem.ADMINISTRASI,
  kodeItem: "",
  namaItem: "",
  satuan: "Item",
  hargaSatuan: 0,
  qty: 1,
  diskonNominal: 0,
  keterangan: "",
});

const summaryForm = reactive({
  totalDiskonHeader: 0,
  totalAdministrasi: 0,
  catatan: "",
});

const visit = computed(() => props.detail?.pendaftaran ?? null);
const isLocked = computed(() => Boolean(props.detail?.isLocked));
const isLunas = computed(
  () => props.detail?.statusBilling === StatusBillingTagihan.LUNAS,
);
const isTutup = computed(
  () => props.detail?.statusBilling === StatusBillingTagihan.TUTUP,
);
const canModifyCharges = computed(() =>
  Boolean(
    props.canManage &&
      props.detail &&
      !isLocked.value &&
      !isLunas.value &&
      !isTutup.value,
  ),
);
const canSelectItemsForPayment = computed(() =>
  Boolean(
    props.canManage &&
      props.detail &&
      !isLunas.value &&
      !isTutup.value &&
      Number(props.detail.sisaTagihanPasien || 0) > 0,
  ),
);

const filteredItems = computed<BillingItemRow[]>(() => {
  const list = props.detail?.items ?? [];
  return list.filter((item) => {
    if (!showVoidedItems.value && item.statusItem === StatusBillingItem.VOID) {
      return false;
    }
    if (
      activeItemCategory.value !== "ALL" &&
      item.kategoriItem !== activeItemCategory.value
    ) {
      return false;
    }
    return true;
  });
});

const selectableFilteredItems = computed<BillingItemRow[]>(() =>
  filteredItems.value.filter(
    (item) =>
      item.statusItem === StatusBillingItem.AKTIF &&
      Number(item.porsiPasien || 0) > 0,
  ),
);

const isAllSelectableChecked = computed(
  () =>
    selectableFilteredItems.value.length > 0 &&
    selectableFilteredItems.value.every((item) =>
      selectedItemIds.value.includes(item.id),
    ),
);

const toggleItemSelection = (itemId: number) => {
  if (selectedItemIds.value.includes(itemId)) {
    selectedItemIds.value = selectedItemIds.value.filter((id) => id !== itemId);
  } else {
    selectedItemIds.value = [...selectedItemIds.value, itemId];
  }
};

const toggleSelectAllActiveItems = () => {
  if (isAllSelectableChecked.value) {
    const visibleIds = new Set(selectableFilteredItems.value.map((i) => i.id));
    selectedItemIds.value = selectedItemIds.value.filter(
      (id) => !visibleIds.has(id),
    );
    return;
  }
  const merged = new Set(selectedItemIds.value);
  selectableFilteredItems.value.forEach((item) => merged.add(item.id));
  selectedItemIds.value = Array.from(merged);
};

const loadTarifOptionsIfNeeded = async () => {
  if (tarifOptions.value.length > 0 || loadingTarifOptions.value) return;
  loadingTarifOptions.value = true;
  try {
    tarifOptions.value = await tarifService.getTarifOptions();
  } catch {
    tarifOptions.value = [];
  } finally {
    loadingTarifOptions.value = false;
  }
};

watch(
  () => props.detail,
  (data, prev) => {
    if (!data) return;
    summaryForm.totalDiskonHeader = Number(data.diskonHeader ?? 0);
    summaryForm.totalAdministrasi = Number(data.totalAdministrasi ?? 0);
    summaryForm.catatan = data.catatan ?? "";

    if (!prev || prev.id !== data.id) {
      activeChargeTab.value = "none";
      resolvedTarifPreview.value = null;
    }
  },
  { immediate: true },
);

watch(activeChargeTab, (tab) => {
  if (tab === "tindakan") {
    loadTarifOptionsIfNeeded();
  }
});

watch(
  () => tindakanForm.tindakanId,
  async (tindakanId) => {
    resolvedTarifPreview.value = null;
    if (!tindakanId || !visit.value) return;
    loadingTarifPreview.value = true;
    try {
      resolvedTarifPreview.value = await tarifService.resolveTarif({
        tindakanId,
        unitId: visit.value.unitSaatIniId ?? undefined,
        penjaminId: visit.value.penjaminId ?? undefined,
        kelasId: visit.value.kelasSaatIniId ?? undefined,
      });
    } catch {
      resolvedTarifPreview.value = null;
    } finally {
      loadingTarifPreview.value = false;
    }
  },
);

const handlePostTindakan = () => {
  if (!props.detail || !tindakanForm.tindakanId || props.submittingCharge) return;
  emit("post-tindakan", {
    expectedVersion: props.detail.version,
    idempotencyKey: createBillingIdempotencyKey(),
    items: [
      {
        tindakanId: tindakanForm.tindakanId,
        qty: Math.max(1, Number(tindakanForm.qty || 1)),
        dokterPelaksanaId: tindakanForm.dokterPelaksanaId,
        diskonNominal: Number(tindakanForm.diskonNominal || 0),
        keterangan: tindakanForm.keterangan.trim() || undefined,
      },
    ],
  });
};

const handlePostCustomItem = () => {
  if (!props.detail || !customItemForm.namaItem.trim() || props.submittingCharge) {
    return;
  }
  emit("post-custom-item", {
    kategoriItem: customItemForm.kategoriItem,
    kodeItem: customItemForm.kodeItem.trim() || undefined,
    namaItem: customItemForm.namaItem.trim(),
    satuan: customItemForm.satuan.trim() || "Item",
    hargaSatuan: Number(customItemForm.hargaSatuan || 0),
    qty: Math.max(1, Number(customItemForm.qty || 1)),
    diskonNominal: Number(customItemForm.diskonNominal || 0),
    keterangan: customItemForm.keterangan.trim() || undefined,
    expectedVersion: props.detail.version,
    idempotencyKey: createBillingIdempotencyKey(),
  });
};

const handleSaveSummary = () => {
  if (!props.detail || props.submittingSummary) return;
  emit("update-summary", {
    totalDiskonHeader: Number(summaryForm.totalDiskonHeader || 0),
    totalAdministrasi: Number(summaryForm.totalAdministrasi || 0),
    catatan: summaryForm.catatan.trim() || undefined,
    expectedVersion: props.detail.version,
  });
};

const resetChargeForms = () => {
  tindakanForm.tindakanId = undefined;
  tindakanForm.qty = 1;
  tindakanForm.diskonNominal = 0;
  tindakanForm.keterangan = "";
  customItemForm.kodeItem = "";
  customItemForm.namaItem = "";
  customItemForm.hargaSatuan = 0;
  customItemForm.qty = 1;
  customItemForm.diskonNominal = 0;
  customItemForm.keterangan = "";
  activeChargeTab.value = "none";
};

const getDokterLabel = (d: DokterItem) =>
  d.namaTampilan ||
  formatNamaGelarDokter(d.gelarDepan, d.penduduk?.namaLengkap, d.gelarBelakang) ||
  d.kodeDokter;

defineExpose({
  resetChargeForms,
});
</script>

<template>
  <div class="space-y-4">
    <!-- Top Info & Action Bar -->
    <div
      class="bg-base-100 border border-base-content/10 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3"
    >
      <div class="flex items-center gap-3 min-w-0">
        <button
          v-if="showBackButton"
          type="button"
          class="btn btn-sm btn-ghost border border-base-content/10 rounded-xl gap-1.5 font-semibold"
          @click="emit('back')"
        >
          <ArrowLeft class="w-4 h-4" />
          <span>Daftar Billing</span>
        </button>

        <div v-if="detail" class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-mono font-extrabold text-primary text-sm sm:text-base">
              {{ detail.noBilling }}
            </span>
            <span
              class="text-[11px] font-bold px-2 py-0.5 rounded-lg border"
              :class="getStatusBillingBadgeClass(detail.statusBilling)"
            >
              {{ getOptionLabel(STATUS_BILLING_TAGIHAN_OPTIONS, detail.statusBilling) }}
            </span>
            <span
              v-if="isLocked"
              class="badge badge-sm badge-secondary font-bold gap-1"
            >
              <Lock class="w-3 h-3" />
              Dikunci
            </span>
          </div>
          <p class="text-xs text-base-content/65 truncate mt-0.5">
            {{ getBillingPatientName(detail) }} • RM:
            {{ getBillingPatientNoRm(detail) }} • Reg: {{ visit?.noRegistrasi || "-" }}
          </p>
        </div>
      </div>

      <div v-if="detail" class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="btn btn-sm btn-ghost border border-base-content/10 rounded-xl gap-1.5"
          :disabled="loading"
          @click="emit('reload')"
        >
          <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': loading }" />
          <span class="hidden sm:inline">Segarkan</span>
        </button>

        <button
          v-if="canManage"
          type="button"
          class="btn btn-sm rounded-xl gap-1.5 font-bold"
          :class="isLocked ? 'btn-warning btn-outline' : 'btn-outline'"
          :disabled="submittingSummary"
          @click="emit('toggle-lock')"
        >
          <Unlock v-if="isLocked" class="w-4 h-4" />
          <LockOpen v-else class="w-4 h-4" />
          <span>{{ isLocked ? "Buka Kunci" : "Kunci Billing" }}</span>
        </button>

        <button
          type="button"
          class="btn btn-sm btn-primary btn-outline rounded-xl gap-1.5 font-bold"
          @click="emit('print')"
        >
          <Printer class="w-4 h-4" />
          <span>Cetak Tagihan</span>
        </button>
      </div>
    </div>

    <!-- Loading Skeleton -->
    <div v-if="loading && !detail" class="space-y-3">
      <div class="h-24 bg-base-100 rounded-2xl animate-pulse" />
      <div class="h-64 bg-base-100 rounded-2xl animate-pulse" />
    </div>

    <template v-else-if="detail">
      <!-- Ringkasan KPI Finansial (adaptif 3x2 di xl, 6x1 di 2xl) -->
      <div class="grid grid-cols-2 sm:grid-cols-3 2xl:grid-cols-6 gap-2.5">
        <div class="bg-base-100 border border-base-content/10 rounded-2xl p-3">
          <div class="text-[11px] font-bold text-base-content/55 uppercase">
            Total Bruto
          </div>
          <div class="text-sm font-mono font-extrabold mt-1 text-right">
            {{ formatRupiah(detail.totalBruto) }}
          </div>
        </div>
        <div class="bg-base-100 border border-base-content/10 rounded-2xl p-3">
          <div class="text-[11px] font-bold text-base-content/55 uppercase">
            Diskon &amp; Admin
          </div>
          <div class="text-xs font-mono font-bold mt-1 text-error text-right">
            - {{ formatRupiah(detail.totalDiskon) }}
          </div>
          <div class="text-[11px] font-mono font-semibold text-base-content/65 text-right">
            + {{ formatRupiah(detail.totalAdministrasi) }} admin
          </div>
        </div>
        <div class="bg-base-100 border border-base-content/10 rounded-2xl p-3">
          <div class="text-[11px] font-bold text-base-content/55 uppercase">
            Total Netto
          </div>
          <div class="text-sm font-mono font-extrabold mt-1 text-primary text-right">
            {{ formatRupiah(detail.totalNetto) }}
          </div>
        </div>
        <div class="bg-base-100 border border-base-content/10 rounded-2xl p-3">
          <div class="text-[11px] font-bold text-base-content/55 uppercase">
            Porsi Penjamin
          </div>
          <div class="text-sm font-mono font-extrabold mt-1 text-info text-right">
            {{ formatRupiah(detail.totalDitanggungPenjamin) }}
          </div>
        </div>
        <div class="bg-base-100 border border-base-content/10 rounded-2xl p-3">
          <div class="text-[11px] font-bold text-base-content/55 uppercase">
            Sudah Dibayar
          </div>
          <div class="text-sm font-mono font-extrabold mt-1 text-success text-right">
            {{ formatRupiah(Number(detail.totalTerbayarPasien) + Number(detail.totalDeposit)) }}
          </div>
        </div>
        <div
          class="rounded-2xl p-3 border"
          :class="
            Number(detail.sisaTagihanPasien) > 0
              ? 'bg-error/5 border-error/25'
              : 'bg-success/5 border-success/25'
          "
        >
          <div class="text-[11px] font-bold uppercase opacity-75">
            Sisa Pasien
          </div>
          <div
            class="text-sm font-mono font-black mt-1 text-right"
            :class="Number(detail.sisaTagihanPasien) > 0 ? 'text-error' : 'text-success'"
          >
            {{ formatRupiah(detail.sisaTagihanPasien) }}
          </div>
        </div>
      </div>

      <!-- Info Kunjungan & Penjamin -->
      <div
        class="bg-base-100 border border-base-content/10 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
      >
        <div class="space-y-1">
          <div class="font-bold text-base-content">
            {{ visit?.unitSaatIni?.nama || "-" }}
            <span v-if="visit?.kelasSaatIni" class="text-base-content/60 font-normal">
              • Kelas {{ visit.kelasSaatIni.nama }}
            </span>
          </div>
          <div class="text-base-content/60">
            Tanggal Kunjungan: {{ formatDate(visit?.tanggalKunjungan) }} • Versi Data:
            <span class="font-mono font-bold">v{{ detail.version }}</span>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <span
            class="text-[11px] font-bold px-2.5 py-1 rounded-lg border"
            :class="getJenisPenjaminBadgeClass(visit?.jenisPenjamin)"
          >
            {{ visit?.namaPenjaminSnapshot || "Umum" }}
          </span>
          <span
            v-for="pj in (detail.penjaminList ?? []).slice(1)"
            :key="pj.id"
            class="text-[11px] font-bold px-2 py-0.5 rounded-lg border bg-base-200 border-base-content/10"
          >
            COB #{{ pj.urutan }}: {{ pj.namaPenjaminSnapshot }}
          </span>
        </div>
      </div>

      <!-- Toolbar Tambah Biaya / Penyesuaian -->
      <div
        v-if="canManage"
        class="bg-base-100 border border-base-content/10 rounded-2xl p-4 space-y-3"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-extrabold uppercase tracking-wider text-base-content/70">
            Input &amp; Penyesuaian Transaksi
          </span>
          <div class="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              class="btn btn-xs sm:btn-sm rounded-xl gap-1 font-bold"
              :class="activeChargeTab === 'tindakan' ? 'btn-primary' : 'btn-outline'"
              :disabled="!canModifyCharges"
              @click="
                activeChargeTab =
                  activeChargeTab === 'tindakan' ? 'none' : 'tindakan'
              "
            >
              <Plus class="w-3.5 h-3.5" />
              <span>Tindakan Tarif</span>
            </button>
            <button
              type="button"
              class="btn btn-xs sm:btn-sm rounded-xl gap-1 font-bold"
              :class="activeChargeTab === 'custom' ? 'btn-primary' : 'btn-outline'"
              :disabled="!canModifyCharges"
              @click="
                activeChargeTab = activeChargeTab === 'custom' ? 'none' : 'custom'
              "
            >
              <Plus class="w-3.5 h-3.5" />
              <span>Biaya Manual</span>
            </button>
            <button
              type="button"
              class="btn btn-xs sm:btn-sm rounded-xl gap-1 font-bold"
              :class="activeChargeTab === 'summary' ? 'btn-primary' : 'btn-ghost border border-base-content/10'"
              :disabled="isLunas || isTutup"
              @click="
                activeChargeTab = activeChargeTab === 'summary' ? 'none' : 'summary'
              "
            >
              <BadgeDollarSign class="w-3.5 h-3.5" />
              <span>Diskon &amp; Admin</span>
            </button>
          </div>
        </div>

        <!-- Form 1: Posting Tindakan Master Tarif -->
        <form
          v-if="activeChargeTab === 'tindakan'"
          class="pt-3 border-t border-base-content/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
          @submit.prevent="handlePostTindakan"
        >
          <div class="sm:col-span-2 space-y-1">
            <label class="text-[11px] font-bold text-base-content/70">
              Pilih Tindakan (Master Tarif) <span class="text-error">*</span>
            </label>
            <select
              v-model="tindakanForm.tindakanId"
              required
              class="select select-bordered select-sm w-full rounded-xl text-xs"
            >
              <option :value="undefined">-- Pilih Tindakan --</option>
              <option v-for="t in tarifOptions" :key="t.id" :value="t.id">
                {{ t.kode }} - {{ t.nama }}
              </option>
            </select>
          </div>

          <div class="space-y-1">
            <label class="text-[11px] font-bold text-base-content/70">Qty</label>
            <input
              v-model.number="tindakanForm.qty"
              type="number"
              min="1"
              max="100"
              required
              class="input input-bordered input-sm w-full rounded-xl text-xs text-right font-mono"
            />
          </div>

          <div class="space-y-1">
            <label class="text-[11px] font-bold text-base-content/70">
              Diskon Item (Rp)
            </label>
            <InputRupiah
              v-model="tindakanForm.diskonNominal"
              :min="0"
              input-class="input input-bordered input-sm w-full rounded-xl text-xs font-mono"
            />
          </div>

          <div class="sm:col-span-2 space-y-1">
            <label class="text-[11px] font-bold text-base-content/70">
              Dokter Pelaksana (Opsional)
            </label>
            <select
              v-model="tindakanForm.dokterPelaksanaId"
              class="select select-bordered select-sm w-full rounded-xl text-xs"
            >
              <option :value="undefined">-- Sesuai Unit / Tanpa Dokter --</option>
              <option v-for="d in dokterOptions" :key="d.id" :value="d.id">
                {{ getDokterLabel(d) }}
              </option>
            </select>
          </div>

          <div class="sm:col-span-2 space-y-1">
            <label class="text-[11px] font-bold text-base-content/70">
              Keterangan
            </label>
            <input
              v-model="tindakanForm.keterangan"
              type="text"
              placeholder="Catatan tambahan..."
              class="input input-bordered input-sm w-full rounded-xl text-xs"
            />
          </div>

          <div
            v-if="resolvedTarifPreview || loadingTarifPreview"
            class="sm:col-span-2 lg:col-span-4 rounded-xl bg-base-200/50 p-3 text-xs flex flex-wrap items-center justify-between gap-2"
          >
            <span v-if="loadingTarifPreview" class="text-base-content/60">
              Menghitung tarif sesuai unit, penjamin, dan kelas...
            </span>
            <template v-else-if="resolvedTarifPreview?.found && resolvedTarifPreview.rincian">
              <div>
                <span class="font-bold text-primary">
                  Tarif Satuan: {{ formatRupiah(resolvedTarifPreview.rincian.totalTarif) }}
                </span>
                <span class="text-base-content/60 ml-2">
                  ({{ resolvedTarifPreview.keteranganKecocokan }})
                </span>
              </div>
              <div class="text-[11px] text-base-content/70">
                Sarana {{ formatRupiah(resolvedTarifPreview.rincian.jasaSarana) }} •
                BHP {{ formatRupiah(resolvedTarifPreview.rincian.bhp) }} •
                Dokter {{ formatRupiah(resolvedTarifPreview.rincian.jasaDokter) }} •
                Nakes {{ formatRupiah(resolvedTarifPreview.rincian.jasaNakes) }}
              </div>
            </template>
            <span v-else class="text-error font-semibold">
              Aturan tarif aktif untuk kombinasi kunjungan ini belum tersedia.
            </span>
          </div>

          <div class="sm:col-span-2 lg:col-span-4 flex justify-end gap-2">
            <button
              type="button"
              class="btn btn-sm btn-ghost rounded-xl"
              @click="activeChargeTab = 'none'"
            >
              Batal
            </button>
            <button
              type="submit"
              class="btn btn-sm btn-primary rounded-xl font-bold"
              :disabled="submittingCharge || !tindakanForm.tindakanId"
            >
              {{ submittingCharge ? "Menyimpan..." : "Tambahkan ke Billing" }}
            </button>
          </div>
        </form>

        <!-- Form 2: Biaya Manual / Administrasi -->
        <form
          v-else-if="activeChargeTab === 'custom'"
          class="pt-3 border-t border-base-content/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
          @submit.prevent="handlePostCustomItem"
        >
          <div class="space-y-1">
            <label class="text-[11px] font-bold text-base-content/70">Kategori</label>
            <select
              v-model="customItemForm.kategoriItem"
              class="select select-bordered select-sm w-full rounded-xl text-xs"
            >
              <option
                v-for="opt in KATEGORI_BILLING_OPTIONS"
                :key="opt.value"
                :value="opt.value"
              >
                {{ opt.label }}
              </option>
            </select>
          </div>
          <div class="sm:col-span-2 space-y-1">
            <label class="text-[11px] font-bold text-base-content/70">
              Nama Item Biaya <span class="text-error">*</span>
            </label>
            <input
              v-model="customItemForm.namaItem"
              type="text"
              required
              placeholder="Contoh: Biaya Administrasi / Materai"
              class="input input-bordered input-sm w-full rounded-xl text-xs"
            />
          </div>
          <div class="space-y-1">
            <label class="text-[11px] font-bold text-base-content/70">
              Harga Satuan (Rp) <span class="text-error">*</span>
            </label>
            <InputRupiah
              v-model="customItemForm.hargaSatuan"
              :min="0"
              required
              input-class="input input-bordered input-sm w-full rounded-xl text-xs font-mono"
            />
          </div>
          <div class="space-y-1">
            <label class="text-[11px] font-bold text-base-content/70">Qty</label>
            <input
              v-model.number="customItemForm.qty"
              type="number"
              min="1"
              required
              class="input input-bordered input-sm w-full rounded-xl text-xs text-right font-mono"
            />
          </div>
          <div class="space-y-1">
            <label class="text-[11px] font-bold text-base-content/70">Diskon (Rp)</label>
            <InputRupiah
              v-model="customItemForm.diskonNominal"
              :min="0"
              input-class="input input-bordered input-sm w-full rounded-xl text-xs font-mono"
            />
          </div>
          <div class="sm:col-span-2 space-y-1">
            <label class="text-[11px] font-bold text-base-content/70">Keterangan</label>
            <input
              v-model="customItemForm.keterangan"
              type="text"
              class="input input-bordered input-sm w-full rounded-xl text-xs"
            />
          </div>
          <div class="sm:col-span-2 lg:col-span-4 flex justify-end gap-2">
            <button
              type="button"
              class="btn btn-sm btn-ghost rounded-xl"
              @click="activeChargeTab = 'none'"
            >
              Batal
            </button>
            <button
              type="submit"
              class="btn btn-sm btn-primary rounded-xl font-bold"
              :disabled="submittingCharge"
            >
              {{ submittingCharge ? "Menyimpan..." : "Simpan Biaya Manual" }}
            </button>
          </div>
        </form>

        <!-- Form 3: Penyesuaian Diskon & Administrasi Header -->
        <form
          v-else-if="activeChargeTab === 'summary'"
          class="pt-3 border-t border-base-content/10 grid grid-cols-1 sm:grid-cols-3 gap-3"
          @submit.prevent="handleSaveSummary"
        >
          <div class="space-y-1">
            <label class="text-[11px] font-bold text-base-content/70">
              Diskon Header (Rp)
            </label>
            <InputRupiah
              v-model="summaryForm.totalDiskonHeader"
              :min="0"
              input-class="input input-bordered input-sm w-full rounded-xl text-xs font-mono"
            />
          </div>
          <div class="space-y-1">
            <label class="text-[11px] font-bold text-base-content/70">
              Biaya Administrasi (Rp)
            </label>
            <InputRupiah
              v-model="summaryForm.totalAdministrasi"
              :min="0"
              input-class="input input-bordered input-sm w-full rounded-xl text-xs font-mono"
            />
          </div>
          <div class="space-y-1">
            <label class="text-[11px] font-bold text-base-content/70">Catatan</label>
            <input
              v-model="summaryForm.catatan"
              type="text"
              class="input input-bordered input-sm w-full rounded-xl text-xs"
            />
          </div>
          <div class="sm:col-span-3 flex justify-end gap-2">
            <button
              type="button"
              class="btn btn-sm btn-ghost rounded-xl"
              @click="activeChargeTab = 'none'"
            >
              Batal
            </button>
            <button
              type="submit"
              class="btn btn-sm btn-primary rounded-xl font-bold"
              :disabled="submittingSummary"
            >
              {{ submittingSummary ? "Menyimpan..." : "Simpan Penyesuaian" }}
            </button>
          </div>
        </form>
      </div>

      <!-- Tabel Rincian Ledger Item Billing -->
      <div class="bg-base-100 border border-base-content/10 rounded-2xl p-4 space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <h3 class="text-xs font-extrabold uppercase tracking-wider text-base-content/70">
              Rincian Transaksi Pasien ({{ filteredItems.length }})
            </h3>
            <button
              v-if="selectedItemIds.length > 0"
              type="button"
              class="badge badge-xs badge-primary font-bold cursor-pointer"
              title="Klik untuk reset pilihan item"
              @click="selectedItemIds = []"
            >
              {{ selectedItemIds.length }} dipilih ×
            </button>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <select
              v-model="activeItemCategory"
              class="select select-bordered select-xs rounded-xl text-xs"
            >
              <option value="ALL">Semua Kategori</option>
              <option
                v-for="opt in KATEGORI_BILLING_OPTIONS"
                :key="opt.value"
                :value="opt.value"
              >
                {{ opt.label }}
              </option>
            </select>
            <label class="label cursor-pointer gap-1.5 py-0">
              <input
                v-model="showVoidedItems"
                type="checkbox"
                class="checkbox checkbox-xs"
              />
              <span class="text-[11px] font-semibold">Tampilkan VOID</span>
            </label>
          </div>
        </div>

        <div
          v-if="filteredItems.length === 0"
          class="py-10 text-center text-xs text-base-content/55 border border-dashed border-base-content/15 rounded-xl"
        >
          Belum ada transaksi pada kategori ini.
        </div>

        <div v-else class="overflow-x-auto">
          <table class="table table-xs sm:table-sm w-full">
            <thead>
              <tr class="bg-base-200/50 text-[11px] uppercase text-base-content/65">
                <th v-if="canSelectItemsForPayment" class="w-8 text-center">
                  <input
                    type="checkbox"
                    class="checkbox checkbox-xs checkbox-primary"
                    :checked="isAllSelectableChecked"
                    :disabled="selectableFilteredItems.length === 0"
                    title="Pilih semua item beban pasien untuk kalkulasi partial"
                    @change="toggleSelectAllActiveItems"
                  />
                </th>
                <th>Uraian Item</th>
                <th class="text-center">Qty</th>
                <th class="text-right">Harga</th>
                <th class="text-right">Penjamin</th>
                <th class="text-right">Pasien</th>
                <th v-if="canManage" class="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="item in filteredItems"
                :key="item.id"
                :class="[
                  item.statusItem === 'VOID' ? 'opacity-50 line-through' : '',
                  selectedItemIds.includes(item.id) ? 'bg-primary/5' : '',
                ]"
              >
                <td v-if="canSelectItemsForPayment" class="text-center">
                  <input
                    v-if="item.statusItem === 'AKTIF' && Number(item.porsiPasien || 0) > 0"
                    type="checkbox"
                    class="checkbox checkbox-xs checkbox-primary"
                    :checked="selectedItemIds.includes(item.id)"
                    @change="toggleItemSelection(item.id)"
                  />
                </td>
                <td>
                  <div class="font-bold text-xs text-base-content">
                    {{ item.namaItemSnapshot }}
                  </div>
                  <div class="text-[11px] text-base-content/60">
                    <span class="badge badge-ghost badge-xs font-semibold mr-1">
                      {{ item.kategoriItem }}
                    </span>
                    {{ item.namaUnitSnapshot || "-" }} •
                    {{ formatDateTime(item.waktuTransaksi) }}
                  </div>
                  <div
                    v-if="item.statusItem === 'VOID' && item.alasanVoid"
                    class="text-[11px] text-error no-underline mt-0.5"
                  >
                    Void: {{ item.alasanVoid }}
                  </div>
                </td>
                <td class="text-center font-mono font-bold">{{ item.qty }}</td>
                <td class="text-right font-mono text-xs">
                  {{ formatRupiah(item.hargaSatuan) }}
                  <div v-if="item.diskonNominal > 0" class="text-[10px] text-error">
                    Disc -{{ formatRupiah(item.diskonNominal) }}
                  </div>
                </td>
                <td class="text-right font-mono text-xs text-info">
                  {{ formatRupiah(item.porsiPenjamin) }}
                </td>
                <td class="text-right font-mono text-xs font-extrabold">
                  {{ formatRupiah(item.porsiPasien) }}
                </td>
                <td v-if="canManage" class="text-right">
                  <button
                    v-if="item.statusItem === 'AKTIF' && canModifyCharges"
                    type="button"
                    class="btn btn-ghost btn-xs text-error"
                    title="Void Item"
                    @click="emit('void-item', item)"
                  >
                    <Ban class="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </div>
</template>
