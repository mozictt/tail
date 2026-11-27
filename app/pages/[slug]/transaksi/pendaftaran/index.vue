<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import {
  Building,
  CheckCircle2,
  ClipboardCheck,
  ClipboardPlus,
  Clock,
  CreditCard,
  RotateCcw,
  ShieldCheck,
  Stethoscope,
  UserRound,
  Users,
  X,
} from "lucide-vue-next";
import Select2 from "@/components/ui/Select2.vue";
import FlatpickrDate from "@/components/ui/FlatpickrDate.vue";
import PendaftaranPasienForm, {
  type UnifiedPasienFormState,
} from "@/components/transaksi/PendaftaranPasienForm.vue";
import PendaftaranPenjaminSection from "@/components/transaksi/PendaftaranPenjaminSection.vue";
import {
  buildPenjaminListPayload,
  createDefaultPenjaminMultiState,
  createPenjaminStateFromPasienCards,
  getEffectivePrimaryJenisPenjamin,
  validatePenjaminMultiState,
  type PenjaminKunjunganMultiState,
} from "@/utils/pendaftaran-penjamin.util";
import BedKosongPicker from "@/components/transaksi/BedKosongPicker.vue";
import DokterJadwalListPicker from "@/components/transaksi/DokterJadwalListPicker.vue";
import PasienPickerModal from "@/components/transaksi/PasienPickerModal.vue";
import PendaftaranDetailModal from "@/components/transaksi/PendaftaranDetailModal.vue";
import PendaftaranSuccessSummary from "@/components/transaksi/PendaftaranSuccessSummary.vue";
import { useCompanyProfileStore } from "@/stores/company-profile";
import { useTenantSettingsStore } from "@/stores/tenant-settings";
import { PendaftaranService } from "@/services/pendaftaran.service";
import { PasienService } from "@/services/pasien.service";
import { UnitService } from "@/services/unit.service";
import { PenjaminService } from "@/services/penjamin.service";
import { KelasService } from "@/services/kelas.service";
import { useDate } from "@/composables/useDate";
import { usePermission } from "@/composables/usePermission";
import { useSlugRoute } from "@/composables/useSlugRoute";
import { useToast } from "@/composables/useToast";
import { extractApiErrorMessage } from "@/utils/api-error.util";
import {
  CARA_MASUK_PASIEN_OPTIONS,
  CaraMasukPasien,
  formatKelurahanLabel,
  formatNamaGelarDokter,
  getJenisLayananBadgeClass,
  getOptionLabel,
  isInpatientLayanan,
  JENIS_IDENTITAS_OPTIONS,
  JENIS_KELAMIN_OPTIONS,
  JENIS_LAYANAN_PENDAFTARAN_OPTIONS,
  JenisIdentitas,
  JenisKelamin,
  JenisLayananPendaftaran,
  REGISTRABLE_UNIT_JENIS_TO_LAYANAN,
  SESI_PRAKTIK_OPTIONS,
  type CreatePasienPayload,
  type CreatePendaftaranPayload,
  type DokterItem,
  type JadwalDokterTersediaItem,
  type KelasOptionItem,
  type PasienItem,
  type PenjaminOptionItem,
  type PendaftaranItem,
  type UnitOptionItem,
} from "@/types/simrs";

definePageMeta({
  layout: "admin",
});

const pendaftaranService = PendaftaranService();
const pasienService = PasienService();
const unitService = UnitService();
const penjaminService = PenjaminService();
const kelasService = KelasService();
const companyProfileStore = useCompanyProfileStore();
const tenantSettingsStore = useTenantSettingsStore();
const { formatDate, formatDateForInput } = useDate();
const { slugPath } = useSlugRoute();
const { showToast } = useToast();
const { canWrite } = usePermission();

// Initialize tenantSettingsStore before useHead so the eager title computed does not hit TDZ.
useHead({
  title: computed(() => tenantSettingsStore.pendaftaranTitle),
});

const ROUTE_PATH = "/transaksi/pendaftaran";
const RESOURCE_NAME = "Pendaftaran";
const canCreateData = computed(() => canWrite(ROUTE_PATH, RESOURCE_NAME));

const saving = ref(false);
const loadingRefs = ref(false);
const loadingPasienDetail = ref(false);

const unitOptions = ref<UnitOptionItem[]>([]);
const penjaminOptions = ref<PenjaminOptionItem[]>([]);
const kelasOptions = ref<KelasOptionItem[]>([]);

const showPasienPicker = ref(false);
const selectedPasienDetail = ref<PasienItem | null>(null);
const selectedJadwal = ref<JadwalDokterTersediaItem | null>(null);
const selectedDokterText = ref("");
const wilayahLabel = ref("");
const wilayahKey = ref(0);

const lastCreatedVisit = ref<PendaftaranItem | null>(null);
const showDetailModal = ref(false);

const createDefaultPasienForm = (): UnifiedPasienFormState => ({
  selectedPasienId: null,
  noRm: "",
  isBayiBaruLahir: false,
  isIdentitasTidakDiketahui: false,
  jenisIdentitas: JenisIdentitas.KTP,
  nik: "",
  noIdentitasLain: "",
  namaLengkap: "",
  tempatLahir: "",
  tanggalLahir: "",
  jenisKelamin: JenisKelamin.LAKI_LAKI,
  noTelepon: "",
  idKelurahan: "",
  alamatKtp: "",
  alamatSamaKtp: true,
  alamatDomisili: "",
  namaPj: "",
  hubunganPj: "",
  noHpPj: "",
});

const pasienForm = ref<UnifiedPasienFormState>(createDefaultPasienForm());
const penjaminState = ref<PenjaminKunjunganMultiState>(
  createDefaultPenjaminMultiState(),
);
const primaryJenisPenjamin = computed(() =>
  getEffectivePrimaryJenisPenjamin(penjaminState.value),
);

const visitForm = ref({
  tanggalKunjungan: formatDateForInput(new Date()),
  unitId: undefined as number | undefined,
  jadwalDokterId: undefined as number | undefined,
  dokterId: undefined as number | undefined,
  bedId: undefined as number | undefined,
  caraMasuk: CaraMasukPasien.DATANG_SENDIRI,
  asalRujukan: "",
  keluhanUtama: "",
  catatan: "",
});

const errors = ref<Record<string, string | undefined>>({});

const registrableUnits = computed(() =>
  unitOptions.value.filter((u) =>
    Boolean(REGISTRABLE_UNIT_JENIS_TO_LAYANAN[u.jenisUnit]),
  ),
);

const unitSelectOptions = computed(() =>
  registrableUnits.value.map((u) => ({
    id: u.id,
    displayLabel: `${u.kode} — ${u.nama} (${getOptionLabel(JENIS_LAYANAN_PENDAFTARAN_OPTIONS, REGISTRABLE_UNIT_JENIS_TO_LAYANAN[u.jenisUnit])})`,
  })),
);

const selectedUnit = computed(
  () =>
    registrableUnits.value.find(
      (u) => u.id === Number(visitForm.value.unitId),
    ) ?? null,
);

const targetLayanan = computed<JenisLayananPendaftaran | null>(() =>
  selectedUnit.value
    ? REGISTRABLE_UNIT_JENIS_TO_LAYANAN[selectedUnit.value.jenisUnit] ?? null
    : null,
);

const isTargetRajal = computed(
  () => targetLayanan.value === JenisLayananPendaftaran.RAWAT_JALAN,
);

const isTargetInpatient = computed(() =>
  Boolean(targetLayanan.value && isInpatientLayanan(targetLayanan.value)),
);

const savedPenjaminList = computed(
  () => selectedPasienDetail.value?.penjaminList ?? [],
);

const primaryHakKelasId = computed<number | null>(() => {
  if (
    penjaminState.value.paymentType !== "asuransi" ||
    penjaminState.value.items.length === 0
  ) {
    return null;
  }
  const primary = penjaminState.value.items[0];
  if (!primary) return null;
  if (primary.kelasHakId) return Number(primary.kelasHakId);
  if (primary.sourceMode === "saved" && primary.pasienPenjaminId) {
    const saved = savedPenjaminList.value.find(
      (c) => c.id === primary.pasienPenjaminId,
    );
    return saved?.kelasHakId ?? null;
  }
  return null;
});

// Status langkah untuk Progress Stepper & Ringkasan Live
const isPasienStepDone = computed(() => {
  const pf = pasienForm.value;
  if (pf.selectedPasienId) return true;
  if (!pf.namaLengkap.trim()) return false;
  if (
    pf.jenisIdentitas === JenisIdentitas.KTP &&
    pf.nik.trim() &&
    !/^\d{16}$/.test(pf.nik.trim())
  ) {
    return false;
  }
  return true;
});

const isPenjaminStepDone = computed(() => {
  if (penjaminState.value.paymentType === "umum") return true;
  const checkErrors: Record<string, string | undefined> = {};
  validatePenjaminMultiState(
    penjaminState.value,
    penjaminOptions.value,
    savedPenjaminList.value.filter((c) => c.status !== "N"),
    checkErrors,
  );
  return Object.values(checkErrors).every((v) => !v);
});

const isLayananStepDone = computed(() => {
  const v = visitForm.value;
  if (!v.unitId) return false;
  if (isTargetRajal.value && !v.jadwalDokterId) return false;
  if (!v.jadwalDokterId && !v.dokterId) return false;
  if (isTargetInpatient.value && !v.bedId) return false;
  return true;
});

const penjaminSummaryLabel = computed(() => {
  if (penjaminState.value.paymentType === "umum") {
    return "Umum / Pribadi";
  }
  const names = penjaminState.value.items
    .map((item) => {
      const found = penjaminOptions.value.find(
        (p) => p.id === Number(item.penjaminId),
      );
      return found?.nama || (item.jenisPenjamin ? String(item.jenisPenjamin) : "");
    })
    .filter(Boolean);
  return names.length > 0 ? names.join(" + ") : "Asuransi (belum dipilih)";
});

const clearError = (key: string) => {
  errors.value[key] = undefined;
};

const setError = (key: string, message: string) => {
  errors.value[key] = message;
};

const scrollToSection = (sectionId: string) => {
  if (typeof document === "undefined") return;
  const el = document.getElementById(sectionId);
  if (el) {
    el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
};

const loadReferences = async () => {
  loadingRefs.value = true;
  try {
    const [unitRes, penjaminRes, kelasRes] = await Promise.allSettled([
      unitService.getUnitOptions(),
      penjaminService.getPenjaminOptions(),
      kelasService.getKelasOptions(),
    ]);
    if (unitRes.status === "fulfilled") unitOptions.value = unitRes.value;
    if (penjaminRes.status === "fulfilled") penjaminOptions.value = penjaminRes.value;
    if (kelasRes.status === "fulfilled") kelasOptions.value = kelasRes.value;
  } finally {
    loadingRefs.value = false;
  }
};

const populateExistingPatient = (detail: PasienItem) => {
  selectedPasienDetail.value = detail;
  const p = detail.penduduk;
  wilayahLabel.value = formatKelurahanLabel(p?.kelurahan);
  wilayahKey.value += 1;

  pasienForm.value = {
    selectedPasienId: detail.id,
    noRm: detail.noRm || "",
    isBayiBaruLahir: Boolean(detail.isBayiBaruLahir),
    isIdentitasTidakDiketahui: Boolean(detail.isIdentitasTidakDiketahui),
    jenisIdentitas: p?.jenisIdentitas ?? JenisIdentitas.KTP,
    nik: p?.nik || "",
    noIdentitasLain: p?.noIdentitasLain || "",
    namaLengkap: p?.namaLengkap || "",
    tempatLahir: p?.tempatLahir || "",
    tanggalLahir: p?.tanggalLahir ? String(p.tanggalLahir).slice(0, 10) : "",
    jenisKelamin: p?.jenisKelamin ?? JenisKelamin.LAKI_LAKI,
    noTelepon: p?.noTelepon || "",
    idKelurahan: p?.idKelurahan || "",
    alamatKtp: p?.alamatKtp || "",
    alamatSamaKtp: detail.alamatSamaKtp !== false,
    alamatDomisili: detail.alamatDomisili || "",
    namaPj: detail.namaPj || "",
    hubunganPj: detail.hubunganPj || "",
    noHpPj: detail.noHpPj || "",
  };

  penjaminState.value = createPenjaminStateFromPasienCards(
    detail.penjaminList ?? [],
  );

  clearError("newNik");
  clearError("namaLengkap");
};

const handlePickedPatient = async (picked: PasienItem) => {
  loadingPasienDetail.value = true;
  try {
    const detail = await pasienService.getPasienById(picked.id);
    populateExistingPatient(detail);
  } catch {
    populateExistingPatient(picked);
  } finally {
    loadingPasienDetail.value = false;
  }
};

const resetPasienToNew = () => {
  selectedPasienDetail.value = null;
  pasienForm.value = createDefaultPasienForm();
  wilayahLabel.value = "";
  wilayahKey.value += 1;
  clearError("newNik");
  clearError("namaLengkap");
  if (
    penjaminState.value.paymentType === "asuransi" &&
    penjaminState.value.items.some((item) => item.sourceMode === "saved")
  ) {
    penjaminState.value = createDefaultPenjaminMultiState();
  }
};

const resetFullForm = () => {
  resetPasienToNew();
  penjaminState.value = createDefaultPenjaminMultiState();
  selectedJadwal.value = null;
  selectedDokterText.value = "";
  visitForm.value = {
    tanggalKunjungan: formatDateForInput(new Date()),
    unitId: undefined,
    jadwalDokterId: undefined,
    dokterId: undefined,
    bedId: undefined,
    caraMasuk: CaraMasukPasien.DATANG_SENDIRI,
    asalRujukan: "",
    keluhanUtama: "",
    catatan: "",
  };
  errors.value = {};
};

const handleUnitChange = () => {
  clearError("unitId");
  clearError("jadwalDokterId");
  clearError("dokterId");
  clearError("bedId");
  visitForm.value.jadwalDokterId = undefined;
  visitForm.value.dokterId = undefined;
  visitForm.value.bedId = undefined;
  selectedJadwal.value = null;
  selectedDokterText.value = "";

  if (targetLayanan.value === JenisLayananPendaftaran.IGD) {
    visitForm.value.caraMasuk = CaraMasukPasien.IGD;
  } else if (visitForm.value.caraMasuk === CaraMasukPasien.IGD) {
    visitForm.value.caraMasuk = CaraMasukPasien.DATANG_SENDIRI;
  }
};

const handleSelectJadwal = (jadwal: JadwalDokterTersediaItem) => {
  selectedJadwal.value = jadwal;
  visitForm.value.unitId = jadwal.unitId;
  visitForm.value.jadwalDokterId = jadwal.id;
  visitForm.value.dokterId = jadwal.dokterId;
  const namaDokter =
    jadwal.dokter?.namaTampilan ||
    formatNamaGelarDokter(
      jadwal.dokter?.gelarDepan,
      jadwal.dokter?.penduduk?.namaLengkap,
      jadwal.dokter?.gelarBelakang,
    ) ||
    jadwal.dokter?.kodeDokter ||
    `Dokter #${jadwal.dokterId}`;
  selectedDokterText.value = `${jadwal.dokter?.kodeDokter || ""} — ${namaDokter}`;
  clearError("unitId");
  clearError("jadwalDokterId");
  clearError("dokterId");
};

const handleSelectDokter = (dokter: DokterItem) => {
  selectedJadwal.value = null;
  visitForm.value.jadwalDokterId = undefined;
  visitForm.value.dokterId = dokter.id;
  const namaDokter =
    dokter.namaTampilan ||
    formatNamaGelarDokter(
      dokter.gelarDepan,
      dokter.penduduk?.namaLengkap,
      dokter.gelarBelakang,
    ) ||
    dokter.kodeDokter;
  selectedDokterText.value = `${dokter.kodeDokter} — ${namaDokter}`;
  clearError("dokterId");
  clearError("jadwalDokterId");
};

const clearDokterOrJadwal = () => {
  selectedJadwal.value = null;
  visitForm.value.jadwalDokterId = undefined;
  visitForm.value.dokterId = undefined;
  selectedDokterText.value = "";
};

watch(
  () => visitForm.value.tanggalKunjungan,
  (nextTanggal) => {
    if (selectedJadwal.value && selectedJadwal.value.tanggal !== nextTanggal) {
      clearDokterOrJadwal();
    }
  },
);

const validatePasienSection = (next: Record<string, string | undefined>) => {
  const pf = pasienForm.value;
  if (pf.selectedPasienId) return;

  if (!pf.namaLengkap.trim()) {
    next.namaLengkap = "Nama lengkap pasien wajib diisi";
  }
  if (
    pf.jenisIdentitas === JenisIdentitas.KTP &&
    pf.nik.trim() &&
    !/^\d{16}$/.test(pf.nik.trim())
  ) {
    next.newNik = "NIK harus terdiri dari tepat 16 digit angka";
  }
};

const validatePenjaminAndVisit = (next: Record<string, string | undefined>) => {
  validatePenjaminMultiState(
    penjaminState.value,
    penjaminOptions.value,
    savedPenjaminList.value.filter((c) => c.status !== "N"),
    next,
  );

  const v = visitForm.value;
  if (!v.unitId) next.unitId = "Unit tujuan pelayanan wajib dipilih";
  if (isTargetRajal.value && !v.jadwalDokterId) {
    next.jadwalDokterId = "Unit Rawat Jalan wajib memilih jadwal praktik dokter";
  }
  if (!v.jadwalDokterId && !v.dokterId) {
    next.dokterId = "Dokter penanggung jawab / DPJP wajib dipilih";
  }
  if (isTargetInpatient.value && !v.bedId) {
    next.bedId = "Unit Rawat Inap / Intensive wajib memilih bed kosong";
  }
};

const validateForm = (): boolean => {
  const next: Record<string, string | undefined> = {};
  validatePasienSection(next);
  validatePenjaminAndVisit(next);
  errors.value = next;

  const activeEntries = Object.entries(next).filter(
    (entry): entry is [string, string] => Boolean(entry[1]),
  );
  if (activeEntries.length > 0) {
    // Prioritaskan toast spesifik NIK jika gagal, atau error pertama yang ditemukan
    const nikError = next.newNik;
    const [firstKey, firstMsg] = activeEntries[0]!;
    showToast(nikError || firstMsg, "error");

    if (nikError || firstKey === "namaLengkap") {
      scrollToSection("section-pasien");
    } else if (firstKey.startsWith("penjamin")) {
      scrollToSection("section-penjamin");
    } else {
      scrollToSection("section-layanan");
    }
    return false;
  }

  return true;
};

const buildPasienBaruPayload = (): CreatePasienPayload => {
  const pf = pasienForm.value;
  return {
    isBayiBaruLahir: pf.isBayiBaruLahir,
    isIdentitasTidakDiketahui: pf.isIdentitasTidakDiketahui,
    alamatSamaKtp: pf.alamatSamaKtp,
    alamatDomisili: pf.alamatSamaKtp
      ? undefined
      : pf.alamatDomisili.trim() || undefined,
    namaPj: pf.namaPj.trim() || undefined,
    hubunganPj: pf.hubunganPj || undefined,
    noHpPj: pf.noHpPj.trim() || undefined,
    penduduk: {
      jenisIdentitas: pf.jenisIdentitas,
      nik:
        pf.jenisIdentitas === JenisIdentitas.KTP
          ? pf.nik.trim() || undefined
          : undefined,
      noIdentitasLain:
        pf.jenisIdentitas !== JenisIdentitas.KTP
          ? pf.noIdentitasLain.trim() || undefined
          : undefined,
      namaLengkap: pf.namaLengkap.trim(),
      tempatLahir: pf.tempatLahir.trim() || undefined,
      tanggalLahir: pf.tanggalLahir || undefined,
      jenisKelamin: pf.jenisKelamin,
      noTelepon: pf.noTelepon.trim() || undefined,
      idKelurahan: pf.idKelurahan || undefined,
      alamatKtp: pf.alamatKtp.trim() || undefined,
    },
  };
};

const buildCreatePayload = (): CreatePendaftaranPayload => {
  const v = visitForm.value;

  return {
    pasienId: pasienForm.value.selectedPasienId ?? undefined,
    pasienBaru: pasienForm.value.selectedPasienId
      ? undefined
      : buildPasienBaruPayload(),
    tanggalKunjungan: v.tanggalKunjungan || undefined,
    unitId: Number(v.unitId),
    jadwalDokterId: v.jadwalDokterId,
    dokterId: v.dokterId,
    bedId: isTargetRajal.value ? undefined : v.bedId,
    penjaminList: buildPenjaminListPayload(penjaminState.value),
    caraMasuk: v.caraMasuk,
    asalRujukan: v.asalRujukan.trim() || undefined,
    keluhanUtama: v.keluhanUtama.trim() || undefined,
    catatan: v.catatan.trim() || undefined,
  };
};

const handleSubmit = async () => {
  if (!canCreateData.value) {
    showToast("Anda tidak memiliki akses untuk mendaftarkan kunjungan", "error");
    return;
  }
  if (!validateForm() || saving.value) return;

  saving.value = true;
  try {
    const created = await pendaftaranService.createPendaftaran(
      buildCreatePayload(),
    );
    lastCreatedVisit.value = created;
    const queueLabel = created.kodeAntreanSaatIni
      ? ` • Antrean: ${created.kodeAntreanSaatIni}`
      : "";
    showToast(
      `Pendaftaran berhasil (${created.noRegistrasi}${queueLabel})`,
      "success",
    );
    resetFullForm();
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  } catch (err: unknown) {
    showToast(
      extractApiErrorMessage(err, "Gagal memproses pendaftaran pasien"),
      "error",
    );
  } finally {
    saving.value = false;
  }
};

const startNewRegistration = () => {
  lastCreatedVisit.value = null;
  if (typeof window !== "undefined") {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
};

onMounted(() => {
  loadReferences();
  companyProfileStore.fetchProfile();
  tenantSettingsStore.fetchSettings();
});
</script>

<template>
  <div class="space-y-5 max-w-[1440px] mx-auto">
    <!-- HEADER -->
    <div
      class="bg-gradient-to-r from-primary/10 via-base-100 to-base-100 border border-base-content/10 rounded-2xl p-5 sm:p-6 shadow-sm"
    >
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="flex items-start sm:items-center gap-3.5 min-w-0">
          <div
            class="w-12 h-12 rounded-2xl border bg-primary text-primary-content border-primary/20 shadow-md shadow-primary/20 flex items-center justify-center shrink-0"
          >
            <ClipboardPlus class="w-6 h-6" />
          </div>
          <div class="min-w-0">
            <h1 class="text-lg sm:text-xl font-extrabold text-base-content tracking-tight">
              {{
                lastCreatedVisit
                  ? tenantSettingsStore.pendaftaranSuksesTitle
                  : tenantSettingsStore.pendaftaranTitle
              }}
            </h1>
            <p class="text-xs sm:text-sm text-base-content/65 mt-0.5">
              {{
                lastCreatedVisit
                  ? tenantSettingsStore.pendaftaranSuksesSubtitle
                  : tenantSettingsStore.pendaftaranSubtitle
              }}
            </p>
          </div>
        </div>

        <NuxtLink
          :to="slugPath('/transaksi/informasi-kunjungan')"
          class="btn btn-outline btn-primary rounded-xl font-bold gap-2 w-full sm:w-auto shrink-0 bg-base-100"
        >
          <ClipboardCheck class="w-4 h-4" />
          <span>Informasi Kunjungan</span>
        </NuxtLink>
      </div>

      <!-- 3-STEP PROGRESS STEPPER -->
      <div
        v-if="!lastCreatedVisit"
        class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 mt-5 pt-4 border-t border-base-content/10"
      >
        <button
          type="button"
          class="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition"
          :class="
            isPasienStepDone
              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
              : 'bg-base-100 border-base-content/10 text-base-content/80 hover:border-primary/40'
          "
          @click="scrollToSection('section-pasien')"
        >
          <span
            class="w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0"
            :class="
              isPasienStepDone
                ? 'bg-emerald-500 text-white'
                : 'bg-primary/15 text-primary'
            "
          >
            <CheckCircle2 v-if="isPasienStepDone" class="w-3.5 h-3.5" />
            <span v-else>1</span>
          </span>
          <div class="min-w-0">
            <div class="text-xs font-extrabold truncate">Identitas Pasien</div>
            <div class="text-[11px] opacity-75 truncate">
              {{ pasienForm.namaLengkap || "Belum dilengkapi" }}
            </div>
          </div>
        </button>

        <button
          type="button"
          class="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition"
          :class="
            isPenjaminStepDone
              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
              : 'bg-base-100 border-base-content/10 text-base-content/80 hover:border-primary/40'
          "
          @click="scrollToSection('section-penjamin')"
        >
          <span
            class="w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0"
            :class="
              isPenjaminStepDone
                ? 'bg-emerald-500 text-white'
                : 'bg-primary/15 text-primary'
            "
          >
            <CheckCircle2 v-if="isPenjaminStepDone" class="w-3.5 h-3.5" />
            <span v-else>2</span>
          </span>
          <div class="min-w-0">
            <div class="text-xs font-extrabold truncate">Cara Bayar / Penjamin</div>
            <div class="text-[11px] opacity-75 truncate">{{ penjaminSummaryLabel }}</div>
          </div>
        </button>

        <button
          type="button"
          class="flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition"
          :class="
            isLayananStepDone
              ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
              : 'bg-base-100 border-base-content/10 text-base-content/80 hover:border-primary/40'
          "
          @click="scrollToSection('section-layanan')"
        >
          <span
            class="w-6 h-6 rounded-full text-xs font-extrabold flex items-center justify-center shrink-0"
            :class="
              isLayananStepDone
                ? 'bg-emerald-500 text-white'
                : 'bg-primary/15 text-primary'
            "
          >
            <CheckCircle2 v-if="isLayananStepDone" class="w-3.5 h-3.5" />
            <span v-else>3</span>
          </span>
          <div class="min-w-0">
            <div class="text-xs font-extrabold truncate">Layanan, Jadwal &amp; Dokter</div>
            <div class="text-[11px] opacity-75 truncate">
              {{ selectedUnit?.nama || "Pilih unit & dokter" }}
            </div>
          </div>
        </button>
      </div>
    </div>

    <!-- HASIL PENDAFTARAN: HALAMAN INFORMASI PASIEN YANG DIDAFTARKAN -->
    <PendaftaranSuccessSummary
      v-if="lastCreatedVisit"
      :visit="lastCreatedVisit"
      @open-detail="showDetailModal = true"
      @register-another="startNewRegistration"
    />

    <form v-else class="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start" @submit.prevent="handleSubmit">
      <!-- KOLOM UTAMA (FORM) -->
      <div class="xl:col-span-8 space-y-5">
        <!-- 1. FORM TERPADU IDENTITAS PASIEN (LAMA / BARU) -->
        <div id="section-pasien" class="scroll-mt-4">
          <PendaftaranPasienForm
            :form="pasienForm"
            :selected-pasien="selectedPasienDetail"
            :wilayah-label="wilayahLabel"
            :wilayah-key="wilayahKey"
            :loading-detail="loadingPasienDetail"
            :errors="errors"
            @open-picker="showPasienPicker = true"
            @reset-to-new="resetPasienToNew"
            @clear-error="clearError"
            @set-error="setError"
          />
        </div>

        <!-- 2. CARA BAYAR / PENJAMIN -->
        <div id="section-penjamin" class="scroll-mt-4">
          <PendaftaranPenjaminSection
            :state="penjaminState"
            :saved-penjamin-list="savedPenjaminList"
            :penjamin-options="penjaminOptions"
            :kelas-options="kelasOptions"
            :errors="errors"
            @clear-error="clearError"
          />
        </div>

        <!-- 3. TUJUAN PELAYANAN, LIST JADWAL & DOKTER, BED & ANAMNESA -->
        <div
          id="section-layanan"
          class="scroll-mt-4 bg-base-100 border border-base-content/10 rounded-2xl p-4 sm:p-6 shadow-xs space-y-5"
        >
          <div class="flex items-center justify-between gap-2 pb-4 border-b border-base-content/10">
            <div class="flex items-center gap-3">
              <div class="w-9 h-9 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Building class="w-4.5 h-4.5" />
              </div>
              <div>
                <h2 class="text-sm font-extrabold uppercase tracking-wider text-base-content">
                  3. Tujuan Layanan, Dokter &amp; Anamnesa Loket
                </h2>
                <p class="text-xs text-base-content/60 mt-0.5">
                  Pilih unit pelayanan lalu pilih langsung jadwal praktik atau dokter dari daftar
                </p>
              </div>
            </div>

            <span
              v-if="targetLayanan"
              class="text-[11px] font-bold px-2.5 py-1 rounded-lg border shrink-0"
              :class="getJenisLayananBadgeClass(targetLayanan)"
            >
              {{ getOptionLabel(JENIS_LAYANAN_PENDAFTARAN_OPTIONS, targetLayanan) }}
            </span>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-bold text-base-content/80 mb-1.5">
                Tanggal Kunjungan
              </label>
              <FlatpickrDate
                v-model="visitForm.tanggalKunjungan"
                :clearable="false"
                placeholder="Pilih tanggal kunjungan..."
              />
            </div>

            <div class="sm:col-span-2">
              <label class="block text-xs font-bold text-base-content/80 mb-1.5">
                Unit Tujuan Pelayanan <span class="text-error">*</span>
              </label>
              <Select2
                v-model="visitForm.unitId"
                :options="unitSelectOptions"
                label-key="displayLabel"
                value-key="id"
                placeholder="Pilih poliklinik / IGD / bangsal..."
                :error="Boolean(errors.unitId)"
                @change="handleUnitChange"
              />
              <span v-if="errors.unitId" class="text-xs text-error font-semibold mt-1 block">
                {{ errors.unitId }}
              </span>
            </div>
          </div>

          <!-- PEMILIHAN JADWAL PRAKTIK & DOKTER DALAM BENTUK LIST INLINE -->
          <div class="space-y-2.5">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <label class="block text-xs font-bold text-base-content/80">
                {{ isTargetRajal ? "Pilih Jadwal Praktik & Dokter" : "Pilih Dokter / DPJP & Jadwal" }}
                <span class="text-error">*</span>
              </label>

              <button
                v-if="selectedDokterText"
                type="button"
                class="btn btn-ghost btn-xs rounded-lg text-error font-bold gap-1"
                @click="clearDokterOrJadwal"
              >
                <X class="w-3.5 h-3.5" />
                <span>Hapus Pilihan</span>
              </button>
            </div>

            <!-- Kartu Ringkas Dokter/Jadwal Terpilih -->
            <div
              v-if="selectedDokterText"
              class="p-3.5 rounded-xl border border-primary/35 bg-primary/5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div class="min-w-0 space-y-0.5">
                <div class="font-bold text-sm text-base-content flex items-center gap-2 truncate">
                  <Stethoscope class="w-4 h-4 text-primary shrink-0" />
                  <span class="truncate">{{ selectedDokterText }}</span>
                </div>
                <div v-if="selectedJadwal" class="text-[11px] text-base-content/70 flex flex-wrap items-center gap-2">
                  <span class="font-semibold text-base-content/85">{{ selectedJadwal.unit?.nama }}</span>
                  <span class="inline-flex items-center gap-1 font-mono font-bold text-primary">
                    • <Clock class="w-3 h-3" /> {{ selectedJadwal.jamMulai }} - {{ selectedJadwal.jamSelesai }}
                  </span>
                  <span v-if="selectedJadwal.sesi">
                    • Sesi {{ getOptionLabel(SESI_PRAKTIK_OPTIONS, selectedJadwal.sesi) }}
                  </span>
                  <span v-if="!selectedJadwal.kuotaInfo.isUnlimited" class="inline-flex items-center gap-1">
                    • <Users class="w-3 h-3" /> Sisa {{ selectedJadwal.kuotaInfo.sisaKuotaTotal }}/{{ selectedJadwal.kuotaInfo.kuotaTotal }}
                  </span>
                </div>
                <div v-else class="text-[11px] text-base-content/65">
                  Terpilih sebagai Dokter Penanggung Jawab (DPJP / Dokter Jaga)
                </div>
              </div>
              <span class="badge badge-sm badge-primary font-bold shrink-0">
                Terpilih
              </span>
            </div>

            <!-- List Jadwal & Dokter -->
            <DokterJadwalListPicker
              :unit="selectedUnit"
              :tanggal="visitForm.tanggalKunjungan"
              :jenis-penjamin="primaryJenisPenjamin"
              :selected-dokter-id="visitForm.dokterId ?? null"
              :selected-jadwal-id="visitForm.jadwalDokterId ?? null"
              :error="errors.jadwalDokterId || errors.dokterId"
              @select-jadwal="handleSelectJadwal"
              @select-dokter="handleSelectDokter"
            />

            <span v-if="errors.jadwalDokterId || errors.dokterId" class="text-xs text-error font-semibold block">
              {{ errors.jadwalDokterId || errors.dokterId }}
            </span>
          </div>

          <!-- Pilihan Bed Kosong (Ranap / Intensive / IGD ber-bed) -->
          <div
            v-if="selectedUnit && !isTargetRajal && selectedUnit.isTersediaBed"
            class="space-y-1.5 pt-2 border-t border-base-content/10"
          >
            <label class="block text-xs font-bold text-base-content/80">
              Pilih Tempat Tidur (Bed Kosong)
              <span v-if="isTargetInpatient" class="text-error">*</span>
              <span v-else class="font-normal text-base-content/55">(Opsional untuk IGD)</span>
            </label>
            <BedKosongPicker
              v-model="visitForm.bedId"
              :unit-id="visitForm.unitId"
              :kelas-hak-id="primaryHakKelasId"
              :kelas-options="kelasOptions"
              :required="isTargetInpatient"
              :error="errors.bedId"
              @selected="clearError('bedId')"
            />
          </div>

          <!-- Informasi Masuk & Keluhan -->
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-base-content/10">
            <div>
              <label class="block text-xs font-bold text-base-content/80 mb-1.5">
                Cara Masuk Pasien
              </label>
              <select
                v-model="visitForm.caraMasuk"
                class="select select-bordered w-full rounded-xl h-11 text-sm"
              >
                <option v-for="opt in CARA_MASUK_PASIEN_OPTIONS" :key="opt.value" :value="opt.value">
                  {{ opt.label }}
                </option>
              </select>
            </div>

            <div>
              <label class="block text-xs font-bold text-base-content/80 mb-1.5">
                Asal Rujukan (Opsional)
              </label>
              <input
                v-model="visitForm.asalRujukan"
                type="text"
                maxlength="150"
                placeholder="Contoh: Klinik Pratama Sehat"
                class="input input-bordered w-full rounded-xl h-11 text-sm"
              />
            </div>

            <div class="sm:col-span-2">
              <label class="block text-xs font-bold text-base-content/80 mb-1.5">
                Keluhan Utama Saat Daftar
              </label>
              <input
                v-model="visitForm.keluhanUtama"
                type="text"
                maxlength="1000"
                placeholder="Contoh: Demam sejak 3 hari disertai pusing"
                class="input input-bordered w-full rounded-xl h-11 text-sm"
              />
            </div>

            <div class="sm:col-span-2">
              <label class="block text-xs font-bold text-base-content/80 mb-1.5">
                Catatan Petugas
              </label>
              <input
                v-model="visitForm.catatan"
                type="text"
                maxlength="1000"
                placeholder="Catatan loket pendaftaran"
                class="input input-bordered w-full rounded-xl h-11 text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      <!-- KOLOM KANAN: RINGKASAN STICKY & AKSI SIMPAN -->
      <div class="xl:col-span-4 xl:sticky xl:top-4 space-y-4">
        <div class="bg-base-100 border border-base-content/10 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4">
          <div class="flex items-center justify-between gap-2 pb-3 border-b border-base-content/10">
            <h3 class="text-xs font-extrabold uppercase tracking-wider text-base-content/80 flex items-center gap-2">
              <ClipboardCheck class="w-4 h-4 text-primary" />
              <span>Ringkasan Pendaftaran</span>
            </h3>
            <span
              class="badge badge-xs font-bold"
              :class="
                isPasienStepDone && isPenjaminStepDone && isLayananStepDone
                  ? 'badge-success'
                  : 'badge-ghost'
              "
            >
              {{
                isPasienStepDone && isPenjaminStepDone && isLayananStepDone
                  ? "Siap Simpan"
                  : "Lengkapi Data"
              }}
            </span>
          </div>

          <div class="space-y-3 text-xs">
            <!-- Ringkasan Pasien -->
            <div class="p-3 rounded-xl bg-base-200/40 border border-base-content/10 space-y-1">
              <div class="flex items-center justify-between text-[11px] font-bold text-base-content/60">
                <span class="inline-flex items-center gap-1">
                  <UserRound class="w-3.5 h-3.5 text-primary" />
                  Pasien
                </span>
                <span>{{ pasienForm.selectedPasienId ? `RM ${pasienForm.noRm}` : "Pasien Baru" }}</span>
              </div>
              <div class="font-bold text-sm text-base-content truncate">
                {{ pasienForm.namaLengkap || "Belum diisi" }}
              </div>
              <div class="text-[11px] text-base-content/65 flex flex-wrap gap-x-2">
                <span>{{ getOptionLabel(JENIS_KELAMIN_OPTIONS, pasienForm.jenisKelamin) }}</span>
                <span v-if="pasienForm.jenisIdentitas === JenisIdentitas.KTP && pasienForm.nik">
                  • NIK {{ pasienForm.nik }}
                </span>
                <span v-else-if="pasienForm.jenisIdentitas !== JenisIdentitas.KTP">
                  • {{ getOptionLabel(JENIS_IDENTITAS_OPTIONS, pasienForm.jenisIdentitas) }}
                </span>
              </div>
            </div>

            <!-- Ringkasan Penjamin -->
            <div class="p-3 rounded-xl bg-base-200/40 border border-base-content/10 space-y-1">
              <div class="flex items-center justify-between text-[11px] font-bold text-base-content/60">
                <span class="inline-flex items-center gap-1">
                  <CreditCard class="w-3.5 h-3.5 text-primary" />
                  Cara Bayar
                </span>
                <span v-if="penjaminState.paymentType === 'asuransi'">
                  {{ penjaminState.items.length }} Penjamin
                </span>
              </div>
              <div class="font-bold text-base-content truncate">
                {{ penjaminSummaryLabel }}
              </div>
            </div>

            <!-- Ringkasan Unit & Dokter -->
            <div class="p-3 rounded-xl bg-base-200/40 border border-base-content/10 space-y-1">
              <div class="flex items-center justify-between text-[11px] font-bold text-base-content/60">
                <span class="inline-flex items-center gap-1">
                  <Stethoscope class="w-3.5 h-3.5 text-primary" />
                  Layanan &amp; Dokter
                </span>
                <span>{{ formatDate(visitForm.tanggalKunjungan) }}</span>
              </div>
              <div class="font-bold text-base-content truncate">
                {{ selectedUnit?.nama || "Unit belum dipilih" }}
              </div>
              <div class="text-[11px] text-base-content/70 truncate">
                {{ selectedDokterText || "Jadwal / dokter belum dipilih" }}
              </div>
              <div
                v-if="selectedJadwal"
                class="text-[11px] font-mono font-bold text-primary"
              >
                {{ selectedJadwal.jamMulai }} - {{ selectedJadwal.jamSelesai }}
              </div>
            </div>
          </div>

          <div
            v-if="!canCreateData"
            class="p-3 rounded-xl bg-warning/10 border border-warning/30 text-xs text-base-content/80 flex items-center gap-2"
          >
            <ShieldCheck class="w-4 h-4 text-warning shrink-0" />
            <span>Anda tidak memiliki hak akses untuk menyimpan pendaftaran.</span>
          </div>

          <div class="space-y-2 pt-2 border-t border-base-content/10">
            <button
              type="submit"
              class="btn btn-primary w-full rounded-xl font-bold shadow-md shadow-primary/25 gap-2"
              :disabled="saving || loadingRefs || !canCreateData"
            >
              <span v-if="saving" class="loading loading-spinner loading-xs"></span>
              <ClipboardPlus v-else class="w-4 h-4" />
              <span>{{ saving ? "Memproses Pendaftaran..." : "Simpan & Daftarkan Kunjungan" }}</span>
            </button>

            <button
              type="button"
              class="btn btn-ghost btn-sm w-full rounded-xl gap-2 text-base-content/70"
              :disabled="saving"
              @click="resetFullForm"
            >
              <RotateCcw class="w-4 h-4" />
              <span>Reset Semua Formulir</span>
            </button>
          </div>
        </div>
      </div>
    </form>

    <!-- POPUP PEMILIHAN PASIEN -->
    <PasienPickerModal
      :show="showPasienPicker"
      :selected-pasien-id="pasienForm.selectedPasienId"
      @close="showPasienPicker = false"
      @select="handlePickedPatient"
    />

    <!-- MODAL DETAIL KUNJUNGAN BARU -->
    <PendaftaranDetailModal
      :show="showDetailModal"
      :pendaftaran-id="lastCreatedVisit?.id ?? null"
      :can-manage="false"
      @close="showDetailModal = false"
    />
  </div>
</template>
