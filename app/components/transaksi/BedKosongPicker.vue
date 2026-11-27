<script setup lang="ts">
import { computed, ref, watch } from "vue";
import {
  AlertCircle,
  BedDouble,
  CheckCircle2,
  DoorOpen,
  ShieldAlert,
} from "lucide-vue-next";
import { BedService } from "@/services/bed.service";
import { useCurrency } from "@/composables/useCurrency";
import { useToast } from "@/composables/useToast";
import { extractApiErrorMessage } from "@/utils/api-error.util";
import { compareBedKelasWithHak } from "@/utils/pendaftaran-mutasi.util";
import {
  StatusKetersediaanBed,
  type BedOptionItem,
  type KelasOptionItem,
} from "@/types/simrs";

const props = withDefaults(
  defineProps<{
    modelValue?: number | undefined;
    unitId?: number | undefined;
    allowedOccupiedBedId?: number | null;
    kelasHakId?: number | null;
    kelasOptions?: KelasOptionItem[];
    showRoomGrouping?: boolean;
    required?: boolean;
    error?: string;
  }>(),
  {
    modelValue: undefined,
    unitId: undefined,
    allowedOccupiedBedId: null,
    kelasHakId: null,
    kelasOptions: () => [],
    showRoomGrouping: true,
    required: false,
    error: "",
  },
);

const emit = defineEmits<{
  (e: "update:modelValue", value: number | undefined): void;
  (e: "selected", bed: BedOptionItem | null): void;
}>();

const bedService = BedService();
const { formatRupiah } = useCurrency();
const { showToast } = useToast();

const loading = ref(false);
const rawBeds = ref<BedOptionItem[]>([]);
const kelasFilterId = ref<number | "">("");
const onlyIsolasi = ref(false);

const selectableBeds = computed(() =>
  rawBeds.value.filter(
    (b) =>
      b.statusKetersediaan === StatusKetersediaanBed.KOSONG ||
      (props.allowedOccupiedBedId !== null && b.id === props.allowedOccupiedBedId),
  ),
);

const availableKelasFilters = computed(() => {
  const map = new Map<number, string>();
  for (const bed of selectableBeds.value) {
    if (bed.kelasId && bed.kelas?.nama && !map.has(bed.kelasId)) {
      map.set(bed.kelasId, bed.kelas.nama);
    }
  }
  return Array.from(map.entries()).map(([id, nama]) => ({ id, nama }));
});

const hasIsolasiBeds = computed(() =>
  selectableBeds.value.some((b) => b.isIsolasi),
);

const filteredBeds = computed(() =>
  selectableBeds.value.filter((bed) => {
    if (kelasFilterId.value && bed.kelasId !== Number(kelasFilterId.value)) {
      return false;
    }
    if (onlyIsolasi.value && !bed.isIsolasi) {
      return false;
    }
    return true;
  }),
);

interface BedRoomGroup {
  roomKey: string;
  roomLabel: string;
  beds: BedOptionItem[];
}

const groupedBeds = computed<BedRoomGroup[]>(() => {
  const hasAnyRoomName = filteredBeds.value.some((b) => Boolean(b.namaKamar?.trim()));
  if (!props.showRoomGrouping || !hasAnyRoomName) {
    return [
      {
        roomKey: "__all__",
        roomLabel: "",
        beds: filteredBeds.value,
      },
    ];
  }

  const groupMap = new Map<string, BedOptionItem[]>();
  for (const bed of filteredBeds.value) {
    const label = bed.namaKamar?.trim() || "Kamar Umum / Lainnya";
    const list = groupMap.get(label) ?? [];
    list.push(bed);
    groupMap.set(label, list);
  }

  return Array.from(groupMap.entries()).map(([roomLabel, beds]) => ({
    roomKey: roomLabel,
    roomLabel,
    beds,
  }));
});

const occupiedCount = computed(() => rawBeds.value.length - selectableBeds.value.length);

const getBedComparison = (bed: BedOptionItem) =>
  compareBedKelasWithHak({
    bedKelasId: bed.kelasId,
    bedKelas: bed.kelas,
    hakKelasId: props.kelasHakId,
    kelasOptions: props.kelasOptions,
  });

const getBedTarifLabel = (bed: BedOptionItem): string => {
  const master = props.kelasOptions.find((k: KelasOptionItem) => k.id === bed.kelasId);
  const raw = master?.tarifAkomodasi;
  if (raw === null || raw === undefined || raw === "") return "";
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return "";
  return `${formatRupiah(num)}/hr`;
};

const loadBeds = async () => {
  if (!props.unitId) {
    rawBeds.value = [];
    return;
  }

  loading.value = true;
  try {
    const list = await bedService.getBedOptions({ unitId: Number(props.unitId) });
    rawBeds.value = list;

    if (props.modelValue) {
      const stillValid = selectableBeds.value.find((b) => b.id === props.modelValue);
      if (!stillValid) {
        emit("update:modelValue", undefined);
        emit("selected", null);
      } else {
        emit("selected", stillValid);
      }
    }
  } catch (err: unknown) {
    rawBeds.value = [];
    showToast(extractApiErrorMessage(err, "Gagal memuat daftar tempat tidur unit"), "error");
  } finally {
    loading.value = false;
  }
};

watch(
  () => props.unitId,
  () => {
    kelasFilterId.value = "";
    onlyIsolasi.value = false;
  },
);

watch(
  () => [props.unitId, props.allowedOccupiedBedId] as const,
  () => {
    loadBeds();
  },
  { immediate: true },
);

const toggleSelect = (bed: BedOptionItem) => {
  if (props.modelValue === bed.id) {
    if (!props.required) {
      emit("update:modelValue", undefined);
      emit("selected", null);
    }
    return;
  }
  emit("update:modelValue", bed.id);
  emit("selected", bed);
};
</script>

<template>
  <div class="space-y-2.5">
    <div v-if="!unitId" class="p-3 rounded-xl bg-base-200/40 border border-dashed border-base-content/15 text-xs text-base-content/60">
      Pilih unit tujuan terlebih dahulu untuk melihat tempat tidur (bed) yang tersedia.
    </div>

    <div v-else-if="loading" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
      <div v-for="i in 3" :key="i" class="h-18 rounded-xl bg-base-200 animate-pulse"></div>
    </div>

    <div
      v-else-if="selectableBeds.length === 0"
      class="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2"
    >
      <AlertCircle class="w-4 h-4 shrink-0 mt-0.5" />
      <span>
        Tidak ada bed berstatus <strong>KOSONG</strong> pada unit ini
        <template v-if="occupiedCount > 0"> ({{ occupiedCount }} bed sedang terisi/pembersihan/perbaikan)</template>.
      </span>
    </div>

    <template v-else>
      <!-- Filter Kelas & Isolasi -->
      <div
        v-if="availableKelasFilters.length > 1 || hasIsolasiBeds"
        class="flex flex-wrap items-center gap-2"
      >
        <select
          v-if="availableKelasFilters.length > 1"
          v-model="kelasFilterId"
          aria-label="Filter kelas bed"
          class="select select-bordered select-xs rounded-lg text-xs font-semibold"
        >
          <option value="">Semua Kelas ({{ selectableBeds.length }})</option>
          <option v-for="k in availableKelasFilters" :key="k.id" :value="k.id">
            {{ k.nama }}
          </option>
        </select>

        <label
          v-if="hasIsolasiBeds"
          class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-base-content/15 bg-base-100 text-xs font-semibold cursor-pointer"
        >
          <input
            v-model="onlyIsolasi"
            type="checkbox"
            class="checkbox checkbox-xs checkbox-warning"
          />
          <ShieldAlert class="w-3.5 h-3.5 text-amber-600" />
          <span>Khusus Isolasi</span>
        </label>
      </div>

      <div
        v-if="filteredBeds.length === 0"
        class="p-3 rounded-xl bg-base-200/40 border border-dashed border-base-content/15 text-xs text-base-content/60"
      >
        Tidak ada bed yang cocok dengan filter kelas/isolasi yang dipilih.
      </div>

      <div v-else class="space-y-3">
        <div
          v-for="group in groupedBeds"
          :key="group.roomKey"
          class="space-y-1.5"
        >
          <div
            v-if="group.roomLabel"
            class="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-base-content/60"
          >
            <DoorOpen class="w-3.5 h-3.5 text-primary shrink-0" />
            <span>{{ group.roomLabel }}</span>
            <span class="font-mono text-[10px] text-base-content/45">({{ group.beds.length }})</span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            <button
              v-for="bed in group.beds"
              :key="bed.id"
              type="button"
              class="text-left p-3 rounded-xl border transition space-y-1.5"
              :class="
                modelValue === bed.id
                  ? 'bg-primary/10 border-primary ring-2 ring-primary/20'
                  : 'bg-base-100 border-base-content/10 hover:border-primary/40 hover:bg-base-200/30'
              "
              @click="toggleSelect(bed)"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="font-mono text-xs font-extrabold text-primary inline-flex items-center gap-1">
                  <BedDouble class="w-3.5 h-3.5" />
                  {{ bed.kode }}
                </span>
                <span
                  v-if="allowedOccupiedBedId === bed.id && bed.statusKetersediaan !== StatusKetersediaanBed.KOSONG"
                  class="badge badge-xs badge-info font-bold"
                >
                  Bed Saat Ini
                </span>
                <CheckCircle2 v-else-if="modelValue === bed.id" class="w-4 h-4 text-primary shrink-0" />
              </div>

              <div class="font-bold text-xs text-base-content truncate">{{ bed.nama }}</div>

              <div class="text-[11px] text-base-content/65 flex items-center gap-1.5 flex-wrap">
                <span v-if="!group.roomLabel && bed.namaKamar">{{ bed.namaKamar }}</span>
                <span v-if="bed.kelas" class="badge badge-xs badge-ghost font-semibold">
                  {{ bed.kelas.nama }}
                </span>
                <span
                  v-if="getBedTarifLabel(bed)"
                  class="font-mono text-[10px] font-semibold text-base-content/70"
                >
                  {{ getBedTarifLabel(bed) }}
                </span>
                <span
                  v-if="bed.isIsolasi"
                  class="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-600"
                >
                  <ShieldAlert class="w-3 h-3" /> Isolasi
                </span>
              </div>

              <div v-if="getBedComparison(bed).badgeLabel" class="pt-0.5">
                <span
                  class="inline-block text-[10px] font-bold px-1.5 py-0.5 rounded border"
                  :class="getBedComparison(bed).badgeClass"
                >
                  {{ getBedComparison(bed).badgeLabel }}
                </span>
              </div>
            </button>
          </div>
        </div>
      </div>

      <p v-if="occupiedCount > 0" class="text-[11px] text-base-content/55">
        Menampilkan {{ selectableBeds.length }} bed tersedia ({{ occupiedCount }} bed terisi/pembersihan/perbaikan disembunyikan).
      </p>
    </template>

    <span v-if="error" class="text-xs text-error font-semibold block">
      {{ error }}
    </span>
  </div>
</template>
