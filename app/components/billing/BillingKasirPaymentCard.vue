<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import {
  AlertCircle,
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Landmark,
  Layers,
  Plus,
  QrCode,
  ReceiptText,
  ShieldCheck,
  Split,
  Trash2,
} from "lucide-vue-next";
import InputRupiah from "@/components/ui/InputRupiah.vue";
import { useCurrency } from "@/composables/useCurrency";
import { createBillingIdempotencyKey } from "@/services/billing.service";
import {
  getMetodePembayaranConfig,
  getOptionLabel,
  JENIS_TRANSAKSI_BILLING_OPTIONS,
  JenisTransaksiBilling,
  METODE_PEMBAYARAN_BILLING_OPTIONS,
  METODE_PEMBAYARAN_CONFIG,
  MetodePembayaranBilling,
  StatusBillingTagihan,
  type BillingItemRow,
  type BillingTagihanItem,
  type CreateBillingPembayaranPayload,
  type SplitPaymentLegDraft,
} from "@/types/simrs";

const props = withDefaults(
  defineProps<{
    detail: BillingTagihanItem;
    canManage?: boolean;
    submitting?: boolean;
    selectedItems?: BillingItemRow[];
  }>(),
  {
    canManage: false,
    submitting: false,
    selectedItems: () => [],
  },
);

const emit = defineEmits<{
  (e: "submit-single", payload: CreateBillingPembayaranPayload): void;
  (e: "submit-split", payloads: CreateBillingPembayaranPayload[]): void;
  (e: "clear-selected-items"): void;
}>();

const { formatRupiah } = useCurrency();

const paymentMode = ref<"single" | "split">("single");
const cashFollowsNominal = ref(true);
const attachSelectedItemIds = ref(false);

const singleForm = reactive({
  jenisTransaksi: JenisTransaksiBilling.PEMBAYARAN,
  metodeBayar: MetodePembayaranBilling.TUNAI,
  nominal: 0,
  uangDiterima: 0,
  noReferensi: "",
  providerNonTunai: "",
  customProvider: "",
  cardLast4: "",
  keterangan: "",
  idempotencyKey: createBillingIdempotencyKey(),
});

const createSplitLeg = (
  metode: MetodePembayaranBilling,
  nominal = 0,
): SplitPaymentLegDraft => ({
  tempId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  metodeBayar: metode,
  nominal,
  uangDiterima: metode === MetodePembayaranBilling.TUNAI ? nominal : 0,
  noReferensi: "",
  providerNonTunai: "",
  customProvider: "",
  cardLast4: "",
  keterangan: "",
  idempotencyKey: createBillingIdempotencyKey(),
});

const splitLegs = ref<SplitPaymentLegDraft[]>([
  createSplitLeg(MetodePembayaranBilling.TUNAI, 0),
  createSplitLeg(MetodePembayaranBilling.QRIS, 0),
]);

const totalBebanPasien = computed(() =>
  Math.max(0, Number(props.detail.totalBebanPasien || 0)),
);
const totalTerbayarPasien = computed(() =>
  Math.max(
    0,
    Number(props.detail.totalTerbayarPasien || 0) +
      Number(props.detail.totalDeposit || 0),
  ),
);
const sisaTagihan = computed(() =>
  Math.max(0, Number(props.detail.sisaTagihanPasien || 0)),
);
const totalPenjamin = computed(() =>
  Math.max(0, Number(props.detail.totalDitanggungPenjamin || 0)),
);

const progressPersen = computed(() => {
  if (totalBebanPasien.value <= 0) {
    return sisaTagihan.value <= 0 ? 100 : 0;
  }
  const paid = Math.max(0, totalBebanPasien.value - sisaTagihan.value);
  return Math.min(100, Math.round((paid / totalBebanPasien.value) * 100));
});

const isTutup = computed(
  () => props.detail.statusBilling === StatusBillingTagihan.TUTUP,
);
const isLunas = computed(
  () => props.detail.statusBilling === StatusBillingTagihan.LUNAS,
);
const isPartialStatus = computed(
  () => props.detail.statusBilling === StatusBillingTagihan.SEBAGIAN,
);

const selectedItemsTotal = computed(() =>
  props.selectedItems.reduce(
    (sum, item) => sum + Math.max(0, Number(item.porsiPasien || 0)),
    0,
  ),
);

const availableSingleMethods = computed(() =>
  METODE_PEMBAYARAN_BILLING_OPTIONS.filter((opt) =>
    METODE_PEMBAYARAN_CONFIG[opt.value].allowedTransactionTypes.includes(
      singleForm.jenisTransaksi,
    ),
  ),
);

const splitMethodOptions = computed(() =>
  METODE_PEMBAYARAN_BILLING_OPTIONS.filter(
    (opt) => opt.value !== MetodePembayaranBilling.PIUTANG_PENJAMIN,
  ),
);

const activeMethodConfig = computed(() =>
  getMetodePembayaranConfig(singleForm.metodeBayar),
);

const maxNominalAllowed = computed(() => {
  if (singleForm.jenisTransaksi === JenisTransaksiBilling.PEMBAYARAN) {
    return sisaTagihan.value;
  }
  if (singleForm.jenisTransaksi === JenisTransaksiBilling.REFUND) {
    return totalTerbayarPasien.value;
  }
  if (singleForm.jenisTransaksi === JenisTransaksiBilling.PELUNASAN_KLAIM) {
    return totalPenjamin.value;
  }
  return Number.MAX_SAFE_INTEGER;
});

const isSingleCashInputVisible = computed(
  () =>
    activeMethodConfig.value.requiresCashReceived &&
    singleForm.jenisTransaksi !== JenisTransaksiBilling.REFUND,
);

const isSingleCashInsufficient = computed(
  () =>
    isSingleCashInputVisible.value &&
    Number(singleForm.uangDiterima || 0) < Number(singleForm.nominal || 0),
);

const singleKembalian = computed(() => {
  if (!isSingleCashInputVisible.value || isSingleCashInsufficient.value) {
    return 0;
  }
  return Math.max(
    0,
    Number(singleForm.uangDiterima || 0) - Number(singleForm.nominal || 0),
  );
});

const isPartialDraft = computed(
  () =>
    singleForm.jenisTransaksi === JenisTransaksiBilling.PEMBAYARAN &&
    Number(singleForm.nominal || 0) > 0 &&
    Number(singleForm.nominal || 0) < sisaTagihan.value,
);

const proyeksiSisaSingle = computed(() => {
  if (
    singleForm.jenisTransaksi === JenisTransaksiBilling.PEMBAYARAN ||
    singleForm.jenisTransaksi === JenisTransaksiBilling.DEPOSIT
  ) {
    return Math.max(0, sisaTagihan.value - Number(singleForm.nominal || 0));
  }
  return sisaTagihan.value;
});

const resolveEffectiveProvider = (
  provider: string,
  customProvider: string,
): string => {
  if (provider === "Lainnya") return customProvider.trim();
  return provider.trim();
};

const buildMergedKeterangan = (params: {
  metodeBayar: MetodePembayaranBilling;
  providerNonTunai: string;
  customProvider: string;
  cardLast4: string;
  keterangan: string;
}): string | undefined => {
  const cfg = getMetodePembayaranConfig(params.metodeBayar);
  const metaParts: string[] = [];

  if (cfg.supportsProvider) {
    const prov = resolveEffectiveProvider(
      params.providerNonTunai,
      params.customProvider,
    );
    if (prov) metaParts.push(`Channel: ${prov}`);
  }
  if (cfg.supportsCardLast4 && params.cardLast4.trim()) {
    metaParts.push(`Kartu: **** ${params.cardLast4.trim()}`);
  }

  const meta = metaParts.join(" | ");
  const note = params.keterangan.trim();
  const merged = [meta, note].filter(Boolean).join(" — ");
  return merged || undefined;
};

const singleValidationError = computed<string | null>(() => {
  if (isTutup.value) {
    return "Billing telah ditutup (TUTUP) dan tidak menerima transaksi pembayaran.";
  }
  if (
    singleForm.jenisTransaksi === JenisTransaksiBilling.PEMBAYARAN &&
    sisaTagihan.value <= 0
  ) {
    return "Sisa tagihan pasien sudah Rp 0.";
  }
  if (
    singleForm.jenisTransaksi === JenisTransaksiBilling.REFUND &&
    totalTerbayarPasien.value <= 0
  ) {
    return "Belum ada dana pembayaran/deposit pasien yang dapat di-refund.";
  }
  if (
    singleForm.jenisTransaksi === JenisTransaksiBilling.PELUNASAN_KLAIM &&
    totalPenjamin.value <= 0
  ) {
    return "Tagihan ini tidak memiliki porsi piutang penjamin.";
  }

  const nominal = Number(singleForm.nominal || 0);
  if (!Number.isFinite(nominal) || nominal <= 0) {
    return "Nominal transaksi harus lebih dari Rp 0.";
  }
  if (nominal > maxNominalAllowed.value) {
    return `Nominal melebihi batas maksimal (${formatRupiah(maxNominalAllowed.value)}).`;
  }
  if (isSingleCashInsufficient.value) {
    return "Uang diterima tunai kurang dari nominal yang akan dibayar.";
  }
  if (
    activeMethodConfig.value.requiresReference &&
    !singleForm.noReferensi.trim()
  ) {
    return `${activeMethodConfig.value.referenceLabel} wajib diisi untuk metode non-tunai.`;
  }
  if (
    activeMethodConfig.value.supportsCardLast4 &&
    singleForm.cardLast4.trim() &&
    !/^\d{4}$/.test(singleForm.cardLast4.trim())
  ) {
    return "4 digit terakhir kartu harus terdiri dari tepat 4 angka.";
  }
  return null;
});

// Split mode computations
const splitTotalAllocated = computed(() =>
  splitLegs.value.reduce((sum, leg) => sum + Math.max(0, Number(leg.nominal || 0)), 0),
);
const splitUnallocated = computed(() =>
  Math.max(0, sisaTagihan.value - splitTotalAllocated.value),
);

const getLegValidationError = (leg: SplitPaymentLegDraft): string | null => {
  const cfg = getMetodePembayaranConfig(leg.metodeBayar);
  const nom = Number(leg.nominal || 0);
  if (!Number.isFinite(nom) || nom <= 0) {
    return "Nominal setiap baris metode harus lebih dari Rp 0.";
  }
  if (cfg.requiresCashReceived && Number(leg.uangDiterima || 0) < nom) {
    return "Uang diterima tunai kurang dari nominal baris.";
  }
  if (cfg.requiresReference && !leg.noReferensi.trim()) {
    return `${cfg.referenceLabel} wajib diisi.`;
  }
  if (
    cfg.supportsCardLast4 &&
    leg.cardLast4.trim() &&
    !/^\d{4}$/.test(leg.cardLast4.trim())
  ) {
    return "4 digit kartu harus berupa 4 angka.";
  }
  return null;
};

const splitValidationError = computed<string | null>(() => {
  if (isTutup.value) return "Billing telah ditutup (TUTUP).";
  if (sisaTagihan.value <= 0) return "Sisa tagihan pasien sudah Rp 0.";
  if (splitLegs.value.length === 0) return "Minimal terdapat 1 metode pembayaran.";
  if (splitTotalAllocated.value <= 0) {
    return "Total nominal split harus lebih dari Rp 0.";
  }
  if (splitTotalAllocated.value > sisaTagihan.value) {
    return `Total split (${formatRupiah(splitTotalAllocated.value)}) melebihi sisa tagihan (${formatRupiah(sisaTagihan.value)}).`;
  }
  for (let i = 0; i < splitLegs.value.length; i += 1) {
    const leg = splitLegs.value[i];
    if (!leg) continue;
    const err = getLegValidationError(leg);
    if (err) {
      return `Metode #${i + 1}: ${err}`;
    }
  }
  return null;
});

const getMethodIcon = (metode: MetodePembayaranBilling) => {
  switch (metode) {
    case MetodePembayaranBilling.TUNAI:
      return Banknote;
    case MetodePembayaranBilling.QRIS:
      return QrCode;
    case MetodePembayaranBilling.TRANSFER:
      return Landmark;
    case MetodePembayaranBilling.EDC_DEBIT:
    case MetodePembayaranBilling.EDC_KREDIT:
      return CreditCard;
    case MetodePembayaranBilling.PIUTANG_PENJAMIN:
    default:
      return Building2;
  }
};

const syncDefaultForTransaction = () => {
  const allowed = availableSingleMethods.value;
  if (!allowed.some((opt) => opt.value === singleForm.metodeBayar)) {
    singleForm.metodeBayar =
      singleForm.jenisTransaksi === JenisTransaksiBilling.PELUNASAN_KLAIM
        ? MetodePembayaranBilling.PIUTANG_PENJAMIN
        : MetodePembayaranBilling.TUNAI;
  }

  let defaultNominal = 0;
  if (singleForm.jenisTransaksi === JenisTransaksiBilling.PEMBAYARAN) {
    defaultNominal = sisaTagihan.value;
  } else if (
    singleForm.jenisTransaksi === JenisTransaksiBilling.PELUNASAN_KLAIM
  ) {
    defaultNominal = totalPenjamin.value;
  }

  singleForm.nominal = defaultNominal;
  singleForm.uangDiterima = defaultNominal;
  cashFollowsNominal.value = true;
  singleForm.noReferensi = "";
  singleForm.providerNonTunai = "";
  singleForm.customProvider = "";
  singleForm.cardLast4 = "";
  singleForm.idempotencyKey = createBillingIdempotencyKey();
};

watch(
  () => [props.detail.id, props.detail.version],
  () => {
    syncDefaultForTransaction();
    if (sisaTagihan.value <= 0 && paymentMode.value === "split") {
      paymentMode.value = "single";
    }
  },
  { immediate: true },
);

watch(
  () => singleForm.jenisTransaksi,
  () => {
    if (
      singleForm.jenisTransaksi !== JenisTransaksiBilling.PEMBAYARAN &&
      paymentMode.value === "split"
    ) {
      paymentMode.value = "single";
    }
    syncDefaultForTransaction();
  },
);

watch(
  () => singleForm.nominal,
  (newNom) => {
    singleForm.idempotencyKey = createBillingIdempotencyKey();
    if (cashFollowsNominal.value && activeMethodConfig.value.requiresCashReceived) {
      singleForm.uangDiterima = Math.max(0, Number(newNom || 0));
    }
  },
);

watch(
  () => props.selectedItems.length,
  (len) => {
    if (len === 0) attachSelectedItemIds.value = false;
  },
);

const selectSingleMethod = (metode: MetodePembayaranBilling) => {
  singleForm.metodeBayar = metode;
  singleForm.noReferensi = "";
  singleForm.providerNonTunai = "";
  singleForm.customProvider = "";
  singleForm.cardLast4 = "";
  singleForm.idempotencyKey = createBillingIdempotencyKey();
  if (getMetodePembayaranConfig(metode).requiresCashReceived) {
    singleForm.uangDiterima = Math.max(0, Number(singleForm.nominal || 0));
    cashFollowsNominal.value = true;
  }
};

const handleSingleCashInput = (val: number) => {
  cashFollowsNominal.value = false;
  singleForm.uangDiterima = val;
};

const applySinglePreset = (ratio: number) => {
  const computedAmount =
    ratio >= 1
      ? sisaTagihan.value
      : Math.max(1, Math.round(sisaTagihan.value * ratio));
  singleForm.nominal = computedAmount;
  if (activeMethodConfig.value.requiresCashReceived) {
    singleForm.uangDiterima = computedAmount;
    cashFollowsNominal.value = true;
  }
  attachSelectedItemIds.value = false;
  singleForm.idempotencyKey = createBillingIdempotencyKey();
};

const applySelectedItemsNominal = () => {
  if (props.selectedItems.length === 0) return;
  const capped = Math.min(sisaTagihan.value, selectedItemsTotal.value);
  singleForm.nominal = capped;
  if (activeMethodConfig.value.requiresCashReceived) {
    singleForm.uangDiterima = capped;
    cashFollowsNominal.value = true;
  }
  attachSelectedItemIds.value = true;
  singleForm.idempotencyKey = createBillingIdempotencyKey();
};

const switchToSplitMode = () => {
  paymentMode.value = "split";
  const half = Math.floor(sisaTagihan.value / 2);
  const rest = Math.max(0, sisaTagihan.value - half);
  splitLegs.value = [
    createSplitLeg(MetodePembayaranBilling.TUNAI, half),
    createSplitLeg(MetodePembayaranBilling.QRIS, rest),
  ];
};

const addSplitLeg = () => {
  if (splitLegs.value.length >= 5) return;
  const defaultMethod =
    splitLegs.value.some((l) => l.metodeBayar === MetodePembayaranBilling.QRIS)
      ? MetodePembayaranBilling.TRANSFER
      : MetodePembayaranBilling.QRIS;
  splitLegs.value.push(createSplitLeg(defaultMethod, splitUnallocated.value));
};

const removeSplitLeg = (tempId: string) => {
  if (splitLegs.value.length <= 1) return;
  splitLegs.value = splitLegs.value.filter((l) => l.tempId !== tempId);
};

const fillRemainingToLeg = (leg: SplitPaymentLegDraft) => {
  const otherAllocated = splitLegs.value.reduce(
    (sum, item) =>
      item.tempId === leg.tempId ? sum : sum + Math.max(0, Number(item.nominal || 0)),
    0,
  );
  const remainingForThis = Math.max(0, sisaTagihan.value - otherAllocated);
  leg.nominal = remainingForThis;
  if (getMetodePembayaranConfig(leg.metodeBayar).requiresCashReceived) {
    leg.uangDiterima = remainingForThis;
  }
  leg.idempotencyKey = createBillingIdempotencyKey();
};

const handleSplitMethodChange = (leg: SplitPaymentLegDraft) => {
  leg.noReferensi = "";
  leg.providerNonTunai = "";
  leg.customProvider = "";
  leg.cardLast4 = "";
  leg.idempotencyKey = createBillingIdempotencyKey();
  if (getMetodePembayaranConfig(leg.metodeBayar).requiresCashReceived) {
    leg.uangDiterima = Math.max(0, Number(leg.nominal || 0));
  } else {
    leg.uangDiterima = 0;
  }
};

const handleSplitNominalChange = (leg: SplitPaymentLegDraft, val: number) => {
  leg.nominal = val;
  leg.idempotencyKey = createBillingIdempotencyKey();
  if (
    getMetodePembayaranConfig(leg.metodeBayar).requiresCashReceived &&
    Number(leg.uangDiterima || 0) < val
  ) {
    leg.uangDiterima = val;
  }
};

const handleSubmitSingle = () => {
  if (!props.canManage || props.submitting || singleValidationError.value) return;

  const selectedIds =
    attachSelectedItemIds.value && props.selectedItems.length > 0
      ? props.selectedItems.map((i) => i.id)
      : undefined;

  emit("submit-single", {
    jenisTransaksi: singleForm.jenisTransaksi,
    metodeBayar: singleForm.metodeBayar,
    nominal: Number(singleForm.nominal),
    uangDiterima: isSingleCashInputVisible.value
      ? Number(singleForm.uangDiterima || singleForm.nominal)
      : undefined,
    noReferensi: singleForm.noReferensi.trim() || undefined,
    keterangan: buildMergedKeterangan({
      metodeBayar: singleForm.metodeBayar,
      providerNonTunai: singleForm.providerNonTunai,
      customProvider: singleForm.customProvider,
      cardLast4: singleForm.cardLast4,
      keterangan: singleForm.keterangan,
    }),
    idempotencyKey: singleForm.idempotencyKey,
    expectedVersion: props.detail.version,
    billingItemIds: selectedIds,
  });
};

const handleSubmitSplit = () => {
  if (!props.canManage || props.submitting || splitValidationError.value) return;

  const payloads: CreateBillingPembayaranPayload[] = splitLegs.value.map((leg) => {
    const cfg = getMetodePembayaranConfig(leg.metodeBayar);
    return {
      jenisTransaksi: JenisTransaksiBilling.PEMBAYARAN,
      metodeBayar: leg.metodeBayar,
      nominal: Number(leg.nominal),
      uangDiterima: cfg.requiresCashReceived
        ? Number(leg.uangDiterima || leg.nominal)
        : undefined,
      noReferensi: leg.noReferensi.trim() || undefined,
      keterangan: buildMergedKeterangan({
        metodeBayar: leg.metodeBayar,
        providerNonTunai: leg.providerNonTunai,
        customProvider: leg.customProvider,
        cardLast4: leg.cardLast4,
        keterangan: leg.keterangan,
      }),
      idempotencyKey: leg.idempotencyKey,
      expectedVersion: props.detail.version,
    };
  });

  emit("submit-split", payloads);
};

// Expose lifecycle helpers untuk parent agar split & retry aman dari double-pay
const resetAfterSingleSuccess = () => {
  singleForm.noReferensi = "";
  singleForm.providerNonTunai = "";
  singleForm.customProvider = "";
  singleForm.cardLast4 = "";
  singleForm.keterangan = "";
  attachSelectedItemIds.value = false;
  singleForm.idempotencyKey = createBillingIdempotencyKey();
  emit("clear-selected-items");
};

const refreshSingleIdempotencyKey = () => {
  singleForm.idempotencyKey = createBillingIdempotencyKey();
};

const markSplitLegSucceeded = (idempotencyKey: string) => {
  splitLegs.value = splitLegs.value.filter(
    (leg) => leg.idempotencyKey !== idempotencyKey,
  );
  if (splitLegs.value.length === 0) {
    paymentMode.value = "single";
    splitLegs.value = [
      createSplitLeg(MetodePembayaranBilling.TUNAI, 0),
      createSplitLeg(MetodePembayaranBilling.QRIS, 0),
    ];
  }
};

const refreshSplitIdempotencyKeys = () => {
  splitLegs.value.forEach((leg) => {
    leg.idempotencyKey = createBillingIdempotencyKey();
  });
};

defineExpose({
  resetAfterSingleSuccess,
  refreshSingleIdempotencyKey,
  markSplitLegSucceeded,
  refreshSplitIdempotencyKeys,
});
</script>

<template>
  <div class="bg-base-100 border border-base-content/10 rounded-2xl p-4 shadow-sm space-y-3.5">
    <!-- Header Loket Kasir -->
    <div class="flex items-center justify-between gap-2">
      <h3
        class="text-xs font-extrabold uppercase tracking-wider text-base-content/80 flex items-center gap-1.5"
      >
        <CreditCard class="w-4 h-4 text-primary" />
        <span>Loket Pembayaran Kasir</span>
      </h3>
      <span
        class="text-[10px] font-semibold text-success flex items-center gap-1"
        title="Transaksi dilindungi Idempotency Key & Optimistic Lock"
      >
        <ShieldCheck class="w-3.5 h-3.5" />
        Anti Double-Pay
      </span>
    </div>

    <!-- Progres Pelunasan Partial -->
    <div class="rounded-xl bg-base-200/45 border border-base-content/10 p-3 space-y-2 text-xs">
      <div class="flex items-center justify-between gap-2">
        <span class="font-bold text-base-content/70">Progres Pelunasan Pasien</span>
        <span class="font-mono font-extrabold text-primary">{{ progressPersen }}%</span>
      </div>
      <progress
        class="progress progress-primary w-full h-2"
        :value="progressPersen"
        max="100"
      />
      <div class="grid grid-cols-2 gap-2 pt-0.5 text-[11px]">
        <div>
          <span class="text-base-content/60 block">Terbayar + Deposit</span>
          <span class="font-mono font-bold text-success">
            {{ formatRupiah(totalTerbayarPasien) }}
          </span>
        </div>
        <div class="text-right">
          <span class="text-base-content/60 block">Sisa Tagihan</span>
          <span
            class="font-mono font-extrabold"
            :class="sisaTagihan > 0 ? 'text-error' : 'text-success'"
          >
            {{ formatRupiah(sisaTagihan) }}
          </span>
        </div>
      </div>
    </div>

    <!-- Read-Only Banner jika user tidak punya hak tulis kasir -->
    <div
      v-if="!canManage"
      class="p-3 rounded-xl bg-base-200/70 border border-base-content/10 text-xs text-base-content/70 flex items-start gap-2"
    >
      <AlertCircle class="w-4 h-4 text-warning shrink-0 mt-0.5" />
      <span>
        Anda memiliki akses lihat saja (read-only) untuk modul kasir. Hubungi admin untuk hak proses pembayaran.
      </span>
    </div>

    <template v-else>
      <!-- Status Banners -->
      <div
        v-if="isTutup"
        class="p-3 rounded-xl bg-secondary/10 border border-secondary/25 text-xs text-secondary flex items-center gap-2 font-bold"
      >
        <AlertCircle class="w-4 h-4 shrink-0" />
        <span>Billing berstatus TUTUP. Buka status atau gunakan audit untuk penyesuaian.</span>
      </div>

      <div
        v-else-if="isLunas && singleForm.jenisTransaksi === JenisTransaksiBilling.PEMBAYARAN"
        class="p-3 rounded-xl bg-success/10 border border-success/25 text-xs text-success flex items-center gap-2 font-bold"
      >
        <CheckCircle2 class="w-4 h-4 shrink-0" />
        <span>Tagihan pasien telah LUNAS.</span>
      </div>

      <div
        v-else-if="isPartialStatus && singleForm.jenisTransaksi === JenisTransaksiBilling.PEMBAYARAN"
        class="p-2.5 rounded-xl bg-warning/10 border border-warning/30 text-[11px] text-base-content flex items-center gap-2 font-semibold"
      >
        <Layers class="w-4 h-4 text-warning shrink-0" />
        <span>
          Pembayaran Partial aktif — sisa tagihan saat ini
          <strong class="font-mono">{{ formatRupiah(sisaTagihan) }}</strong>.
        </span>
      </div>

      <!-- Mode Switcher: Single vs Split Multi-Metode -->
      <div
        v-if="!isTutup && sisaTagihan > 0 && singleForm.jenisTransaksi === JenisTransaksiBilling.PEMBAYARAN"
        class="grid grid-cols-2 gap-1.5 bg-base-200/60 p-1 rounded-xl border border-base-content/10"
      >
        <button
          type="button"
          class="btn btn-xs rounded-lg font-bold gap-1"
          :class="paymentMode === 'single' ? 'btn-primary shadow-xs' : 'btn-ghost text-base-content/70'"
          @click="paymentMode = 'single'"
        >
          <CreditCard class="w-3.5 h-3.5" />
          <span>Bayar Tunggal / Partial</span>
        </button>
        <button
          type="button"
          class="btn btn-xs rounded-lg font-bold gap-1"
          :class="paymentMode === 'split' ? 'btn-primary shadow-xs' : 'btn-ghost text-base-content/70'"
          @click="switchToSplitMode"
        >
          <Split class="w-3.5 h-3.5" />
          <span>Split Multi-Metode</span>
        </button>
      </div>

      <!-- ==================== MODE 1: SINGLE / PARTIAL ==================== -->
      <form
        v-if="paymentMode === 'single'"
        class="space-y-3"
        @submit.prevent="handleSubmitSingle"
      >
        <!-- Jenis Transaksi -->
        <div class="space-y-1">
          <label class="text-[11px] font-bold text-base-content/70">
            Jenis Transaksi
          </label>
          <select
            v-model="singleForm.jenisTransaksi"
            :disabled="isTutup || submitting"
            class="select select-bordered select-sm w-full rounded-xl text-xs font-semibold"
          >
            <option
              v-for="opt in JENIS_TRANSAKSI_BILLING_OPTIONS"
              :key="opt.value"
              :value="opt.value"
            >
              {{ opt.label }}
            </option>
          </select>
        </div>

        <!-- Selector Metode Bayar Visual (Tunai & Non-Tunai) -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between">
            <label class="text-[11px] font-bold text-base-content/70">
              Metode Pembayaran
            </label>
            <span
              class="badge badge-xs font-bold"
              :class="activeMethodConfig.isNonTunai ? 'badge-info' : 'badge-success badge-outline'"
            >
              {{ activeMethodConfig.isNonTunai ? "Non-Tunai" : "Tunai" }}
            </span>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            <button
              v-for="opt in availableSingleMethods"
              :key="opt.value"
              type="button"
              :disabled="isTutup || submitting"
              class="px-2.5 py-2 rounded-xl border text-left transition-all flex items-center gap-1.5 text-[11px] font-bold"
              :class="
                singleForm.metodeBayar === opt.value
                  ? 'border-primary bg-primary/10 text-primary shadow-xs'
                  : 'border-base-content/15 bg-base-100 text-base-content/75 hover:border-primary/40'
              "
              @click="selectSingleMethod(opt.value)"
            >
              <component :is="getMethodIcon(opt.value)" class="w-3.5 h-3.5 shrink-0" />
              <span class="truncate">{{ METODE_PEMBAYARAN_CONFIG[opt.value].shortLabel }}</span>
            </button>
          </div>
        </div>

        <!-- Nominal Pembayaran + Preset Partial -->
        <div class="space-y-1.5">
          <div class="flex flex-wrap items-center justify-between gap-1">
            <label class="text-[11px] font-bold text-base-content/70">
              Nominal Transaksi <span class="text-error">*</span>
            </label>
            <span
              v-if="
                singleForm.jenisTransaksi === JenisTransaksiBilling.PEMBAYARAN &&
                sisaTagihan > 0
              "
              class="text-[10px] font-bold px-1.5 py-0.5 rounded"
              :class="
                isPartialDraft
                  ? 'bg-warning/15 text-warning'
                  : 'bg-success/15 text-success'
              "
            >
              {{ isPartialDraft ? "Bayar Sebagian (Partial)" : "Pelunasan Penuh" }}
            </span>
          </div>

          <InputRupiah
            v-model="singleForm.nominal"
            :min="1"
            required
            :disabled="isTutup || submitting"
            input-class="input input-bordered input-sm w-full rounded-xl text-sm font-mono font-extrabold"
          />

          <!-- Preset Cepat Partial -->
          <div
            v-if="
              singleForm.jenisTransaksi === JenisTransaksiBilling.PEMBAYARAN &&
              sisaTagihan > 0
            "
            class="flex flex-wrap items-center gap-1.5 pt-0.5"
          >
            <button
              type="button"
              class="btn btn-xs btn-ghost border border-base-content/15 rounded-lg text-[10px] font-bold"
              @click="applySinglePreset(0.25)"
            >
              25%
            </button>
            <button
              type="button"
              class="btn btn-xs btn-ghost border border-base-content/15 rounded-lg text-[10px] font-bold"
              @click="applySinglePreset(0.5)"
            >
              50%
            </button>
            <button
              type="button"
              class="btn btn-xs btn-ghost border border-base-content/15 rounded-lg text-[10px] font-bold"
              @click="applySinglePreset(0.75)"
            >
              75%
            </button>
            <button
              type="button"
              class="btn btn-xs btn-primary btn-outline rounded-lg text-[10px] font-bold ml-auto"
              @click="applySinglePreset(1)"
            >
              Penuh ({{ formatRupiah(sisaTagihan) }})
            </button>
          </div>

          <!-- Bantuan Item Terpilih dari Tabel Rincian -->
          <div
            v-if="
              selectedItems.length > 0 &&
              singleForm.jenisTransaksi === JenisTransaksiBilling.PEMBAYARAN &&
              sisaTagihan > 0
            "
            class="rounded-xl bg-primary/5 border border-primary/20 p-2.5 space-y-1.5 text-[11px]"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-primary">
                {{ selectedItems.length }} item dipilih ({{ formatRupiah(selectedItemsTotal) }})
              </span>
              <button
                type="button"
                class="btn btn-xs btn-primary rounded-lg text-[10px] font-bold"
                @click="applySelectedItemsNominal"
              >
                Pakai Nominal Item
              </button>
            </div>
            <label class="flex items-center gap-1.5 cursor-pointer text-[10px] text-base-content/75">
              <input
                v-model="attachSelectedItemIds"
                type="checkbox"
                class="checkbox checkbox-xs checkbox-primary"
              />
              <span>Sertakan daftar ID item terpilih pada kwitansi</span>
            </label>
          </div>

          <!-- Proyeksi Sisa Tagihan -->
          <div
            v-if="
              (singleForm.jenisTransaksi === JenisTransaksiBilling.PEMBAYARAN ||
                singleForm.jenisTransaksi === JenisTransaksiBilling.DEPOSIT) &&
              Number(singleForm.nominal || 0) > 0
            "
            class="flex items-center justify-between text-[11px] px-2.5 py-1.5 rounded-lg bg-base-200/50"
          >
            <span class="text-base-content/65">Proyeksi sisa tagihan pasca bayar:</span>
            <span
              class="font-mono font-extrabold"
              :class="proyeksiSisaSingle > 0 ? 'text-warning' : 'text-success'"
            >
              {{ formatRupiah(proyeksiSisaSingle) }}
            </span>
          </div>
        </div>

        <!-- Khusus TUNAI: Uang Diterima & Kembalian -->
        <div
          v-if="isSingleCashInputVisible"
          class="rounded-xl border border-success/25 bg-success/5 p-3 space-y-2"
        >
          <div class="flex items-center justify-between">
            <label class="text-[11px] font-bold text-base-content/80">
              Uang Diterima Tunai <span class="text-error">*</span>
            </label>
            <button
              type="button"
              class="text-[10px] font-bold text-primary hover:underline"
              @click="handleSingleCashInput(Number(singleForm.nominal || 0))"
            >
              Uang Pas
            </button>
          </div>
          <InputRupiah
            :model-value="singleForm.uangDiterima"
            :min="0"
            :disabled="isTutup || submitting"
            input-class="input input-bordered input-sm w-full rounded-xl text-xs font-mono font-bold bg-base-100"
            @update:model-value="handleSingleCashInput"
          />
          <div class="text-[11px] flex justify-between pt-0.5">
            <span class="text-base-content/65">
              {{ isSingleCashInsufficient ? "Kekurangan:" : "Kembalian:" }}
            </span>
            <span
              class="font-mono font-extrabold"
              :class="isSingleCashInsufficient ? 'text-error' : 'text-success'"
            >
              {{
                isSingleCashInsufficient
                  ? formatRupiah(Number(singleForm.nominal || 0) - Number(singleForm.uangDiterima || 0))
                  : formatRupiah(singleKembalian)
              }}
            </span>
          </div>
        </div>

        <!-- Khusus NON-TUNAI: Channel/Bank, 4 Digit Kartu, & No. Referensi Wajib -->
        <div
          v-if="activeMethodConfig.isNonTunai"
          class="rounded-xl border border-info/30 bg-info/5 p-3 space-y-2.5"
        >
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-extrabold text-info uppercase tracking-wide">
              Detail {{ activeMethodConfig.label }}
            </span>
            <span class="text-[10px] font-semibold text-base-content/60">
              Bukti transaksi wajib
            </span>
          </div>

          <div
            v-if="activeMethodConfig.supportsProvider"
            class="grid grid-cols-1 gap-2"
            :class="activeMethodConfig.supportsCardLast4 ? 'sm:grid-cols-2' : ''"
          >
            <div class="space-y-1">
              <label class="text-[11px] font-bold text-base-content/75">
                Bank / Channel / EDC
              </label>
              <select
                v-model="singleForm.providerNonTunai"
                :disabled="isTutup || submitting"
                class="select select-bordered select-xs w-full rounded-xl text-xs bg-base-100"
              >
                <option value="">-- Pilih Channel (Opsional) --</option>
                <option
                  v-for="prov in activeMethodConfig.providerOptions"
                  :key="prov"
                  :value="prov"
                >
                  {{ prov }}
                </option>
              </select>
            </div>

            <div v-if="activeMethodConfig.supportsCardLast4" class="space-y-1">
              <label class="text-[11px] font-bold text-base-content/75">
                4 Digit Terakhir Kartu
              </label>
              <input
                v-model="singleForm.cardLast4"
                type="text"
                inputmode="numeric"
                maxlength="4"
                placeholder="cth: 4321"
                :disabled="isTutup || submitting"
                class="input input-bordered input-xs w-full rounded-xl text-xs font-mono bg-base-100"
              />
            </div>
          </div>

          <div v-if="singleForm.providerNonTunai === 'Lainnya'" class="space-y-1">
            <label class="text-[11px] font-bold text-base-content/75">
              Nama Bank / Provider Lainnya
            </label>
            <input
              v-model="singleForm.customProvider"
              type="text"
              placeholder="Tuliskan nama bank / e-wallet / mesin EDC..."
              class="input input-bordered input-xs w-full rounded-xl text-xs bg-base-100"
            />
          </div>

          <div class="space-y-1">
            <label class="text-[11px] font-bold text-base-content/80">
              {{ activeMethodConfig.referenceLabel }}
              <span v-if="activeMethodConfig.requiresReference" class="text-error">*</span>
            </label>
            <input
              v-model="singleForm.noReferensi"
              type="text"
              :required="activeMethodConfig.requiresReference"
              :placeholder="activeMethodConfig.referencePlaceholder"
              :disabled="isTutup || submitting"
              class="input input-bordered input-sm w-full rounded-xl text-xs font-mono bg-base-100"
            />
          </div>
        </div>

        <!-- No Referensi Opsional untuk Tunai -->
        <div v-else class="space-y-1">
          <label class="text-[11px] font-bold text-base-content/70">
            {{ activeMethodConfig.referenceLabel }}
          </label>
          <input
            v-model="singleForm.noReferensi"
            type="text"
            :placeholder="activeMethodConfig.referencePlaceholder"
            :disabled="isTutup || submitting"
            class="input input-bordered input-sm w-full rounded-xl text-xs"
          />
        </div>

        <!-- Keterangan -->
        <div class="space-y-1">
          <label class="text-[11px] font-bold text-base-content/70">
            Keterangan
          </label>
          <input
            v-model="singleForm.keterangan"
            type="text"
            placeholder="Catatan pembayaran / cicilan..."
            :disabled="isTutup || submitting"
            class="input input-bordered input-sm w-full rounded-xl text-xs"
          />
        </div>

        <!-- Validasi Inline -->
        <div
          v-if="singleValidationError"
          class="p-2.5 rounded-xl bg-error/10 border border-error/25 text-[11px] text-error font-semibold flex items-start gap-1.5"
        >
          <AlertCircle class="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{{ singleValidationError }}</span>
        </div>

        <button
          type="submit"
          class="btn btn-primary btn-sm w-full rounded-xl font-bold gap-2"
          :disabled="submitting || Boolean(singleValidationError)"
        >
          <ReceiptText class="w-4 h-4" />
          <span>
            {{
              submitting
                ? "Memproses..."
                : isPartialDraft
                  ? "Proses Pembayaran Partial & Cetak Kwitansi"
                  : `Proses ${getOptionLabel(JENIS_TRANSAKSI_BILLING_OPTIONS, singleForm.jenisTransaksi)}`
            }}
          </span>
        </button>
      </form>

      <!-- ==================== MODE 2: SPLIT MULTI-METODE ==================== -->
      <form v-else class="space-y-3" @submit.prevent="handleSubmitSplit">
        <div class="flex items-center justify-between">
          <span class="text-[11px] font-bold text-base-content/75">
            Daftar Metode Pembayaran ({{ splitLegs.length }})
          </span>
          <button
            type="button"
            class="btn btn-xs btn-outline btn-primary rounded-lg gap-1 font-bold"
            :disabled="splitLegs.length >= 5 || submitting"
            @click="addSplitLeg"
          >
            <Plus class="w-3.5 h-3.5" />
            <span>Tambah Metode</span>
          </button>
        </div>

        <div class="space-y-2.5 max-h-[430px] overflow-y-auto pr-0.5">
          <div
            v-for="(leg, idx) in splitLegs"
            :key="leg.tempId"
            class="p-3 rounded-xl border border-base-content/15 bg-base-200/30 space-y-2"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-extrabold text-primary">
                Pembayaran #{{ idx + 1 }}
              </span>
              <div class="flex items-center gap-1.5">
                <button
                  v-if="splitUnallocated > 0"
                  type="button"
                  class="text-[10px] font-bold text-primary hover:underline"
                  @click="fillRemainingToLeg(leg)"
                >
                  + Isi Sisa ({{ formatRupiah(splitUnallocated) }})
                </button>
                <button
                  v-if="splitLegs.length > 1"
                  type="button"
                  class="btn btn-ghost btn-xs text-error px-1"
                  title="Hapus baris"
                  @click="removeSplitLeg(leg.tempId)"
                >
                  <Trash2 class="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                v-model="leg.metodeBayar"
                :disabled="submitting"
                class="select select-bordered select-xs w-full rounded-xl text-xs font-semibold bg-base-100"
                @change="handleSplitMethodChange(leg)"
              >
                <option
                  v-for="opt in splitMethodOptions"
                  :key="opt.value"
                  :value="opt.value"
                >
                  {{ opt.label }}
                </option>
              </select>

              <InputRupiah
                :model-value="leg.nominal"
                :min="1"
                :disabled="submitting"
                input-class="input input-bordered input-xs w-full rounded-xl text-xs font-mono font-bold bg-base-100"
                @update:model-value="(val) => handleSplitNominalChange(leg, val)"
              />
            </div>

            <!-- Sub-detail per leg -->
            <div
              v-if="getMetodePembayaranConfig(leg.metodeBayar).requiresCashReceived"
              class="grid grid-cols-2 gap-2 items-center pt-0.5"
            >
              <span class="text-[10px] font-bold text-base-content/70">
                Uang Diterima Tunai:
              </span>
              <InputRupiah
                v-model="leg.uangDiterima"
                :min="0"
                :disabled="submitting"
                input-class="input input-bordered input-xs w-full rounded-xl text-xs font-mono bg-base-100"
              />
            </div>

            <div v-else class="space-y-1.5 pt-0.5">
              <div
                v-if="getMetodePembayaranConfig(leg.metodeBayar).supportsProvider"
                class="grid grid-cols-2 gap-1.5"
              >
                <select
                  v-model="leg.providerNonTunai"
                  :disabled="submitting"
                  class="select select-bordered select-xs w-full rounded-xl text-[11px] bg-base-100"
                >
                  <option value="">Channel / Bank</option>
                  <option
                    v-for="prov in getMetodePembayaranConfig(leg.metodeBayar).providerOptions"
                    :key="prov"
                    :value="prov"
                  >
                    {{ prov }}
                  </option>
                </select>
                <input
                  v-if="getMetodePembayaranConfig(leg.metodeBayar).supportsCardLast4"
                  v-model="leg.cardLast4"
                  type="text"
                  inputmode="numeric"
                  maxlength="4"
                  placeholder="4 digit kartu"
                  :disabled="submitting"
                  class="input input-bordered input-xs w-full rounded-xl text-[11px] font-mono bg-base-100"
                />
              </div>

              <input
                v-if="leg.providerNonTunai === 'Lainnya'"
                v-model="leg.customProvider"
                type="text"
                placeholder="Nama bank / channel..."
                class="input input-bordered input-xs w-full rounded-xl text-[11px] bg-base-100"
              />

              <input
                v-model="leg.noReferensi"
                type="text"
                required
                :placeholder="`${getMetodePembayaranConfig(leg.metodeBayar).referenceLabel} *`"
                :disabled="submitting"
                class="input input-bordered input-xs w-full rounded-xl text-[11px] font-mono bg-base-100"
              />
            </div>
          </div>
        </div>

        <!-- Ringkasan Split -->
        <div class="rounded-xl bg-base-200/50 border border-base-content/10 p-3 space-y-1 text-xs">
          <div class="flex justify-between">
            <span class="text-base-content/65">Sisa Tagihan Pasien</span>
            <span class="font-mono font-bold">{{ formatRupiah(sisaTagihan) }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-base-content/65">Total Dibayar Split</span>
            <span class="font-mono font-extrabold text-primary">
              {{ formatRupiah(splitTotalAllocated) }}
            </span>
          </div>
          <div class="flex justify-between pt-1 border-t border-base-content/10">
            <span class="font-bold">Sisa Setelah Split</span>
            <span
              class="font-mono font-extrabold"
              :class="splitUnallocated > 0 ? 'text-warning' : 'text-success'"
            >
              {{ formatRupiah(splitUnallocated) }}
            </span>
          </div>
        </div>

        <div
          v-if="splitValidationError"
          class="p-2.5 rounded-xl bg-error/10 border border-error/25 text-[11px] text-error font-semibold flex items-start gap-1.5"
        >
          <AlertCircle class="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{{ splitValidationError }}</span>
        </div>

        <button
          type="submit"
          class="btn btn-primary btn-sm w-full rounded-xl font-bold gap-2"
          :disabled="submitting || Boolean(splitValidationError)"
        >
          <Split class="w-4 h-4" />
          <span>
            {{
              submitting
                ? "Memproses Split..."
                : `Proses ${splitLegs.length} Pembayaran (${formatRupiah(splitTotalAllocated)})`
            }}
          </span>
        </button>
      </form>
    </template>
  </div>
</template>
