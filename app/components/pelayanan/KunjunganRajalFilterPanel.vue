<script setup lang="ts">
import { computed } from "vue";
import { RotateCcw, Search, Stethoscope, UserCheck, X } from "lucide-vue-next";
import FlatpickrDate from "@/components/ui/FlatpickrDate.vue";
import Select2 from "@/components/ui/Select2.vue";
import {
  formatNamaGelarDokter,
  type DokterItem,
  type UnitOptionItem,
} from "@/types/simrs";

const props = withDefaults(
  defineProps<{
    dokterOptions: DokterItem[];
    unitOptions: UnitOptionItem[];
    loggedInDokterId?: number | null;
    loading?: boolean;
  }>(),
  {
    loggedInDokterId: null,
    loading: false,
  },
);

const search = defineModel<string>("search", { default: "" });
const dokterId = defineModel<number | undefined>("dokterId", {
  default: undefined,
});
const unitId = defineModel<number | undefined>("unitId", {
  default: undefined,
});
const tanggalDari = defineModel<string>("tanggalDari", { default: "" });
const tanggalSampai = defineModel<string>("tanggalSampai", { default: "" });

const emit = defineEmits<{
  (e: "search-submit"): void;
  (e: "reset"): void;
  (e: "select-my-dokter"): void;
}>();

const dokterSelectOptions = computed(() =>
  props.dokterOptions.map((d) => ({
    id: d.id,
    label: `${d.kodeDokter} — ${
      d.namaTampilan ||
      formatNamaGelarDokter(
        d.gelarDepan,
        d.penduduk?.namaLengkap,
        d.gelarBelakang,
      ) ||
      d.kodeDokter
    }`,
  })),
);

const unitSelectOptions = computed(() =>
  props.unitOptions.map((u) => ({
    id: u.id,
    label: `${u.kode} — ${u.nama}`,
  })),
);

const isMyDokterSelected = computed(
  () =>
    Boolean(props.loggedInDokterId) &&
    Number(dokterId.value) === Number(props.loggedInDokterId),
);

const hasActiveFilter = computed(() =>
  Boolean(
    search.value.trim() ||
      dokterId.value ||
      unitId.value ||
      tanggalDari.value ||
      tanggalSampai.value,
  ),
);
</script>

<template>
  <div class="space-y-4">
    <!-- Info Kriteria Tetap -->
    <div
      class="rounded-xl border border-primary/20 bg-primary/5 p-3 text-[11px] space-y-1.5"
    >
      <div class="font-bold text-primary flex items-center gap-1.5">
        <Stethoscope class="w-3.5 h-3.5 shrink-0" />
        <span>Scope Pasien Dashboard</span>
      </div>
      <div class="flex flex-wrap gap-1">
        <span class="px-2 py-0.5 rounded-md bg-base-100 border border-primary/20 font-semibold text-base-content/80">
          Rawat Jalan
        </span>
        <span class="px-2 py-0.5 rounded-md bg-base-100 border border-rose-500/25 font-semibold text-rose-600 dark:text-rose-400">
          Belum Bayar
        </span>
        <span class="px-2 py-0.5 rounded-md bg-base-100 border border-emerald-500/25 font-semibold text-emerald-600 dark:text-emerald-400">
          Tidak Batal
        </span>
      </div>
    </div>

    <!-- Pencarian Cepat -->
    <div class="space-y-1.5">
      <label class="text-xs font-bold text-base-content/75 block">
        Cari Pasien / Registrasi
      </label>
      <div class="relative">
        <Search
          class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-base-content/40"
        />
        <input
          v-model="search"
          type="text"
          placeholder="No. RM, Nama, No. Reg..."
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

    <!-- Filter Dokter DPJP -->
    <div class="space-y-1.5">
      <div class="flex items-center justify-between gap-2">
        <label class="text-xs font-bold text-base-content/75">
          Dokter DPJP
        </label>
        <button
          v-if="loggedInDokterId && !isMyDokterSelected"
          type="button"
          class="text-[11px] font-bold text-primary hover:underline inline-flex items-center gap-1"
          @click="emit('select-my-dokter')"
        >
          <UserCheck class="w-3 h-3" />
          Pasien Saya
        </button>
      </div>
      <Select2
        v-model="dokterId"
        :options="dokterSelectOptions"
        label-key="label"
        value-key="id"
        placeholder="Semua Dokter DPJP"
        search-placeholder="Cari nama/kode dokter..."
        :show-default-option="true"
        default-option-text="Semua Dokter DPJP"
      />
      <p
        v-if="isMyDokterSelected"
        class="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1"
      >
        <UserCheck class="w-3.5 h-3.5 shrink-0" />
        Menampilkan pasien sesuai dokter login
      </p>
    </div>

    <!-- Filter Unit / Poliklinik -->
    <div class="space-y-1.5">
      <label class="text-xs font-bold text-base-content/75 block">
        Unit / Poliklinik Rajal
      </label>
      <Select2
        v-model="unitId"
        :options="unitSelectOptions"
        label-key="label"
        value-key="id"
        placeholder="Semua Unit Rajal"
        search-placeholder="Cari nama/kode poli..."
        :show-default-option="true"
        default-option-text="Semua Unit Rajal"
      />
    </div>

    <!-- Filter Tanggal Kunjungan Rajal -->
    <div class="space-y-2">
      <label class="text-xs font-bold text-base-content/75 block">
        Tanggal Kunjungan Rajal
      </label>
      <div class="space-y-2">
        <div>
          <span class="text-[11px] text-base-content/55 block mb-1">Dari Tanggal</span>
          <FlatpickrDate
            v-model="tanggalDari"
            size="sm"
            placeholder="Pilih tanggal mulai..."
          />
        </div>
        <div>
          <span class="text-[11px] text-base-content/55 block mb-1">Sampai Tanggal</span>
          <FlatpickrDate
            v-model="tanggalSampai"
            size="sm"
            placeholder="Pilih tanggal akhir..."
          />
        </div>
      </div>
    </div>

    <!-- Tombol Reset -->
    <div class="pt-2 border-t border-base-content/10">
      <button
        type="button"
        class="btn btn-sm btn-ghost w-full rounded-xl border border-base-content/10 font-bold gap-1.5"
        :disabled="loading || !hasActiveFilter"
        @click="emit('reset')"
      >
        <RotateCcw class="w-3.5 h-3.5" />
        Reset Filter
      </button>
    </div>
  </div>
</template>

