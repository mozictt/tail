<script setup lang="ts">
import { computed, ref } from "vue";
import { CalendarClock, Stethoscope, X } from "lucide-vue-next";
import DokterJadwalListPicker from "@/components/transaksi/DokterJadwalListPicker.vue";
import { useDate } from "@/composables/useDate";
import {
  JenisPenjamin,
  type DokterItem,
  type JadwalDokterTersediaItem,
  type UnitOptionItem,
} from "@/types/simrs";

const props = withDefaults(
  defineProps<{
    show: boolean;
    unit?: UnitOptionItem | null;
    tanggal?: string;
    jenisPenjamin?: JenisPenjamin | string;
    selectedDokterId?: number | null;
    selectedJadwalId?: number | null;
  }>(),
  {
    unit: null,
    tanggal: "",
    jenisPenjamin: JenisPenjamin.UMUM,
    selectedDokterId: null,
    selectedJadwalId: null,
  },
);

const emit = defineEmits<{
  (e: "close"): void;
  (e: "select-jadwal", jadwal: JadwalDokterTersediaItem): void;
  (e: "select-dokter", dokter: DokterItem): void;
}>();

const { formatDate } = useDate();
const listRef = ref<InstanceType<typeof DokterJadwalListPicker> | null>(null);
const activeTab = computed(() => listRef.value?.activeTab ?? "jadwal");

const handleSelectJadwal = (jadwal: JadwalDokterTersediaItem) => {
  emit("select-jadwal", jadwal);
  emit("close");
};

const handleSelectDokter = (dokter: DokterItem) => {
  emit("select-dokter", dokter);
  emit("close");
};
</script>

<template>
  <Teleport to="body">
    <div
      v-if="show"
      class="modal modal-open backdrop-blur-md bg-slate-950/40"
      @click.self="emit('close')"
    >
      <div class="modal-box max-w-4xl w-full bg-base-100 rounded-3xl border border-base-content/10 p-5 sm:p-6 shadow-2xl relative text-base-content flex flex-col max-h-[calc(100vh-2.5rem)] overflow-hidden">
        <button
          type="button"
          class="btn btn-sm btn-circle btn-ghost absolute top-4 right-4 text-base-content/40 hover:text-error"
          aria-label="Tutup"
          @click="emit('close')"
        >
          <X class="w-5 h-5" />
        </button>

        <div class="flex items-center gap-3 pr-8 mb-4">
          <div class="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Stethoscope class="w-5 h-5" />
          </div>
          <div>
            <h3 class="font-extrabold text-lg tracking-tight">
              {{
                activeTab === "jadwal"
                  ? "Pilih Jadwal Praktik & Dokter"
                  : "Pilih Dokter DPJP / Dokter Jaga"
              }}
            </h3>
            <p class="text-xs text-base-content/60 mt-0.5">
              <template v-if="unit">
                Unit: <strong>{{ unit.kode }} — {{ unit.nama }}</strong>
              </template>
              <template v-else>Semua unit pelayanan</template>
              <template v-if="activeTab === 'jadwal' && tanggal">
                • Tanggal: <strong>{{ formatDate(tanggal) }}</strong>
              </template>
            </p>
          </div>
        </div>

        <div class="flex-1 min-h-0 overflow-y-auto pr-0.5">
          <DokterJadwalListPicker
            ref="listRef"
            :unit="unit"
            :tanggal="tanggal"
            :jenis-penjamin="jenisPenjamin"
            :selected-dokter-id="selectedDokterId"
            :selected-jadwal-id="selectedJadwalId"
            :active="show"
            max-height-class="max-h-[420px]"
            @select-jadwal="handleSelectJadwal"
            @select-dokter="handleSelectDokter"
          />
        </div>

        <div class="flex-none modal-action gap-2 pt-3 mt-2 border-t border-base-content/10 justify-between items-center">
          <span class="text-[11px] text-base-content/60 hidden sm:inline-flex items-center gap-1">
            <CalendarClock class="w-3.5 h-3.5" />
            <template v-if="activeTab === 'jadwal'">
              Jadwal dengan kuota penuh dinonaktifkan secara otomatis.
            </template>
            <template v-else>
              Pilih dokter penanggung jawab (DPJP) / dokter jaga untuk kunjungan ini.
            </template>
          </span>
          <button type="button" class="btn btn-ghost btn-sm rounded-xl ml-auto" @click="emit('close')">
            Tutup
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
