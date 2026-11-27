<script setup lang="ts">
import { computed } from "vue";
import { ReceiptText, RotateCcw, Search, X } from "lucide-vue-next";
import DateRangeFilterFields from "@/components/ui/DateRangeFilterFields.vue";
import Select2 from "@/components/ui/Select2.vue";
import { useDate } from "@/composables/useDate";
import {
  STATUS_BILLING_TAGIHAN_OPTIONS,
  StatusBillingTagihan,
  type UnitOptionItem,
} from "@/types/simrs";

const props = withDefaults(
  defineProps<{
    unitOptions: UnitOptionItem[];
    loading?: boolean;
  }>(),
  {
    loading: false,
  },
);

const search = defineModel<string>("search", { default: "" });
const statusBilling = defineModel<StatusBillingTagihan | "">("statusBilling", {
  default: "",
});
const unitId = defineModel<number | undefined>("unitId", {
  default: undefined,
});
const tanggalDari = defineModel<string>("tanggalDari", { default: "" });
const tanggalSampai = defineModel<string>("tanggalSampai", { default: "" });

const emit = defineEmits<{
  (e: "search-submit"): void;
  (e: "reset"): void;
}>();

const { formatDateForInput } = useDate();

const unitSelectOptions = computed(() =>
  props.unitOptions.map((u) => ({
    id: u.id,
    label: `${u.kode} — ${u.nama}`,
  })),
);

const hasActiveFilter = computed(() => {
  const today = formatDateForInput(new Date());
  return Boolean(
    search.value.trim() ||
      statusBilling.value ||
      unitId.value ||
      tanggalDari.value !== today ||
      tanggalSampai.value !== today,
  );
});

const quickStatusChips: Array<{
  value: StatusBillingTagihan | "";
  label: string;
}> = [
  { value: "", label: "Semua" },
  { value: StatusBillingTagihan.TERBUKA, label: "Terbuka" },
  { value: StatusBillingTagihan.SEBAGIAN, label: "Partial" },
  { value: StatusBillingTagihan.LUNAS, label: "Lunas" },
];
</script>

<template>
  <div class="space-y-4">
    <!-- Quick Status Pills -->
    <div class="rounded-xl border border-primary/20 bg-primary/5 p-3 space-y-2">
      <div class="text-[11px] font-bold text-primary flex items-center gap-1.5">
        <ReceiptText class="w-3.5 h-3.5 shrink-0" />
        <span>Filter Cepat Status Tagihan</span>
      </div>
      <div class="grid grid-cols-2 gap-1.5">
        <button
          v-for="chip in quickStatusChips"
          :key="chip.value || 'ALL'"
          type="button"
          class="btn btn-xs rounded-lg font-bold"
          :class="
            statusBilling === chip.value
              ? 'btn-primary shadow-xs'
              : 'btn-ghost bg-base-100 border border-base-content/10 text-base-content/75'
          "
          @click="statusBilling = chip.value"
        >
          {{ chip.label }}
        </button>
      </div>
    </div>

    <!-- Pencarian Cepat -->
    <div class="space-y-1.5">
      <label class="text-xs font-bold text-base-content/75 block">
        Cari Tagihan / Pasien
      </label>
      <div class="relative">
        <Search
          class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/40"
        />
        <input
          v-model="search"
          type="text"
          placeholder="No. Billing, No. Reg, No. RM, Nama..."
          class="input input-bordered input-sm w-full pl-9 pr-8 rounded-xl text-xs bg-base-100"
          @keyup.enter="emit('search-submit')"
        />
        <button
          v-if="search"
          type="button"
          class="absolute right-2 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-error p-0.5"
          aria-label="Hapus pencarian"
          @click="search = ''"
        >
          <X class="w-3.5 h-3.5" />
        </button>
      </div>
    </div>

    <!-- Status Lengkap -->
    <div class="space-y-1.5">
      <label class="text-xs font-bold text-base-content/75 block">
        Status Billing
      </label>
      <select
        v-model="statusBilling"
        class="select select-bordered select-sm w-full rounded-xl text-xs bg-base-100"
      >
        <option value="">Semua Status Billing</option>
        <option
          v-for="opt in STATUS_BILLING_TAGIHAN_OPTIONS"
          :key="opt.value"
          :value="opt.value"
        >
          {{ opt.label }}
        </option>
      </select>
    </div>

    <!-- Unit Layanan -->
    <div class="space-y-1.5">
      <label class="text-xs font-bold text-base-content/75 block">
        Unit Layanan
      </label>
      <Select2
        v-model="unitId"
        :options="unitSelectOptions"
        label-key="label"
        value-key="id"
        placeholder="Semua Unit"
        search-placeholder="Cari nama/kode unit..."
        :show-default-option="true"
        default-option-text="Semua Unit"
      />
    </div>

    <!-- Rentang Tanggal Kunjungan -->
    <DateRangeFilterFields
      v-model:from="tanggalDari"
      v-model:to="tanggalSampai"
      label="Rentang Tanggal"
    />

    <!-- Tombol Reset -->
    <button
      type="button"
      class="btn btn-sm btn-ghost w-full border border-base-content/10 rounded-xl gap-1.5 font-bold"
      :disabled="loading || !hasActiveFilter"
      @click="emit('reset')"
    >
      <RotateCcw class="w-3.5 h-3.5" />
      <span>Reset Filter</span>
    </button>
  </div>
</template>
