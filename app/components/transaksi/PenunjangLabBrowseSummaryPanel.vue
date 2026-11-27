<script setup lang="ts">
import { computed } from "vue";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FlaskConical,
  Microscope,
  UserCheck,
} from "lucide-vue-next";
import { useCurrency } from "@/composables/useCurrency";
import {
  StatusPenunjangLab,
  type PenunjangLabOrderItem,
} from "@/types/simrs";
import type { PenunjangLabTab } from "@/components/transaksi/PenunjangLabFilterPanel.vue";

const props = defineProps<{
  activeTab: PenunjangLabTab;
  eligibleTotalItems: number;
  orderTotalItems: number;
  orderItems: PenunjangLabOrderItem[];
  activeOrderStatus?: StatusPenunjangLab | "";
}>();

const emit = defineEmits<{
  (e: "switch-tab", tab: PenunjangLabTab): void;
  (e: "quick-order-status", status: StatusPenunjangLab | ""): void;
}>();

const { formatRupiah } = useCurrency();

const pageOrderStats = computed(() => {
  let diproses = 0;
  let siapVerif = 0;
  let terverifikasi = 0;
  let kritisCount = 0;
  let totalNilai = 0;

  for (const ord of props.orderItems) {
    if (ord.statusLab === StatusPenunjangLab.DIPROSES) diproses += 1;
    else if (ord.statusLab === StatusPenunjangLab.SELESAI_INPUT) siapVerif += 1;
    else if (ord.statusLab === StatusPenunjangLab.TERVERIFIKASI) terverifikasi += 1;
    if ((ord.jumlahKritis ?? 0) > 0) kritisCount += 1;
    if (ord.statusLab !== StatusPenunjangLab.BATAL) {
      totalNilai += Number(ord.totalTarif || 0);
    }
  }

  return { diproses, siapVerif, terverifikasi, kritisCount, totalNilai };
});
</script>

<template>
  <div class="space-y-3.5">
    <!-- Ringkasan Antrean -->
    <div class="space-y-2.5">
      <button
        type="button"
        class="w-full rounded-xl border p-3 flex items-center justify-between gap-3 transition text-left"
        :class="
          activeTab === 'eligible'
            ? 'border-primary bg-primary/10'
            : 'border-base-content/10 bg-base-200/35 hover:border-primary/40'
        "
        @click="emit('switch-tab', 'eligible')"
      >
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
            <UserCheck class="w-4 h-4" />
          </div>
          <div>
            <span class="text-[11px] font-bold text-base-content/70 uppercase block">
              Pasien Eligible
            </span>
            <span class="text-[10px] text-base-content/55">Siap input order lab</span>
          </div>
        </div>
        <span class="text-base font-mono font-black text-primary text-right">
          {{ eligibleTotalItems }}
        </span>
      </button>

      <button
        type="button"
        class="w-full rounded-xl border p-3 flex items-center justify-between gap-3 transition text-left"
        :class="
          activeTab === 'orders'
            ? 'border-info bg-info/10'
            : 'border-base-content/10 bg-base-200/35 hover:border-info/40'
        "
        @click="emit('switch-tab', 'orders')"
      >
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-9 h-9 rounded-xl bg-info/15 text-info flex items-center justify-center shrink-0">
            <FlaskConical class="w-4 h-4" />
          </div>
          <div>
            <span class="text-[11px] font-bold text-base-content/70 uppercase block">
              Total Order Lab
            </span>
            <span class="text-[10px] text-base-content/55">Riwayat &amp; hasil pemeriksaan</span>
          </div>
        </div>
        <span class="text-base font-mono font-black text-info text-right">
          {{ orderTotalItems }}
        </span>
      </button>
    </div>

    <!-- Breakdown Status Order pada Halaman Aktif -->
    <div class="pt-3 border-t border-base-content/10 space-y-2">
      <div class="text-[11px] font-extrabold uppercase tracking-wider text-base-content/60">
        Ringkasan Order Halaman Ini
      </div>

      <div class="grid grid-cols-2 gap-2 text-xs">
        <button
          type="button"
          class="p-2.5 rounded-xl border text-left transition"
          :class="
            activeOrderStatus === StatusPenunjangLab.DIPROSES
              ? 'border-warning bg-warning/10'
              : 'border-base-content/10 bg-base-200/30 hover:border-warning/40'
          "
          @click="
            emit(
              'quick-order-status',
              activeOrderStatus === StatusPenunjangLab.DIPROSES
                ? ''
                : StatusPenunjangLab.DIPROSES,
            )
          "
        >
          <div class="flex items-center justify-between">
            <Clock class="w-3.5 h-3.5 text-warning" />
            <span class="font-mono font-black text-warning">{{ pageOrderStats.diproses }}</span>
          </div>
          <div class="text-[11px] font-bold mt-1">Diproses</div>
        </button>

        <button
          type="button"
          class="p-2.5 rounded-xl border text-left transition"
          :class="
            activeOrderStatus === StatusPenunjangLab.SELESAI_INPUT
              ? 'border-info bg-info/10'
              : 'border-base-content/10 bg-base-200/30 hover:border-info/40'
          "
          @click="
            emit(
              'quick-order-status',
              activeOrderStatus === StatusPenunjangLab.SELESAI_INPUT
                ? ''
                : StatusPenunjangLab.SELESAI_INPUT,
            )
          "
        >
          <div class="flex items-center justify-between">
            <ClipboardCheck class="w-3.5 h-3.5 text-info" />
            <span class="font-mono font-black text-info">{{ pageOrderStats.siapVerif }}</span>
          </div>
          <div class="text-[11px] font-bold mt-1">Siap Verifikasi</div>
        </button>

        <button
          type="button"
          class="p-2.5 rounded-xl border text-left transition"
          :class="
            activeOrderStatus === StatusPenunjangLab.TERVERIFIKASI
              ? 'border-success bg-success/10'
              : 'border-base-content/10 bg-base-200/30 hover:border-success/40'
          "
          @click="
            emit(
              'quick-order-status',
              activeOrderStatus === StatusPenunjangLab.TERVERIFIKASI
                ? ''
                : StatusPenunjangLab.TERVERIFIKASI,
            )
          "
        >
          <div class="flex items-center justify-between">
            <CheckCircle2 class="w-3.5 h-3.5 text-success" />
            <span class="font-mono font-black text-success">{{ pageOrderStats.terverifikasi }}</span>
          </div>
          <div class="text-[11px] font-bold mt-1">Terverifikasi</div>
        </button>

        <div class="p-2.5 rounded-xl border border-error/25 bg-error/5 text-left">
          <div class="flex items-center justify-between">
            <AlertTriangle class="w-3.5 h-3.5 text-error" />
            <span class="font-mono font-black text-error">{{ pageOrderStats.kritisCount }}</span>
          </div>
          <div class="text-[11px] font-bold mt-1">Nilai Kritis</div>
        </div>
      </div>

      <div class="rounded-xl bg-base-200/40 border border-base-content/10 p-3 flex items-center justify-between text-xs">
        <span class="text-base-content/65 font-semibold">Nilai Order Aktif</span>
        <span class="font-mono font-extrabold text-primary text-right">
          {{ formatRupiah(pageOrderStats.totalNilai) }}
        </span>
      </div>
    </div>

    <!-- Panduan Alur Singkat -->
    <div class="pt-3 border-t border-base-content/10 space-y-2 text-[11px] text-base-content/65">
      <div class="font-extrabold uppercase tracking-wider text-base-content/60 flex items-center gap-1.5">
        <Microscope class="w-3.5 h-3.5 text-primary" />
        <span>Alur Kerja Lab 3-Panel</span>
      </div>
      <p>1. Klik pasien pada daftar untuk langsung input pemeriksaan &amp; nilai parameter inline.</p>
      <p>2. Gunakan antrean di panel kiri untuk berpindah pasien/order tanpa menutup workspace.</p>
      <p>3. Pantau nilai normal/kritis, verifikasi hasil, lalu cetak lembar LIS dari panel kanan.</p>
    </div>
  </div>
</template>
