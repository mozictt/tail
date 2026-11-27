<script setup lang="ts">
import { computed } from "vue";
import { Ban, Printer, ReceiptText } from "lucide-vue-next";
import { useCurrency } from "@/composables/useCurrency";
import { useDate } from "@/composables/useDate";
import {
  getMetodePembayaranConfig,
  getOptionLabel,
  JENIS_TRANSAKSI_BILLING_OPTIONS,
  METODE_PEMBAYARAN_BILLING_OPTIONS,
  StatusBillingPembayaran,
  type BillingPembayaranItem,
} from "@/types/simrs";

const props = withDefaults(
  defineProps<{
    pembayaranList?: BillingPembayaranItem[];
    canManage?: boolean;
  }>(),
  {
    pembayaranList: () => [],
    canManage: false,
  },
);

const emit = defineEmits<{
  (e: "print", kwitansi: BillingPembayaranItem): void;
  (e: "void", kwitansi: BillingPembayaranItem): void;
}>();

const { formatRupiah } = useCurrency();
const { formatDateTime } = useDate();

const totalPembayaranSukses = computed(() =>
  props.pembayaranList
    .filter((p) => p.statusPembayaran === StatusBillingPembayaran.SUKSES)
    .reduce((sum, p) => sum + Number(p.nominal || 0), 0),
);
</script>

<template>
  <div class="bg-base-100 border border-base-content/10 rounded-2xl p-4 space-y-3">
    <div class="flex items-center justify-between gap-2">
      <h3 class="text-xs font-extrabold uppercase tracking-wider text-base-content/75 flex items-center gap-1.5">
        <ReceiptText class="w-4 h-4 text-primary" />
        <span>Riwayat Kwitansi ({{ pembayaranList.length }})</span>
      </h3>
      <span
        v-if="pembayaranList.length > 0"
        class="text-[11px] font-mono font-bold text-success"
      >
        {{ formatRupiah(totalPembayaranSukses) }}
      </span>
    </div>

    <div
      v-if="pembayaranList.length === 0"
      class="py-6 text-center text-xs text-base-content/55 border border-dashed border-base-content/15 rounded-xl"
    >
      Belum ada pembayaran tercatat.
    </div>

    <div v-else class="space-y-2.5">
      <div
        v-for="pay in pembayaranList"
        :key="pay.id"
        class="p-3 rounded-xl border border-base-content/10 bg-base-200/30 space-y-1.5 text-xs"
        :class="
          pay.statusPembayaran === StatusBillingPembayaran.BATAL
            ? 'opacity-60'
            : ''
        "
      >
        <div class="flex items-center justify-between gap-2">
          <span class="font-mono font-extrabold text-primary">
            {{ pay.noKwitansi }}
          </span>
          <div class="flex items-center gap-1">
            <span
              class="badge badge-xs font-bold"
              :class="
                getMetodePembayaranConfig(pay.metodeBayar).isNonTunai
                  ? 'badge-info badge-outline'
                  : 'badge-ghost'
              "
            >
              {{ getMetodePembayaranConfig(pay.metodeBayar).shortLabel }}
            </span>
            <span
              class="badge badge-xs font-bold"
              :class="
                pay.statusPembayaran === StatusBillingPembayaran.SUKSES
                  ? 'badge-success'
                  : 'badge-error'
              "
            >
              {{ pay.statusPembayaran }}
            </span>
          </div>
        </div>

        <div class="flex items-center justify-between gap-2">
          <span class="font-semibold text-base-content/85">
            {{ getOptionLabel(JENIS_TRANSAKSI_BILLING_OPTIONS, pay.jenisTransaksi) }}
            •
            {{ getOptionLabel(METODE_PEMBAYARAN_BILLING_OPTIONS, pay.metodeBayar) }}
          </span>
          <span class="font-mono font-extrabold text-right">
            {{ formatRupiah(pay.nominal) }}
          </span>
        </div>

        <!-- Detail Tunai -->
        <div
          v-if="pay.metodeBayar === 'TUNAI' && Number(pay.uangDiterima) > 0"
          class="text-[11px] text-base-content/65 flex items-center justify-between"
        >
          <span>Diterima: {{ formatRupiah(pay.uangDiterima) }}</span>
          <span>Kembali: {{ formatRupiah(pay.uangKembalian) }}</span>
        </div>

        <!-- Detail Non-Tunai: Nomor Referensi / Approval -->
        <div
          v-if="pay.noReferensi"
          class="text-[11px] bg-base-100/80 border border-base-content/10 rounded-lg px-2 py-1 flex items-center justify-between gap-2"
        >
          <span class="text-base-content/60">No. Ref / Approval:</span>
          <span class="font-mono font-bold text-base-content truncate">
            {{ pay.noReferensi }}
          </span>
        </div>

        <div
          v-if="pay.keterangan"
          class="text-[11px] text-base-content/70 break-words"
        >
          {{ pay.keterangan }}
        </div>

        <div class="text-[11px] text-base-content/60">
          {{ formatDateTime(pay.waktuBayar) }}
          <span v-if="pay.namaKasirSnapshot">
            • Kasir: {{ pay.namaKasirSnapshot }}
          </span>
        </div>

        <div
          v-if="pay.statusPembayaran === StatusBillingPembayaran.BATAL && pay.alasanBatal"
          class="text-[11px] text-error"
        >
          Alasan Batal: {{ pay.alasanBatal }}
        </div>

        <div class="flex items-center justify-end gap-1.5 pt-1">
          <button
            type="button"
            class="btn btn-xs btn-ghost border border-base-content/10 rounded-lg gap-1"
            @click="emit('print', pay)"
          >
            <Printer class="w-3 h-3" />
            <span>Cetak</span>
          </button>
          <button
            v-if="
              canManage &&
              pay.statusPembayaran === StatusBillingPembayaran.SUKSES
            "
            type="button"
            class="btn btn-xs btn-ghost text-error rounded-lg gap-1"
            @click="emit('void', pay)"
          >
            <Ban class="w-3 h-3" />
            <span>Batal</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
