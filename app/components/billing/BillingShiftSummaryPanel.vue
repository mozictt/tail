<script setup lang="ts">
import {
  BadgeDollarSign,
  CheckCircle2,
  CreditCard,
  Layers,
  ReceiptText,
  Split,
  Wallet,
} from "lucide-vue-next";
import { useCurrency } from "@/composables/useCurrency";
import {
  StatusBillingTagihan,
  type BillingSummaryStats,
} from "@/types/simrs";

defineProps<{
  stats: BillingSummaryStats;
  activeStatusFilter?: StatusBillingTagihan | "";
}>();

const emit = defineEmits<{
  (e: "quick-status", status: StatusBillingTagihan | ""): void;
}>();

const { formatRupiah } = useCurrency();
</script>

<template>
  <div class="space-y-3.5">
    <!-- Ringkasan Statistik Kasir -->
    <div class="space-y-2.5">
      <div class="rounded-xl border border-base-content/10 bg-base-200/35 p-3 flex items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <ReceiptText class="w-4 h-4" />
          </div>
          <span class="text-[11px] font-bold text-base-content/70 uppercase">
            Total Billing
          </span>
        </div>
        <span class="text-base font-mono font-black text-right">
          {{ stats.totalTagihan }}
        </span>
      </div>

      <button
        type="button"
        class="w-full rounded-xl border p-3 flex items-center justify-between gap-3 transition text-left"
        :class="
          activeStatusFilter === StatusBillingTagihan.TERBUKA
            ? 'border-warning bg-warning/10'
            : 'border-base-content/10 bg-base-200/35 hover:border-warning/50'
        "
        @click="
          emit(
            'quick-status',
            activeStatusFilter === StatusBillingTagihan.TERBUKA
              ? ''
              : StatusBillingTagihan.TERBUKA,
          )
        "
      >
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-9 h-9 rounded-xl bg-warning/15 text-warning flex items-center justify-center shrink-0">
            <Wallet class="w-4 h-4" />
          </div>
          <div>
            <span class="text-[11px] font-bold text-base-content/70 uppercase block">
              Belum Lunas
            </span>
            <span class="text-[10px] text-base-content/55">Klik untuk filter cepat</span>
          </div>
        </div>
        <span class="text-base font-mono font-black text-warning text-right">
          {{ stats.jumlahBelumLunas }}
        </span>
      </button>

      <div class="rounded-xl border border-error/20 bg-error/5 p-3 flex items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-9 h-9 rounded-xl bg-error/10 text-error flex items-center justify-center shrink-0">
            <BadgeDollarSign class="w-4 h-4" />
          </div>
          <span class="text-[11px] font-bold text-base-content/70 uppercase">
            Total Sisa Piutang
          </span>
        </div>
        <span class="text-sm font-mono font-black text-error text-right">
          {{ formatRupiah(stats.totalSisaPiutangPasien) }}
        </span>
      </div>

      <div class="rounded-xl border border-success/20 bg-success/5 p-3 flex items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-9 h-9 rounded-xl bg-success/10 text-success flex items-center justify-center shrink-0">
            <CheckCircle2 class="w-4 h-4" />
          </div>
          <span class="text-[11px] font-bold text-base-content/70 uppercase">
            Penerimaan Hari Ini
          </span>
        </div>
        <span class="text-sm font-mono font-black text-success text-right">
          {{ formatRupiah(stats.pendapatanHariIni) }}
        </span>
      </div>
    </div>

    <!-- Shortcut Filter Status Partial / Lunas -->
    <div class="pt-3 border-t border-base-content/10 space-y-2">
      <div class="text-[11px] font-extrabold uppercase tracking-wider text-base-content/60">
        Akses Cepat Antrean
      </div>
      <div class="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          class="btn btn-xs rounded-lg font-bold"
          :class="
            activeStatusFilter === StatusBillingTagihan.SEBAGIAN
              ? 'btn-warning'
              : 'btn-ghost border border-base-content/10'
          "
          @click="
            emit(
              'quick-status',
              activeStatusFilter === StatusBillingTagihan.SEBAGIAN
                ? ''
                : StatusBillingTagihan.SEBAGIAN,
            )
          "
        >
          Dibayar Partial
        </button>
        <button
          type="button"
          class="btn btn-xs rounded-lg font-bold"
          :class="
            activeStatusFilter === StatusBillingTagihan.LUNAS
              ? 'btn-success text-white'
              : 'btn-ghost border border-base-content/10'
          "
          @click="
            emit(
              'quick-status',
              activeStatusFilter === StatusBillingTagihan.LUNAS
                ? ''
                : StatusBillingTagihan.LUNAS,
            )
          "
        >
          Sudah Lunas
        </button>
      </div>
    </div>

    <!-- Info Kapabilitas Loket -->
    <div class="pt-3 border-t border-base-content/10 space-y-2 text-[11px] text-base-content/65">
      <div class="font-extrabold uppercase tracking-wider text-base-content/60">
        Fitur Loket Kasir
      </div>
      <div class="flex items-start gap-2">
        <Layers class="w-3.5 h-3.5 text-warning shrink-0 mt-0.5" />
        <span>Mendukung pembayaran <strong>Partial</strong> (cicilan nominal / pilih item).</span>
      </div>
      <div class="flex items-start gap-2">
        <Split class="w-3.5 h-3.5 text-primary shrink-0 mt-0.5" />
        <span>Mendukung <strong>Split Multi-Metode</strong> dalam satu sesi.</span>
      </div>
      <div class="flex items-start gap-2">
        <CreditCard class="w-3.5 h-3.5 text-info shrink-0 mt-0.5" />
        <span>Mendukung <strong>Non-Tunai</strong> (QRIS, Transfer, EDC Debit/Kredit).</span>
      </div>
    </div>
  </div>
</template>
