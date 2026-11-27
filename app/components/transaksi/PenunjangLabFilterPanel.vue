<script setup lang="ts">
import { computed } from "vue";
import { FlaskConical, RotateCcw, Search, UserCheck, X } from "lucide-vue-next";
import DateRangeFilterFields from "@/components/ui/DateRangeFilterFields.vue";
import Select2 from "@/components/ui/Select2.vue";
import { useDate } from "@/composables/useDate";
import {
  STATUS_PENUNJANG_LAB_OPTIONS,
  StatusPenunjangLab,
  type UnitOptionItem,
} from "@/types/simrs";

export type PenunjangLabTab = "eligible" | "orders";

const props = withDefaults(
  defineProps<{
    activeTab: PenunjangLabTab;
    unitOptions: UnitOptionItem[];
    loading?: boolean;
  }>(),
  {
    loading: false,
  },
);

// Models untuk Tab 1: Pasien Eligible
const eligibleSearch = defineModel<string>("eligibleSearch", { default: "" });
const eligibleFilterMode = defineModel<"ALL" | "DIPERIKSA" | "BELUM_BAYAR">(
  "eligibleFilterMode",
  { default: "ALL" },
);
const eligibleUnitId = defineModel<number | "">("eligibleUnitId", {
  default: "",
});
const eligibleTanggalDari = defineModel<string>("eligibleTanggalDari", {
  default: "",
});
const eligibleTanggalSampai = defineModel<string>("eligibleTanggalSampai", {
  default: "",
});

// Models untuk Tab 2: Daftar Order & Hasil
const orderSearch = defineModel<string>("orderSearch", { default: "" });
const orderStatusFilter = defineModel<StatusPenunjangLab | "">(
  "orderStatusFilter",
  { default: "" },
);
const orderOnlyCito = defineModel<boolean>("orderOnlyCito", { default: false });
const orderTanggalDari = defineModel<string>("orderTanggalDari", {
  default: "",
});
const orderTanggalSampai = defineModel<string>("orderTanggalSampai", {
  default: "",
});

const emit = defineEmits<{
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
  if (props.activeTab === "eligible") {
    return Boolean(
      eligibleSearch.value.trim() ||
        eligibleFilterMode.value !== "ALL" ||
        eligibleUnitId.value ||
        eligibleTanggalDari.value !== today ||
        eligibleTanggalSampai.value !== today,
    );
  }
  return Boolean(
    orderSearch.value.trim() ||
      orderStatusFilter.value ||
      orderOnlyCito.value ||
      orderTanggalDari.value !== today ||
      orderTanggalSampai.value !== today,
  );
});

const eligibleModeChips: Array<{
  value: "ALL" | "DIPERIKSA" | "BELUM_BAYAR";
  label: string;
}> = [
  { value: "ALL", label: "Semua" },
  { value: "DIPERIKSA", label: "Diperiksa" },
  { value: "BELUM_BAYAR", label: "Belum Bayar" },
];

const orderStatusChips: Array<{
  value: StatusPenunjangLab | "";
  label: string;
}> = [
  { value: "", label: "Semua" },
  { value: StatusPenunjangLab.DIPROSES, label: "Diproses" },
  { value: StatusPenunjangLab.SELESAI_INPUT, label: "Siap Verif" },
  { value: StatusPenunjangLab.TERVERIFIKASI, label: "Terverifikasi" },
];
</script>

<template>
  <div class="space-y-4">
    <!-- TAB 1: FILTER PASIEN ELIGIBLE -->
    <template v-if="activeTab === 'eligible'">
      <div class="rounded-xl border border-primary/20 bg-primary/5 p-3 space-y-2">
        <div class="text-[11px] font-bold text-primary flex items-center gap-1.5">
          <UserCheck class="w-3.5 h-3.5 shrink-0" />
          <span>Filter Cepat Status Kunjungan</span>
        </div>
        <div class="grid grid-cols-3 gap-1">
          <button
            v-for="chip in eligibleModeChips"
            :key="chip.value"
            type="button"
            class="btn btn-xs rounded-lg font-bold"
            :class="
              eligibleFilterMode === chip.value
                ? 'btn-primary shadow-xs'
                : 'btn-ghost bg-base-100 border border-base-content/10 text-base-content/75'
            "
            @click="eligibleFilterMode = chip.value"
          >
            {{ chip.label }}
          </button>
        </div>
      </div>

      <div class="space-y-1.5">
        <label class="text-xs font-bold text-base-content/75 block">
          Cari Pasien / Registrasi
        </label>
        <div class="relative">
          <Search
            class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/40"
          />
          <input
            v-model="eligibleSearch"
            type="text"
            placeholder="No. RM, No. Reg, Nama, NIK..."
            class="input input-bordered input-sm w-full pl-9 pr-8 rounded-xl text-xs bg-base-100"
          />
          <button
            v-if="eligibleSearch"
            type="button"
            class="absolute right-2 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-error p-0.5"
            aria-label="Hapus pencarian"
            @click="eligibleSearch = ''"
          >
            <X class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div class="space-y-1.5">
        <label class="text-xs font-bold text-base-content/75 block">
          Unit Asal Pelayanan
        </label>
        <Select2
          v-model="eligibleUnitId"
          :options="unitSelectOptions"
          label-key="label"
          value-key="id"
          placeholder="Semua Unit Pelayanan"
          search-placeholder="Cari nama/kode unit..."
          :show-default-option="true"
          default-option-text="Semua Unit Pelayanan"
        />
      </div>

      <DateRangeFilterFields
        v-model:from="eligibleTanggalDari"
        v-model:to="eligibleTanggalSampai"
        label="Rentang Tanggal Kunjungan"
      />
    </template>

    <!-- TAB 2: FILTER ORDER & HASIL LAB -->
    <template v-else>
      <div class="rounded-xl border border-primary/20 bg-primary/5 p-3 space-y-2">
        <div class="text-[11px] font-bold text-primary flex items-center gap-1.5">
          <FlaskConical class="w-3.5 h-3.5 shrink-0" />
          <span>Status Proses Lab</span>
        </div>
        <div class="grid grid-cols-2 gap-1.5">
          <button
            v-for="chip in orderStatusChips"
            :key="chip.value || 'ALL'"
            type="button"
            class="btn btn-xs rounded-lg font-bold"
            :class="
              orderStatusFilter === chip.value
                ? 'btn-primary shadow-xs'
                : 'btn-ghost bg-base-100 border border-base-content/10 text-base-content/75'
            "
            @click="orderStatusFilter = chip.value"
          >
            {{ chip.label }}
          </button>
        </div>
      </div>

      <div class="space-y-1.5">
        <label class="text-xs font-bold text-base-content/75 block">
          Cari Order / Pasien
        </label>
        <div class="relative">
          <Search
            class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/40"
          />
          <input
            v-model="orderSearch"
            type="text"
            placeholder="No. Lab, No. Reg, RM, Nama..."
            class="input input-bordered input-sm w-full pl-9 pr-8 rounded-xl text-xs bg-base-100"
          />
          <button
            v-if="orderSearch"
            type="button"
            class="absolute right-2 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-error p-0.5"
            aria-label="Hapus pencarian"
            @click="orderSearch = ''"
          >
            <X class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div class="space-y-1.5">
        <label class="text-xs font-bold text-base-content/75 block">
          Status Lengkap
        </label>
        <select
          v-model="orderStatusFilter"
          class="select select-bordered select-sm w-full rounded-xl text-xs bg-base-100"
        >
          <option value="">Semua Status Hasil Lab</option>
          <option v-for="s in STATUS_PENUNJANG_LAB_OPTIONS" :key="s.value" :value="s.value">
            {{ s.label }}
          </option>
        </select>
      </div>

      <label class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-xs font-bold cursor-pointer">
        <span class="text-rose-600 dark:text-rose-400">Hanya Prioritas CITO</span>
        <input
          v-model="orderOnlyCito"
          type="checkbox"
          class="toggle toggle-error toggle-xs"
        />
      </label>

      <DateRangeFilterFields
        v-model:from="orderTanggalDari"
        v-model:to="orderTanggalSampai"
        label="Rentang Tanggal Order"
      />
    </template>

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
