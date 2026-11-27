<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import {
  AlertCircle,
  Ban,
  ExternalLink,
  FlaskConical,
  Layers,
  Lock,
  Plus,
  ReceiptText,
  RefreshCw,
  ScanLine,
  Search,
  ShieldCheck,
  Stethoscope,
  X,
} from "lucide-vue-next";
import TarifKatalogPickerModal from "@/components/billing/TarifKatalogPickerModal.vue";
import {
  BillingService,
  createBillingIdempotencyKey,
} from "@/services/billing.service";
import { DokterService } from "@/services/dokter.service";
import { PenunjangLabService } from "@/services/penunjang-lab.service";
import { TarifService } from "@/services/tarif.service";
import { UnitService } from "@/services/unit.service";
import { useCurrency } from "@/composables/useCurrency";
import { useDate } from "@/composables/useDate";
import { useSlugRoute } from "@/composables/useSlugRoute";
import { useToast } from "@/composables/useToast";
import { extractApiErrorMessage } from "@/utils/api-error.util";
import {
  formatNamaGelarDokter,
  getOptionLabel,
  getStatusBillingBadgeClass,
  JenisTarif,
  JenisUnit,
  KATEGORI_BILLING_OPTIONS,
  STATUS_BILLING_TAGIHAN_OPTIONS,
  StatusBillingItem,
  StatusBillingTagihan,
  StatusKunjungan,
  type BillingItemRow,
  type BillingTagihanItem,
  type DokterItem,
  type PendaftaranItem,
  type PenunjangLabPreviewResponse,
  type TarifKatalogItem,
  type TarifResolveResult,
  type UnitOptionItem,
} from "@/types/simrs";

export type TransaksiMenuTab = "biasa" | "lab" | "radiologi";

const props = withDefaults(
  defineProps<{
    pendaftaranId: number;
    visit?: PendaftaranItem | null;
    canManage?: boolean;
  }>(),
  {
    visit: null,
    canManage: false,
  },
);

const emit = defineEmits<{
  (e: "updated"): void;
}>();

const billingService = BillingService();
const penunjangLabService = PenunjangLabService();
const tarifService = TarifService();
const dokterService = DokterService();
const unitService = UnitService();
const { formatRupiah } = useCurrency();
const { formatDateTime } = useDate();
const { slugPath } = useSlugRoute();
const { showToast } = useToast();

const activeMenu = ref<TransaksiMenuTab>("biasa");
const loadingBilling = ref(false);
const loadingRefs = ref(false);
const submitting = ref(false);
const submittingVoid = ref(false);

const billing = ref<BillingTagihanItem | null>(null);
const filterKategoriBilling = ref<string>("ALL");

const dokterOptions = ref<DokterItem[]>([]);
const unitOptions = ref<UnitOptionItem[]>([]);

const unitLabOptions = computed(() =>
  unitOptions.value.filter((u) => u.jenisUnit === JenisUnit.LABORATORIUM),
);

const patientKelasId = computed<number | null>(
  () =>
    props.visit?.kelasSaatIniId ?? props.visit?.kelasHakIdSnapshot ?? null,
);
const patientKelasLabel = computed<string | null>(
  () =>
    props.visit?.kelasSaatIni?.nama ??
    props.visit?.kelasHakSnapshot?.nama ??
    null,
);

const isEditable = computed(() => {
  if (!props.canManage) return false;
  if (props.visit?.statusKunjungan === StatusKunjungan.BATAL) return false;
  if (billing.value?.isLocked) return false;
  if (billing.value?.statusBilling === StatusBillingTagihan.LUNAS) return false;
  return true;
});

// ===== POPUP MASTER TARIF BERDASARKAN KELAS PASIEN =====
const pickerModal = reactive<{
  open: boolean;
  target: TransaksiMenuTab;
}>({
  open: false,
  target: "biasa",
});

const pickerTitle = computed(() => {
  if (pickerModal.target === "lab") {
    return "Master Tarif Laboratorium (Sesuai Kelas Pasien)";
  }
  if (pickerModal.target === "radiologi") {
    return "Master Tarif Radiologi (Sesuai Kelas Pasien)";
  }
  return "Master Tarif Tindakan Biasa (Sesuai Kelas Pasien)";
});

const pickerJenisTarif = computed<JenisTarif>(() => {
  if (pickerModal.target === "lab") return JenisTarif.LABORATORIUM;
  if (pickerModal.target === "radiologi") return JenisTarif.RADIOLOGI;
  return JenisTarif.BIASA;
});

const pickerSelectedIds = computed<number[]>(() => {
  if (pickerModal.target === "lab") return labForm.tindakanIds;
  if (pickerModal.target === "radiologi") {
    return radForm.tindakanId ? [radForm.tindakanId] : [];
  }
  return biasaForm.tindakanId ? [biasaForm.tindakanId] : [];
});

const openTarifPicker = (target: TransaksiMenuTab) => {
  if (!isEditable.value || submitting.value) return;
  pickerModal.target = target;
  pickerModal.open = true;
};

// ===== 1. FORM TRANSAKSI BIASA =====
const selectedBiasaItem = ref<TarifKatalogItem | null>(null);
const biasaPreview = ref<TarifResolveResult | null>(null);
const loadingBiasaPreview = ref(false);
const biasaForm = reactive({
  tindakanId: undefined as number | undefined,
  qty: 1,
  dokterPelaksanaId: undefined as number | undefined,
  diskonNominal: 0,
  keterangan: "",
  idempotencyKey: createBillingIdempotencyKey(),
});

// ===== 2. FORM TRANSAKSI LABORATORIUM =====
const selectedLabItems = ref<TarifKatalogItem[]>([]);
const labPreview = ref<PenunjangLabPreviewResponse | null>(null);
const loadingLabPreview = ref(false);
const labForm = reactive({
  tindakanIds: [] as number[],
  unitLabId: undefined as number | undefined,
  dokterLabId: undefined as number | undefined,
  isCito: false,
  diagnosaKlinis: "",
  catatanKlinis: "",
  idempotencyKey: createBillingIdempotencyKey(),
});

// ===== 3. FORM TRANSAKSI RADIOLOGI =====
const selectedRadItem = ref<TarifKatalogItem | null>(null);
const radPreview = ref<TarifResolveResult | null>(null);
const loadingRadPreview = ref(false);
const radForm = reactive({
  tindakanId: undefined as number | undefined,
  qty: 1,
  dokterPelaksanaId: undefined as number | undefined,
  keterangan: "",
  idempotencyKey: createBillingIdempotencyKey(),
});

// ===== VOID DIALOG =====
const voidModal = reactive({
  open: false,
  itemId: null as number | null,
  itemName: "",
  alasan: "",
});

const activeBillingItems = computed<BillingItemRow[]>(() => {
  const rows = (billing.value?.items ?? []).filter(
    (item) => item.statusItem === StatusBillingItem.AKTIF,
  );
  if (filterKategoriBilling.value === "ALL") return rows;
  return rows.filter(
    (item) => item.kategoriItem === filterKategoriBilling.value,
  );
});

const getDokterName = (d: DokterItem): string =>
  d.namaTampilan ||
  formatNamaGelarDokter(d.gelarDepan, d.penduduk?.namaLengkap, d.gelarBelakang) ||
  d.kodeDokter;

const loadMasterReferences = async () => {
  if (loadingRefs.value) return;
  loadingRefs.value = true;
  const [dokterRes, unitRes] = await Promise.allSettled([
    dokterService.getDokter({ page: 1, limit: 100, status: "Y" }),
    unitService.getUnitOptions(),
  ]);

  if (dokterRes.status === "fulfilled") dokterOptions.value = dokterRes.value.items;
  if (unitRes.status === "fulfilled") unitOptions.value = unitRes.value;
  loadingRefs.value = false;
};

const loadBillingState = async () => {
  if (!props.pendaftaranId) return;
  loadingBilling.value = true;
  try {
    billing.value = await billingService.getByPendaftaranId(props.pendaftaranId);
  } catch (err: unknown) {
    billing.value = null;
    showToast(
      extractApiErrorMessage(err, "Gagal memuat data billing kunjungan"),
      "error",
    );
  } finally {
    loadingBilling.value = false;
  }
};

const resolveTarifForVisit = async (tindakanId: number) => {
  return tarifService.resolveTarif({
    tindakanId,
    unitId: props.visit?.unitSaatIniId ?? undefined,
    penjaminId: props.visit?.penjaminId ?? undefined,
    kelasId: patientKelasId.value ?? undefined,
  });
};

const handleSingleTarifPicked = (item: TarifKatalogItem) => {
  if (pickerModal.target === "radiologi") {
    selectedRadItem.value = item;
    radForm.tindakanId = item.id;
    return;
  }
  selectedBiasaItem.value = item;
  biasaForm.tindakanId = item.id;
};

const handleMultipleTarifPicked = (items: TarifKatalogItem[]) => {
  selectedLabItems.value = items;
  labForm.tindakanIds = items.map((i) => i.id);
};

const removeSelectedLabItem = (id: number) => {
  selectedLabItems.value = selectedLabItems.value.filter((i) => i.id !== id);
  labForm.tindakanIds = labForm.tindakanIds.filter((itemId) => itemId !== id);
};

watch(
  () => props.pendaftaranId,
  () => {
    biasaForm.tindakanId = undefined;
    selectedBiasaItem.value = null;
    biasaForm.idempotencyKey = createBillingIdempotencyKey();
    labForm.tindakanIds = [];
    selectedLabItems.value = [];
    labForm.idempotencyKey = createBillingIdempotencyKey();
    radForm.tindakanId = undefined;
    selectedRadItem.value = null;
    radForm.idempotencyKey = createBillingIdempotencyKey();
    biasaPreview.value = null;
    labPreview.value = null;
    radPreview.value = null;
    if (props.visit?.dokterSaatIniId) {
      biasaForm.dokterPelaksanaId = props.visit.dokterSaatIniId;
      radForm.dokterPelaksanaId = props.visit.dokterSaatIniId;
    }
    loadBillingState();
  },
  { immediate: true },
);

watch(
  () => biasaForm.tindakanId,
  async (tindakanId) => {
    biasaForm.idempotencyKey = createBillingIdempotencyKey();
    biasaPreview.value = null;
    if (!tindakanId) return;
    loadingBiasaPreview.value = true;
    try {
      biasaPreview.value = await resolveTarifForVisit(tindakanId);
    } catch {
      biasaPreview.value = null;
    } finally {
      loadingBiasaPreview.value = false;
    }
  },
);

watch(
  () => [labForm.tindakanIds.join(","), labForm.unitLabId],
  async () => {
    labForm.idempotencyKey = createBillingIdempotencyKey();
    labPreview.value = null;
    if (labForm.tindakanIds.length === 0 || !props.pendaftaranId) return;
    loadingLabPreview.value = true;
    try {
      labPreview.value = await penunjangLabService.previewTindakan({
        pendaftaranId: props.pendaftaranId,
        tindakanIds: labForm.tindakanIds,
        unitLabId: labForm.unitLabId ?? undefined,
      });
    } catch {
      labPreview.value = null;
    } finally {
      loadingLabPreview.value = false;
    }
  },
);

watch(
  () => radForm.tindakanId,
  async (tindakanId) => {
    radForm.idempotencyKey = createBillingIdempotencyKey();
    radPreview.value = null;
    if (!tindakanId) return;
    loadingRadPreview.value = true;
    try {
      radPreview.value = await resolveTarifForVisit(tindakanId);
    } catch {
      radPreview.value = null;
    } finally {
      loadingRadPreview.value = false;
    }
  },
);

const handleSubmitBiasa = async () => {
  if (!isEditable.value || !biasaForm.tindakanId || submitting.value) return;
  submitting.value = true;
  try {
    const updated = await billingService.postTindakan(props.pendaftaranId, {
      expectedVersion: billing.value?.version,
      idempotencyKey: biasaForm.idempotencyKey,
      items: [
        {
          tindakanId: biasaForm.tindakanId,
          qty: Math.max(1, Number(biasaForm.qty || 1)),
          dokterPelaksanaId: biasaForm.dokterPelaksanaId,
          diskonNominal: Number(biasaForm.diskonNominal || 0),
          keterangan: biasaForm.keterangan.trim() || undefined,
        },
      ],
    });
    billing.value = updated;
    biasaForm.tindakanId = undefined;
    selectedBiasaItem.value = null;
    biasaForm.qty = 1;
    biasaForm.diskonNominal = 0;
    biasaForm.keterangan = "";
    biasaForm.idempotencyKey = createBillingIdempotencyKey();
    biasaPreview.value = null;
    showToast(
      updated.idempotentReplay
        ? "Transaksi sebelumnya sudah tercatat (idempotent replay)"
        : "Transaksi biasa berhasil masuk ke billing",
      "success",
    );
    emit("updated");
  } catch (err: unknown) {
    showToast(extractApiErrorMessage(err, "Gagal menyimpan transaksi biasa"), "error");
    await loadBillingState();
  } finally {
    submitting.value = false;
  }
};

const handleSubmitLab = async () => {
  if (!isEditable.value || labForm.tindakanIds.length === 0 || submitting.value) {
    return;
  }
  submitting.value = true;
  try {
    await penunjangLabService.createOrder({
      pendaftaranId: props.pendaftaranId,
      unitLabId: labForm.unitLabId ?? null,
      dokterLabId: labForm.dokterLabId ?? null,
      isCito: labForm.isCito,
      diagnosaKlinis: labForm.diagnosaKlinis.trim() || undefined,
      catatanKlinis: labForm.catatanKlinis.trim() || undefined,
      tindakanIds: labForm.tindakanIds,
      idempotencyKey: labForm.idempotencyKey,
      expectedBillingVersion: billing.value?.version,
    });
    labForm.tindakanIds = [];
    selectedLabItems.value = [];
    labForm.isCito = false;
    labForm.diagnosaKlinis = "";
    labForm.catatanKlinis = "";
    labForm.idempotencyKey = createBillingIdempotencyKey();
    labPreview.value = null;
    await loadBillingState();
    showToast(
      "Order laboratorium berhasil dibuat & otomatis masuk ke billing",
      "success",
    );
    emit("updated");
  } catch (err: unknown) {
    showToast(extractApiErrorMessage(err, "Gagal membuat order laboratorium"), "error");
    await loadBillingState();
  } finally {
    submitting.value = false;
  }
};

const handleSubmitRadiologi = async () => {
  if (!isEditable.value || !radForm.tindakanId || submitting.value) return;
  submitting.value = true;
  try {
    const updated = await billingService.postTindakan(props.pendaftaranId, {
      expectedVersion: billing.value?.version,
      idempotencyKey: radForm.idempotencyKey,
      items: [
        {
          tindakanId: radForm.tindakanId,
          qty: Math.max(1, Number(radForm.qty || 1)),
          dokterPelaksanaId: radForm.dokterPelaksanaId,
          keterangan: radForm.keterangan.trim() || "Order Pemeriksaan Radiologi",
        },
      ],
    });
    billing.value = updated;
    radForm.tindakanId = undefined;
    selectedRadItem.value = null;
    radForm.qty = 1;
    radForm.keterangan = "";
    radForm.idempotencyKey = createBillingIdempotencyKey();
    radPreview.value = null;
    showToast(
      updated.idempotentReplay
        ? "Order radiologi sebelumnya sudah tercatat (idempotent replay)"
        : "Transaksi radiologi berhasil masuk ke billing",
      "success",
    );
    emit("updated");
  } catch (err: unknown) {
    showToast(
      extractApiErrorMessage(err, "Gagal menyimpan transaksi radiologi"),
      "error",
    );
    await loadBillingState();
  } finally {
    submitting.value = false;
  }
};

const openVoidModal = (row: BillingItemRow) => {
  voidModal.open = true;
  voidModal.itemId = row.id;
  voidModal.itemName = row.namaItemSnapshot;
  voidModal.alasan = "";
};

const handleConfirmVoid = async () => {
  if (
    !billing.value ||
    !voidModal.itemId ||
    !voidModal.alasan.trim() ||
    submittingVoid.value
  ) {
    return;
  }
  submittingVoid.value = true;
  try {
    billing.value = await billingService.voidItem(
      billing.value.id,
      voidModal.itemId,
      {
        alasan: voidModal.alasan.trim(),
        expectedVersion: billing.value.version,
      },
    );
    voidModal.open = false;
    showToast("Item billing berhasil di-void", "success");
    emit("updated");
  } catch (err: unknown) {
    showToast(extractApiErrorMessage(err, "Gagal melakukan void item"), "error");
    await loadBillingState();
  } finally {
    submittingVoid.value = false;
  }
};

onMounted(() => {
  loadMasterReferences();
});
</script>

<template>
  <div class="space-y-5">
    <!-- Banner Proteksi Race Condition & Status Billing -->
    <div
      class="rounded-xl border border-base-content/10 bg-base-200/40 p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
    >
      <div class="flex flex-wrap items-center gap-2">
        <span class="font-mono font-extrabold text-primary">
          {{ billing?.noBilling || "Menyiapkan Billing..." }}
        </span>
        <span
          v-if="billing"
          class="text-[10px] font-bold px-2 py-0.5 rounded border"
          :class="getStatusBillingBadgeClass(billing.statusBilling)"
        >
          {{ getOptionLabel(STATUS_BILLING_TAGIHAN_OPTIONS, billing.statusBilling) }}
        </span>
        <span
          v-if="patientKelasLabel"
          class="badge badge-xs badge-primary badge-outline font-bold"
        >
          Kelas: {{ patientKelasLabel }}
        </span>
        <span
          v-if="billing"
          class="badge badge-xs badge-ghost font-mono font-bold"
          title="Optimistic Lock Version"
        >
          v{{ billing.version }}
        </span>
        <span
          v-if="billing?.isLocked"
          class="badge badge-xs badge-secondary font-bold gap-1"
        >
          <Lock class="w-3 h-3" />
          Dikunci Kasir
        </span>
      </div>

      <div class="flex items-center gap-2">
        <span
          class="text-[11px] text-success font-semibold hidden sm:inline-flex items-center gap-1"
          title="Dilindungi Idempotency Key, Optimistic Version, & Pessimistic DB Lock"
        >
          <ShieldCheck class="w-3.5 h-3.5" />
          Anti Race Condition Aktif
        </span>
        <button
          type="button"
          class="btn btn-xs btn-ghost border border-base-content/15 rounded-lg"
          :disabled="loadingBilling"
          @click="loadBillingState"
        >
          <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': loadingBilling }" />
        </button>
        <NuxtLink
          :to="slugPath(`/transaksi/billing?pendaftaranId=${pendaftaranId}`)"
          class="btn btn-xs btn-outline btn-primary rounded-lg gap-1 font-bold"
        >
          <ExternalLink class="w-3 h-3" />
          <span>Kasir</span>
        </NuxtLink>
      </div>
    </div>

    <!-- Peringatan jika billing dikunci / lunas -->
    <div
      v-if="billing && !isEditable && canManage"
      class="rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs flex items-center gap-2 text-base-content"
    >
      <AlertCircle class="w-4 h-4 text-warning shrink-0" />
      <span>
        Transaksi tidak dapat ditambahkan karena tagihan sedang dikunci kasir atau sudah berstatus LUNAS.
      </span>
    </div>

    <!-- 3 Sub-Menu Jenis Transaksi -->
    <div class="grid grid-cols-3 gap-2 bg-base-200/50 p-1.5 rounded-xl border border-base-content/10">
      <button
        type="button"
        class="btn btn-sm rounded-lg font-bold gap-1.5 text-xs"
        :class="activeMenu === 'biasa' ? 'btn-primary shadow-xs' : 'btn-ghost text-base-content/70'"
        @click="activeMenu = 'biasa'"
      >
        <Stethoscope class="w-3.5 h-3.5 shrink-0" />
        <span class="truncate">Transaksi Biasa</span>
      </button>

      <button
        type="button"
        class="btn btn-sm rounded-lg font-bold gap-1.5 text-xs"
        :class="activeMenu === 'lab' ? 'btn-primary shadow-xs' : 'btn-ghost text-base-content/70'"
        @click="activeMenu = 'lab'"
      >
        <FlaskConical class="w-3.5 h-3.5 shrink-0" />
        <span class="truncate">Laboratorium</span>
      </button>

      <button
        type="button"
        class="btn btn-sm rounded-lg font-bold gap-1.5 text-xs"
        :class="activeMenu === 'radiologi' ? 'btn-primary shadow-xs' : 'btn-ghost text-base-content/70'"
        @click="activeMenu = 'radiologi'"
      >
        <ScanLine class="w-3.5 h-3.5 shrink-0" />
        <span class="truncate">Radiologi</span>
      </button>
    </div>

    <!-- SUB-MENU 1: TRANSAKSI BIASA -->
    <form
      v-if="activeMenu === 'biasa'"
      class="rounded-2xl border border-base-content/10 bg-base-100 p-4 space-y-3.5"
      @submit.prevent="handleSubmitBiasa"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h4 class="text-xs font-extrabold uppercase tracking-wider text-base-content/80">
          Input Tindakan / Transaksi Biasa
        </h4>
        <button
          type="button"
          class="btn btn-xs btn-primary btn-outline rounded-lg gap-1 font-bold"
          :disabled="!isEditable || submitting"
          @click="openTarifPicker('biasa')"
        >
          <Layers class="w-3.5 h-3.5" />
          <span>Pilih dari Master Tarif</span>
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="sm:col-span-2 space-y-1">
          <label class="text-[11px] font-bold text-base-content/70">
            Tindakan Medis / Layanan <span class="text-error">*</span>
          </label>
          <button
            type="button"
            class="w-full text-left px-3 py-2 rounded-xl border border-base-content/20 bg-base-100 hover:border-primary transition flex items-center justify-between gap-2 text-xs min-h-[36px]"
            :class="{ 'opacity-50 cursor-not-allowed': !isEditable || submitting }"
            :disabled="!isEditable || submitting"
            @click="openTarifPicker('biasa')"
          >
            <span v-if="selectedBiasaItem" class="truncate font-bold text-base-content">
              <span class="font-mono text-primary">{{ selectedBiasaItem.kode }}</span>
              — {{ selectedBiasaItem.nama }}
            </span>
            <span v-else class="text-base-content/50">
              Klik untuk memilih dari popup Master Tarif...
            </span>
            <Search class="w-3.5 h-3.5 text-base-content/50 shrink-0" />
          </button>
        </div>

        <div class="space-y-1">
          <label class="text-[11px] font-bold text-base-content/70">Qty</label>
          <input
            v-model.number="biasaForm.qty"
            type="number"
            min="1"
            max="100"
            required
            :disabled="!isEditable || submitting"
            class="input input-bordered input-sm w-full rounded-xl text-xs"
          />
        </div>

        <div class="space-y-1">
          <label class="text-[11px] font-bold text-base-content/70">Diskon (Rp)</label>
          <input
            v-model.number="biasaForm.diskonNominal"
            type="number"
            min="0"
            :disabled="!isEditable || submitting"
            class="input input-bordered input-sm w-full rounded-xl text-xs"
          />
        </div>

        <div class="sm:col-span-2 space-y-1">
          <label class="text-[11px] font-bold text-base-content/70">
            Dokter Pelaksana
          </label>
          <select
            v-model="biasaForm.dokterPelaksanaId"
            :disabled="!isEditable || submitting"
            class="select select-bordered select-sm w-full rounded-xl text-xs"
          >
            <option :value="undefined">-- Tanpa Dokter / Sesuai Unit --</option>
            <option v-for="d in dokterOptions" :key="d.id" :value="d.id">
              {{ getDokterName(d) }}
            </option>
          </select>
        </div>

        <div class="sm:col-span-2 space-y-1">
          <label class="text-[11px] font-bold text-base-content/70">Keterangan</label>
          <input
            v-model="biasaForm.keterangan"
            type="text"
            placeholder="Catatan tindakan..."
            :disabled="!isEditable || submitting"
            class="input input-bordered input-sm w-full rounded-xl text-xs"
          />
        </div>
      </div>

      <div
        v-if="biasaPreview || loadingBiasaPreview"
        class="rounded-xl bg-base-200/50 p-3 text-xs flex flex-wrap items-center justify-between gap-2"
      >
        <span v-if="loadingBiasaPreview" class="text-base-content/60">
          Menghitung tarif sesuai unit, penjamin, dan kelas...
        </span>
        <template v-else-if="biasaPreview?.found && biasaPreview.rincian">
          <span class="font-bold text-primary">
            Estimasi Subtotal:
            {{
              formatRupiah(
                Math.max(
                  0,
                  biasaPreview.rincian.totalTarif * Math.max(1, biasaForm.qty) -
                    Number(biasaForm.diskonNominal || 0),
                ),
              )
            }}
          </span>
          <span class="text-[11px] text-base-content/65">
            Satuan {{ formatRupiah(biasaPreview.rincian.totalTarif) }} ({{
              biasaPreview.keteranganKecocokan
            }})
          </span>
        </template>
        <span v-else class="text-error font-semibold">
          Aturan tarif aktif untuk tindakan ini belum tersedia.
        </span>
      </div>

      <div class="flex justify-end">
        <button
          v-if="isEditable"
          type="submit"
          class="btn btn-primary btn-sm rounded-xl font-bold gap-1.5"
          :disabled="submitting || !biasaForm.tindakanId"
        >
          <Plus class="w-4 h-4" />
          <span>
            {{ submitting ? "Menyimpan..." : "Simpan Transaksi Biasa ke Billing" }}
          </span>
        </button>
      </div>
    </form>

    <!-- SUB-MENU 2: TRANSAKSI LABORATORIUM -->
    <form
      v-else-if="activeMenu === 'lab'"
      class="rounded-2xl border border-base-content/10 bg-base-100 p-4 space-y-3.5"
      @submit.prevent="handleSubmitLab"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h4 class="text-xs font-extrabold uppercase tracking-wider text-base-content/80">
          Order Pemeriksaan Laboratorium ({{ labForm.tindakanIds.length }} dipilih)
        </h4>
        <button
          type="button"
          class="btn btn-xs btn-primary btn-outline rounded-lg gap-1 font-bold"
          :disabled="!isEditable || submitting"
          @click="openTarifPicker('lab')"
        >
          <Layers class="w-3.5 h-3.5" />
          <span>Pilih Pemeriksaan dari Master Tarif</span>
        </button>
      </div>

      <div
        class="rounded-xl border border-dashed border-base-content/20 bg-base-200/25 p-3 space-y-2"
      >
        <div
          v-if="selectedLabItems.length === 0"
          class="py-3 text-center text-xs text-base-content/55 flex flex-col items-center gap-2"
        >
          <span>Belum ada pemeriksaan laboratorium dipilih.</span>
          <button
            type="button"
            class="btn btn-xs btn-primary rounded-lg gap-1 font-bold"
            :disabled="!isEditable || submitting"
            @click="openTarifPicker('lab')"
          >
            <Search class="w-3.5 h-3.5" />
            <span>Buka Popup Master Tarif Lab</span>
          </button>
        </div>

        <div v-else class="flex flex-wrap gap-1.5">
          <span
            v-for="item in selectedLabItems"
            :key="item.id"
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 border border-primary/25 text-xs font-semibold text-base-content"
          >
            <span class="font-mono text-primary font-bold">{{ item.kode }}</span>
            <span>{{ item.nama }}</span>
            <span
              v-if="item.tarifEfektif"
              class="text-[11px] font-mono text-base-content/70"
            >
              ({{ formatRupiah(item.tarifEfektif.totalTarif) }})
            </span>
            <button
              type="button"
              class="hover:text-error"
              aria-label="Hapus item lab"
              @click="removeSelectedLabItem(item.id)"
            >
              <X class="w-3.5 h-3.5" />
            </button>
          </span>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div class="space-y-1">
          <label class="text-[11px] font-bold text-base-content/70">
            Unit Laboratorium (Opsional)
          </label>
          <select
            v-model="labForm.unitLabId"
            :disabled="!isEditable || submitting"
            class="select select-bordered select-sm w-full rounded-xl text-xs"
          >
            <option :value="undefined">-- Default Unit Kunjungan --</option>
            <option v-for="u in unitLabOptions" :key="u.id" :value="u.id">
              {{ u.nama }}
            </option>
          </select>
        </div>

        <div class="space-y-1">
          <label class="text-[11px] font-bold text-base-content/70">
            Dokter Lab / Penanggung Jawab (Opsional)
          </label>
          <select
            v-model="labForm.dokterLabId"
            :disabled="!isEditable || submitting"
            class="select select-bordered select-sm w-full rounded-xl text-xs"
          >
            <option :value="undefined">-- Pilih Dokter Lab --</option>
            <option v-for="d in dokterOptions" :key="d.id" :value="d.id">
              {{ getDokterName(d) }}
            </option>
          </select>
        </div>

        <div class="space-y-1">
          <label class="text-[11px] font-bold text-base-content/70">
            Diagnosa Klinis
          </label>
          <input
            v-model="labForm.diagnosaKlinis"
            type="text"
            placeholder="Contoh: Observasi Febris..."
            :disabled="!isEditable || submitting"
            class="input input-bordered input-sm w-full rounded-xl text-xs"
          />
        </div>

        <div class="space-y-1">
          <label class="text-[11px] font-bold text-base-content/70">
            Catatan Klinis
          </label>
          <input
            v-model="labForm.catatanKlinis"
            type="text"
            placeholder="Catatan untuk petugas lab..."
            :disabled="!isEditable || submitting"
            class="input input-bordered input-sm w-full rounded-xl text-xs"
          />
        </div>
      </div>

      <div
        v-if="labPreview || loadingLabPreview"
        class="rounded-xl bg-base-200/50 p-3 text-xs space-y-1"
      >
        <div v-if="loadingLabPreview" class="text-base-content/60">
          Menghitung estimasi tarif &amp; parameter lab...
        </div>
        <template v-else-if="labPreview">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="font-bold text-primary">
              Estimasi Total Order Lab: {{ formatRupiah(labPreview.estimasiTotalTarif) }}
            </span>
            <span class="text-[11px] text-base-content/65">
              {{ labPreview.items.length }} pemeriksaan •
              {{
                labPreview.items.reduce(
                  (acc, i) => acc + (i.parameters?.length ?? 0),
                  0,
                )
              }}
              parameter
            </span>
          </div>
        </template>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
        <label class="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
          <input
            v-model="labForm.isCito"
            type="checkbox"
            class="checkbox checkbox-xs checkbox-error"
            :disabled="!isEditable || submitting"
          />
          <span class="text-error">Tandai CITO (Prioritas)</span>
        </label>

        <button
          v-if="isEditable"
          type="submit"
          class="btn btn-primary btn-sm rounded-xl font-bold gap-1.5"
          :disabled="submitting || labForm.tindakanIds.length === 0"
        >
          <FlaskConical class="w-4 h-4" />
          <span>
            {{ submitting ? "Mengirim..." : "Order Lab & Masuk Billing" }}
          </span>
        </button>
      </div>
    </form>

    <!-- SUB-MENU 3: TRANSAKSI RADIOLOGI -->
    <form
      v-else
      class="rounded-2xl border border-base-content/10 bg-base-100 p-4 space-y-3.5"
      @submit.prevent="handleSubmitRadiologi"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h4 class="text-xs font-extrabold uppercase tracking-wider text-base-content/80">
          Order Pemeriksaan Radiologi
        </h4>
        <button
          type="button"
          class="btn btn-xs btn-primary btn-outline rounded-lg gap-1 font-bold"
          :disabled="!isEditable || submitting"
          @click="openTarifPicker('radiologi')"
        >
          <Layers class="w-3.5 h-3.5" />
          <span>Pilih dari Master Tarif</span>
        </button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div class="sm:col-span-2 space-y-1">
          <label class="text-[11px] font-bold text-base-content/70">
            Jenis Pemeriksaan Radiologi <span class="text-error">*</span>
          </label>
          <button
            type="button"
            class="w-full text-left px-3 py-2 rounded-xl border border-base-content/20 bg-base-100 hover:border-primary transition flex items-center justify-between gap-2 text-xs min-h-[36px]"
            :class="{ 'opacity-50 cursor-not-allowed': !isEditable || submitting }"
            :disabled="!isEditable || submitting"
            @click="openTarifPicker('radiologi')"
          >
            <span v-if="selectedRadItem" class="truncate font-bold text-base-content">
              <span class="font-mono text-primary">{{ selectedRadItem.kode }}</span>
              — {{ selectedRadItem.nama }}
            </span>
            <span v-else class="text-base-content/50">
              Klik untuk memilih dari popup Master Tarif Radiologi...
            </span>
            <Search class="w-3.5 h-3.5 text-base-content/50 shrink-0" />
          </button>
        </div>

        <div class="space-y-1">
          <label class="text-[11px] font-bold text-base-content/70">Qty</label>
          <input
            v-model.number="radForm.qty"
            type="number"
            min="1"
            max="20"
            required
            :disabled="!isEditable || submitting"
            class="input input-bordered input-sm w-full rounded-xl text-xs"
          />
        </div>

        <div class="space-y-1">
          <label class="text-[11px] font-bold text-base-content/70">
            Dokter Radiologi / DPJP
          </label>
          <select
            v-model="radForm.dokterPelaksanaId"
            :disabled="!isEditable || submitting"
            class="select select-bordered select-sm w-full rounded-xl text-xs"
          >
            <option :value="undefined">-- Tanpa Dokter --</option>
            <option v-for="d in dokterOptions" :key="d.id" :value="d.id">
              {{ getDokterName(d) }}
            </option>
          </select>
        </div>

        <div class="sm:col-span-2 lg:col-span-4 space-y-1">
          <label class="text-[11px] font-bold text-base-content/70">
            Indikasi Klinis / Proyeksi Radiologi
          </label>
          <input
            v-model="radForm.keterangan"
            type="text"
            placeholder="Contoh: Thorax PA/Lateral, suspek bronkopneumonia..."
            :disabled="!isEditable || submitting"
            class="input input-bordered input-sm w-full rounded-xl text-xs"
          />
        </div>
      </div>

      <div
        v-if="radPreview || loadingRadPreview || selectedRadItem?.atributKhusus"
        class="rounded-xl bg-base-200/50 p-3 text-xs flex flex-wrap items-center justify-between gap-2"
      >
        <span v-if="loadingRadPreview" class="text-base-content/60">
          Menghitung tarif radiologi...
        </span>
        <template v-else-if="radPreview?.found && radPreview.rincian">
          <span class="font-bold text-primary">
            Estimasi Biaya Radiologi:
            {{ formatRupiah(radPreview.rincian.totalTarif * Math.max(1, radForm.qty)) }}
          </span>
          <span class="text-[11px] text-base-content/65">
            Satuan {{ formatRupiah(radPreview.rincian.totalTarif) }} ({{
              radPreview.keteranganKecocokan
            }})
          </span>
        </template>
        <span v-else-if="radForm.tindakanId" class="text-error font-semibold">
          Aturan tarif aktif untuk pemeriksaan radiologi ini belum diatur.
        </span>
      </div>

      <div class="flex justify-end">
        <button
          v-if="isEditable"
          type="submit"
          class="btn btn-primary btn-sm rounded-xl font-bold gap-1.5"
          :disabled="submitting || !radForm.tindakanId"
        >
          <ScanLine class="w-4 h-4" />
          <span>
            {{ submitting ? "Menyimpan..." : "Simpan Radiologi & Masuk Billing" }}
          </span>
        </button>
      </div>
    </form>

    <!-- RINGKASAN SEMUA TRANSAKSI YANG SUDAH MASUK KE BILLING -->
    <div class="rounded-2xl border border-base-content/10 bg-base-100 p-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h4 class="text-xs font-extrabold uppercase tracking-wider text-base-content/75 flex items-center gap-1.5">
          <ReceiptText class="w-4 h-4 text-primary" />
          <span>Tagihan Masuk ke Billing ({{ activeBillingItems.length }})</span>
        </h4>

        <div class="flex flex-wrap items-center gap-2 text-xs">
          <select
            v-model="filterKategoriBilling"
            class="select select-bordered select-xs rounded-lg text-xs"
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
        </div>
      </div>

      <div v-if="billing" class="grid grid-cols-3 gap-2 text-xs">
        <div class="p-2.5 rounded-xl bg-base-200/40">
          <div class="text-[10px] font-bold text-base-content/55 uppercase">
            Total Netto
          </div>
          <div class="font-mono font-extrabold text-primary">
            {{ formatRupiah(billing.totalNetto) }}
          </div>
        </div>
        <div class="p-2.5 rounded-xl bg-base-200/40">
          <div class="text-[10px] font-bold text-base-content/55 uppercase">
            Porsi Penjamin
          </div>
          <div class="font-mono font-extrabold text-info">
            {{ formatRupiah(billing.totalDitanggungPenjamin) }}
          </div>
        </div>
        <div class="p-2.5 rounded-xl bg-base-200/40">
          <div class="text-[10px] font-bold text-base-content/55 uppercase">
            Sisa Pasien
          </div>
          <div
            class="font-mono font-extrabold"
            :class="Number(billing.sisaTagihanPasien) > 0 ? 'text-error' : 'text-success'"
          >
            {{ formatRupiah(billing.sisaTagihanPasien) }}
          </div>
        </div>
      </div>

      <div
        v-if="activeBillingItems.length === 0"
        class="py-6 text-center text-xs text-base-content/55 border border-dashed border-base-content/15 rounded-xl"
      >
        Belum ada item transaksi masuk ke billing untuk kunjungan ini.
      </div>

      <div v-else class="overflow-x-auto">
        <table class="table table-xs w-full">
          <thead>
            <tr class="bg-base-200/50 text-[10px] uppercase text-base-content/65">
              <th>Item Transaksi</th>
              <th class="text-center">Qty</th>
              <th class="text-right">Subtotal Netto</th>
              <th v-if="isEditable" class="text-right">Void</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in activeBillingItems" :key="row.id">
              <td>
                <div class="font-bold text-xs">{{ row.namaItemSnapshot }}</div>
                <div class="text-[10px] text-base-content/60">
                  <span class="badge badge-ghost badge-xs mr-1">
                    {{ row.kategoriItem }}
                  </span>
                  {{ formatDateTime(row.waktuTransaksi) }}
                </div>
              </td>
              <td class="text-center font-mono font-bold">{{ row.qty }}</td>
              <td class="text-right font-mono font-bold">
                {{ formatRupiah(row.subtotalNetto) }}
              </td>
              <td v-if="isEditable" class="text-right">
                <button
                  type="button"
                  class="btn btn-ghost btn-xs text-error"
                  title="Void Item"
                  @click="openVoidModal(row)"
                >
                  <Ban class="w-3.5 h-3.5" />
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Popup Master Tarif Berdasarkan Kelas Pasien -->
    <TarifKatalogPickerModal
      v-model:open="pickerModal.open"
      :title="pickerTitle"
      :jenis-tarif="pickerJenisTarif"
      :lock-jenis-tarif="true"
      :multiple="pickerModal.target === 'lab'"
      :selected-ids="pickerSelectedIds"
      :unit-id="visit?.unitSaatIniId ?? null"
      :unit-label="visit?.unitSaatIni?.nama ?? null"
      :penjamin-id="visit?.penjaminId ?? null"
      :penjamin-label="visit?.namaPenjaminSnapshot ?? null"
      :kelas-id="patientKelasId"
      :kelas-label="patientKelasLabel"
      @select="handleSingleTarifPicked"
      @select-multiple="handleMultipleTarifPicked"
    />

    <!-- Modal Void Item -->
    <div
      v-if="voidModal.open"
      class="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div class="bg-base-100 border border-base-content/10 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4">
        <h4 class="font-extrabold text-base">Void Item Transaksi</h4>
        <p class="text-xs text-base-content/70">
          Item <strong>{{ voidModal.itemName }}</strong> akan dibatalkan (void) dari tagihan billing.
        </p>
        <div class="space-y-1">
          <label class="text-xs font-bold">
            Alasan Pembatalan <span class="text-error">*</span>
          </label>
          <textarea
            v-model="voidModal.alasan"
            rows="3"
            placeholder="Tuliskan alasan void..."
            class="textarea textarea-bordered w-full rounded-xl text-xs"
          />
        </div>
        <div class="flex justify-end gap-2">
          <button
            type="button"
            class="btn btn-sm btn-ghost rounded-xl"
            @click="voidModal.open = false"
          >
            Tutup
          </button>
          <button
            type="button"
            class="btn btn-sm btn-error text-white rounded-xl font-bold"
            :disabled="!voidModal.alasan.trim() || submittingVoid"
            @click="handleConfirmVoid"
          >
            {{ submittingVoid ? "Memproses..." : "Konfirmasi Void" }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
