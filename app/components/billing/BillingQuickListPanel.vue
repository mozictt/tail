<script setup lang="ts">
import { computed, ref } from "vue";
import { ArrowLeft, Lock, Search, UserRound, X } from "lucide-vue-next";
import { useCurrency } from "@/composables/useCurrency";
import {
  getBillingPatientName,
  getBillingPatientNoRm,
} from "@/utils/billing-patient.util";
import {
  getOptionLabel,
  getStatusBillingBadgeClass,
  STATUS_BILLING_TAGIHAN_OPTIONS,
  type BillingTagihanItem,
} from "@/types/simrs";

const props = withDefaults(
  defineProps<{
    items: BillingTagihanItem[];
    selectedId?: number | null;
  }>(),
  {
    selectedId: null,
  },
);

const emit = defineEmits<{
  (e: "select", item: BillingTagihanItem): void;
  (e: "back-to-filter"): void;
}>();

const { formatRupiah } = useCurrency();
const localSearch = ref("");
const onlyHasBalance = ref(false);

const filteredItems = computed(() => {
  const q = localSearch.value.trim().toLowerCase();
  return props.items.filter((item) => {
    if (onlyHasBalance.value && Number(item.sisaTagihanPasien || 0) <= 0) {
      return false;
    }
    if (!q) return true;
    const nama = getBillingPatientName(item).toLowerCase();
    const noRm = getBillingPatientNoRm(item).toLowerCase();
    const noReg = item.pendaftaran?.noRegistrasi?.toLowerCase() ?? "";
    const noBilling = item.noBilling?.toLowerCase() ?? "";
    return (
      nama.includes(q) ||
      noRm.includes(q) ||
      noReg.includes(q) ||
      noBilling.includes(q)
    );
  });
});
</script>

<template>
  <div class="space-y-3">
    <button
      type="button"
      class="btn btn-xs btn-ghost w-full justify-start rounded-xl border border-base-content/10 font-bold text-primary gap-1.5"
      @click="emit('back-to-filter')"
    >
      <ArrowLeft class="w-3.5 h-3.5" />
      <span>Kembali ke Panel Filter</span>
    </button>

    <!-- Pencarian Lokal Cepat -->
    <div class="relative">
      <Search
        class="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/40"
      />
      <input
        v-model="localSearch"
        type="text"
        placeholder="Saring cepat tagihan..."
        class="input input-bordered input-xs h-8 w-full pl-8 pr-7 rounded-xl text-xs bg-base-100"
      />
      <button
        v-if="localSearch"
        type="button"
        class="absolute right-2 top-1/2 -translate-y-1/2 text-base-content/40 hover:text-error"
        @click="localSearch = ''"
      >
        <X class="w-3 h-3" />
      </button>
    </div>

    <label class="flex items-center justify-between gap-2 text-[11px] font-semibold cursor-pointer px-1">
      <span class="text-base-content/70">Hanya tagihan belum lunas</span>
      <input
        v-model="onlyHasBalance"
        type="checkbox"
        class="toggle toggle-warning toggle-xs"
      />
    </label>

    <div class="text-[11px] font-semibold text-base-content/55">
      Menampilkan {{ filteredItems.length }} dari {{ items.length }} tagihan
    </div>

    <div
      v-if="filteredItems.length === 0"
      class="py-8 px-3 text-center rounded-xl border border-dashed border-base-content/15 text-xs text-base-content/55"
    >
      Tidak ada tagihan yang cocok di halaman ini.
    </div>

    <div v-else class="space-y-2">
      <button
        v-for="row in filteredItems"
        :key="row.id"
        type="button"
        class="w-full text-left p-3 rounded-xl border transition-all duration-150 space-y-1.5"
        :class="
          Number(selectedId) === row.id
            ? 'bg-primary/10 border-primary shadow-xs ring-1 ring-primary/30'
            : 'bg-base-100 border-base-content/10 hover:bg-base-200/50 hover:border-base-content/20'
        "
        @click="emit('select', row)"
      >
        <div class="flex items-center justify-between gap-1.5">
          <span class="font-mono text-[11px] font-extrabold text-primary flex items-center gap-1 truncate">
            <span>{{ row.noBilling }}</span>
            <Lock v-if="row.isLocked" class="w-3 h-3 text-secondary shrink-0" />
          </span>
          <span
            class="text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0"
            :class="getStatusBillingBadgeClass(row.statusBilling)"
          >
            {{ getOptionLabel(STATUS_BILLING_TAGIHAN_OPTIONS, row.statusBilling) }}
          </span>
        </div>

        <div class="font-bold text-xs text-base-content truncate flex items-center gap-1.5">
          <UserRound class="w-3.5 h-3.5 text-primary/70 shrink-0" />
          <span class="truncate">
            {{ getBillingPatientName(row) }}
          </span>
        </div>

        <div class="flex items-center justify-between gap-2 text-[11px] pt-1 border-t border-base-content/10">
          <span class="font-mono text-base-content/60 truncate">
            RM: {{ getBillingPatientNoRm(row) }}
          </span>
          <span
            class="font-mono font-extrabold text-right shrink-0"
            :class="Number(row.sisaTagihanPasien) > 0 ? 'text-error' : 'text-success'"
          >
            {{ formatRupiah(row.sisaTagihanPasien) }}
          </span>
        </div>
      </button>
    </div>
  </div>
</template>
