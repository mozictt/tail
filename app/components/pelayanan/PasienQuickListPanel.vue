<script setup lang="ts">
import { computed, ref } from "vue";
import { ArrowLeft, Search, Ticket, UserRound, X } from "lucide-vue-next";
import { useDate } from "@/composables/useDate";
import {
  calculateAgeLabel,
  formatNamaGelarDokter,
  getOptionLabel,
  getStatusKunjunganBadgeClass,
  STATUS_KUNJUNGAN_OPTIONS,
  type PendaftaranItem,
} from "@/types/simrs";

const props = withDefaults(
  defineProps<{
    items: PendaftaranItem[];
    selectedId?: number | null;
  }>(),
  {
    selectedId: null,
  },
);

const emit = defineEmits<{
  (e: "select", item: PendaftaranItem): void;
  (e: "back-to-filter"): void;
}>();

const { formatDate } = useDate();
const localSearch = ref("");

const filteredItems = computed(() => {
  const q = localSearch.value.trim().toLowerCase();
  if (!q) return props.items;
  return props.items.filter((item) => {
    const nama = item.pasien?.penduduk?.namaLengkap?.toLowerCase() ?? "";
    const noRm = item.pasien?.noRm?.toLowerCase() ?? "";
    const noReg = item.noRegistrasi?.toLowerCase() ?? "";
    const unit = item.unitSaatIni?.nama?.toLowerCase() ?? "";
    return (
      nama.includes(q) ||
      noRm.includes(q) ||
      noReg.includes(q) ||
      unit.includes(q)
    );
  });
});

const getDokterName = (item: PendaftaranItem): string => {
  const d = item.dokterSaatIni;
  if (!d) return "-";
  return (
    d.namaTampilan ||
    formatNamaGelarDokter(d.gelarDepan, d.penduduk?.namaLengkap, d.gelarBelakang) ||
    d.kodeDokter
  );
};
</script>

<template>
  <div class="space-y-3">
    <button
      type="button"
      class="btn btn-xs btn-ghost w-full justify-start rounded-xl border border-base-content/10 font-bold text-primary gap-1.5"
      @click="emit('back-to-filter')"
    >
      <ArrowLeft class="w-3.5 h-3.5" />
      Kembali ke Panel Filter
    </button>

    <!-- Pencarian Lokal Cepat pada Daftar Sebelumnya -->
    <div class="relative">
      <Search
        class="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/40"
      />
      <input
        v-model="localSearch"
        type="text"
        placeholder="Saring cepat daftar pasien..."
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

    <div class="text-[11px] font-semibold text-base-content/55 flex items-center justify-between">
      <span>Menampilkan {{ filteredItems.length }} dari {{ items.length }} pasien</span>
    </div>

    <div
      v-if="filteredItems.length === 0"
      class="py-8 px-3 text-center rounded-xl border border-dashed border-base-content/15 text-xs text-base-content/55"
    >
      Tidak ada pasien yang cocok pada daftar halaman ini.
    </div>

    <div v-else class="space-y-2">
      <button
        v-for="item in filteredItems"
        :key="item.id"
        type="button"
        class="w-full text-left p-3 rounded-xl border transition-all duration-150 space-y-1.5"
        :class="
          Number(selectedId) === item.id
            ? 'bg-primary/10 border-primary shadow-xs ring-1 ring-primary/30'
            : 'bg-base-100 border-base-content/10 hover:bg-base-200/50 hover:border-base-content/20'
        "
        @click="emit('select', item)"
      >
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <div class="font-bold text-xs text-base-content truncate flex items-center gap-1.5">
              <UserRound class="w-3.5 h-3.5 text-primary shrink-0" />
              <span class="truncate">{{ item.pasien?.penduduk?.namaLengkap || "-" }}</span>
            </div>
            <div class="text-[11px] font-mono text-base-content/60 mt-0.5">
              RM: {{ item.pasien?.noRm || "-" }}
              <span v-if="item.pasien?.penduduk?.tanggalLahir" class="font-sans">
                • {{ calculateAgeLabel(item.pasien.penduduk.tanggalLahir) }}
              </span>
            </div>
          </div>

          <span
            v-if="item.kodeAntreanSaatIni"
            class="inline-flex items-center gap-1 font-mono text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-warning/20 text-base-content border border-warning/40 shrink-0"
          >
            <Ticket class="w-2.5 h-2.5 text-warning" />
            {{ item.kodeAntreanSaatIni }}
          </span>
        </div>

        <div class="flex items-center justify-between gap-2 text-[10px]">
          <span class="font-mono font-bold text-primary truncate">
            {{ item.noRegistrasi }}
          </span>
          <span class="text-base-content/55 shrink-0">
            {{ formatDate(item.tanggalKunjungan) }}
          </span>
        </div>

        <div class="flex items-center justify-between gap-1.5 pt-1 border-t border-base-content/5">
          <span class="text-[10px] font-semibold text-base-content/75 truncate">
            {{ item.unitSaatIni?.nama || "-" }} • {{ getDokterName(item) }}
          </span>
          <span
            class="text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0"
            :class="getStatusKunjunganBadgeClass(item.statusKunjungan)"
          >
            {{ getOptionLabel(STATUS_KUNJUNGAN_OPTIONS, item.statusKunjungan) }}
          </span>
        </div>
      </button>
    </div>
  </div>
</template>

