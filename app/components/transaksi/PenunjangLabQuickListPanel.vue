<script setup lang="ts">
import { computed, ref } from "vue";
import { ArrowLeft, FlaskConical, Search, UserRound, X } from "lucide-vue-next";
import {
  getOptionLabel,
  getStatusPenunjangLabBadgeClass,
  STATUS_PENUNJANG_LAB_OPTIONS,
  StatusPenunjangLab,
  type PenunjangLabEligibleKunjunganItem,
  type PenunjangLabOrderItem,
} from "@/types/simrs";

const props = withDefaults(
  defineProps<{
    modeType: "create" | "order";
    eligibleItems?: PenunjangLabEligibleKunjunganItem[];
    orderItems?: PenunjangLabOrderItem[];
    selectedKunjunganId?: number | null;
    selectedOrderId?: number | null;
  }>(),
  {
    eligibleItems: () => [],
    orderItems: () => [],
    selectedKunjunganId: null,
    selectedOrderId: null,
  },
);

const emit = defineEmits<{
  (e: "select-eligible", item: PenunjangLabEligibleKunjunganItem): void;
  (e: "select-order", item: PenunjangLabOrderItem): void;
  (e: "back-to-filter"): void;
}>();

const localSearch = ref("");
const onlyPendingVerif = ref(false);

const filteredEligible = computed(() => {
  const q = localSearch.value.trim().toLowerCase();
  if (!q) return props.eligibleItems;
  return props.eligibleItems.filter((k) => {
    const nama = k.pasien?.penduduk?.namaLengkap?.toLowerCase() ?? "";
    const noRm = k.pasien?.noRm?.toLowerCase() ?? "";
    const noReg = k.noRegistrasi?.toLowerCase() ?? "";
    return nama.includes(q) || noRm.includes(q) || noReg.includes(q);
  });
});

const filteredOrders = computed(() => {
  const q = localSearch.value.trim().toLowerCase();
  return props.orderItems.filter((ord) => {
    if (
      onlyPendingVerif.value &&
      ord.statusLab !== StatusPenunjangLab.DIPROSES &&
      ord.statusLab !== StatusPenunjangLab.SELESAI_INPUT
    ) {
      return false;
    }
    if (!q) return true;
    const nama = ord.pasien?.penduduk?.namaLengkap?.toLowerCase() ?? "";
    const noRm = ord.pasien?.noRm?.toLowerCase() ?? "";
    const noLab = ord.noLab?.toLowerCase() ?? "";
    const noReg = ord.pendaftaran?.noRegistrasi?.toLowerCase() ?? "";
    return (
      nama.includes(q) ||
      noRm.includes(q) ||
      noLab.includes(q) ||
      noReg.includes(q)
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

    <div class="relative">
      <Search
        class="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/40"
      />
      <input
        v-model="localSearch"
        type="text"
        :placeholder="
          modeType === 'create'
            ? 'Saring cepat pasien...'
            : 'Saring cepat order lab...'
        "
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

    <label
      v-if="modeType === 'order'"
      class="flex items-center justify-between gap-2 text-[11px] font-semibold cursor-pointer px-1"
    >
      <span class="text-base-content/70">Belum terverifikasi saja</span>
      <input
        v-model="onlyPendingVerif"
        type="checkbox"
        class="toggle toggle-primary toggle-xs"
      />
    </label>

    <!-- LIST PASIEN ELIGIBLE (MODE CREATE) -->
    <template v-if="modeType === 'create'">
      <div class="text-[11px] font-semibold text-base-content/55">
        Menampilkan {{ filteredEligible.length }} dari {{ eligibleItems.length }} pasien
      </div>

      <div
        v-if="filteredEligible.length === 0"
        class="py-8 px-3 text-center rounded-xl border border-dashed border-base-content/15 text-xs text-base-content/55"
      >
        Tidak ada pasien cocok pada halaman ini.
      </div>

      <div v-else class="space-y-2">
        <button
          v-for="k in filteredEligible"
          :key="k.id"
          type="button"
          class="w-full text-left p-3 rounded-xl border transition space-y-1"
          :class="
            Number(selectedKunjunganId) === k.id
              ? 'bg-primary/10 border-primary shadow-xs ring-1 ring-primary/30'
              : 'bg-base-100 border-base-content/10 hover:bg-base-200/50'
          "
          @click="emit('select-eligible', k)"
        >
          <div class="flex items-center justify-between gap-1.5">
            <span class="font-mono text-[11px] font-extrabold text-primary truncate">
              {{ k.noRegistrasi }}
            </span>
            <span
              class="badge badge-xs font-bold shrink-0"
              :class="k.jumlahOrderLab > 0 ? 'badge-info badge-outline' : 'badge-ghost'"
            >
              {{ k.jumlahOrderLab }} order
            </span>
          </div>
          <div class="font-bold text-xs text-base-content truncate flex items-center gap-1.5">
            <UserRound class="w-3.5 h-3.5 text-primary/70 shrink-0" />
            <span class="truncate">{{ k.pasien?.penduduk?.namaLengkap || "-" }}</span>
          </div>
          <div class="text-[11px] text-base-content/60 truncate">
            RM: {{ k.pasien?.noRm || "-" }} • {{ k.unitSaatIni?.nama || "-" }}
          </div>
        </button>
      </div>
    </template>

    <!-- LIST ORDER LAB (MODE ORDER) -->
    <template v-else>
      <div class="text-[11px] font-semibold text-base-content/55">
        Menampilkan {{ filteredOrders.length }} dari {{ orderItems.length }} order
      </div>

      <div
        v-if="filteredOrders.length === 0"
        class="py-8 px-3 text-center rounded-xl border border-dashed border-base-content/15 text-xs text-base-content/55"
      >
        Tidak ada order lab cocok pada halaman ini.
      </div>

      <div v-else class="space-y-2">
        <button
          v-for="ord in filteredOrders"
          :key="ord.id"
          type="button"
          class="w-full text-left p-3 rounded-xl border transition space-y-1.5"
          :class="
            Number(selectedOrderId) === ord.id
              ? 'bg-primary/10 border-primary shadow-xs ring-1 ring-primary/30'
              : 'bg-base-100 border-base-content/10 hover:bg-base-200/50'
          "
          @click="emit('select-order', ord)"
        >
          <div class="flex items-center justify-between gap-1.5">
            <span class="font-mono text-[11px] font-extrabold text-primary flex items-center gap-1 truncate">
              <FlaskConical class="w-3 h-3 shrink-0" />
              <span>{{ ord.noLab }}</span>
              <span v-if="ord.isCito" class="badge badge-xs badge-error font-bold">
                CITO
              </span>
            </span>
            <span
              class="text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0"
              :class="getStatusPenunjangLabBadgeClass(ord.statusLab)"
            >
              {{ getOptionLabel(STATUS_PENUNJANG_LAB_OPTIONS, ord.statusLab) }}
            </span>
          </div>

          <div class="font-bold text-xs text-base-content truncate">
            {{ ord.pasien?.penduduk?.namaLengkap || "-" }}
          </div>

          <div class="flex items-center justify-between gap-2 text-[11px] text-base-content/60">
            <span class="truncate">
              {{ ord.jumlahTerisi ?? 0 }}/{{ ord.jumlahParameter ?? 0 }} param
            </span>
            <span
              v-if="(ord.jumlahKritis ?? 0) > 0"
              class="badge badge-xs badge-error font-bold shrink-0"
            >
              {{ ord.jumlahKritis }} kritis!
            </span>
          </div>
        </button>
      </div>
    </template>
  </div>
</template>
