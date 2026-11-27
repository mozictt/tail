<script setup lang="ts">
import { computed, ref, watch } from "vue";
import {
  Baby,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  RotateCcw,
  Search,
  UserRound,
} from "lucide-vue-next";
import FlatpickrDate from "@/components/ui/FlatpickrDate.vue";
import UiAutocompleteWilayah from "@/components/ui/AutocompleteWilayah.vue";
import { useToast } from "@/composables/useToast";
import {
  HUBUNGAN_PJ_OPTIONS,
  JENIS_IDENTITAS_OPTIONS,
  JENIS_KELAMIN_OPTIONS,
  JenisIdentitas,
  JenisKelamin,
  type HubunganPenanggungJawab,
  type PasienItem,
} from "@/types/simrs";

export interface UnifiedPasienFormState {
  selectedPasienId: number | null;
  noRm: string;
  isBayiBaruLahir: boolean;
  isIdentitasTidakDiketahui: boolean;
  jenisIdentitas: JenisIdentitas;
  nik: string;
  noIdentitasLain: string;
  namaLengkap: string;
  tempatLahir: string;
  tanggalLahir: string;
  jenisKelamin: JenisKelamin;
  noTelepon: string;
  idKelurahan: string;
  alamatKtp: string;
  alamatSamaKtp: boolean;
  alamatDomisili: string;
  namaPj: string;
  hubunganPj: HubunganPenanggungJawab | "";
  noHpPj: string;
}

const props = defineProps<{
  form: UnifiedPasienFormState;
  selectedPasien: PasienItem | null;
  wilayahLabel: string;
  wilayahKey: number;
  loadingDetail?: boolean;
  errors: Record<string, string | undefined>;
}>();

const emit = defineEmits<{
  (e: "open-picker"): void;
  (e: "reset-to-new"): void;
  (e: "clear-error", key: string): void;
  (e: "set-error", key: string, message: string): void;
}>();

const { showToast } = useToast();

const isExistingMode = computed(() => Boolean(props.form.selectedPasienId));
const showExtraSection = ref(false);

const nikLength = computed(() => props.form.nik.trim().length);
const isNikValid = computed(() => /^\d{16}$/.test(props.form.nik.trim()));

const handleNikInput = () => {
  emit("clear-error", "newNik");
};

const handleNikBlur = () => {
  if (isExistingMode.value || props.form.jenisIdentitas !== JenisIdentitas.KTP) {
    return;
  }
  const trimmed = props.form.nik.trim();
  if (trimmed && !/^\d{16}$/.test(trimmed)) {
    const msg = "NIK harus terdiri dari tepat 16 digit angka";
    emit("set-error", "newNik", msg);
    showToast(msg, "error");
  }
};

watch(
  () => [props.selectedPasien, props.form.namaPj, props.form.alamatSamaKtp] as const,
  ([pasien, namaPj, sameAddr]) => {
    if (pasien && (namaPj || !sameAddr)) {
      showExtraSection.value = true;
    }
  },
);

watch(
  () => props.form.isIdentitasTidakDiketahui,
  (isUnknown) => {
    if (!isExistingMode.value && isUnknown) {
      props.form.jenisIdentitas = JenisIdentitas.TANPA_IDENTITAS;
      if (!props.form.namaLengkap.trim()) {
        props.form.namaLengkap = "Mr. X / Pasien Tanpa Identitas";
      }
      emit("clear-error", "newNik");
      emit("clear-error", "namaLengkap");
    }
  },
);
</script>

<template>
  <div class="bg-base-100 border border-base-content/10 rounded-2xl p-4 sm:p-6 shadow-xs space-y-5">
    <!-- Header & Toolbar Pemilih Pasien Lama -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-base-content/10">
      <div class="flex items-start sm:items-center gap-3 flex-wrap">
        <div class="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
          <UserRound class="w-4.5 h-4.5" />
        </div>
        <div>
          <div class="flex items-center gap-2 flex-wrap">
            <h2 class="text-sm font-extrabold uppercase tracking-wider text-base-content">
              1. Identitas Pasien
            </h2>
            <span
              v-if="isExistingMode"
              class="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/25"
            >
              <CheckCircle2 class="w-3.5 h-3.5" />
              Pasien Lama • RM {{ form.noRm }}
            </span>
            <span
              v-else
              class="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-sky-500/10 text-sky-600 border border-sky-500/25"
            >
              Pasien Baru (No. RM Otomatis)
            </span>
          </div>
          <p class="text-xs text-base-content/60 mt-0.5">
            {{
              isExistingMode
                ? "Data identitas dimuat dari Rekam Medis. Klik Reset untuk mendaftarkan pasien baru."
                : "Lengkapi data pasien baru atau cari pasien lama yang sudah pernah berkunjung."
            }}
          </p>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <button
          v-if="isExistingMode"
          type="button"
          class="btn btn-ghost btn-sm rounded-xl border border-base-content/15 gap-1.5 text-error font-bold"
          @click="emit('reset-to-new')"
        >
          <RotateCcw class="w-3.5 h-3.5" />
          <span>Pasien Baru</span>
        </button>

        <button
          type="button"
          class="btn btn-primary btn-sm rounded-xl gap-1.5 font-bold shadow-xs"
          :disabled="loadingDetail"
          @click="emit('open-picker')"
        >
          <span v-if="loadingDetail" class="loading loading-spinner loading-xs"></span>
          <Search v-else class="w-3.5 h-3.5" />
          <span>{{ isExistingMode ? "Ganti Pasien Lama" : "Cari Pasien Lama" }}</span>
        </button>
      </div>
    </div>

    <!-- Banner No. RM untuk Pasien Lama -->
    <div
      v-if="isExistingMode"
      class="rounded-xl bg-emerald-500/5 border border-emerald-500/20 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
    >
      <span class="font-semibold text-base-content/75">
        Nomor Rekam Medis Terpilih
      </span>
      <span class="font-mono font-extrabold text-sm text-emerald-700 dark:text-emerald-400">
        {{ form.noRm }}
      </span>
    </div>

    <!-- Toggle Khusus Bayi / Tanpa Identitas (hanya mode pasien baru) -->
    <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
      <label
        class="p-3 rounded-xl border transition flex items-center justify-between gap-2 cursor-pointer"
        :class="
          form.isBayiBaruLahir
            ? 'bg-sky-500/10 border-sky-500/35'
            : 'bg-base-200/35 border-base-content/10 hover:border-base-content/25'
        "
      >
        <span class="font-bold flex items-center gap-2">
          <Baby class="w-4 h-4 text-sky-600 shrink-0" />
          <span>Bayi Baru Lahir (belum ber-NIK)</span>
        </span>
        <input
          v-model="form.isBayiBaruLahir"
          type="checkbox"
          class="toggle toggle-info toggle-sm"
        />
      </label>

      <label
        class="p-3 rounded-xl border transition flex items-center justify-between gap-2 cursor-pointer"
        :class="
          form.isIdentitasTidakDiketahui
            ? 'bg-amber-500/10 border-amber-500/35'
            : 'bg-base-200/35 border-base-content/10 hover:border-base-content/25'
        "
      >
        <span class="font-bold flex items-center gap-2">
          <HelpCircle class="w-4 h-4 text-amber-600 shrink-0" />
          <span>IGD Tanpa Identitas (Mr./Mrs. X)</span>
        </span>
        <input
          v-model="form.isIdentitasTidakDiketahui"
          type="checkbox"
          class="toggle toggle-warning toggle-sm"
        />
      </label>
    </div>

    <!-- Grid Form Identitas Pasien -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <div>
        <label class="block text-xs font-bold text-base-content/80 mb-1.5">
          Nama Lengkap <span class="text-error">*</span>
        </label>
        <input
          v-model="form.namaLengkap"
          type="text"
          maxlength="150"
          :readonly="isExistingMode"
          placeholder="Nama pasien sesuai identitas"
          class="input input-bordered w-full rounded-xl h-11 text-sm"
          :class="[
            errors.namaLengkap ? 'border-error ring-1 ring-error/25' : '',
            isExistingMode ? 'bg-base-200/60 font-semibold' : '',
          ]"
          @input="emit('clear-error', 'namaLengkap')"
        />
        <span v-if="errors.namaLengkap" class="text-xs text-error font-semibold mt-1 block">
          {{ errors.namaLengkap }}
        </span>
      </div>

      <div>
        <label class="block text-xs font-bold text-base-content/80 mb-1.5">
          Jenis Identitas
        </label>
        <select
          v-model="form.jenisIdentitas"
          :disabled="isExistingMode"
          class="select select-bordered w-full rounded-xl h-11 text-sm"
          @change="emit('clear-error', 'newNik')"
        >
          <option v-for="opt in JENIS_IDENTITAS_OPTIONS" :key="opt.value" :value="opt.value">
            {{ opt.label }}
          </option>
        </select>
      </div>

      <div v-if="form.jenisIdentitas === JenisIdentitas.KTP">
        <div class="flex items-center justify-between gap-2 mb-1.5">
          <label class="block text-xs font-bold text-base-content/80">
            NIK (16 Digit)
          </label>
          <span
            v-if="!isExistingMode && nikLength > 0"
            class="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full"
            :class="
              isNikValid
                ? 'bg-emerald-500/15 text-emerald-600'
                : 'bg-amber-500/15 text-amber-600'
            "
          >
            {{ nikLength }}/16 digit
          </span>
        </div>
        <input
          v-model="form.nik"
          type="text"
          inputmode="numeric"
          maxlength="16"
          :readonly="isExistingMode"
          placeholder="Masukkan tepat 16 digit angka NIK"
          class="input input-bordered w-full rounded-xl h-11 text-sm font-mono"
          :class="[
            errors.newNik ? 'border-error ring-1 ring-error/25' : '',
            isExistingMode ? 'bg-base-200/60' : '',
          ]"
          @input="handleNikInput"
          @blur="handleNikBlur"
        />
        <span v-if="errors.newNik" class="text-xs text-error font-semibold mt-1 block">
          {{ errors.newNik }}
        </span>
      </div>

      <div v-else-if="form.jenisIdentitas !== JenisIdentitas.TANPA_IDENTITAS">
        <label class="block text-xs font-bold text-base-content/80 mb-1.5">
          Nomor Identitas Lain
        </label>
        <input
          v-model="form.noIdentitasLain"
          type="text"
          maxlength="50"
          :readonly="isExistingMode"
          placeholder="No. Paspor / KITAS / KIA"
          class="input input-bordered w-full rounded-xl h-11 text-sm font-mono"
          :class="{ 'bg-base-200/60': isExistingMode }"
        />
      </div>

      <div>
        <label class="block text-xs font-bold text-base-content/80 mb-1.5">
          Jenis Kelamin <span class="text-error">*</span>
        </label>
        <div class="grid grid-cols-2 gap-2 h-11">
          <button
            v-for="opt in JENIS_KELAMIN_OPTIONS"
            :key="opt.value"
            type="button"
            :disabled="isExistingMode"
            class="rounded-xl border text-xs font-bold transition flex items-center justify-center"
            :class="[
              form.jenisKelamin === opt.value
                ? 'border-primary bg-primary/10 text-primary shadow-xs'
                : 'border-base-content/15 bg-base-100 text-base-content/75 hover:border-primary/40',
              isExistingMode ? 'opacity-80 cursor-not-allowed' : '',
            ]"
            @click="form.jenisKelamin = opt.value"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>

      <div>
        <label class="block text-xs font-bold text-base-content/80 mb-1.5">
          Tempat Lahir
        </label>
        <input
          v-model="form.tempatLahir"
          type="text"
          maxlength="100"
          :readonly="isExistingMode"
          placeholder="Kota / Kabupaten kelahiran"
          class="input input-bordered w-full rounded-xl h-11 text-sm"
          :class="{ 'bg-base-200/60': isExistingMode }"
        />
      </div>

      <div>
        <label class="block text-xs font-bold text-base-content/80 mb-1.5">
          Tanggal Lahir
        </label>
        <FlatpickrDate
          v-model="form.tanggalLahir"
          :disabled="isExistingMode"
          placeholder="Pilih tanggal lahir..."
        />
      </div>

      <div>
        <label class="block text-xs font-bold text-base-content/80 mb-1.5">
          No. Telepon / HP
        </label>
        <input
          v-model="form.noTelepon"
          type="text"
          inputmode="tel"
          maxlength="20"
          :readonly="isExistingMode"
          placeholder="081234567890"
          class="input input-bordered w-full rounded-xl h-11 text-sm font-mono"
          :class="{ 'bg-base-200/60': isExistingMode }"
        />
      </div>

      <div class="sm:col-span-2">
        <label class="block text-xs font-bold text-base-content/80 mb-1.5">
          Kelurahan / Kecamatan
        </label>
        <UiAutocompleteWilayah
          :key="wilayahKey"
          v-model="form.idKelurahan"
          :initial-label="wilayahLabel"
          :disabled="isExistingMode"
          placeholder="Ketik nama kelurahan..."
        />
      </div>

      <div class="sm:col-span-2 lg:col-span-3">
        <label class="block text-xs font-bold text-base-content/80 mb-1.5">
          Alamat Lengkap (KTP)
        </label>
        <input
          v-model="form.alamatKtp"
          type="text"
          maxlength="500"
          :readonly="isExistingMode"
          placeholder="Alamat lengkap sesuai KTP / identitas"
          class="input input-bordered w-full rounded-xl h-11 text-sm"
          :class="{ 'bg-base-200/60': isExistingMode }"
        />
      </div>
    </div>

    <!-- Section Tambahan: Domisili & Penanggung Jawab -->
    <div class="pt-3 border-t border-base-content/10">
      <button
        type="button"
        class="btn btn-ghost btn-xs rounded-lg text-primary font-bold gap-1"
        @click="showExtraSection = !showExtraSection"
      >
        <ChevronUp v-if="showExtraSection" class="w-3.5 h-3.5" />
        <ChevronDown v-else class="w-3.5 h-3.5" />
        <span>
          {{
            showExtraSection
              ? "Sembunyikan Domisili & Penanggung Jawab"
              : "Domisili & Penanggung Jawab (Opsional)"
          }}
        </span>
      </button>

      <div v-if="showExtraSection" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 mt-3">
        <div class="sm:col-span-2 lg:col-span-3 flex items-center gap-2">
          <label class="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              v-model="form.alamatSamaKtp"
              type="checkbox"
              :disabled="isExistingMode"
              class="checkbox checkbox-xs checkbox-primary"
            />
            Alamat domisili sama dengan alamat KTP
          </label>
        </div>

        <div v-if="!form.alamatSamaKtp" class="sm:col-span-2 lg:col-span-3">
          <label class="block text-xs font-bold text-base-content/80 mb-1.5">
            Alamat Domisili Saat Ini
          </label>
          <input
            v-model="form.alamatDomisili"
            type="text"
            maxlength="500"
            :readonly="isExistingMode"
            placeholder="Alamat domisili pasien saat ini"
            class="input input-bordered w-full rounded-xl h-11 text-sm"
            :class="{ 'bg-base-200/60': isExistingMode }"
          />
        </div>

        <div>
          <label class="block text-xs font-bold text-base-content/80 mb-1.5">
            Nama Penanggung Jawab / Keluarga
          </label>
          <input
            v-model="form.namaPj"
            type="text"
            maxlength="120"
            :readonly="isExistingMode"
            placeholder="Nama penanggung jawab"
            class="input input-bordered w-full rounded-xl h-11 text-sm"
            :class="{ 'bg-base-200/60': isExistingMode }"
          />
        </div>

        <div>
          <label class="block text-xs font-bold text-base-content/80 mb-1.5">
            Hubungan dengan Pasien
          </label>
          <select
            v-model="form.hubunganPj"
            :disabled="isExistingMode"
            class="select select-bordered w-full rounded-xl h-11 text-sm"
          >
            <option value="">-- Pilih Hubungan --</option>
            <option v-for="opt in HUBUNGAN_PJ_OPTIONS" :key="opt.value" :value="opt.value">
              {{ opt.label }}
            </option>
          </select>
        </div>

        <div>
          <label class="block text-xs font-bold text-base-content/80 mb-1.5">
            No. HP Penanggung Jawab
          </label>
          <input
            v-model="form.noHpPj"
            type="text"
            maxlength="20"
            :readonly="isExistingMode"
            placeholder="08..."
            class="input input-bordered w-full rounded-xl h-11 text-sm font-mono"
            :class="{ 'bg-base-200/60': isExistingMode }"
          />
        </div>
      </div>
    </div>
  </div>
</template>
