<script setup lang="ts">
import { computed } from "vue";
import {
  AlertTriangle,
  CheckCircle2,
  Coins,
  FlaskConical,
  Printer,
  UserRound,
  XCircle,
} from "lucide-vue-next";
import { useCurrency } from "@/composables/useCurrency";
import { useDate } from "@/composables/useDate";
import {
  calculateAgeLabel,
  getOptionLabel,
  getStatusKunjunganBadgeClass,
  getStatusPembayaranBadgeClass,
  getStatusPenunjangLabBadgeClass,
  STATUS_KUNJUNGAN_OPTIONS,
  STATUS_PEMBAYARAN_KUNJUNGAN_OPTIONS,
  STATUS_PENUNJANG_LAB_OPTIONS,
  StatusPenunjangLab,
  type PenunjangLabEligibleKunjunganItem,
  type PenunjangLabOrderItem,
} from "@/types/simrs";

export interface LabLiveProgressStats {
  totalParameters: number;
  filledParameters: number;
  abnormalCount: number;
  criticalCount: number;
  totalTarif: number;
  totalJasaDokter: number;
  totalJasaNakes: number;
}

const props = withDefaults(
  defineProps<{
    modeType: "create" | "order";
    kunjungan?: PenunjangLabEligibleKunjunganItem | null;
    order?: PenunjangLabOrderItem | null;
    liveStats: LabLiveProgressStats;
    visitHistoryOrders?: PenunjangLabOrderItem[];
    canManage?: boolean;
    verifying?: boolean;
    printing?: boolean;
  }>(),
  {
    kunjungan: null,
    order: null,
    visitHistoryOrders: () => [],
    canManage: false,
    verifying: false,
    printing: false,
  },
);

const emit = defineEmits<{
  (e: "print"): void;
  (e: "verify"): void;
  (e: "cancel-order"): void;
  (e: "select-history-order", ord: PenunjangLabOrderItem): void;
}>();

const { formatRupiah } = useCurrency();
const { formatDateTime } = useDate();

const patientInfo = computed(() => {
  if (props.modeType === "order" && props.order) {
    const p = props.order.pasien;
    const pen = props.order.pendaftaran;
    return {
      nama: p?.penduduk?.namaLengkap || "-",
      noRm: p?.noRm || "-",
      gender: p?.penduduk?.jenisKelamin || "-",
      umur: calculateAgeLabel(p?.penduduk?.tanggalLahir),
      noReg: pen?.noRegistrasi || "-",
      unit: props.order.unitPengirim?.nama || "-",
      penjamin: pen?.namaPenjaminSnapshot || "Umum",
      kelas: pen?.kelasSaatIni?.nama || "Non-Kelas",
      statusKunjungan: pen?.statusKunjungan,
      statusPembayaran: props.order.statusPembayaran || "BELUM_BAYAR",
    };
  }
  if (props.kunjungan) {
    const k = props.kunjungan;
    const p = k.pasien;
    return {
      nama: p?.penduduk?.namaLengkap || "-",
      noRm: p?.noRm || "-",
      gender: p?.penduduk?.jenisKelamin || "-",
      umur: calculateAgeLabel(p?.penduduk?.tanggalLahir),
      noReg: k.noRegistrasi,
      unit: k.unitSaatIni?.nama || "-",
      penjamin: k.namaPenjaminSnapshot || "Umum",
      kelas: k.kelasSaatIni?.nama || "Non-Kelas",
      statusKunjungan: k.statusKunjungan,
      statusPembayaran: k.statusPembayaran || "BELUM_BAYAR",
    };
  }
  return null;
});

const progressPercent = computed(() => {
  if (props.liveStats.totalParameters <= 0) return 0;
  return Math.min(
    100,
    Math.round(
      (props.liveStats.filledParameters / props.liveStats.totalParameters) * 100,
    ),
  );
});

const otherVisitOrders = computed(() =>
  props.visitHistoryOrders.filter(
    (item) => !props.order || item.id !== props.order.id,
  ),
);

const canVerifyOrder = computed(() =>
  Boolean(
    props.canManage &&
      props.modeType === "order" &&
      props.order &&
      (props.order.statusLab === StatusPenunjangLab.SELESAI_INPUT ||
        props.order.statusLab === StatusPenunjangLab.DIPROSES),
  ),
);

const canCancelOrder = computed(() =>
  Boolean(
    props.canManage &&
      props.modeType === "order" &&
      props.order &&
      props.order.statusLab !== StatusPenunjangLab.TERVERIFIKASI &&
      props.order.statusLab !== StatusPenunjangLab.BATAL,
  ),
);
</script>

<template>
  <div class="space-y-3.5 text-xs">
    <!-- Identitas Pasien -->
    <div
      v-if="patientInfo"
      class="rounded-xl border border-base-content/10 bg-base-200/35 p-3 space-y-2"
    >
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <div class="font-extrabold text-sm text-base-content flex items-center gap-1.5 truncate">
            <UserRound class="w-4 h-4 text-primary shrink-0" />
            <span class="truncate">{{ patientInfo.nama }}</span>
          </div>
          <div class="text-[11px] text-base-content/65 font-mono mt-0.5">
            RM: {{ patientInfo.noRm }} • {{ patientInfo.gender }} • {{ patientInfo.umur }}
          </div>
        </div>
        <span
          v-if="modeType === 'order' && order"
          class="px-2 py-0.5 rounded-md border text-[10px] font-bold shrink-0"
          :class="getStatusPenunjangLabBadgeClass(order.statusLab)"
        >
          {{ getOptionLabel(STATUS_PENUNJANG_LAB_OPTIONS, order.statusLab) }}
        </span>
      </div>

      <div class="pt-2 border-t border-base-content/10 space-y-1 text-[11px]">
        <div class="flex justify-between gap-2">
          <span class="text-base-content/60">No. Registrasi</span>
          <span class="font-mono font-bold">{{ patientInfo.noReg }}</span>
        </div>
        <div class="flex justify-between gap-2">
          <span class="text-base-content/60">Unit / Kelas</span>
          <span class="font-semibold text-right truncate">
            {{ patientInfo.unit }} • {{ patientInfo.kelas }}
          </span>
        </div>
        <div class="flex justify-between gap-2">
          <span class="text-base-content/60">Penjamin</span>
          <span class="font-semibold text-right truncate">{{ patientInfo.penjamin }}</span>
        </div>
      </div>

      <div class="flex flex-wrap gap-1 pt-1">
        <span
          v-if="patientInfo.statusKunjungan"
          class="px-2 py-0.5 rounded-md border text-[10px] font-bold"
          :class="getStatusKunjunganBadgeClass(patientInfo.statusKunjungan)"
        >
          {{ getOptionLabel(STATUS_KUNJUNGAN_OPTIONS, patientInfo.statusKunjungan) }}
        </span>
        <span
          class="px-2 py-0.5 rounded-md border text-[10px] font-bold"
          :class="getStatusPembayaranBadgeClass(patientInfo.statusPembayaran)"
        >
          {{ getOptionLabel(STATUS_PEMBAYARAN_KUNJUNGAN_OPTIONS, patientInfo.statusPembayaran) }}
        </span>
      </div>
    </div>

    <!-- Progress Parameter & Peringatan Nilai Kritis/Abnormal -->
    <div class="rounded-xl border border-base-content/10 bg-base-200/35 p-3 space-y-2">
      <div class="flex items-center justify-between">
        <span class="font-bold text-base-content/75">Progress Input Parameter</span>
        <span class="font-mono font-extrabold text-primary">
          {{ liveStats.filledParameters }}/{{ liveStats.totalParameters }}
        </span>
      </div>
      <progress
        class="progress progress-primary w-full h-2"
        :value="progressPercent"
        max="100"
      />
      <div class="grid grid-cols-2 gap-2 pt-1">
        <div
          class="rounded-lg px-2.5 py-1.5 border flex items-center justify-between"
          :class="
            liveStats.abnormalCount > 0
              ? 'border-warning/35 bg-warning/10 text-warning'
              : 'border-base-content/10 bg-base-100 text-base-content/60'
          "
        >
          <span class="font-semibold text-[11px]">Abnormal</span>
          <span class="font-mono font-black">{{ liveStats.abnormalCount }}</span>
        </div>
        <div
          class="rounded-lg px-2.5 py-1.5 border flex items-center justify-between"
          :class="
            liveStats.criticalCount > 0
              ? 'border-error/35 bg-error/10 text-error'
              : 'border-base-content/10 bg-base-100 text-base-content/60'
          "
        >
          <span class="font-semibold text-[11px] inline-flex items-center gap-1">
            <AlertTriangle v-if="liveStats.criticalCount > 0" class="w-3 h-3" />
            Kritis
          </span>
          <span class="font-mono font-black">{{ liveStats.criticalCount }}</span>
        </div>
      </div>
    </div>

    <!-- Estimasi Tarif & Jasa -->
    <div class="rounded-xl border border-primary/20 bg-primary/5 p-3 space-y-1.5">
      <div class="font-extrabold text-[11px] uppercase tracking-wider text-primary flex items-center gap-1.5">
        <Coins class="w-3.5 h-3.5" />
        <span>Ringkasan Tarif &amp; Jasa</span>
      </div>
      <div class="flex justify-between text-[11px]">
        <span class="text-base-content/65">Total Jasa Dokter</span>
        <span class="font-mono font-bold text-right">
          {{ formatRupiah(liveStats.totalJasaDokter) }}
        </span>
      </div>
      <div class="flex justify-between text-[11px]">
        <span class="text-base-content/65">Total Jasa Nakes</span>
        <span class="font-mono font-bold text-right">
          {{ formatRupiah(liveStats.totalJasaNakes) }}
        </span>
      </div>
      <div class="flex justify-between pt-1.5 border-t border-primary/15 text-xs">
        <span class="font-bold">Total Tarif Lab</span>
        <span class="font-mono font-black text-primary text-right">
          {{ formatRupiah(liveStats.totalTarif) }}
        </span>
      </div>
    </div>

    <!-- Aksi Cepat Order (khusus mode Order Existing) -->
    <div v-if="modeType === 'order' && order" class="space-y-2">
      <button
        type="button"
        class="btn btn-sm btn-outline btn-primary w-full rounded-xl font-bold gap-1.5"
        :disabled="printing"
        @click="emit('print')"
      >
        <span v-if="printing" class="loading loading-spinner loading-xs" />
        <Printer v-else class="w-4 h-4" />
        <span>Cetak Hasil Lab (LIS)</span>
      </button>

      <button
        v-if="canVerifyOrder"
        type="button"
        class="btn btn-sm btn-success text-white w-full rounded-xl font-bold gap-1.5"
        :disabled="verifying"
        @click="emit('verify')"
      >
        <span v-if="verifying" class="loading loading-spinner loading-xs" />
        <CheckCircle2 v-else class="w-4 h-4" />
        <span>Verifikasi Hasil Lab</span>
      </button>

      <button
        v-if="canCancelOrder"
        type="button"
        class="btn btn-xs btn-ghost text-error w-full rounded-xl font-bold gap-1"
        @click="emit('cancel-order')"
      >
        <XCircle class="w-3.5 h-3.5" />
        <span>Batalkan Order</span>
      </button>
    </div>

    <!-- Riwayat Order Lab Lain pada Kunjungan Ini -->
    <div
      v-if="otherVisitOrders.length > 0"
      class="pt-3 border-t border-base-content/10 space-y-2"
    >
      <div class="text-[11px] font-extrabold uppercase tracking-wider text-base-content/60 flex items-center gap-1.5">
        <FlaskConical class="w-3.5 h-3.5 text-primary" />
        <span>Order Lab Lain di Kunjungan Ini ({{ otherVisitOrders.length }})</span>
      </div>
      <div class="space-y-1.5">
        <button
          v-for="hist in otherVisitOrders"
          :key="hist.id"
          type="button"
          class="w-full text-left p-2.5 rounded-xl border border-base-content/10 bg-base-100 hover:border-primary/40 transition space-y-1"
          @click="emit('select-history-order', hist)"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="font-mono font-bold text-[11px] text-primary">
              {{ hist.noLab }}
            </span>
            <span
              class="text-[10px] font-bold px-1.5 py-0.5 rounded border"
              :class="getStatusPenunjangLabBadgeClass(hist.statusLab)"
            >
              {{ getOptionLabel(STATUS_PENUNJANG_LAB_OPTIONS, hist.statusLab) }}
            </span>
          </div>
          <div class="text-[11px] text-base-content/70 truncate">
            {{ (hist.itemNames || []).join(", ") || "-" }}
          </div>
          <div class="text-[10px] text-base-content/50">
            {{ formatDateTime(hist.waktuOrder) }}
          </div>
        </button>
      </div>
    </div>
  </div>
</template>
