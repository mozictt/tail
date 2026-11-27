<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from "vue";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  FileText,
  FlaskConical,
  Printer,
  Save,
  Search,
  Sparkles,
  X,
  XCircle,
} from "lucide-vue-next";
import LabHasilInputControl from "@/components/transaksi/LabHasilInputControl.vue";
import type { LabLiveProgressStats } from "@/components/transaksi/PenunjangLabContextPanel.vue";
import { useCurrency } from "@/composables/useCurrency";
import { useDate } from "@/composables/useDate";
import { useToast } from "@/composables/useToast";
import { DokterService } from "@/services/dokter.service";
import { PegawaiService, type PegawaiItem } from "@/services/pegawai.service";
import { PenunjangLabService } from "@/services/penunjang-lab.service";
import { TarifService } from "@/services/tarif.service";
import { UnitService } from "@/services/unit.service";
import {
  FlagHasilLab,
  getFlagHasilLabBadgeClass,
  getFlagHasilLabLabel,
  getOptionLabel,
  getStatusPenunjangLabBadgeClass,
  JenisTarif,
  JenisUnit,
  STATUS_PENUNJANG_LAB_OPTIONS,
  StatusPenunjangLab,
  type CreatePenunjangLabPayload,
  type DokterItem,
  type PenunjangLabEligibleKunjunganItem,
  type PenunjangLabHasilDetail,
  type PenunjangLabOrderItem,
  type PenunjangLabPreviewResponse,
  type PreviewTindakanParameterItem,
  type SaveHasilPenunjangLabPayload,
  type TarifOptionItem,
  type UnitOptionItem,
} from "@/types/simrs";
import { extractApiErrorMessage } from "@/utils/api-error.util";
import {
  evaluateLabHasilFlag,
  hasLabParameterBounds,
  type LabParameterBounds,
} from "@/utils/penunjang-lab-flag.util";
import { groupPenunjangLabByHierarchy } from "@/utils/penunjang-lab-print.util";

interface ParameterInputEntry {
  hasilNilai: string;
  catatan: string;
}

const props = withDefaults(
  defineProps<{
    modeType: "create" | "order";
    kunjungan?: PenunjangLabEligibleKunjunganItem | null;
    orderId?: number | null;
    canManage?: boolean;
    submittingExternal?: boolean;
  }>(),
  {
    kunjungan: null,
    orderId: null,
    canManage: false,
    submittingExternal: false,
  },
);

const emit = defineEmits<{
  (e: "saved", item: PenunjangLabOrderItem): void;
  (e: "order-loaded", item: PenunjangLabOrderItem): void;
  (e: "live-stats", stats: LabLiveProgressStats): void;
  (e: "verify"): void;
  (e: "print"): void;
  (e: "cancel-order"): void;
}>();

const penunjangLabService = PenunjangLabService();
const unitService = UnitService();
const dokterService = DokterService();
const pegawaiService = PegawaiService();
const tarifService = TarifService();
const { formatRupiah } = useCurrency();
const { formatDateTime } = useDate();
const { showToast } = useToast();

// Master data referensi (di-load sekali saat mount)
const loadingMaster = ref(false);
const unitLabOptions = ref<UnitOptionItem[]>([]);
const dokterOptions = ref<DokterItem[]>([]);
const petugasOptions = ref<PegawaiItem[]>([]);
const labTindakanOptions = ref<TarifOptionItem[]>([]);

// State mode CREATE
const createUnitLabId = ref<number | "">("");
const createDokterLabId = ref<number | "">("");
const createPetugasLabId = ref<number | "">("");
const createIsCito = ref(false);
const createDiagnosaKlinis = ref("");
const createCatatanKlinis = ref("");
const createKesanLab = ref("");
const tindakanSearch = ref("");
const activeKelompokFilter = ref("");
const selectedTindakanIds = ref<number[]>([]);
const previewLoading = ref(false);
const previewResult = ref<PenunjangLabPreviewResponse | null>(null);
const previewHasilMap = reactive<Record<string, ParameterInputEntry>>({});
const submittingCreate = ref(false);

// State mode ORDER (Input Hasil + Lembar Hasil LIS)
const loadingOrder = ref(false);
const orderDetail = ref<PenunjangLabOrderItem | null>(null);
const orderSubTab = ref<"input" | "result">("result");
const editDokterLabId = ref<number | "">("");
const editPetugasLabId = ref<number | "">("");
const editWaktuSampel = ref("");
const editKesanLab = ref("");
const editHasilMap = reactive<Record<number, ParameterInputEntry>>({});
const submittingSaveHasil = ref(false);

// Guard race condition saat user klik antrean secara cepat
let activeOrderSeq = 0;
let activePreviewSeq = 0;
let previewDebounceTimer: ReturnType<typeof setTimeout> | null = null;

// =========================
// HELPER & COMPUTED
// =========================

const toLocalDatetimeInput = (iso?: string | null): string => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
};

const buildPreviewParamKey = (
  tindakanId: number,
  param: PreviewTindakanParameterItem,
): string => `${tindakanId}__${param.parameterId ?? `direct_${param.urutan}`}`;

const getPreviewEntry = (key: string): ParameterInputEntry => {
  if (!previewHasilMap[key]) {
    previewHasilMap[key] = { hasilNilai: "", catatan: "" };
  }
  return previewHasilMap[key];
};

const getEditEntry = (hasilId: number): ParameterInputEntry => {
  if (!editHasilMap[hasilId]) {
    editHasilMap[hasilId] = { hasilNilai: "", catatan: "" };
  }
  return editHasilMap[hasilId];
};

const toBoundsFromPreview = (
  param: PreviewTindakanParameterItem,
): LabParameterBounds => ({
  nilaiMin: param.rujukan?.nilaiMin ?? null,
  nilaiMax: param.rujukan?.nilaiMax ?? null,
  kritisMin: param.rujukan?.kritisMin ?? null,
  kritisMax: param.rujukan?.kritisMax ?? null,
  nilaiNormalText: param.rujukan?.nilaiNormalText ?? null,
});

const toBoundsFromOrderRow = (
  row: PenunjangLabHasilDetail,
): LabParameterBounds => ({
  nilaiMin: row.nilaiRujukanMinSnapshot ?? null,
  nilaiMax: row.nilaiRujukanMaxSnapshot ?? null,
  kritisMin: row.kritisMinSnapshot ?? null,
  kritisMax: row.kritisMaxSnapshot ?? null,
  nilaiNormalText: row.nilaiNormalTextSnapshot ?? null,
});

const formatOrderRujukanDisplay = (row: PenunjangLabHasilDetail): string => {
  if (row.nilaiNormalTextSnapshot?.trim()) {
    return row.nilaiNormalTextSnapshot.trim();
  }
  const hasMin =
    row.nilaiRujukanMinSnapshot !== null &&
    row.nilaiRujukanMinSnapshot !== undefined;
  const hasMax =
    row.nilaiRujukanMaxSnapshot !== null &&
    row.nilaiRujukanMaxSnapshot !== undefined;
  if (hasMin && hasMax) {
    return `${row.nilaiRujukanMinSnapshot} - ${row.nilaiRujukanMaxSnapshot}`;
  }
  if (hasMin) return `>= ${row.nilaiRujukanMinSnapshot}`;
  if (hasMax) return `<= ${row.nilaiRujukanMaxSnapshot}`;
  return "-";
};

const isCriticalFlag = (
  flag?: FlagHasilLab | string | null,
  isKritis?: boolean,
): boolean =>
  Boolean(
    isKritis ||
      flag === FlagHasilLab.CRITICAL_LOW ||
      flag === FlagHasilLab.CRITICAL_HIGH,
  );

const isNonCriticalAbnormalFlag = (flag?: FlagHasilLab | string | null): boolean =>
  Boolean(
    flag === FlagHasilLab.LOW ||
      flag === FlagHasilLab.HIGH ||
      flag === FlagHasilLab.ABNORMAL,
  );

const kelompokTarifList = computed(() => {
  const seen = new Set<string>();
  for (const item of labTindakanOptions.value) {
    const k = item.kelompokTarif?.trim();
    if (k) seen.add(k);
  }
  return Array.from(seen).sort((a, b) => a.localeCompare(b));
});

const filteredLabTindakanOptions = computed(() => {
  const q = tindakanSearch.value.trim().toLowerCase();
  const group = activeKelompokFilter.value;
  return labTindakanOptions.value.filter((item) => {
    if (group && (item.kelompokTarif?.trim() || "") !== group) return false;
    if (!q) return true;
    return (
      item.nama.toLowerCase().includes(q) ||
      item.kode.toLowerCase().includes(q) ||
      (item.kelompokTarif || "").toLowerCase().includes(q)
    );
  });
});

const selectedTindakanMap = computed(() => {
  const map = new Map<number, TarifOptionItem>();
  for (const item of labTindakanOptions.value) {
    if (selectedTindakanIds.value.includes(item.id)) {
      map.set(item.id, item);
    }
  }
  return map;
});

const canEditOrder = computed(() =>
  Boolean(
    props.canManage &&
      props.modeType === "order" &&
      orderDetail.value &&
      orderDetail.value.statusLab !== StatusPenunjangLab.TERVERIFIKASI &&
      orderDetail.value.statusLab !== StatusPenunjangLab.BATAL,
  ),
);

const canVerifyOrder = computed(() =>
  Boolean(
    props.canManage &&
      props.modeType === "order" &&
      orderDetail.value &&
      (orderDetail.value.statusLab === StatusPenunjangLab.SELESAI_INPUT ||
        orderDetail.value.statusLab === StatusPenunjangLab.DIPROSES),
  ),
);

const canCancelOrder = computed(() =>
  Boolean(
    props.canManage &&
      props.modeType === "order" &&
      orderDetail.value &&
      orderDetail.value.statusLab !== StatusPenunjangLab.TERVERIFIKASI &&
      orderDetail.value.statusLab !== StatusPenunjangLab.BATAL,
  ),
);

const orderEditPanels = computed(() => {
  const detail = orderDetail.value;
  if (!detail) return [];
  const items = detail.items ?? [];
  const hasil = detail.hasilList ?? [];
  return items.map((item) => ({
    item,
    rows: hasil.filter((row) => row.penunjangLabItemId === item.id),
  }));
});

const lisHierarchyGroups = computed(() => {
  if (!orderDetail.value) return [];
  return groupPenunjangLabByHierarchy(orderDetail.value);
});

const liveStats = computed<LabLiveProgressStats>(() => {
  if (props.modeType === "create") {
    const preview = previewResult.value;
    if (!preview) {
      return {
        totalParameters: 0,
        filledParameters: 0,
        abnormalCount: 0,
        criticalCount: 0,
        totalTarif: 0,
        totalJasaDokter: 0,
        totalJasaNakes: 0,
      };
    }
    let totalParameters = 0;
    let filledParameters = 0;
    let abnormalCount = 0;
    let criticalCount = 0;

    for (const block of preview.items) {
      for (const param of block.parameters) {
        totalParameters += 1;
        const key = buildPreviewParamKey(block.tindakan.id, param);
        const val = previewHasilMap[key]?.hasilNilai?.trim() || "";
        if (val) {
          filledParameters += 1;
          const flag = evaluateLabHasilFlag(
            val,
            param.tipeHasil,
            toBoundsFromPreview(param),
          );
          if (isCriticalFlag(flag)) criticalCount += 1;
          else if (isNonCriticalAbnormalFlag(flag)) abnormalCount += 1;
        }
      }
    }

    return {
      totalParameters,
      filledParameters,
      abnormalCount,
      criticalCount,
      totalTarif: Number(preview.totalTarif || 0),
      totalJasaDokter: Number(preview.totalJasaDokter || 0),
      totalJasaNakes: Number(preview.totalJasaNakes || 0),
    };
  }

  const detail = orderDetail.value;
  if (!detail) {
    return {
      totalParameters: 0,
      filledParameters: 0,
      abnormalCount: 0,
      criticalCount: 0,
      totalTarif: 0,
      totalJasaDokter: 0,
      totalJasaNakes: 0,
    };
  }

  const rows = detail.hasilList ?? [];
  let totalParameters = rows.length || Number(detail.jumlahParameter || 0);
  let filledParameters = 0;
  let abnormalCount = 0;
  let criticalCount = 0;

  if (rows.length > 0) {
    for (const row of rows) {
      const useEditInput = orderSubTab.value === "input" && canEditOrder.value;
      const val = useEditInput
        ? editHasilMap[row.id]?.hasilNilai?.trim() || ""
        : row.hasilNilai?.trim() || "";
      if (val) {
        filledParameters += 1;
        const flag = useEditInput
          ? evaluateLabHasilFlag(val, row.tipeHasilSnapshot, toBoundsFromOrderRow(row))
          : row.flagAbnormal;
        const kritis = useEditInput ? isCriticalFlag(flag) : isCriticalFlag(flag, row.isKritis);
        if (kritis) criticalCount += 1;
        else if (isNonCriticalAbnormalFlag(flag)) abnormalCount += 1;
      }
    }
  } else {
    filledParameters = Number(detail.jumlahTerisi || 0);
    criticalCount = Number(detail.jumlahKritis || 0);
    abnormalCount = Number(detail.jumlahAbnormal || 0);
  }

  return {
    totalParameters,
    filledParameters,
    abnormalCount,
    criticalCount,
    totalTarif: Number(detail.totalTarif || 0),
    totalJasaDokter: Number(detail.totalJasaDokter || 0),
    totalJasaNakes: Number(detail.totalJasaNakes || 0),
  };
});

watch(
  liveStats,
  (val) => {
    emit("live-stats", val);
  },
  { immediate: true, deep: true },
);

// =========================
// MASTER DATA & LOADERS
// =========================

const loadMasterReferences = async () => {
  loadingMaster.value = true;
  try {
    const [units, dokterRes, pegawaiRes, tarifOps] = await Promise.all([
      unitService.getUnitOptions({ jenisUnit: JenisUnit.LABORATORIUM }),
      dokterService.getDokter({ page: 1, limit: 100, status: "Y" }),
      pegawaiService.getPegawai({ page: 1, limit: 100 }),
      tarifService.getTarifOptions({ jenisTarif: JenisTarif.LABORATORIUM }),
    ]);

    unitLabOptions.value = units;
    dokterOptions.value = dokterRes.items;
    petugasOptions.value = pegawaiRes.array;
    labTindakanOptions.value = tarifOps;

    if (!createUnitLabId.value && units.length === 1 && units[0]) {
      createUnitLabId.value = units[0].id;
    }
  } catch (err) {
    showToast(
      extractApiErrorMessage(err, "Gagal memuat data referensi laboratorium"),
      "error",
    );
  } finally {
    loadingMaster.value = false;
  }
};

const resetCreateForm = () => {
  createDokterLabId.value = "";
  createPetugasLabId.value = "";
  createIsCito.value = false;
  createDiagnosaKlinis.value = "";
  createCatatanKlinis.value = "";
  createKesanLab.value = "";
  tindakanSearch.value = "";
  activeKelompokFilter.value = "";
  selectedTindakanIds.value = [];
  previewResult.value = null;
  for (const key of Object.keys(previewHasilMap)) {
    delete previewHasilMap[key];
  }
  if (unitLabOptions.value.length === 1 && unitLabOptions.value[0]) {
    createUnitLabId.value = unitLabOptions.value[0].id;
  } else {
    createUnitLabId.value = "";
  }
};

const runPreviewTindakan = async () => {
  const pendaftaranId = props.kunjungan?.id;
  if (!pendaftaranId || selectedTindakanIds.value.length === 0) {
    previewResult.value = null;
    return;
  }

  const seq = ++activePreviewSeq;
  previewLoading.value = true;
  try {
    const res = await penunjangLabService.previewTindakan({
      pendaftaranId,
      tindakanIds: [...selectedTindakanIds.value],
    });
    if (seq !== activePreviewSeq) return;

    previewResult.value = res;
    for (const block of res.items) {
      for (const param of block.parameters) {
        const key = buildPreviewParamKey(block.tindakan.id, param);
        if (!previewHasilMap[key]) {
          previewHasilMap[key] = { hasilNilai: "", catatan: "" };
        }
      }
    }
  } catch (err) {
    if (seq !== activePreviewSeq) return;
    showToast(
      extractApiErrorMessage(err, "Gagal memuat pratinjau tarif & parameter lab"),
      "error",
    );
  } finally {
    if (seq === activePreviewSeq) {
      previewLoading.value = false;
    }
  }
};

const schedulePreviewRefresh = () => {
  if (previewDebounceTimer) clearTimeout(previewDebounceTimer);
  if (selectedTindakanIds.value.length === 0) {
    activePreviewSeq += 1;
    previewResult.value = null;
    previewLoading.value = false;
    return;
  }
  previewDebounceTimer = setTimeout(() => {
    runPreviewTindakan();
  }, 250);
};

const toggleTindakan = (tindakanId: number) => {
  const idx = selectedTindakanIds.value.indexOf(tindakanId);
  if (idx >= 0) {
    selectedTindakanIds.value.splice(idx, 1);
  } else {
    selectedTindakanIds.value.push(tindakanId);
  }
  schedulePreviewRefresh();
};

const clearSelectedTindakan = () => {
  selectedTindakanIds.value = [];
  schedulePreviewRefresh();
};

const populateEditFromOrder = (detail: PenunjangLabOrderItem) => {
  editDokterLabId.value = detail.dokterLabId ?? "";
  editPetugasLabId.value = detail.petugasLabId ?? "";
  editWaktuSampel.value = toLocalDatetimeInput(detail.waktuSampelDiambil);
  editKesanLab.value = detail.kesanLab || "";
  for (const key of Object.keys(editHasilMap)) {
    delete editHasilMap[Number(key)];
  }
  for (const row of detail.hasilList ?? []) {
    editHasilMap[row.id] = {
      hasilNilai: row.hasilNilai ?? "",
      catatan: row.catatan ?? "",
    };
  }
};

const loadOrderDetail = async (id: number) => {
  const seq = ++activeOrderSeq;
  loadingOrder.value = true;
  try {
    const detail = await penunjangLabService.getOrderById(id);
    if (seq !== activeOrderSeq) return;

    orderDetail.value = detail;
    populateEditFromOrder(detail);

    if (props.canManage && detail.statusLab === StatusPenunjangLab.DIPROSES) {
      orderSubTab.value = "input";
    } else {
      orderSubTab.value = "result";
    }

    emit("order-loaded", detail);
  } catch (err) {
    if (seq !== activeOrderSeq) return;
    showToast(
      extractApiErrorMessage(err, "Gagal memuat detail order laboratorium"),
      "error",
    );
  } finally {
    if (seq === activeOrderSeq) {
      loadingOrder.value = false;
    }
  }
};

watch(
  () => [props.modeType, props.kunjungan?.id, props.orderId] as const,
  ([mode, kunjunganId, orderId], prev) => {
    const [prevMode, prevKunjunganId, prevOrderId] = prev || [];
    if (mode === "create") {
      if (mode !== prevMode || kunjunganId !== prevKunjunganId) {
        orderDetail.value = null;
        resetCreateForm();
      }
      return;
    }

    if (mode === "order" && orderId) {
      if (mode !== prevMode || orderId !== prevOrderId) {
        loadOrderDetail(orderId);
      }
    }
  },
  { immediate: true },
);

// =========================
// SUBMIT ACTIONS
// =========================

const handleSubmitCreate = async (tandaiSelesaiInput: boolean) => {
  if (!props.canManage) return;
  if (!props.kunjungan?.id) {
    showToast("Pilih kunjungan pasien terlebih dahulu", "warning");
    return;
  }
  if (selectedTindakanIds.value.length === 0) {
    showToast("Pilih minimal 1 tindakan/panel pemeriksaan lab", "warning");
    return;
  }

  const hasilInputs: NonNullable<CreatePenunjangLabPayload["hasilInputs"]> = [];
  let missingWajibCount = 0;

  if (previewResult.value) {
    for (const block of previewResult.value.items) {
      for (const param of block.parameters) {
        const key = buildPreviewParamKey(block.tindakan.id, param);
        const entry = previewHasilMap[key];
        const trimmedVal = entry?.hasilNilai?.trim() || "";
        const trimmedCatatan = entry?.catatan?.trim() || "";

        if (tandaiSelesaiInput && param.isWajib && !trimmedVal) {
          missingWajibCount += 1;
        }

        if (trimmedVal || trimmedCatatan) {
          hasilInputs.push({
            tindakanId: block.tindakan.id,
            parameterId: param.parameterId,
            hasilNilai: trimmedVal || null,
            catatan: trimmedCatatan || null,
          });
        }
      }
    }
  }

  if (tandaiSelesaiInput && missingWajibCount > 0) {
    showToast(
      `Masih terdapat ${missingWajibCount} parameter wajib yang belum diisi. Lengkapi atau simpan sebagai "Diproses".`,
      "warning",
    );
    return;
  }

  submittingCreate.value = true;
  try {
    const payload: CreatePenunjangLabPayload = {
      pendaftaranId: props.kunjungan.id,
      unitLabId: createUnitLabId.value ? Number(createUnitLabId.value) : null,
      dokterLabId: createDokterLabId.value
        ? Number(createDokterLabId.value)
        : null,
      petugasLabId: createPetugasLabId.value
        ? Number(createPetugasLabId.value)
        : null,
      isCito: createIsCito.value,
      diagnosaKlinis: createDiagnosaKlinis.value.trim() || undefined,
      catatanKlinis: createCatatanKlinis.value.trim() || undefined,
      kesanLab: createKesanLab.value.trim() || undefined,
      tindakanIds: [...selectedTindakanIds.value],
      hasilInputs: hasilInputs.length > 0 ? hasilInputs : undefined,
      tandaiSelesaiInput,
      idempotencyKey: `lab-${props.kunjungan.id}-${Date.now()}`,
    };

    const created = await penunjangLabService.createOrder(payload);
    showToast(
      tandaiSelesaiInput
        ? `Order ${created.noLab} dibuat & hasil ditandai selesai input`
        : `Order ${created.noLab} berhasil dibuat (Status Diproses)`,
      "success",
    );
    emit("saved", created);
  } catch (err) {
    showToast(
      extractApiErrorMessage(err, "Gagal membuat order laboratorium"),
      "error",
    );
  } finally {
    submittingCreate.value = false;
  }
};

const handleSaveHasil = async (tandaiSelesaiInput: boolean) => {
  if (!canEditOrder.value || !orderDetail.value) return;

  const rows = orderDetail.value.hasilList ?? [];
  let missingWajibCount = 0;

  const hasilPayload: SaveHasilPenunjangLabPayload["hasilList"] = rows.map(
    (row) => {
      const entry = editHasilMap[row.id];
      const trimmedVal = entry?.hasilNilai?.trim() || "";
      const trimmedCatatan = entry?.catatan?.trim() || "";
      if (tandaiSelesaiInput && row.isWajib && !trimmedVal) {
        missingWajibCount += 1;
      }
      return {
        id: row.id,
        hasilNilai: trimmedVal || null,
        catatan: trimmedCatatan || null,
      };
    },
  );

  if (tandaiSelesaiInput && missingWajibCount > 0) {
    showToast(
      `Masih terdapat ${missingWajibCount} parameter wajib yang belum diisi.`,
      "warning",
    );
    return;
  }

  submittingSaveHasil.value = true;
  try {
    const payload: SaveHasilPenunjangLabPayload = {
      dokterLabId: editDokterLabId.value ? Number(editDokterLabId.value) : null,
      petugasLabId: editPetugasLabId.value
        ? Number(editPetugasLabId.value)
        : null,
      waktuSampelDiambil: editWaktuSampel.value
        ? new Date(editWaktuSampel.value).toISOString()
        : null,
      kesanLab: editKesanLab.value.trim() || null,
      tandaiSelesaiInput,
      hasilList: hasilPayload,
    };

    const updated = await penunjangLabService.saveHasil(
      orderDetail.value.id,
      payload,
    );
    orderDetail.value = updated;
    populateEditFromOrder(updated);
    if (tandaiSelesaiInput) {
      orderSubTab.value = "result";
    }
    showToast(
      tandaiSelesaiInput
        ? "Hasil laboratorium disimpan & siap diverifikasi"
        : "Draft hasil laboratorium berhasil disimpan",
      "success",
    );
    emit("saved", updated);
  } catch (err) {
    showToast(
      extractApiErrorMessage(err, "Gagal menyimpan hasil laboratorium"),
      "error",
    );
  } finally {
    submittingSaveHasil.value = false;
  }
};

defineExpose({
  reloadOrder: () => {
    if (props.modeType === "order" && props.orderId) {
      return loadOrderDetail(props.orderId);
    }
    return Promise.resolve();
  },
});

onMounted(() => {
  loadMasterReferences();
});

onUnmounted(() => {
  if (previewDebounceTimer) clearTimeout(previewDebounceTimer);
});
</script>

<template>
  <div class="space-y-4">
    <!-- ==================== MODE CREATE ==================== -->
    <template v-if="modeType === 'create'">
      <!-- Header Workspace Create -->
      <div class="rounded-2xl border border-base-content/10 bg-base-100 p-4 sm:p-5 shadow-xs space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-base-content/10">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <FlaskConical class="w-5 h-5" />
            </div>
            <div class="min-w-0">
              <h2 class="text-sm sm:text-base font-extrabold text-base-content truncate">
                Order &amp; Input Pemeriksaan Lab Baru
              </h2>
              <p class="text-xs text-base-content/60 truncate">
                {{ kunjungan?.pasien?.penduduk?.namaLengkap || "-" }} •
                <span class="font-mono">{{ kunjungan?.noRegistrasi || "-" }}</span> •
                RM {{ kunjungan?.pasien?.noRm || "-" }}
              </p>
            </div>
          </div>

          <span
            v-if="!canManage"
            class="badge badge-sm badge-warning badge-outline font-bold shrink-0"
          >
            Mode Baca Saja
          </span>
        </div>

        <!-- Step 1: Metadata Permintaan Lab -->
        <div class="space-y-3">
          <div class="text-xs font-extrabold uppercase tracking-wider text-base-content/60">
            1. Informasi Pelaksana &amp; Klinis
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label class="text-[11px] font-bold text-base-content/70 block mb-1">
                Unit Laboratorium
              </label>
              <select
                v-model="createUnitLabId"
                :disabled="!canManage"
                class="select select-bordered select-sm w-full rounded-xl text-xs bg-base-100"
              >
                <option value="">-- Otomatis / Default Lab --</option>
                <option v-for="u in unitLabOptions" :key="u.id" :value="u.id">
                  {{ u.kode }} — {{ u.nama }}
                </option>
              </select>
            </div>

            <div>
              <label class="text-[11px] font-bold text-base-content/70 block mb-1">
                Dokter PJ Laboratorium
              </label>
              <select
                v-model="createDokterLabId"
                :disabled="!canManage"
                class="select select-bordered select-sm w-full rounded-xl text-xs bg-base-100"
              >
                <option value="">-- Pilih Dokter Lab --</option>
                <option v-for="d in dokterOptions" :key="d.id" :value="d.id">
                  {{ d.namaTampilan || d.penduduk?.namaLengkap || d.kodeDokter }}
                </option>
              </select>
            </div>

            <div>
              <label class="text-[11px] font-bold text-base-content/70 block mb-1">
                Analis / Petugas Lab
              </label>
              <select
                v-model="createPetugasLabId"
                :disabled="!canManage"
                class="select select-bordered select-sm w-full rounded-xl text-xs bg-base-100"
              >
                <option value="">-- Pilih Analis Lab --</option>
                <option v-for="p in petugasOptions" :key="p.id" :value="p.id">
                  {{ p.name }}{{ p.position ? ` — ${p.position}` : "" }}
                </option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div class="md:col-span-5">
              <label class="text-[11px] font-bold text-base-content/70 block mb-1">
                Diagnosa Klinis / Indikasi
              </label>
              <input
                v-model="createDiagnosaKlinis"
                :disabled="!canManage"
                type="text"
                placeholder="Cth: Suspek DBD / Demam hari ke-3..."
                class="input input-bordered input-sm w-full rounded-xl text-xs"
              />
            </div>

            <div class="md:col-span-5">
              <label class="text-[11px] font-bold text-base-content/70 block mb-1">
                Catatan Klinis Sampel
              </label>
              <input
                v-model="createCatatanKlinis"
                :disabled="!canManage"
                type="text"
                placeholder="Cth: Puasa 10 jam / sampel EDTA..."
                class="input input-bordered input-sm w-full rounded-xl text-xs"
              />
            </div>

            <div class="md:col-span-2">
              <label
                class="h-8 px-3 rounded-xl border flex items-center justify-between gap-2 cursor-pointer transition text-xs font-bold"
                :class="
                  createIsCito
                    ? 'border-error bg-error/10 text-error'
                    : 'border-base-content/15 bg-base-200/40 text-base-content/75'
                "
              >
                <span>CITO</span>
                <input
                  v-model="createIsCito"
                  :disabled="!canManage"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-error"
                />
              </label>
            </div>
          </div>
        </div>
      </div>

      <!-- Step 2: Pemilihan Tindakan / Panel Lab -->
      <div class="rounded-2xl border border-base-content/10 bg-base-100 p-4 sm:p-5 shadow-xs space-y-3">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div class="text-xs font-extrabold uppercase tracking-wider text-base-content/60">
              2. Pilih Pemeriksaan / Panel Laboratorium
            </div>
            <p class="text-[11px] text-base-content/55 mt-0.5">
              Tarif kelas pasien ({{ kunjungan?.kelasSaatIni?.nama || "Non-Kelas" }}) &amp; parameter akan dimuat otomatis.
            </p>
          </div>
          <div class="flex items-center gap-2">
            <span class="badge badge-sm badge-primary font-bold">
              {{ selectedTindakanIds.length }} dipilih
            </span>
            <button
              v-if="selectedTindakanIds.length > 0 && canManage"
              type="button"
              class="btn btn-xs btn-ghost text-error rounded-lg"
              @click="clearSelectedTindakan"
            >
              Bersihkan
            </button>
          </div>
        </div>

        <!-- Filter & Pencarian Tindakan -->
        <div class="flex flex-col sm:flex-row gap-2">
          <div class="relative flex-1">
            <Search
              class="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/40"
            />
            <input
              v-model="tindakanSearch"
              type="text"
              placeholder="Cari pemeriksaan (Cth: Darah Lengkap, HbA1c, Kolesterol)..."
              class="input input-bordered input-sm w-full pl-8 pr-7 rounded-xl text-xs"
            />
            <button
              v-if="tindakanSearch"
              type="button"
              class="absolute right-2.5 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-error"
              @click="tindakanSearch = ''"
            >
              <X class="w-3.5 h-3.5" />
            </button>
          </div>

          <select
            v-if="kelompokTarifList.length > 0"
            v-model="activeKelompokFilter"
            class="select select-bordered select-sm sm:w-52 rounded-xl text-xs bg-base-100"
          >
            <option value="">Semua Kelompok Tarif</option>
            <option v-for="kel in kelompokTarifList" :key="kel" :value="kel">
              {{ kel }}
            </option>
          </select>
        </div>

        <!-- Chip Pemeriksaan Terpilih -->
        <div
          v-if="selectedTindakanIds.length > 0"
          class="flex flex-wrap gap-1.5 pt-1"
        >
          <span
            v-for="tid in selectedTindakanIds"
            :key="tid"
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-primary/10 text-primary border border-primary/25 text-xs font-bold"
          >
            <span>{{ selectedTindakanMap.get(tid)?.nama || `#${tid}` }}</span>
            <button
              v-if="canManage"
              type="button"
              class="hover:text-error"
              @click="toggleTindakan(tid)"
            >
              <X class="w-3 h-3" />
            </button>
          </span>
        </div>

        <!-- Grid Pilihan Tindakan -->
        <div
          v-if="loadingMaster"
          class="py-8 flex items-center justify-center gap-2 text-xs text-base-content/55"
        >
          <span class="loading loading-spinner loading-sm text-primary" />
          <span>Memuat daftar pemeriksaan laboratorium...</span>
        </div>

        <div
          v-else-if="filteredLabTindakanOptions.length === 0"
          class="py-6 text-center rounded-xl border border-dashed border-base-content/15 text-xs text-base-content/55"
        >
          Tidak ada pemeriksaan laboratorium yang cocok.
        </div>

        <div
          v-else
          class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1"
        >
          <button
            v-for="tind in filteredLabTindakanOptions"
            :key="tind.id"
            type="button"
            :disabled="!canManage"
            class="p-2.5 rounded-xl border text-left transition flex items-start justify-between gap-2"
            :class="
              selectedTindakanIds.includes(tind.id)
                ? 'border-primary bg-primary/10 shadow-xs'
                : 'border-base-content/10 bg-base-100 hover:border-primary/40 hover:bg-base-200/35'
            "
            @click="toggleTindakan(tind.id)"
          >
            <div class="min-w-0">
              <div class="text-xs font-bold text-base-content truncate">
                {{ tind.nama }}
              </div>
              <div class="text-[10px] text-base-content/55 font-mono truncate mt-0.5">
                {{ tind.kode }}
                <span v-if="tind.kelompokTarif">• {{ tind.kelompokTarif }}</span>
              </div>
            </div>
            <div
              class="w-5 h-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5"
              :class="
                selectedTindakanIds.includes(tind.id)
                  ? 'bg-primary border-primary text-primary-content'
                  : 'border-base-content/20'
              "
            >
              <Check v-if="selectedTindakanIds.includes(tind.id)" class="w-3.5 h-3.5" />
            </div>
          </button>
        </div>
      </div>

      <!-- Step 3: Input Hasil Parameter Inline (Preview) -->
      <div
        v-if="selectedTindakanIds.length > 0"
        class="rounded-2xl border border-base-content/10 bg-base-100 p-4 sm:p-5 shadow-xs space-y-4"
      >
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div class="text-xs font-extrabold uppercase tracking-wider text-base-content/60 flex items-center gap-1.5">
              <Sparkles class="w-3.5 h-3.5 text-primary" />
              <span>3. Input Nilai Parameter (Opsional Langsung Isi)</span>
            </div>
            <p class="text-[11px] text-base-content/55 mt-0.5">
              Kosongkan bila sampel belum selesai diperiksa dan simpan dengan status Diproses.
            </p>
          </div>
          <span
            v-if="previewLoading"
            class="text-xs font-semibold text-primary flex items-center gap-1.5"
          >
            <span class="loading loading-spinner loading-xs" />
            Menghitung tarif &amp; rujukan...
          </span>
        </div>

        <template v-if="previewResult">
          <div
            v-for="block in previewResult.items"
            :key="block.tindakan.id"
            class="rounded-xl border border-base-content/10 bg-base-200/20 overflow-hidden"
          >
            <div class="px-3.5 py-2.5 bg-base-200/45 border-b border-base-content/10 flex flex-wrap items-center justify-between gap-2">
              <div class="min-w-0">
                <div class="font-extrabold text-xs sm:text-sm text-base-content flex items-center gap-2 flex-wrap">
                  <span>{{ block.tindakan.nama }}</span>
                  <span class="font-mono text-[10px] px-1.5 py-0.5 rounded bg-base-100 border border-base-content/10 text-base-content/70">
                    {{ block.tindakan.kode }}
                  </span>
                  <span
                    v-if="!block.tarifResolved"
                    class="badge badge-xs badge-warning font-bold"
                  >
                    Tarif belum termapping (Rp 0)
                  </span>
                </div>
                <div class="text-[10px] text-base-content/60 mt-0.5">
                  {{ block.keteranganTarif }} • {{ block.parameters.length }} parameter
                </div>
              </div>
              <div class="text-right shrink-0">
                <div class="text-[10px] text-base-content/55 uppercase font-bold">
                  Tarif Tindakan
                </div>
                <div class="font-mono font-black text-xs sm:text-sm text-primary text-right">
                  {{ formatRupiah(block.rincianTarif.totalTarif) }}
                </div>
              </div>
            </div>

            <div
              v-if="block.parameters.length === 0"
              class="p-3.5 text-xs text-base-content/60"
            >
              Tindakan ini belum memiliki parameter mapping khusus (tercatat sebagai item order langsung).
            </div>

            <div v-else class="divide-y divide-base-content/10">
              <div
                v-for="param in block.parameters"
                :key="buildPreviewParamKey(block.tindakan.id, param)"
                class="p-3 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start hover:bg-base-100/70 transition"
              >
                <!-- Identitas Parameter -->
                <div class="md:col-span-4 space-y-0.5 min-w-0">
                  <div class="text-xs font-bold text-base-content flex items-center gap-1.5 flex-wrap">
                    <span>{{ param.nama }}</span>
                    <span
                      v-if="param.isWajib"
                      class="text-[10px] font-extrabold text-error"
                      title="Wajib diisi sebelum Selesai Input"
                    >
                      *Wajib
                    </span>
                  </div>
                  <div class="text-[11px] text-base-content/60 font-mono">
                    Rujukan: {{ param.rujukan?.displayText || "-" }}
                    <span v-if="param.satuan"> ({{ param.satuan }})</span>
                  </div>
                </div>

                <!-- Input Nilai -->
                <div class="md:col-span-4">
                  <LabHasilInputControl
                    v-model="getPreviewEntry(buildPreviewParamKey(block.tindakan.id, param)).hasilNilai"
                    :tipe-hasil="param.tipeHasil"
                    :opsi-pilihan="param.opsiPilihan"
                    :has-numeric-bounds="hasLabParameterBounds(toBoundsFromPreview(param))"
                    :nilai-normal-text="param.rujukan?.nilaiNormalText"
                  />
                </div>

                <!-- Flag Otomatis -->
                <div class="md:col-span-2 flex items-center md:pt-1">
                  <span
                    v-if="
                      evaluateLabHasilFlag(
                        getPreviewEntry(buildPreviewParamKey(block.tindakan.id, param)).hasilNilai,
                        param.tipeHasil,
                        toBoundsFromPreview(param),
                      )
                    "
                    class="px-2 py-0.5 rounded-md border text-[10px] font-bold"
                    :class="
                      getFlagHasilLabBadgeClass(
                        evaluateLabHasilFlag(
                          getPreviewEntry(buildPreviewParamKey(block.tindakan.id, param)).hasilNilai,
                          param.tipeHasil,
                          toBoundsFromPreview(param),
                        ),
                      )
                    "
                  >
                    {{
                      getFlagHasilLabLabel(
                        evaluateLabHasilFlag(
                          getPreviewEntry(buildPreviewParamKey(block.tindakan.id, param)).hasilNilai,
                          param.tipeHasil,
                          toBoundsFromPreview(param),
                        ),
                      )
                    }}
                  </span>
                  <span v-else class="text-[11px] text-base-content/40">-</span>
                </div>

                <!-- Catatan Parameter -->
                <div class="md:col-span-2">
                  <input
                    v-model="getPreviewEntry(buildPreviewParamKey(block.tindakan.id, param)).catatan"
                    :disabled="!canManage"
                    type="text"
                    placeholder="Catatan..."
                    class="input input-bordered input-xs h-8 w-full rounded-lg text-[11px]"
                  />
                </div>
              </div>
            </div>
          </div>

          <!-- Kesan Lab + Action Buttons -->
          <div class="space-y-3 pt-2">
            <div>
              <label class="text-[11px] font-bold text-base-content/70 block mb-1">
                Kesan / Ekspertise Laboratorium (Opsional)
              </label>
              <textarea
                v-model="createKesanLab"
                :disabled="!canManage"
                rows="2"
                placeholder="Ringkasan interpretasi hasil laboratorium..."
                class="textarea textarea-bordered w-full rounded-xl text-xs"
              />
            </div>

            <div
              v-if="canManage"
              class="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-2 border-t border-base-content/10"
            >
              <button
                type="button"
                class="btn btn-sm btn-outline btn-primary rounded-xl font-bold gap-1.5"
                :disabled="submittingCreate || selectedTindakanIds.length === 0"
                @click="handleSubmitCreate(false)"
              >
                <span v-if="submittingCreate" class="loading loading-spinner loading-xs" />
                <Save v-else class="w-4 h-4" />
                <span>Simpan sebagai Diproses</span>
              </button>

              <button
                type="button"
                class="btn btn-sm btn-primary rounded-xl font-bold gap-1.5"
                :disabled="submittingCreate || selectedTindakanIds.length === 0"
                @click="handleSubmitCreate(true)"
              >
                <span v-if="submittingCreate" class="loading loading-spinner loading-xs" />
                <ClipboardCheck v-else class="w-4 h-4" />
                <span>Simpan &amp; Selesaikan Input</span>
              </button>
            </div>
          </div>
        </template>
      </div>
    </template>

    <!-- ==================== MODE ORDER EXISTING ==================== -->
    <template v-else>
      <div
        v-if="loadingOrder && !orderDetail"
        class="rounded-2xl border border-base-content/10 bg-base-100 p-12 flex flex-col items-center justify-center gap-3 text-xs text-base-content/60"
      >
        <span class="loading loading-spinner loading-md text-primary" />
        <span>Memuat detail order &amp; lembar hasil laboratorium...</span>
      </div>

      <template v-else-if="orderDetail">
        <!-- Header Order & Sub-Tab Switcher -->
        <div class="rounded-2xl border border-base-content/10 bg-base-100 p-4 sm:p-5 shadow-xs space-y-3">
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div class="min-w-0 space-y-1">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="font-mono text-base sm:text-lg font-black text-primary">
                  {{ orderDetail.noLab }}
                </span>
                <span
                  v-if="orderDetail.isCito"
                  class="badge badge-xs badge-error font-bold"
                >
                  CITO
                </span>
                <span
                  class="px-2 py-0.5 rounded-md border text-[11px] font-bold"
                  :class="getStatusPenunjangLabBadgeClass(orderDetail.statusLab)"
                >
                  {{ getOptionLabel(STATUS_PENUNJANG_LAB_OPTIONS, orderDetail.statusLab) }}
                </span>
              </div>
              <div class="text-xs text-base-content/60 flex flex-wrap gap-x-3 gap-y-0.5">
                <span>Order: {{ formatDateTime(orderDetail.waktuOrder) }}</span>
                <span v-if="orderDetail.dokterPengirimNama">
                  • Pengirim: {{ orderDetail.dokterPengirimNama }}
                </span>
                <span v-if="orderDetail.unitLab?.nama">
                  • {{ orderDetail.unitLab.nama }}
                </span>
              </div>
            </div>

            <!-- Sub-tab Input Hasil / Lembar LIS -->
            <div class="join bg-base-200/70 p-1 rounded-xl border border-base-content/10 self-start lg:self-auto">
              <button
                v-if="canEditOrder"
                type="button"
                class="btn btn-xs join-item rounded-lg gap-1.5 border-0"
                :class="
                  orderSubTab === 'input'
                    ? 'btn-primary shadow-xs font-bold'
                    : 'btn-ghost text-base-content/70'
                "
                @click="orderSubTab = 'input'"
              >
                <Edit3 class="w-3.5 h-3.5" />
                <span>Input / Edit Hasil</span>
              </button>
              <button
                type="button"
                class="btn btn-xs join-item rounded-lg gap-1.5 border-0"
                :class="
                  orderSubTab === 'result'
                    ? 'btn-primary shadow-xs font-bold'
                    : 'btn-ghost text-base-content/70'
                "
                @click="orderSubTab = 'result'"
              >
                <FileText class="w-3.5 h-3.5" />
                <span>Lembar Hasil LIS</span>
              </button>
            </div>
          </div>

          <!-- Info Klinis Singkat -->
          <div
            v-if="orderDetail.diagnosaKlinis || orderDetail.catatanKlinis || orderDetail.alasanBatal"
            class="pt-2 border-t border-base-content/10 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs"
          >
            <div v-if="orderDetail.diagnosaKlinis" class="rounded-xl bg-base-200/35 px-3 py-2">
              <span class="text-[10px] font-bold uppercase text-base-content/55 block">
                Diagnosa Klinis
              </span>
              <span class="font-semibold">{{ orderDetail.diagnosaKlinis }}</span>
            </div>
            <div v-if="orderDetail.catatanKlinis" class="rounded-xl bg-base-200/35 px-3 py-2">
              <span class="text-[10px] font-bold uppercase text-base-content/55 block">
                Catatan Klinis
              </span>
              <span class="font-semibold">{{ orderDetail.catatanKlinis }}</span>
            </div>
            <div
              v-if="orderDetail.alasanBatal"
              class="md:col-span-2 rounded-xl bg-error/10 border border-error/25 px-3 py-2 text-error"
            >
              <span class="text-[10px] font-bold uppercase block">Alasan Pembatalan</span>
              <span class="font-semibold">{{ orderDetail.alasanBatal }}</span>
            </div>
          </div>
        </div>

        <!-- SUB-TAB 1: INPUT / EDIT HASIL -->
        <div v-if="orderSubTab === 'input' && canEditOrder" class="space-y-4">
          <div class="rounded-2xl border border-base-content/10 bg-base-100 p-4 sm:p-5 shadow-xs space-y-4">
            <!-- Metadata Pelaksana -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label class="text-[11px] font-bold text-base-content/70 block mb-1">
                  Dokter PJ Laboratorium
                </label>
                <select
                  v-model="editDokterLabId"
                  class="select select-bordered select-sm w-full rounded-xl text-xs bg-base-100"
                >
                  <option value="">-- Pilih Dokter Lab --</option>
                  <option v-for="d in dokterOptions" :key="d.id" :value="d.id">
                    {{ d.namaTampilan || d.penduduk?.namaLengkap || d.kodeDokter }}
                  </option>
                </select>
              </div>

              <div>
                <label class="text-[11px] font-bold text-base-content/70 block mb-1">
                  Analis / Petugas Lab
                </label>
                <select
                  v-model="editPetugasLabId"
                  class="select select-bordered select-sm w-full rounded-xl text-xs bg-base-100"
                >
                  <option value="">-- Pilih Analis Lab --</option>
                  <option v-for="p in petugasOptions" :key="p.id" :value="p.id">
                    {{ p.name }}{{ p.position ? ` — ${p.position}` : "" }}
                  </option>
                </select>
              </div>

              <div>
                <label class="text-[11px] font-bold text-base-content/70 block mb-1">
                  Waktu Pengambilan Sampel
                </label>
                <input
                  v-model="editWaktuSampel"
                  type="datetime-local"
                  class="input input-bordered input-sm w-full rounded-xl text-xs"
                />
              </div>
            </div>

            <!-- Panel & Parameter Input -->
            <div
              v-for="panel in orderEditPanels"
              :key="panel.item.id"
              class="rounded-xl border border-base-content/10 bg-base-200/20 overflow-hidden"
            >
              <div class="px-3.5 py-2.5 bg-base-200/45 border-b border-base-content/10 flex flex-wrap items-center justify-between gap-2">
                <div class="min-w-0">
                  <div class="font-extrabold text-xs sm:text-sm text-base-content flex items-center gap-2 flex-wrap">
                    <span>{{ panel.item.namaTindakanSnapshot }}</span>
                    <span class="font-mono text-[10px] px-1.5 py-0.5 rounded bg-base-100 border border-base-content/10">
                      {{ panel.item.kodeTindakanSnapshot }}
                    </span>
                  </div>
                  <div class="text-[10px] text-base-content/60">
                    {{ panel.rows.length }} parameter
                  </div>
                </div>
                <div class="font-mono font-black text-xs sm:text-sm text-primary text-right">
                  {{ formatRupiah(panel.item.subtotalTarif) }}
                </div>
              </div>

              <div v-if="panel.rows.length === 0" class="p-3.5 text-xs text-base-content/60">
                Tidak ada parameter terdaftar pada tindakan ini.
              </div>

              <div v-else class="divide-y divide-base-content/10">
                <div
                  v-for="row in panel.rows"
                  :key="row.id"
                  class="p-3 grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start hover:bg-base-100/70 transition"
                >
                  <div class="md:col-span-4 space-y-0.5 min-w-0">
                    <div class="text-xs font-bold text-base-content flex items-center gap-1.5 flex-wrap">
                      <span>{{ row.namaParameterSnapshot }}</span>
                      <span
                        v-if="row.isWajib"
                        class="text-[10px] font-extrabold text-error"
                      >
                        *Wajib
                      </span>
                    </div>
                    <div class="text-[11px] text-base-content/60 font-mono">
                      Rujukan: {{ formatOrderRujukanDisplay(row) }}
                      <span v-if="row.satuanSnapshot"> ({{ row.satuanSnapshot }})</span>
                    </div>
                  </div>

                  <div class="md:col-span-4">
                    <LabHasilInputControl
                      v-model="getEditEntry(row.id).hasilNilai"
                      :tipe-hasil="row.tipeHasilSnapshot"
                      :opsi-pilihan="row.opsiPilihanSnapshot"
                      :has-numeric-bounds="hasLabParameterBounds(toBoundsFromOrderRow(row))"
                      :nilai-normal-text="row.nilaiNormalTextSnapshot"
                    />
                  </div>

                  <div class="md:col-span-2 flex items-center md:pt-1">
                    <span
                      v-if="
                        evaluateLabHasilFlag(
                          getEditEntry(row.id).hasilNilai,
                          row.tipeHasilSnapshot,
                          toBoundsFromOrderRow(row),
                        )
                      "
                      class="px-2 py-0.5 rounded-md border text-[10px] font-bold"
                      :class="
                        getFlagHasilLabBadgeClass(
                          evaluateLabHasilFlag(
                            getEditEntry(row.id).hasilNilai,
                            row.tipeHasilSnapshot,
                            toBoundsFromOrderRow(row),
                          ),
                        )
                      "
                    >
                      {{
                        getFlagHasilLabLabel(
                          evaluateLabHasilFlag(
                            getEditEntry(row.id).hasilNilai,
                            row.tipeHasilSnapshot,
                            toBoundsFromOrderRow(row),
                          ),
                        )
                      }}
                    </span>
                    <span v-else class="text-[11px] text-base-content/40">-</span>
                  </div>

                  <div class="md:col-span-2">
                    <input
                      v-model="getEditEntry(row.id).catatan"
                      type="text"
                      placeholder="Catatan..."
                      class="input input-bordered input-xs h-8 w-full rounded-lg text-[11px]"
                    />
                  </div>
                </div>
              </div>
            </div>

            <!-- Kesan Lab + Action Buttons -->
            <div>
              <label class="text-[11px] font-bold text-base-content/70 block mb-1">
                Kesan / Ekspertise Laboratorium
              </label>
              <textarea
                v-model="editKesanLab"
                rows="2"
                placeholder="Ringkasan interpretasi dokter/analis laboratorium..."
                class="textarea textarea-bordered w-full rounded-xl text-xs"
              />
            </div>

            <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-2 border-t border-base-content/10">
              <button
                type="button"
                class="btn btn-sm btn-outline btn-primary rounded-xl font-bold gap-1.5"
                :disabled="submittingSaveHasil"
                @click="handleSaveHasil(false)"
              >
                <span v-if="submittingSaveHasil" class="loading loading-spinner loading-xs" />
                <Save v-else class="w-4 h-4" />
                <span>Simpan Draft Hasil</span>
              </button>

              <button
                type="button"
                class="btn btn-sm btn-primary rounded-xl font-bold gap-1.5"
                :disabled="submittingSaveHasil"
                @click="handleSaveHasil(true)"
              >
                <span v-if="submittingSaveHasil" class="loading loading-spinner loading-xs" />
                <ClipboardCheck v-else class="w-4 h-4" />
                <span>Simpan &amp; Selesai Input</span>
              </button>
            </div>
          </div>
        </div>

        <!-- SUB-TAB 2: LEMBAR HASIL STANDAR LIS -->
        <div v-else class="space-y-4">
          <!-- Banner Peringatan Nilai Kritis -->
          <div
            v-if="liveStats.criticalCount > 0"
            class="alert alert-error rounded-2xl py-3 px-4 text-xs font-bold shadow-xs"
          >
            <AlertTriangle class="w-4 h-4 shrink-0" />
            <span>
              Terdapat {{ liveStats.criticalCount }} parameter dengan NILAI KRITIS! Harap segera komunikasikan ke dokter pengirim/ruangan.
            </span>
          </div>

          <div class="rounded-2xl border border-base-content/10 bg-base-100 p-4 sm:p-5 shadow-xs space-y-4">
            <!-- Metadata Pelaksana -->
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-base-200/35 p-3 rounded-xl border border-base-content/10">
              <div>
                <span class="text-[10px] text-base-content/55 block uppercase font-bold">
                  Dokter PJ Lab
                </span>
                <span class="font-bold">{{ orderDetail.dokterLabNama || "-" }}</span>
              </div>
              <div>
                <span class="text-[10px] text-base-content/55 block uppercase font-bold">
                  Analis Lab
                </span>
                <span class="font-bold">{{ orderDetail.petugasLab?.name || "-" }}</span>
              </div>
              <div>
                <span class="text-[10px] text-base-content/55 block uppercase font-bold">
                  Sampel Diambil
                </span>
                <span class="font-semibold">{{ formatDateTime(orderDetail.waktuSampelDiambil) }}</span>
              </div>
              <div>
                <span class="text-[10px] text-base-content/55 block uppercase font-bold">
                  Verifikasi Lab
                </span>
                <span class="font-semibold">{{ formatDateTime(orderDetail.waktuVerifikasi) }}</span>
              </div>
            </div>

            <!-- Tabel Hierarki LIS -->
            <div
              v-if="lisHierarchyGroups.length === 0"
              class="py-8 text-center text-xs text-base-content/55 rounded-xl border border-dashed border-base-content/15"
            >
              Belum ada parameter hasil pemeriksaan yang tercatat.
            </div>

            <div v-else class="space-y-4">
              <div
                v-for="group in lisHierarchyGroups"
                :key="group.golongan"
                class="rounded-xl border border-base-content/10 overflow-hidden"
              >
                <div class="px-3.5 py-2 bg-primary/10 text-primary font-extrabold text-xs tracking-wide uppercase">
                  {{ group.golongan }}
                </div>

                <div class="divide-y divide-base-content/10">
                  <div
                    v-for="panel in group.panels"
                    :key="panel.item.id"
                    class="p-3 space-y-2"
                  >
                    <div
                      v-if="!panel.isStandalone"
                      class="flex items-center justify-between gap-2 pb-1.5 border-b border-base-content/10"
                    >
                      <span class="font-extrabold text-xs text-base-content">
                        {{ panel.item.namaTindakanSnapshot }}
                      </span>
                      <span class="font-mono text-xs font-bold text-primary text-right">
                        {{ formatRupiah(panel.item.subtotalTarif) }}
                      </span>
                    </div>

                    <div v-if="panel.rows.length === 0" class="text-xs text-base-content/55">
                      Item pemeriksaan langsung ({{ panel.item.namaTindakanSnapshot }})
                    </div>

                    <!-- Responsive Rows: table di md+, card stack di mobile -->
                    <div v-else class="overflow-x-auto">
                      <table class="table table-xs w-full">
                        <thead>
                          <tr class="text-[10px] uppercase text-base-content/55 border-b border-base-content/10">
                            <th>Parameter</th>
                            <th>Hasil</th>
                            <th>Flag</th>
                            <th>Satuan</th>
                            <th>Nilai Rujukan</th>
                            <th>Catatan</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr
                            v-for="row in panel.rows"
                            :key="row.id"
                            :class="
                              isCriticalFlag(row.flagAbnormal, row.isKritis)
                                ? 'bg-error/10'
                                : isNonCriticalAbnormalFlag(row.flagAbnormal)
                                  ? 'bg-warning/10'
                                  : ''
                            "
                          >
                            <td>
                              <div class="font-bold text-xs">{{ row.namaParameterSnapshot }}</div>
                              <div class="font-mono text-[10px] text-base-content/50">
                                {{ row.kodeParameterSnapshot }}
                              </div>
                            </td>
                            <td>
                              <span
                                class="font-mono text-xs font-extrabold"
                                :class="
                                  isCriticalFlag(row.flagAbnormal, row.isKritis)
                                    ? 'text-error'
                                    : isNonCriticalAbnormalFlag(row.flagAbnormal)
                                      ? 'text-warning'
                                      : 'text-base-content'
                                "
                              >
                                {{ row.hasilNilai || "-" }}
                              </span>
                            </td>
                            <td>
                              <span
                                v-if="row.flagAbnormal"
                                class="px-1.5 py-0.5 rounded border text-[10px] font-bold"
                                :class="getFlagHasilLabBadgeClass(row.flagAbnormal)"
                              >
                                {{ getFlagHasilLabLabel(row.flagAbnormal) }}
                              </span>
                              <span v-else class="text-xs text-base-content/45">-</span>
                            </td>
                            <td class="text-xs text-base-content/75">
                              {{ row.satuanSnapshot || "-" }}
                            </td>
                            <td class="font-mono text-[11px] text-base-content/75">
                              {{ formatOrderRujukanDisplay(row) }}
                            </td>
                            <td class="text-[11px] text-base-content/70">
                              {{ row.catatan || "-" }}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Kesan Lab -->
            <div
              v-if="orderDetail.kesanLab"
              class="rounded-xl bg-base-200/40 border border-base-content/10 p-3 text-xs space-y-1"
            >
              <span class="text-[10px] font-extrabold uppercase tracking-wider text-base-content/60 block">
                Kesan / Ekspertise Laboratorium
              </span>
              <p class="whitespace-pre-line font-medium text-base-content">
                {{ orderDetail.kesanLab }}
              </p>
            </div>

            <!-- Footer Aksi Cepat -->
            <div class="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-base-content/10">
              <div class="flex flex-wrap gap-2">
                <button
                  v-if="canEditOrder"
                  type="button"
                  class="btn btn-sm btn-outline rounded-xl font-bold gap-1.5"
                  @click="orderSubTab = 'input'"
                >
                  <Edit3 class="w-4 h-4" />
                  <span>Edit Nilai Hasil</span>
                </button>
                <button
                  v-if="canCancelOrder"
                  type="button"
                  class="btn btn-sm btn-ghost text-error rounded-xl font-bold gap-1.5"
                  :disabled="submittingExternal"
                  @click="emit('cancel-order')"
                >
                  <XCircle class="w-4 h-4" />
                  <span>Batalkan Order</span>
                </button>
              </div>

              <div class="flex flex-wrap gap-2">
                <button
                  type="button"
                  class="btn btn-sm btn-outline btn-primary rounded-xl font-bold gap-1.5"
                  :disabled="submittingExternal"
                  @click="emit('print')"
                >
                  <Printer class="w-4 h-4" />
                  <span>Cetak LIS</span>
                </button>
                <button
                  v-if="canVerifyOrder"
                  type="button"
                  class="btn btn-sm btn-success text-white rounded-xl font-bold gap-1.5"
                  :disabled="submittingExternal"
                  @click="emit('verify')"
                >
                  <CheckCircle2 class="w-4 h-4" />
                  <span>Verifikasi Hasil</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </template>
    </template>
  </div>
</template>
