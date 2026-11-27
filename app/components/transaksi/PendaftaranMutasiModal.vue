<script setup lang="ts">
import { computed, ref, watch } from "vue";
import {
  AlertTriangle,
  ArrowRightLeft,
  BedDouble,
  Building,
  CheckCircle2,
  Clock,
  CreditCard,
  Search,
  Sparkles,
  Stethoscope,
  Ticket,
  UserCheck,
  Users,
  X,
} from "lucide-vue-next";
import Select2 from "@/components/ui/Select2.vue";
import FlatpickrDate from "@/components/ui/FlatpickrDate.vue";
import FlatpickrTime from "@/components/ui/FlatpickrTime.vue";
import BedKosongPicker from "@/components/transaksi/BedKosongPicker.vue";
import DokterJadwalPickerModal from "@/components/transaksi/DokterJadwalPickerModal.vue";
import { BedService } from "@/services/bed.service";
import { KelasService } from "@/services/kelas.service";
import { PendaftaranService } from "@/services/pendaftaran.service";
import { UnitService } from "@/services/unit.service";
import { useAuthStore } from "@/stores/auth";
import { useCompanyProfileStore } from "@/stores/company-profile";
import { useCurrency } from "@/composables/useCurrency";
import { useDate } from "@/composables/useDate";
import { usePermission } from "@/composables/usePermission";
import { useToast } from "@/composables/useToast";
import { extractApiErrorMessage } from "@/utils/api-error.util";
import {
  buildPenjaminListPayload,
  createPenjaminStateFromPendaftaran,
} from "@/utils/pendaftaran-penjamin.util";
import {
  buildMutasiSubmissionTexts,
  compareBedKelasWithHak,
  currentTimeHHMM,
  getAllowedMutasiModeMetas,
  getMutasiModeMeta,
  getPrimaryPenjaminInfo,
  parseIsoToMinutes,
  parseLocalDateTimeMinutes,
  resolveDefaultSkemaKelas,
  resolveDokterDisplayLabel,
} from "@/utils/pendaftaran-mutasi.util";
import { printNomorAntreanVisit } from "@/utils/pendaftaran-print.util";
import { resolvePrintClinicHeader } from "@/utils/print-document.util";
import {
  getOptionLabel,
  isInpatientLayanan,
  JENIS_LAYANAN_PENDAFTARAN_OPTIONS,
  JenisLayananPendaftaran,
  JenisPenjamin,
  REGISTRABLE_UNIT_JENIS_TO_LAYANAN,
  SESI_PRAKTIK_OPTIONS,
  SKEMA_KELAS_RANAP_OPTIONS,
  SkemaKelasRanap,
  StatusKetersediaanBed,
  StatusPenempatanUnit,
  type BedOptionItem,
  type DokterItem,
  type JadwalDokterTersediaItem,
  type KelasOptionItem,
  type MutasiFlowMode,
  type PendaftaranItem,
  type PendaftaranUnitHistoryItem,
  type RajalMutasiIntensi,
  type StatusBedAsalKeluar,
  type UnitOptionItem,
} from "@/types/simrs";

const props = defineProps<{
  show: boolean;
  pendaftaran: PendaftaranItem | null;
}>();

const emit = defineEmits<{
  (e: "close"): void;
  (e: "updated", item: PendaftaranItem): void;
}>();

const pendaftaranService = PendaftaranService();
const unitService = UnitService();
const kelasService = KelasService();
const bedService = BedService();
const authStore = useAuthStore();
const companyProfileStore = useCompanyProfileStore();
const { formatRupiah } = useCurrency();
const { formatDateForInput, formatDateTime } = useDate();
const { canWrite } = usePermission();
const { showToast } = useToast();

const canManageBedStatus = computed(() => canWrite("/master/bed", "Bed"));

const saving = ref(false);
const loadingOptions = ref(false);
const visitDetail = ref<PendaftaranItem | null>(null);
const unitOptions = ref<UnitOptionItem[]>([]);
const kelasOptions = ref<KelasOptionItem[]>([]);
const showDokterPicker = ref(false);
const completedVisit = ref<PendaftaranItem | null>(null);

const selectedJadwal = ref<JadwalDokterTersediaItem | null>(null);
const selectedBed = ref<BedOptionItem | null>(null);
const selectedDokterLabel = ref("");

const activeMode = ref<MutasiFlowMode>("MUTASI_RAJAL");

interface MutasiFormState {
  rajalIntensi: RajalMutasiIntensi;
  unitTujuanId: number | undefined;
  jadwalDokterId: number | undefined;
  dokterTujuanId: number | undefined;
  bedTujuanId: number | undefined;
  tanggalMutasi: string;
  jamMutasi: string;
  skemaKelas: SkemaKelasRanap;
  statusBedAsalKeluar: StatusBedAsalKeluar;
  noSepRanap: string;
  alasan: string;
  catatan: string;
}

const createDefaultForm = (): MutasiFormState => ({
  rajalIntensi: "KONSUL",
  unitTujuanId: undefined,
  jadwalDokterId: undefined,
  dokterTujuanId: undefined,
  bedTujuanId: undefined,
  tanggalMutasi: formatDateForInput(new Date()),
  jamMutasi: currentTimeHHMM(),
  skemaKelas: SkemaKelasRanap.SESUAI_HAK,
  statusBedAsalKeluar: canManageBedStatus.value
    ? StatusKetersediaanBed.PEMBERSIHAN
    : StatusKetersediaanBed.KOSONG,
  noSepRanap: "",
  alasan: "",
  catatan: "",
});

const form = ref<MutasiFormState>(createDefaultForm());
const errors = ref<Partial<Record<keyof MutasiFormState | "general", string>>>({});

const activeVisit = computed<PendaftaranItem | null>(
  () => visitDetail.value ?? props.pendaftaran,
);

const currentlyInpatient = computed(() =>
  Boolean(activeVisit.value && isInpatientLayanan(activeVisit.value.jenisLayananSaatIni)),
);

const availableModeMetas = computed(() =>
  getAllowedMutasiModeMetas(currentlyInpatient.value),
);

const currentModeMeta = computed(() => getMutasiModeMeta(activeMode.value));

const primaryPenjaminInfo = computed(() =>
  getPrimaryPenjaminInfo(activeVisit.value),
);

const activePlacement = computed<PendaftaranUnitHistoryItem | null>(
  () =>
    activeVisit.value?.historyUnit?.find(
      (h: PendaftaranUnitHistoryItem) =>
        h.statusPenempatan === StatusPenempatanUnit.AKTIF,
    ) ?? null,
);

const allowedUnitOptions = computed(() =>
  unitOptions.value.filter((u) => {
    const layanan = REGISTRABLE_UNIT_JENIS_TO_LAYANAN[u.jenisUnit];
    if (!layanan) return false;
    if (activeMode.value === "MUTASI_RAJAL") {
      return !isInpatientLayanan(layanan);
    }
    if (activeMode.value === "ADMISI_RANAP") {
      return isInpatientLayanan(layanan);
    }
    if (activeMode.value === "MUTASI_RANAP") {
      return (
        isInpatientLayanan(layanan) &&
        u.id !== activeVisit.value?.unitSaatIniId
      );
    }
    return isInpatientLayanan(layanan);
  }),
);

const unitSelectOptions = computed(() =>
  allowedUnitOptions.value.map((u) => ({
    id: u.id,
    displayLabel: `${u.kode} — ${u.nama} (${getOptionLabel(JENIS_LAYANAN_PENDAFTARAN_OPTIONS, REGISTRABLE_UNIT_JENIS_TO_LAYANAN[u.jenisUnit])})`,
  })),
);

const selectedUnit = computed(() => {
  const targetId = Number(form.value.unitTujuanId);
  if (!targetId) return null;
  return unitOptions.value.find((u) => u.id === targetId) ?? null;
});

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

const showBedPicker = computed(() => {
  if (activeMode.value === "GANTI_DPJP") return false;
  if (!selectedUnit.value || isTargetRajal.value) return false;
  return Boolean(selectedUnit.value.isTersediaBed);
});

const showBedExitStatusOption = computed(() => {
  if (!activeVisit.value?.bedSaatIniId) return false;
  return (
    activeMode.value === "PINDAH_BED" ||
    activeMode.value === "MUTASI_RANAP"
  );
});

const kelasComparison = computed(() => {
  const bedKelasId = selectedBed.value?.kelasId ?? null;
  const bedKelas = selectedBed.value?.kelas ?? null;
  return compareBedKelasWithHak({
    bedKelasId,
    bedKelas,
    hakKelasId: primaryPenjaminInfo.value.kelasHakId,
    hakKelas: primaryPenjaminInfo.value.kelasHak,
    kelasOptions: kelasOptions.value,
  });
});

const applyModeDefaults = (mode: MutasiFlowMode) => {
  const visit = activeVisit.value;
  if (!visit) return;

  activeMode.value = mode;
  errors.value = {};
  selectedJadwal.value = null;
  selectedBed.value = null;

  const baseDate = form.value.tanggalMutasi || formatDateForInput(new Date());
  const baseTime = form.value.jamMutasi || currentTimeHHMM();
  const defaultBedExit: StatusBedAsalKeluar = canManageBedStatus.value
    ? StatusKetersediaanBed.PEMBERSIHAN
    : StatusKetersediaanBed.KOSONG;

  if (mode === "MUTASI_RAJAL") {
    selectedDokterLabel.value = "";
    form.value = {
      ...createDefaultForm(),
      tanggalMutasi: baseDate,
      jamMutasi: baseTime,
      statusBedAsalKeluar: defaultBedExit,
    };
    return;
  }

  if (mode === "ADMISI_RANAP") {
    selectedDokterLabel.value = "";
    form.value = {
      ...createDefaultForm(),
      tanggalMutasi: baseDate,
      jamMutasi: baseTime,
      statusBedAsalKeluar: defaultBedExit,
      skemaKelas: SkemaKelasRanap.SESUAI_HAK,
    };
    return;
  }

  if (mode === "PINDAH_BED") {
    selectedDokterLabel.value = resolveDokterDisplayLabel(visit.dokterSaatIni);
    form.value = {
      ...createDefaultForm(),
      unitTujuanId: visit.unitSaatIniId,
      dokterTujuanId: visit.dokterSaatIniId,
      bedTujuanId: undefined,
      tanggalMutasi: baseDate,
      jamMutasi: baseTime,
      statusBedAsalKeluar: defaultBedExit,
    };
    return;
  }

  if (mode === "MUTASI_RANAP") {
    selectedDokterLabel.value = resolveDokterDisplayLabel(visit.dokterSaatIni);
    form.value = {
      ...createDefaultForm(),
      unitTujuanId: undefined,
      dokterTujuanId: visit.dokterSaatIniId,
      bedTujuanId: undefined,
      tanggalMutasi: baseDate,
      jamMutasi: baseTime,
      statusBedAsalKeluar: defaultBedExit,
    };
    return;
  }

  // GANTI_DPJP
  selectedDokterLabel.value = "";
  form.value = {
    ...createDefaultForm(),
    unitTujuanId: visit.unitSaatIniId,
    dokterTujuanId: undefined,
    bedTujuanId: visit.bedSaatIniId ?? undefined,
    tanggalMutasi: baseDate,
    jamMutasi: baseTime,
    statusBedAsalKeluar: defaultBedExit,
  };
};

const loadModalData = async (pendaftaranId: number) => {
  loadingOptions.value = true;
  try {
    const [detailRes, unitRes, kelasRes] = await Promise.allSettled([
      pendaftaranService.getPendaftaranById(pendaftaranId),
      unitService.getUnitOptions(),
      kelasService.getKelasOptions(),
    ]);
    if (!props.show || props.pendaftaran?.id !== pendaftaranId) return;
    if (detailRes.status === "fulfilled") {
      visitDetail.value = detailRes.value;
    }
    unitOptions.value = unitRes.status === "fulfilled" ? unitRes.value : [];
    kelasOptions.value = kelasRes.status === "fulfilled" ? kelasRes.value : [];
  } finally {
    loadingOptions.value = false;
  }
};

watch(
  () => [props.show, props.pendaftaran?.id] as const,
  async ([isOpen, targetId]) => {
    if (!isOpen || !targetId || !props.pendaftaran) {
      completedVisit.value = null;
      visitDetail.value = null;
      return;
    }

    completedVisit.value = null;
    visitDetail.value = props.pendaftaran;
    form.value = createDefaultForm();
    await loadModalData(targetId);

    if (!props.show || props.pendaftaran?.id !== targetId) return;

    const initialMode: MutasiFlowMode = currentlyInpatient.value
      ? "PINDAH_BED"
      : "MUTASI_RAJAL";
    applyModeDefaults(initialMode);
  },
  { immediate: true },
);

watch(
  () => form.value.tanggalMutasi,
  (nextTanggal) => {
    if (selectedJadwal.value && selectedJadwal.value.tanggal !== nextTanggal) {
      selectedJadwal.value = null;
      form.value.jadwalDokterId = undefined;
      form.value.dokterTujuanId = undefined;
      selectedDokterLabel.value = "";
    }
  },
);

const handleSelectMode = (mode: MutasiFlowMode) => {
  if (saving.value || activeMode.value === mode) return;
  applyModeDefaults(mode);
};

const handleUnitChange = () => {
  errors.value.general = undefined;
  errors.value.unitTujuanId = undefined;
  errors.value.jadwalDokterId = undefined;
  errors.value.dokterTujuanId = undefined;
  errors.value.bedTujuanId = undefined;
  form.value.jadwalDokterId = undefined;
  form.value.bedTujuanId = undefined;
  selectedJadwal.value = null;
  selectedBed.value = null;

  if (activeMode.value === "MUTASI_RAJAL") {
    form.value.dokterTujuanId = undefined;
    selectedDokterLabel.value = "";
  }
};

const handleBedSelected = (bed: BedOptionItem | null) => {
  selectedBed.value = bed;
  errors.value.bedTujuanId = undefined;
  errors.value.general = undefined;
  errors.value.skemaKelas = undefined;

  if (bed) {
    const comp = compareBedKelasWithHak({
      bedKelasId: bed.kelasId,
      bedKelas: bed.kelas,
      hakKelasId: primaryPenjaminInfo.value.kelasHakId,
      hakKelas: primaryPenjaminInfo.value.kelasHak,
      kelasOptions: kelasOptions.value,
    });
    form.value.skemaKelas = resolveDefaultSkemaKelas(comp.status, {
      jenisUnit: selectedUnit.value?.jenisUnit,
      isIsolasi: bed.isIsolasi,
    });
  } else {
    form.value.skemaKelas = SkemaKelasRanap.SESUAI_HAK;
  }
};

const useOriginDokterAsDpjp = () => {
  const origin = activeVisit.value?.dokterSaatIni;
  if (!origin) return;
  selectedJadwal.value = null;
  form.value.jadwalDokterId = undefined;
  form.value.dokterTujuanId = origin.id;
  selectedDokterLabel.value = resolveDokterDisplayLabel(origin);
  errors.value.dokterTujuanId = undefined;
  errors.value.jadwalDokterId = undefined;
};

const handleSelectJadwal = (jadwal: JadwalDokterTersediaItem) => {
  selectedJadwal.value = jadwal;
  form.value.unitTujuanId = jadwal.unitId;
  form.value.jadwalDokterId = jadwal.id;
  form.value.dokterTujuanId = jadwal.dokterId;
  selectedDokterLabel.value = jadwal.dokter
    ? resolveDokterDisplayLabel(jadwal.dokter)
    : `Dokter #${jadwal.dokterId}`;
  errors.value.unitTujuanId = undefined;
  errors.value.jadwalDokterId = undefined;
  errors.value.dokterTujuanId = undefined;
  errors.value.general = undefined;
};

const handleSelectDokter = (dokter: DokterItem) => {
  selectedJadwal.value = null;
  form.value.jadwalDokterId = undefined;
  form.value.dokterTujuanId = dokter.id;
  selectedDokterLabel.value = resolveDokterDisplayLabel(dokter);
  errors.value.dokterTujuanId = undefined;
  errors.value.jadwalDokterId = undefined;
  errors.value.general = undefined;
};

const clearDokterOrJadwal = () => {
  selectedJadwal.value = null;
  form.value.jadwalDokterId = undefined;
  form.value.dokterTujuanId = undefined;
  selectedDokterLabel.value = "";
};

const validateTimeOrder = (
  next: Partial<Record<keyof MutasiFormState | "general", string>>,
) => {
  const f = form.value;
  if (!f.tanggalMutasi) {
    next.tanggalMutasi = "Tanggal efektif mutasi wajib diisi";
    return;
  }
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(f.jamMutasi.trim())) {
    next.jamMutasi = "Jam efektif wajib berformat HH:mm";
    return;
  }

  const entryMinutes = parseIsoToMinutes(activePlacement.value?.waktuMasuk);
  const mutasiMinutes = parseLocalDateTimeMinutes(f.tanggalMutasi, f.jamMutasi);
  if (entryMinutes !== null && mutasiMinutes !== null && mutasiMinutes < entryMinutes) {
    next.jamMutasi = `Waktu mutasi tidak boleh lebih awal dari waktu masuk unit saat ini (${formatDateTime(activePlacement.value?.waktuMasuk)})`;
  }
};

const validateForm = (): boolean => {
  const next: Partial<Record<keyof MutasiFormState | "general", string>> = {};
  const f = form.value;
  const visit = activeVisit.value;
  if (!visit) return false;

  validateTimeOrder(next);

  if (!f.unitTujuanId) {
    next.unitTujuanId = "Unit tujuan wajib dipilih";
  }

  if (activeMode.value === "MUTASI_RAJAL") {
    if (isTargetRajal.value && !f.jadwalDokterId) {
      next.jadwalDokterId = "Mutasi ke poliklinik Rawat Jalan wajib memilih jadwal dokter";
    }
    if (!f.jadwalDokterId && !f.dokterTujuanId) {
      next.dokterTujuanId = "Dokter tujuan wajib dipilih";
    }
    if (
      f.unitTujuanId === visit.unitSaatIniId &&
      ((isTargetRajal.value && f.jadwalDokterId === visit.jadwalDokterSaatIniId) ||
        (!isTargetRajal.value &&
          f.dokterTujuanId === visit.dokterSaatIniId &&
          f.bedTujuanId === (visit.bedSaatIniId ?? undefined)))
    ) {
      next.general =
        "Pilih poli, jadwal dokter, atau dokter tujuan yang berbeda dari posisi saat ini.";
    }
  } else if (activeMode.value === "ADMISI_RANAP") {
    if (!f.dokterTujuanId) {
      next.dokterTujuanId = "DPJP Utama Rawat Inap wajib dipilih";
    }
    if (!f.bedTujuanId) {
      next.bedTujuanId = "Bed tujuan Rawat Inap / Intensive wajib dipilih";
    }
  } else if (activeMode.value === "PINDAH_BED") {
    if (!f.bedTujuanId) {
      next.bedTujuanId = "Bed tujuan baru wajib dipilih";
    } else if (f.bedTujuanId === visit.bedSaatIniId) {
      next.bedTujuanId = "Pilih bed lain yang berbeda dari bed saat ini";
    }
  } else if (activeMode.value === "MUTASI_RANAP") {
    if (f.unitTujuanId === visit.unitSaatIniId) {
      next.unitTujuanId = "Pilih ruang / bangsal lain (untuk bed dalam unit yang sama, gunakan tab Pindah Bed)";
    }
    if (!f.dokterTujuanId) {
      next.dokterTujuanId = "Dokter / DPJP tujuan wajib dipilih";
    }
    if (!f.bedTujuanId) {
      next.bedTujuanId = "Bed tujuan pada unit baru wajib dipilih";
    }
  } else if (activeMode.value === "GANTI_DPJP") {
    if (!f.dokterTujuanId) {
      next.dokterTujuanId = "DPJP baru wajib dipilih";
    } else if (f.dokterTujuanId === visit.dokterSaatIniId) {
      next.dokterTujuanId = "DPJP tujuan harus berbeda dari DPJP saat ini";
    }
    if (!f.alasan.trim()) {
      next.alasan = "Alasan alih DPJP wajib diisi untuk audit rekam medis";
    }
  }

  if (
    showBedPicker.value &&
    isTargetInpatient.value &&
    kelasComparison.value.isMismatch &&
    !f.skemaKelas
  ) {
    next.skemaKelas = "Skema perubahan kelas wajib dipilih";
  }

  errors.value = next;
  return Object.keys(next).length === 0;
};

const syncOldBedCleaningStatus = async (
  oldBedId: number | null | undefined,
  updatedVisit: PendaftaranItem,
  noRegistrasi: string,
) => {
  if (
    !oldBedId ||
    !showBedExitStatusOption.value ||
    form.value.statusBedAsalKeluar !== StatusKetersediaanBed.PEMBERSIHAN ||
    !canManageBedStatus.value ||
    updatedVisit.bedSaatIniId === oldBedId
  ) {
    return;
  }

  try {
    await bedService.updateStatusKetersediaan(oldBedId, {
      statusKetersediaan: StatusKetersediaanBed.PEMBERSIHAN,
      keterangan: `Menunggu pembersihan pasca mutasi pasien ${noRegistrasi}`,
    });
  } catch {
    showToast(
      "Mutasi berhasil, tetapi status bed lama gagal diubah ke Pembersihan. Periksa di Master Bed.",
      "warning",
    );
  }
};

const syncRanapSepIfProvided = async (
  visit: PendaftaranItem,
  noSepRanap: string,
): Promise<PendaftaranItem | null> => {
  const trimmedSep = noSepRanap.trim();
  if (
    activeMode.value !== "ADMISI_RANAP" ||
    !trimmedSep ||
    primaryPenjaminInfo.value.jenisPenjamin === JenisPenjamin.UMUM
  ) {
    return null;
  }

  try {
    const state = createPenjaminStateFromPendaftaran(visit);
    if (state.paymentType === "umum" || state.items.length === 0) return null;

    state.items.forEach((item) => {
      item.simpanKeProfilPasien = false;
    });
    state.items[0]!.noSep = trimmedSep;

    return await pendaftaranService.updatePenjaminPendaftaran(visit.id, {
      penjaminList: buildPenjaminListPayload(state),
    });
  } catch {
    showToast(
      "Admisi Ranap berhasil, tetapi No. SEP Ranap gagal diperbarui otomatis. Silakan perbarui via Ubah Penjamin.",
      "warning",
    );
    return null;
  }
};

const handleSubmit = async () => {
  const visit = activeVisit.value;
  if (!visit || !validateForm() || saving.value) return;

  saving.value = true;
  try {
    const f = form.value;
    const oldBedId = visit.bedSaatIniId;
    const { alasan, catatan } = buildMutasiSubmissionTexts({
      mode: activeMode.value,
      rajalIntensi: activeMode.value === "MUTASI_RAJAL" ? f.rajalIntensi : undefined,
      jamMutasi: f.jamMutasi,
      skemaKelas:
        showBedPicker.value && isTargetInpatient.value ? f.skemaKelas : undefined,
      hasKelasMismatch: kelasComparison.value.isMismatch,
      statusBedAsalKeluar: showBedExitStatusOption.value
        ? f.statusBedAsalKeluar
        : null,
      noSepRanap: activeMode.value === "ADMISI_RANAP" ? f.noSepRanap : undefined,
      previousSep: primaryPenjaminInfo.value.noSep,
      userAlasan: f.alasan,
      userCatatan: f.catatan,
    });

    const updated = await pendaftaranService.mutasiPendaftaran(visit.id, {
      unitTujuanId: Number(f.unitTujuanId),
      jadwalDokterId: isTargetInpatient.value ? undefined : f.jadwalDokterId,
      dokterTujuanId: f.dokterTujuanId,
      bedTujuanId:
        activeMode.value === "GANTI_DPJP"
          ? visit.bedSaatIniId ?? undefined
          : isTargetRajal.value
            ? undefined
            : f.bedTujuanId,
      tanggalMutasi: f.tanggalMutasi || undefined,
      alasan,
      catatan,
    });

    await syncOldBedCleaningStatus(oldBedId, updated, visit.noRegistrasi);
    const sepUpdatedVisit = await syncRanapSepIfProvided(visit, f.noSepRanap);
    const finalVisit = sepUpdatedVisit ? { ...updated, ...sepUpdatedVisit } : updated;

    showToast(
      `Proses "${currentModeMeta.value.label}" (${visit.noRegistrasi}) berhasil`,
      "success",
    );
    emit("updated", finalVisit);

    if (activeMode.value === "MUTASI_RAJAL" && finalVisit.kodeAntreanSaatIni) {
      completedVisit.value = finalVisit;
      return;
    }

    emit("close");
  } catch (err: unknown) {
    showToast(extractApiErrorMessage(err, "Gagal memproses mutasi unit pasien"), "error");
  } finally {
    saving.value = false;
  }
};

const handlePrintNewQueue = () => {
  if (!completedVisit.value) return;
  const header = resolvePrintClinicHeader(
    companyProfileStore.profile,
    authStore.username,
  );
  if (!printNomorAntreanVisit(completedVisit.value, header)) {
    showToast("Gagal membuka dialog cetak. Periksa izin pop-up browser.", "error");
  }
};

const formatTarifPerHari = (val: number | null): string => {
  if (val === null) return "-";
  return `${formatRupiah(val)}/hari`;
};
</script>

<template>
  <Teleport to="body">
    <div
      v-if="show && activeVisit"
      class="modal modal-open backdrop-blur-md bg-slate-950/40"
      @click.self="!saving && emit('close')"
    >
      <div class="modal-box max-w-4xl w-full bg-base-100 rounded-3xl border border-base-content/10 p-5 sm:p-7 shadow-2xl relative text-base-content flex flex-col max-h-[calc(100vh-2.5rem)] overflow-hidden">
        <button
          type="button"
          class="btn btn-sm btn-circle btn-ghost absolute top-5 right-5 text-base-content/40 hover:text-error"
          :disabled="saving"
          aria-label="Tutup"
          @click="emit('close')"
        >
          <X class="w-5 h-5" />
        </button>

        <h3 class="font-extrabold text-lg sm:text-xl tracking-tight flex items-center gap-3 pr-8 mb-4">
          <div class="w-10 h-10 rounded-2xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <ArrowRightLeft class="w-5 h-5" />
          </div>
          <div>
            <span>{{ currentlyInpatient ? "Manajemen Mutasi Rawat Inap" : "Mutasi Layanan / Admisi Rawat Inap" }}</span>
            <p class="text-xs font-normal text-base-content/60 mt-0.5">
              {{ currentModeMeta.shortDesc }}
            </p>
          </div>
        </h3>

        <!-- KONFIRMASI CETAK ANTREAN BARU (KHUSUS MUTASI RAJAL) -->
        <div
          v-if="completedVisit"
          class="flex-1 min-h-0 overflow-y-auto py-4 space-y-4"
        >
          <div class="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-center space-y-3">
            <CheckCircle2 class="w-10 h-10 text-emerald-600 mx-auto" />
            <div>
              <h4 class="font-extrabold text-base text-base-content">
                Mutasi Poliklinik Berhasil Diproses
              </h4>
              <p class="text-xs text-base-content/70 mt-1">
                Pasien <strong>{{ completedVisit.pasien?.penduduk?.namaLengkap || "-" }}</strong> telah dipindahkan ke
                <strong>{{ completedVisit.unitSaatIni?.nama || "-" }}</strong>
              </p>
            </div>

            <div class="inline-flex flex-col items-center px-5 py-3 rounded-2xl bg-base-100 border border-warning/40 shadow-xs">
              <span class="text-[10px] font-bold uppercase tracking-wider text-base-content/55">
                Nomor Antrean Baru
              </span>
              <span class="font-mono text-2xl font-black text-primary mt-0.5">
                {{ completedVisit.kodeAntreanSaatIni }}
              </span>
            </div>

            <div class="flex flex-wrap items-center justify-center gap-2 pt-2">
              <button
                type="button"
                class="btn btn-warning btn-sm rounded-xl font-bold gap-1.5"
                @click="handlePrintNewQueue"
              >
                <Ticket class="w-4 h-4" />
                <span>Cetak Antrean Baru</span>
              </button>
              <button
                type="button"
                class="btn btn-primary btn-sm rounded-xl font-bold px-5"
                @click="emit('close')"
              >
                Selesai & Tutup
              </button>
            </div>
          </div>
        </div>

        <form v-else class="flex-1 min-h-0 flex flex-col" @submit.prevent="handleSubmit">
          <div class="flex-1 min-h-0 overflow-y-auto pr-1 space-y-4">
            <!-- RINGKASAN POSISI & HAK KELAS PASIEN -->
            <div class="p-3.5 rounded-2xl bg-base-200/40 border border-base-content/10 text-xs space-y-1.5">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="font-mono font-extrabold text-primary">{{ activeVisit.noRegistrasi }}</span>
                  <span class="badge badge-xs badge-ghost font-bold">
                    {{ primaryPenjaminInfo.namaPenjamin }}
                  </span>
                  <span
                    v-if="primaryPenjaminInfo.kelasHak"
                    class="badge badge-xs badge-primary badge-outline font-bold"
                  >
                    Hak Kelas: {{ primaryPenjaminInfo.kelasHak.nama }}
                  </span>
                </div>
                <span class="font-bold">
                  {{ activeVisit.pasien?.penduduk?.namaLengkap || "-" }} (RM: {{ activeVisit.pasien?.noRm || "-" }})
                </span>
              </div>

              <div class="text-base-content/75 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span>
                  Posisi saat ini: <strong>{{ activeVisit.unitSaatIni?.nama || "-" }}</strong>
                </span>
                <template v-if="activeVisit.bedSaatIni">
                  <span>
                    • Bed <strong>{{ activeVisit.bedSaatIni.kode }}</strong> ({{ activeVisit.bedSaatIni.nama }})
                    <template v-if="activeVisit.kelasSaatIni"> — {{ activeVisit.kelasSaatIni.nama }}</template>
                  </span>
                </template>
                <template v-if="activeVisit.dokterSaatIni">
                  <span>• DPJP: <strong>{{ resolveDokterDisplayLabel(activeVisit.dokterSaatIni) }}</strong></span>
                </template>
                <template v-if="activePlacement?.waktuMasuk">
                  <span>• Masuk: {{ formatDateTime(activePlacement.waktuMasuk) }}</span>
                </template>
              </div>
            </div>

            <!-- MODE SELECTOR (MEMISAHKAN JENIS AKSI SECARA EKSPLISIT) -->
            <div class="space-y-1.5">
              <span class="block text-[11px] font-extrabold uppercase tracking-wider text-base-content/60">
                Pilih Jenis Mutasi / Perpindahan
              </span>
              <div
                class="grid gap-2"
                :class="availableModeMetas.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'"
              >
                <button
                  v-for="meta in availableModeMetas"
                  :key="meta.mode"
                  type="button"
                  class="text-left p-3 rounded-2xl border transition space-y-0.5"
                  :class="
                    activeMode === meta.mode
                      ? 'bg-primary/10 border-primary ring-2 ring-primary/20'
                      : 'bg-base-100 border-base-content/10 hover:border-primary/40 hover:bg-base-200/30'
                  "
                  @click="handleSelectMode(meta.mode)"
                >
                  <div class="font-bold text-xs text-base-content flex items-center justify-between gap-2">
                    <span>{{ meta.label }}</span>
                    <CheckCircle2 v-if="activeMode === meta.mode" class="w-3.5 h-3.5 text-primary shrink-0" />
                  </div>
                  <p class="text-[11px] text-base-content/60 leading-snug">
                    {{ meta.shortDesc }}
                  </p>
                </button>
              </div>
            </div>

            <div
              v-if="currentlyInpatient"
              class="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-700 dark:text-amber-300 flex items-start gap-2"
            >
              <AlertTriangle class="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                Pasien sedang dalam status <strong>Rawat Inap / Intensive</strong>. Untuk membatalkan status rawat inap dan kembali ke Rajal/IGD (jika belum ada pelayanan lanjutan), gunakan aksi <strong>Batal Ranap</strong>.
              </span>
            </div>

            <div
              v-if="errors.general"
              class="p-3 rounded-xl bg-error/10 border border-error/30 text-xs text-error font-semibold"
            >
              {{ errors.general }}
            </div>

            <!-- KONTEN FORM BERDASARKAN MODE -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-base-200/30 border border-base-content/10 rounded-2xl p-4">
              <div class="sm:col-span-2 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-primary">
                <Building class="w-4 h-4" />
                Detail {{ currentModeMeta.label }}
              </div>

              <!-- Sub-opsi Intensi Mutasi Rajal -->
              <div v-if="activeMode === 'MUTASI_RAJAL'" class="sm:col-span-2 space-y-1.5">
                <label class="block text-xs font-bold text-base-content/80">
                  Konteks Mutasi Poliklinik / IGD
                </label>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label
                    class="flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition text-xs"
                    :class="
                      form.rajalIntensi === 'KONSUL'
                        ? 'bg-primary/10 border-primary'
                        : 'bg-base-100 border-base-content/10'
                    "
                  >
                    <input
                      v-model="form.rajalIntensi"
                      type="radio"
                      value="KONSUL"
                      class="radio radio-xs radio-primary mt-0.5"
                    />
                    <span>
                      <strong class="block">Konsul / Rujuk Lanjutan</strong>
                      <span class="text-[11px] text-base-content/60">Pemeriksaan unit asal selesai, lanjut ke unit tujuan</span>
                    </span>
                  </label>
                  <label
                    class="flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer transition text-xs"
                    :class="
                      form.rajalIntensi === 'KOREKSI'
                        ? 'bg-primary/10 border-primary'
                        : 'bg-base-100 border-base-content/10'
                    "
                  >
                    <input
                      v-model="form.rajalIntensi"
                      type="radio"
                      value="KOREKSI"
                      class="radio radio-xs radio-primary mt-0.5"
                    />
                    <span>
                      <strong class="block">Koreksi / Salah Pilih Poli</strong>
                      <span class="text-[11px] text-base-content/60">Pindah sebelum pelayanan di unit asal dimulai</span>
                    </span>
                  </label>
                </div>
              </div>

              <!-- Unit Tujuan (Editable atau Terkunci sesuai Mode) -->
              <div class="sm:col-span-2">
                <label class="block text-xs font-bold text-base-content/80 mb-1.5">
                  Unit Tujuan <span class="text-error">*</span>
                </label>

                <div
                  v-if="currentModeMeta.locksCurrentUnit"
                  class="px-3.5 py-2.5 rounded-xl bg-base-100 border border-base-content/15 text-sm font-bold text-base-content flex items-center justify-between gap-2"
                >
                  <span>
                    {{ activeVisit.unitSaatIni?.kode }} — {{ activeVisit.unitSaatIni?.nama || "-" }}
                  </span>
                  <span class="badge badge-xs badge-ghost font-semibold">Unit Saat Ini</span>
                </div>

                <template v-else>
                  <div
                    v-if="activeMode === 'MUTASI_RANAP' && !loadingOptions && unitSelectOptions.length === 0"
                    class="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-700 dark:text-amber-300"
                  >
                    Belum ada unit Rawat Inap / Intensive lain selain unit saat ini. Gunakan tab <strong>Pindah Bed</strong> untuk pindah tempat tidur dalam bangsal yang sama.
                  </div>
                  <Select2
                    v-else
                    v-model="form.unitTujuanId"
                    :options="unitSelectOptions"
                    label-key="displayLabel"
                    value-key="id"
                    :placeholder="
                      activeMode === 'ADMISI_RANAP'
                        ? 'Pilih bangsal Rawat Inap / ICU tujuan...'
                        : activeMode === 'MUTASI_RANAP'
                          ? 'Pilih ruang / bangsal tujuan baru...'
                          : 'Pilih poliklinik / IGD tujuan...'
                    "
                    :error="Boolean(errors.unitTujuanId)"
                    @change="handleUnitChange"
                  />
                </template>
                <span v-if="errors.unitTujuanId" class="text-xs text-error font-semibold mt-1 block">
                  {{ errors.unitTujuanId }}
                </span>
              </div>

              <!-- Tanggal & Jam Efektif Mutasi -->
              <div>
                <label class="block text-xs font-bold text-base-content/80 mb-1.5">
                  Tanggal Efektif Mutasi <span class="text-error">*</span>
                </label>
                <FlatpickrDate
                  v-model="form.tanggalMutasi"
                  :clearable="false"
                  :error="Boolean(errors.tanggalMutasi)"
                  placeholder="Pilih tanggal..."
                  @change="errors.tanggalMutasi = undefined; errors.jamMutasi = undefined"
                />
                <span v-if="errors.tanggalMutasi" class="text-xs text-error font-semibold mt-1 block">
                  {{ errors.tanggalMutasi }}
                </span>
              </div>

              <div>
                <label class="block text-xs font-bold text-base-content/80 mb-1.5">
                  Jam Efektif Serah Terima <span class="text-error">*</span>
                </label>
                <FlatpickrTime
                  v-model="form.jamMutasi"
                  :error="Boolean(errors.jamMutasi)"
                  @change="errors.jamMutasi = undefined"
                />
                <span v-if="errors.jamMutasi" class="text-xs text-error font-semibold mt-1 block">
                  {{ errors.jamMutasi }}
                </span>
              </div>

              <!-- Pemilihan Dokter / Jadwal -->
              <div class="sm:col-span-2 space-y-1.5">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <label class="block text-xs font-bold text-base-content/80">
                    {{
                      isTargetRajal
                        ? "Jadwal Praktik & Dokter Tujuan"
                        : activeMode === "GANTI_DPJP"
                          ? "Dokter DPJP Pengganti"
                          : "Dokter Penanggung Jawab (DPJP) Tujuan"
                    }}
                    <span class="text-error">*</span>
                  </label>

                  <button
                    v-if="activeMode === 'ADMISI_RANAP' && activeVisit.dokterSaatIni && !form.dokterTujuanId"
                    type="button"
                    class="btn btn-ghost btn-xs rounded-lg text-primary font-bold gap-1"
                    @click="useOriginDokterAsDpjp"
                  >
                    <UserCheck class="w-3.5 h-3.5" />
                    <span>Gunakan Dokter Asal sebagai DPJP</span>
                  </button>
                </div>

                <div
                  v-if="currentModeMeta.locksCurrentDokter"
                  class="px-3.5 py-2.5 rounded-xl bg-base-100 border border-base-content/15 text-xs flex items-center justify-between gap-2"
                >
                  <div class="flex items-center gap-2 font-bold text-sm text-base-content min-w-0">
                    <Stethoscope class="w-4 h-4 text-primary shrink-0" />
                    <span class="truncate">{{ selectedDokterLabel || "-" }}</span>
                  </div>
                  <span class="badge badge-xs badge-ghost font-semibold shrink-0">DPJP Tetap</span>
                </div>

                <div
                  v-else
                  class="p-3 rounded-xl border bg-base-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  :class="errors.jadwalDokterId || errors.dokterTujuanId ? 'border-error' : 'border-base-content/15'"
                >
                  <div v-if="selectedDokterLabel" class="min-w-0 space-y-0.5 text-xs">
                    <div class="font-bold text-sm text-base-content truncate flex items-center gap-1.5">
                      <Stethoscope class="w-4 h-4 text-primary shrink-0" />
                      <span class="truncate">{{ selectedDokterLabel }}</span>
                    </div>
                    <div v-if="selectedJadwal" class="text-[11px] text-base-content/65 flex flex-wrap items-center gap-2">
                      <span class="inline-flex items-center gap-1 font-mono font-bold text-primary">
                        <Clock class="w-3 h-3" /> {{ selectedJadwal.jamMulai }} - {{ selectedJadwal.jamSelesai }}
                      </span>
                      <span v-if="selectedJadwal.sesi">
                        • Sesi {{ getOptionLabel(SESI_PRAKTIK_OPTIONS, selectedJadwal.sesi) }}
                      </span>
                      <span v-if="!selectedJadwal.kuotaInfo.isUnlimited" class="inline-flex items-center gap-1">
                        • <Users class="w-3 h-3" /> Sisa {{ selectedJadwal.kuotaInfo.sisaKuotaTotal }}/{{ selectedJadwal.kuotaInfo.kuotaTotal }}
                      </span>
                    </div>
                  </div>
                  <span v-else class="text-xs text-base-content/50">
                    {{
                      !selectedUnit
                        ? "Pilih Unit Tujuan terlebih dahulu agar jadwal praktik &amp; dokter tampil sesuai unit."
                        : isTargetRajal
                          ? "Belum ada jadwal dokter yang dipilih (klik Pilih Jadwal / Dokter)..."
                          : "Belum ada dokter DPJP yang dipilih..."
                    }}
                  </span>

                  <div class="flex items-center gap-1.5 shrink-0">
                    <button
                      v-if="selectedDokterLabel"
                      type="button"
                      class="btn btn-ghost btn-xs rounded-lg text-error"
                      aria-label="Hapus pilihan dokter"
                      @click="clearDokterOrJadwal"
                    >
                      <X class="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      class="btn btn-primary btn-sm rounded-xl gap-1.5 font-bold"
                      :disabled="!selectedUnit"
                      @click="showDokterPicker = true"
                    >
                      <Search class="w-3.5 h-3.5" />
                      <span>{{ isTargetRajal ? "Pilih Jadwal / Dokter" : "Pilih Dokter / DPJP" }}</span>
                    </button>
                  </div>
                </div>

                <span v-if="errors.jadwalDokterId || errors.dokterTujuanId" class="text-xs text-error font-semibold block">
                  {{ errors.jadwalDokterId || errors.dokterTujuanId }}
                </span>
              </div>

              <!-- Ringkasan Bed Tetap (khusus Ganti DPJP) -->
              <div v-if="activeMode === 'GANTI_DPJP'" class="sm:col-span-2">
                <label class="block text-xs font-bold text-base-content/80 mb-1.5">
                  Tempat Tidur Saat Ini (Tetap)
                </label>
                <div class="px-3.5 py-2.5 rounded-xl bg-base-100 border border-base-content/15 text-xs font-semibold flex items-center justify-between gap-2">
                  <span class="inline-flex items-center gap-1.5">
                    <BedDouble class="w-4 h-4 text-primary" />
                    <template v-if="activeVisit.bedSaatIni">
                      {{ activeVisit.bedSaatIni.kode }} — {{ activeVisit.bedSaatIni.nama }}
                      <template v-if="activeVisit.kelasSaatIni"> ({{ activeVisit.kelasSaatIni.nama }})</template>
                    </template>
                    <template v-else>-</template>
                  </span>
                  <span class="badge badge-xs badge-ghost font-semibold">Tidak Berubah</span>
                </div>
              </div>

              <!-- Bed Tujuan -->
              <div v-if="showBedPicker" class="sm:col-span-2 space-y-2">
                <label class="block text-xs font-bold text-base-content/80">
                  Pilih Tempat Tidur (Bed) Tujuan
                  <span v-if="isTargetInpatient" class="text-error">*</span>
                  <span v-else class="font-normal text-base-content/55">(Opsional untuk IGD)</span>
                </label>
                <BedKosongPicker
                  v-model="form.bedTujuanId"
                  :unit-id="form.unitTujuanId"
                  :allowed-occupied-bed-id="null"
                  :kelas-hak-id="primaryPenjaminInfo.kelasHakId"
                  :kelas-options="kelasOptions"
                  :required="isTargetInpatient"
                  :error="errors.bedTujuanId"
                  @selected="handleBedSelected"
                />
              </div>

              <!-- Evaluasi Hak Kelas vs Kelas Bed + Skema Kelas -->
              <div
                v-if="showBedPicker && isTargetInpatient && selectedBed"
                class="sm:col-span-2 p-3.5 rounded-xl border text-xs space-y-2.5"
                :class="
                  kelasComparison.isMismatch
                    ? 'bg-amber-500/10 border-amber-500/30'
                    : 'bg-emerald-500/10 border-emerald-500/25'
                "
              >
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div class="font-bold text-base-content flex items-center gap-1.5">
                    <Sparkles class="w-4 h-4 text-primary shrink-0" />
                    <span>
                      Kelas Bed Dipilih: <strong>{{ kelasComparison.bedKelasNama }}</strong>
                      <template v-if="kelasComparison.bedTarif !== null">
                        ({{ formatTarifPerHari(kelasComparison.bedTarif) }})
                      </template>
                    </span>
                  </div>
                  <span
                    v-if="kelasComparison.badgeLabel"
                    class="text-[10px] font-bold px-2 py-0.5 rounded-md border"
                    :class="kelasComparison.badgeClass"
                  >
                    {{ kelasComparison.badgeLabel }}
                  </span>
                </div>

                <p v-if="kelasComparison.status === 'NO_HAK'" class="text-[11px] text-base-content/70">
                  Pasien tidak memiliki batasan hak kelas pada penjamin utama; tarif akomodasi mengikuti kelas bed tujuan.
                </p>
                <p v-else-if="!kelasComparison.isMismatch" class="text-[11px] text-emerald-700 dark:text-emerald-300">
                  Kelas bed tujuan sudah sesuai dengan hak kelas penjamin (<strong>{{ kelasComparison.hakKelasNama }}</strong>).
                </p>
                <template v-else>
                  <p class="text-[11px] text-amber-800 dark:text-amber-200">
                    Hak kelas penjamin adalah <strong>{{ kelasComparison.hakKelasNama }}</strong>
                    <template v-if="kelasComparison.hakTarif !== null">
                      ({{ formatTarifPerHari(kelasComparison.hakTarif) }})
                    </template>, berbeda dengan bed tujuan (<strong>{{ kelasComparison.bedKelasNama }}</strong>). Tentukan skema penempatan kelas:
                  </p>
                  <div>
                    <select
                      v-model="form.skemaKelas"
                      class="select select-bordered select-sm w-full rounded-xl text-xs font-semibold bg-base-100"
                      :class="{ 'border-error': errors.skemaKelas }"
                    >
                      <option
                        v-for="opt in SKEMA_KELAS_RANAP_OPTIONS.filter((o) => o.value !== SkemaKelasRanap.SESUAI_HAK)"
                        :key="opt.value"
                        :value="opt.value"
                      >
                        {{ opt.label }}
                      </option>
                    </select>
                    <span v-if="errors.skemaKelas" class="text-xs text-error font-semibold mt-1 block">
                      {{ errors.skemaKelas }}
                    </span>
                  </div>
                </template>
              </div>

              <!-- Status Bed Asal Setelah Pasien Pindah -->
              <div v-if="showBedExitStatusOption" class="sm:col-span-2 space-y-1.5">
                <label class="block text-xs font-bold text-base-content/80">
                  Status Bed Lama ({{ activeVisit.bedSaatIni?.kode }}) Setelah Ditinggalkan
                </label>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label
                    class="flex items-start gap-2.5 p-2.5 rounded-xl border text-xs transition"
                    :class="[
                      form.statusBedAsalKeluar === StatusKetersediaanBed.PEMBERSIHAN
                        ? 'bg-sky-500/10 border-sky-500/40'
                        : 'bg-base-100 border-base-content/10',
                      canManageBedStatus ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed',
                    ]"
                  >
                    <input
                      v-model="form.statusBedAsalKeluar"
                      type="radio"
                      :value="StatusKetersediaanBed.PEMBERSIHAN"
                      :disabled="!canManageBedStatus"
                      class="radio radio-xs radio-info mt-0.5"
                    />
                    <span>
                      <strong class="block">Tandai Pembersihan / Sterilisasi</strong>
                      <span class="text-[11px] text-base-content/60">
                        {{
                          canManageBedStatus
                            ? "Disarankan agar bed dibersihkan dulu sebelum dipakai pasien lain"
                            : "Memerlukan hak akses kelola Master Bed"
                        }}
                      </span>
                    </span>
                  </label>
                  <label
                    class="flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer text-xs transition"
                    :class="
                      form.statusBedAsalKeluar === StatusKetersediaanBed.KOSONG
                        ? 'bg-emerald-500/10 border-emerald-500/40'
                        : 'bg-base-100 border-base-content/10'
                    "
                  >
                    <input
                      v-model="form.statusBedAsalKeluar"
                      type="radio"
                      :value="StatusKetersediaanBed.KOSONG"
                      class="radio radio-xs radio-success mt-0.5"
                    />
                    <span>
                      <strong class="block">Langsung Kosong (Siap Pakai)</strong>
                      <span class="text-[11px] text-base-content/60">Bed langsung tersedia untuk pendaftaran baru</span>
                    </span>
                  </label>
                </div>
              </div>

              <!-- No. SEP Ranap (khusus Admisi Ranap non-Umum) -->
              <div
                v-if="activeMode === 'ADMISI_RANAP' && primaryPenjaminInfo.jenisPenjamin !== 'UMUM'"
                class="sm:col-span-2 p-3 rounded-xl bg-base-100 border border-base-content/10 space-y-2"
              >
                <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span class="font-bold text-base-content inline-flex items-center gap-1.5">
                    <CreditCard class="w-3.5 h-3.5 text-primary" />
                    No. SEP / Jaminan Rawat Inap (Opsional)
                  </span>
                  <span v-if="primaryPenjaminInfo.noSep" class="font-mono text-[11px] text-base-content/65">
                    SEP Awal: <strong>{{ primaryPenjaminInfo.noSep }}</strong>
                  </span>
                </div>
                <input
                  v-model="form.noSepRanap"
                  type="text"
                  maxlength="50"
                  placeholder="Isi jika sudah diterbitkan SEP Rawat Inap baru (SEP awal tetap tercatat di riwayat)"
                  class="input input-bordered input-sm w-full rounded-xl h-10 text-xs font-mono"
                />
              </div>
            </div>

            <!-- Alasan & Catatan -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label class="block text-xs font-bold text-base-content/80 mb-1.5">
                  Alasan {{ activeMode === "GANTI_DPJP" ? "Alih DPJP" : "Mutasi" }}
                  <span v-if="activeMode === 'GANTI_DPJP'" class="text-error">*</span>
                </label>
                <input
                  v-model="form.alasan"
                  type="text"
                  maxlength="450"
                  :placeholder="
                    activeMode === 'ADMISI_RANAP'
                      ? 'Contoh: Indikasi observasi intensif / post-op'
                      : activeMode === 'PINDAH_BED'
                        ? 'Contoh: Perlu dekat nurse station / bed rusak'
                        : activeMode === 'GANTI_DPJP'
                          ? 'Contoh: Alih rawat ke spesialis bedah'
                          : 'Contoh: Konsul lanjutan / pindah kelas perawatan'
                  "
                  class="input input-bordered w-full rounded-xl h-11 text-sm"
                  :class="{ 'border-error': errors.alasan }"
                  @input="errors.alasan = undefined"
                />
                <span v-if="errors.alasan" class="text-xs text-error font-semibold mt-1 block">
                  {{ errors.alasan }}
                </span>
              </div>
              <div>
                <label class="block text-xs font-bold text-base-content/80 mb-1.5">
                  Catatan Serah Terima (SBAR / Kondisi)
                </label>
                <input
                  v-model="form.catatan"
                  type="text"
                  maxlength="750"
                  placeholder="Catatan kondisi pasien, oksigen, infus, atau persiapan kamar"
                  class="input input-bordered w-full rounded-xl h-11 text-sm"
                />
              </div>
            </div>
          </div>

          <div class="flex-none modal-action gap-2 pt-4 mt-2 border-t border-base-content/10">
            <button
              type="button"
              class="btn btn-ghost rounded-xl"
              :disabled="saving"
              @click="emit('close')"
            >
              Batal
            </button>
            <button
              type="submit"
              class="btn btn-primary rounded-xl px-6 font-bold shadow-md shadow-primary/25"
              :disabled="saving || loadingOptions"
            >
              <span v-if="saving" class="loading loading-spinner loading-xs"></span>
              <span>{{ saving ? "Memproses..." : `Proses ${currentModeMeta.label}` }}</span>
            </button>
          </div>
        </form>
      </div>
    </div>

    <DokterJadwalPickerModal
      :show="showDokterPicker"
      :unit="selectedUnit"
      :tanggal="form.tanggalMutasi"
      :jenis-penjamin="primaryPenjaminInfo.jenisPenjamin"
      :selected-dokter-id="form.dokterTujuanId ?? null"
      :selected-jadwal-id="form.jadwalDokterId ?? null"
      @close="showDokterPicker = false"
      @select-jadwal="handleSelectJadwal"
      @select-dokter="handleSelectDokter"
    />
  </Teleport>
</template>
