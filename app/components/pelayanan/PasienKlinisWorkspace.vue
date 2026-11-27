<script setup lang="ts">
import { computed, reactive, ref, watch } from "vue";
import {
  Activity,
  AlertCircle,
  ClipboardPlus,
  Copy,
  FileText,
  HeartPulse,
  ReceiptText,
  Save,
  Stethoscope,
  Ticket,
  UserRound,
} from "lucide-vue-next";
import PasienTransaksiBillingPanel from "@/components/pelayanan/PasienTransaksiBillingPanel.vue";
import { PendaftaranService } from "@/services/pendaftaran.service";
import { PelayananKlinisService } from "@/services/pelayanan-klinis.service";
import { useDate } from "@/composables/useDate";
import { useToast } from "@/composables/useToast";
import { extractApiErrorMessage } from "@/utils/api-error.util";
import {
  calculateAgeLabel,
  formatNamaGelarDokter,
  getJenisPenjaminBadgeClass,
  getOptionLabel,
  getStatusKunjunganBadgeClass,
  getStatusPembayaranBadgeClass,
  JENIS_KELAMIN_OPTIONS,
  RISIKO_JATUH_OPTIONS,
  RisikoJatuh,
  STATUS_KUNJUNGAN_OPTIONS,
  STATUS_PEMBAYARAN_KUNJUNGAN_OPTIONS,
  StatusKunjungan,
  TINGKAT_KESADARAN_OPTIONS,
  TingkatKesadaran,
  type AsesmenPerawatItem,
  type PendaftaranItem,
  type SaveAsesmenPerawatPayload,
  type SaveSoapDokterPayload,
  type SoapDokterItem,
} from "@/types/simrs";

export type KlinisTab = "perawat" | "dokter" | "transaksi";

const props = withDefaults(
  defineProps<{
    pendaftaranId: number;
    previewItem?: PendaftaranItem | null;
    defaultTab?: KlinisTab;
    canManage?: boolean;
  }>(),
  {
    previewItem: null,
    defaultTab: "perawat",
    canManage: false,
  },
);

const emit = defineEmits<{
  (e: "updated"): void;
}>();

const pendaftaranService = PendaftaranService();
const klinisService = PelayananKlinisService();
const { formatDate, formatDateTime } = useDate();
const { showToast } = useToast();

const activeTab = ref<KlinisTab>(props.defaultTab);
const loading = ref(false);
const savingPerawat = ref(false);
const savingSoap = ref(false);
const klinisEndpointUnavailable = ref(false);

const visitDetail = ref<PendaftaranItem | null>(props.previewItem);
const asesmenData = ref<AsesmenPerawatItem | null>(null);
const soapList = ref<SoapDokterItem[]>([]);

const perawatForm = reactive<{
  keluhanUtama: string;
  riwayatPenyakitSekarang: string;
  riwayatAlergi: string;
  tekananDarahSistolik: string;
  tekananDarahDiastolik: string;
  nadi: string;
  suhuTubuh: string;
  pernapasan: string;
  spo2: string;
  beratBadan: string;
  tinggiBadan: string;
  kesadaran: TingkatKesadaran | "";
  skalaNyeri: string;
  risikoJatuh: RisikoJatuh | "";
  catatanKeperawatan: string;
}>({
  keluhanUtama: "",
  riwayatPenyakitSekarang: "",
  riwayatAlergi: "",
  tekananDarahSistolik: "",
  tekananDarahDiastolik: "",
  nadi: "",
  suhuTubuh: "",
  pernapasan: "",
  spo2: "",
  beratBadan: "",
  tinggiBadan: "",
  kesadaran: TingkatKesadaran.COMPOS_MENTIS,
  skalaNyeri: "0",
  risikoJatuh: RisikoJatuh.TIDAK_BERISIKO,
  catatanKeperawatan: "",
});

const soapForm = reactive<{
  subjective: string;
  objective: string;
  assessment: string;
  kodeIcd10: string;
  plan: string;
  instruksiTindakLanjut: string;
  tandaiDalamPelayanan: boolean;
}>({
  subjective: "",
  objective: "",
  assessment: "",
  kodeIcd10: "",
  plan: "",
  instruksiTindakLanjut: "",
  tandaiDalamPelayanan: true,
});

const currentVisit = computed(() => visitDetail.value || props.previewItem);

const isVisitEditable = computed(() => {
  const status = currentVisit.value?.statusKunjungan;
  return Boolean(props.canManage && status && status !== StatusKunjungan.BATAL);
});

const dokterDisplayName = computed(() => {
  const d = currentVisit.value?.dokterSaatIni;
  if (!d) return "-";
  return (
    d.namaTampilan ||
    formatNamaGelarDokter(d.gelarDepan, d.penduduk?.namaLengkap, d.gelarBelakang) ||
    d.kodeDokter
  );
});

const calculatedBmi = computed(() => {
  const bb = Number(perawatForm.beratBadan);
  const tbCm = Number(perawatForm.tinggiBadan);
  if (!Number.isFinite(bb) || !Number.isFinite(tbCm) || bb <= 0 || tbCm <= 0) {
    return null;
  }
  const tbM = tbCm / 100;
  return (bb / (tbM * tbM)).toFixed(1);
});

const toNumOrNull = (raw: string): number | null => {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
};

const toStrInput = (val?: number | null): string =>
  val !== null && val !== undefined ? String(val) : "";

const resetForms = (visit?: PendaftaranItem | null, asesmen?: AsesmenPerawatItem | null) => {
  perawatForm.keluhanUtama = asesmen?.keluhanUtama ?? visit?.keluhanUtama ?? "";
  perawatForm.riwayatPenyakitSekarang = asesmen?.riwayatPenyakitSekarang ?? "";
  perawatForm.riwayatAlergi = asesmen?.riwayatAlergi ?? "";
  perawatForm.tekananDarahSistolik = toStrInput(asesmen?.tekananDarahSistolik);
  perawatForm.tekananDarahDiastolik = toStrInput(asesmen?.tekananDarahDiastolik);
  perawatForm.nadi = toStrInput(asesmen?.nadi);
  perawatForm.suhuTubuh = toStrInput(asesmen?.suhuTubuh);
  perawatForm.pernapasan = toStrInput(asesmen?.pernapasan);
  perawatForm.spo2 = toStrInput(asesmen?.spo2);
  perawatForm.beratBadan = toStrInput(asesmen?.beratBadan);
  perawatForm.tinggiBadan = toStrInput(asesmen?.tinggiBadan);
  perawatForm.kesadaran = asesmen?.kesadaran ?? TingkatKesadaran.COMPOS_MENTIS;
  perawatForm.skalaNyeri =
    asesmen?.skalaNyeri !== null && asesmen?.skalaNyeri !== undefined
      ? String(asesmen.skalaNyeri)
      : "0";
  perawatForm.risikoJatuh = asesmen?.risikoJatuh ?? RisikoJatuh.TIDAK_BERISIKO;
  perawatForm.catatanKeperawatan = asesmen?.catatanKeperawatan ?? "";

  soapForm.subjective = asesmen?.keluhanUtama || visit?.keluhanUtama || "";
  soapForm.objective = "";
  soapForm.assessment = "";
  soapForm.kodeIcd10 = "";
  soapForm.plan = "";
  soapForm.instruksiTindakLanjut = "";
  soapForm.tandaiDalamPelayanan =
    visit?.statusKunjungan === StatusKunjungan.TERDAFTAR;
};

const extractHttpStatus = (err: unknown): number | null => {
  if (!err || typeof err !== "object") return null;
  const anyErr = err as {
    statusCode?: number;
    status?: number;
    response?: { status?: number };
  };
  return anyErr.statusCode ?? anyErr.status ?? anyErr.response?.status ?? null;
};

const loadData = async () => {
  if (!props.pendaftaranId) return;
  loading.value = true;
  klinisEndpointUnavailable.value = false;

  const [visitRes, klinisRes] = await Promise.allSettled([
    pendaftaranService.getPendaftaranById(props.pendaftaranId),
    klinisService.getDetailKlinisKunjungan(props.pendaftaranId),
  ]);

  if (visitRes.status === "fulfilled") {
    visitDetail.value = visitRes.value;
  } else {
    visitDetail.value = props.previewItem || null;
  }

  if (klinisRes.status === "fulfilled") {
    asesmenData.value = klinisRes.value.asesmenPerawat ?? null;
    soapList.value = klinisRes.value.soapList ?? [];
  } else {
    asesmenData.value = null;
    soapList.value = [];
    const status = extractHttpStatus(klinisRes.reason);
    if (status === 404 || status === 501) {
      klinisEndpointUnavailable.value = true;
    } else {
      showToast(
        extractApiErrorMessage(klinisRes.reason, "Gagal memuat data klinis pasien"),
        "error",
      );
    }
  }

  resetForms(visitDetail.value, asesmenData.value);
  loading.value = false;
};

watch(
  () => props.pendaftaranId,
  () => {
    loadData();
  },
  { immediate: true },
);

watch(
  () => props.defaultTab,
  (tab) => {
    activeTab.value = tab;
  },
);

const validateRange = (
  val: number | null,
  min: number,
  max: number,
  label: string,
): string | null => {
  if (val === null) return null;
  if (val < min || val > max) {
    return `${label} harus berada di antara ${min} dan ${max}.`;
  }
  return null;
};

const handleSaveAsesmenPerawat = async () => {
  if (!isVisitEditable.value) return;

  const sistolik = toNumOrNull(perawatForm.tekananDarahSistolik);
  const diastolik = toNumOrNull(perawatForm.tekananDarahDiastolik);
  const nadi = toNumOrNull(perawatForm.nadi);
  const suhu = toNumOrNull(perawatForm.suhuTubuh);
  const rr = toNumOrNull(perawatForm.pernapasan);
  const spo2 = toNumOrNull(perawatForm.spo2);
  const bb = toNumOrNull(perawatForm.beratBadan);
  const tb = toNumOrNull(perawatForm.tinggiBadan);
  const nyeri = toNumOrNull(perawatForm.skalaNyeri);

  const checks = [
    validateRange(sistolik, 40, 300, "Tekanan Darah Sistolik"),
    validateRange(diastolik, 20, 200, "Tekanan Darah Diastolik"),
    validateRange(nadi, 20, 250, "Nadi"),
    validateRange(suhu, 30, 45, "Suhu Tubuh"),
    validateRange(rr, 5, 80, "Frekuensi Pernapasan"),
    validateRange(spo2, 40, 100, "SpO2"),
    validateRange(bb, 0.5, 400, "Berat Badan"),
    validateRange(tb, 30, 260, "Tinggi Badan"),
    validateRange(nyeri, 0, 10, "Skala Nyeri"),
  ].filter(Boolean);

  if (checks.length > 0) {
    showToast(checks[0] as string, "error");
    return;
  }

  const payload: SaveAsesmenPerawatPayload = {
    keluhanUtama: perawatForm.keluhanUtama.trim(),
    riwayatPenyakitSekarang: perawatForm.riwayatPenyakitSekarang.trim(),
    riwayatAlergi: perawatForm.riwayatAlergi.trim(),
    tekananDarahSistolik: sistolik,
    tekananDarahDiastolik: diastolik,
    nadi,
    suhuTubuh: suhu,
    pernapasan: rr,
    spo2,
    beratBadan: bb,
    tinggiBadan: tb,
    kesadaran: perawatForm.kesadaran,
    skalaNyeri: nyeri,
    risikoJatuh: perawatForm.risikoJatuh,
    catatanKeperawatan: perawatForm.catatanKeperawatan.trim(),
  };

  savingPerawat.value = true;
  try {
    asesmenData.value = await klinisService.saveAsesmenPerawat(
      props.pendaftaranId,
      payload,
    );
    showToast("Asesmen awal perawat berhasil disimpan", "success");
    emit("updated");
  } catch (err: unknown) {
    showToast(
      extractApiErrorMessage(err, "Gagal menyimpan asesmen awal perawat"),
      "error",
    );
  } finally {
    savingPerawat.value = false;
  }
};

const copyVitalsToObjective = () => {
  const parts: string[] = [];
  if (perawatForm.kesadaran) {
    parts.push(
      `Kesadaran: ${getOptionLabel(TINGKAT_KESADARAN_OPTIONS, perawatForm.kesadaran)}`,
    );
  }
  if (perawatForm.tekananDarahSistolik || perawatForm.tekananDarahDiastolik) {
    parts.push(
      `TD: ${perawatForm.tekananDarahSistolik || "-"}/${perawatForm.tekananDarahDiastolik || "-"} mmHg`,
    );
  }
  if (perawatForm.nadi) parts.push(`Nadi: ${perawatForm.nadi} x/mnt`);
  if (perawatForm.suhuTubuh) parts.push(`Suhu: ${perawatForm.suhuTubuh} °C`);
  if (perawatForm.pernapasan) parts.push(`RR: ${perawatForm.pernapasan} x/mnt`);
  if (perawatForm.spo2) parts.push(`SpO2: ${perawatForm.spo2}%`);
  if (perawatForm.beratBadan || perawatForm.tinggiBadan) {
    parts.push(
      `BB/TB: ${perawatForm.beratBadan || "-"} kg / ${perawatForm.tinggiBadan || "-"} cm`,
    );
  }

  if (parts.length === 0) {
    showToast("Belum ada data TTV perawat untuk disalin", "info");
    return;
  }
  const summary = parts.join(", ");
  soapForm.objective = soapForm.objective.trim()
    ? `${summary}\n${soapForm.objective}`
    : summary;
};

const handleSaveSoapDokter = async () => {
  if (!isVisitEditable.value) return;

  if (
    !soapForm.subjective.trim() ||
    !soapForm.objective.trim() ||
    !soapForm.assessment.trim() ||
    !soapForm.plan.trim()
  ) {
    showToast("Field S, O, A, dan P wajib diisi lengkap.", "error");
    return;
  }

  const payload: SaveSoapDokterPayload = {
    subjective: soapForm.subjective.trim(),
    objective: soapForm.objective.trim(),
    assessment: soapForm.assessment.trim(),
    kodeIcd10: soapForm.kodeIcd10.trim() || undefined,
    plan: soapForm.plan.trim(),
    instruksiTindakLanjut: soapForm.instruksiTindakLanjut.trim() || undefined,
    tandaiDalamPelayanan: soapForm.tandaiDalamPelayanan,
  };

  savingSoap.value = true;
  try {
    const created = await klinisService.saveSoapDokter(
      props.pendaftaranId,
      payload,
    );
    soapList.value = [created, ...soapList.value];
    soapForm.assessment = "";
    soapForm.kodeIcd10 = "";
    soapForm.plan = "";
    soapForm.instruksiTindakLanjut = "";
    showToast("Catatan SOAP dokter berhasil disimpan", "success");
    emit("updated");
  } catch (err: unknown) {
    showToast(
      extractApiErrorMessage(err, "Gagal menyimpan catatan SOAP dokter"),
      "error",
    );
  } finally {
    savingSoap.value = false;
  }
};
</script>

<template>
  <div class="space-y-4">
    <!-- Loading Skeleton -->
    <div v-if="loading && !currentVisit" class="space-y-3">
      <div class="h-28 bg-base-200/70 rounded-2xl animate-pulse" />
      <div class="h-96 bg-base-200/70 rounded-2xl animate-pulse" />
    </div>

    <template v-else-if="currentVisit">
      <!-- HEADER RINGKAS PASIEN -->
      <div
        class="bg-base-100 border border-base-content/10 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3"
      >
        <div class="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div class="flex items-start gap-3 min-w-0">
            <div
              class="w-11 h-11 rounded-2xl bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0"
            >
              <UserRound class="w-5 h-5" />
            </div>
            <div class="min-w-0 space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                <h2 class="text-base sm:text-lg font-extrabold text-base-content truncate">
                  {{ currentVisit.pasien?.penduduk?.namaLengkap || "-" }}
                </h2>
                <span class="badge badge-sm font-mono font-bold bg-base-200 border-base-content/15">
                  RM: {{ currentVisit.pasien?.noRm || "-" }}
                </span>
                <span
                  v-if="currentVisit.kodeAntreanSaatIni"
                  class="inline-flex items-center gap-1 font-mono text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-warning/20 text-base-content border border-warning/40"
                >
                  <Ticket class="w-3 h-3 text-warning" />
                  {{ currentVisit.kodeAntreanSaatIni }}
                </span>
              </div>

              <div class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-base-content/65">
                <span class="font-mono font-bold text-primary">
                  {{ currentVisit.noRegistrasi }}
                </span>
                <span v-if="currentVisit.pasien?.penduduk?.jenisKelamin">
                  {{
                    getOptionLabel(
                      JENIS_KELAMIN_OPTIONS,
                      currentVisit.pasien.penduduk.jenisKelamin,
                    )
                  }}
                </span>
                <span v-if="currentVisit.pasien?.penduduk?.tanggalLahir">
                  {{ calculateAgeLabel(currentVisit.pasien.penduduk.tanggalLahir) }}
                </span>
                <span>Tgl Kunjungan: {{ formatDate(currentVisit.tanggalKunjungan) }}</span>
              </div>
            </div>
          </div>

          <!-- Badges Status -->
          <div class="flex flex-wrap items-center gap-1.5 shrink-0">
            <span
              class="text-[11px] font-bold px-2.5 py-1 rounded-lg border"
              :class="getStatusKunjunganBadgeClass(currentVisit.statusKunjungan)"
            >
              {{ getOptionLabel(STATUS_KUNJUNGAN_OPTIONS, currentVisit.statusKunjungan) }}
            </span>
            <span
              v-if="currentVisit.statusPembayaran"
              class="text-[11px] font-bold px-2.5 py-1 rounded-lg border"
              :class="getStatusPembayaranBadgeClass(currentVisit.statusPembayaran)"
            >
              {{
                getOptionLabel(
                  STATUS_PEMBAYARAN_KUNJUNGAN_OPTIONS,
                  currentVisit.statusPembayaran,
                )
              }}
            </span>
          </div>
        </div>

        <!-- Meta Poli, Dokter, Penjamin & Keluhan Pendaftaran -->
        <div
          class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-base-content/10 text-xs"
        >
          <div class="bg-base-200/40 rounded-xl px-3 py-2">
            <span class="text-[10px] font-bold uppercase text-base-content/50 block">
              Poliklinik / Unit
            </span>
            <span class="font-bold text-base-content">
              {{ currentVisit.unitSaatIni?.nama || "-" }}
            </span>
          </div>
          <div class="bg-base-200/40 rounded-xl px-3 py-2">
            <span class="text-[10px] font-bold uppercase text-base-content/50 block">
              Dokter DPJP
            </span>
            <span class="font-bold text-base-content">
              {{ dokterDisplayName }}
            </span>
          </div>
          <div class="bg-base-200/40 rounded-xl px-3 py-2">
            <span class="text-[10px] font-bold uppercase text-base-content/50 block">
              Penjamin
            </span>
            <span
              class="inline-block mt-0.5 text-[10px] font-bold px-2 py-0.5 rounded border"
              :class="getJenisPenjaminBadgeClass(currentVisit.jenisPenjamin)"
            >
              {{ currentVisit.namaPenjaminSnapshot }}
            </span>
          </div>
        </div>

        <div
          v-if="currentVisit.keluhanUtama"
          class="text-xs bg-amber-500/10 border border-amber-500/20 rounded-xl px-3 py-2 text-base-content/85"
        >
          <span class="font-bold text-amber-700 dark:text-amber-300">
            Keluhan Saat Pendaftaran:
          </span>
          {{ currentVisit.keluhanUtama }}
        </div>
      </div>

      <!-- Pemberitahuan jika Endpoint Klinis Backend belum aktif -->
      <div
        v-if="klinisEndpointUnavailable"
        class="rounded-2xl border border-info/30 bg-info/10 p-3.5 text-xs flex items-start gap-2.5"
      >
        <AlertCircle class="w-4 h-4 text-info shrink-0 mt-0.5" />
        <div class="space-y-0.5">
          <p class="font-bold text-base-content">
            Endpoint API Pelayanan Klinis (/transaksi/pelayanan-klinis) belum aktif di backend.
          </p>
          <p class="text-base-content/70">
            Data pendaftaran pasien sudah dimuat. Silakan implementasikan endpoint backend sesuai
            dokumen spesifikasi <code>doc/API_DASHBOARD_DOKTER_PERAWAT.md</code> untuk menyimpan Asesmen Perawat &amp; SOAP Dokter.
          </p>
        </div>
      </div>

      <!-- TAB SWITCHER: ASESMEN PERAWAT, SOAP DOKTER, & TRANSAKSI BILLING -->
      <div class="bg-base-100 border border-base-content/10 rounded-2xl shadow-sm overflow-hidden">
        <div class="flex overflow-x-auto border-b border-base-content/10 bg-base-200/35 px-3 pt-2.5 gap-2">
          <button
            type="button"
            class="px-4 py-2.5 text-xs sm:text-sm font-bold rounded-t-xl border-b-2 transition inline-flex items-center gap-2 shrink-0"
            :class="
              activeTab === 'perawat'
                ? 'border-primary text-primary bg-base-100'
                : 'border-transparent text-base-content/60 hover:text-base-content'
            "
            @click="activeTab = 'perawat'"
          >
            <HeartPulse class="w-4 h-4" />
            <span>Asesmen Awal Perawat</span>
          </button>

          <button
            type="button"
            class="px-4 py-2.5 text-xs sm:text-sm font-bold rounded-t-xl border-b-2 transition inline-flex items-center gap-2 shrink-0"
            :class="
              activeTab === 'dokter'
                ? 'border-primary text-primary bg-base-100'
                : 'border-transparent text-base-content/60 hover:text-base-content'
            "
            @click="activeTab = 'dokter'"
          >
            <Stethoscope class="w-4 h-4" />
            <span>SOAP / CPPT Dokter</span>
            <span
              v-if="soapList.length > 0"
              class="badge badge-xs badge-primary font-bold"
            >
              {{ soapList.length }}
            </span>
          </button>

          <button
            type="button"
            class="px-4 py-2.5 text-xs sm:text-sm font-bold rounded-t-xl border-b-2 transition inline-flex items-center gap-2 shrink-0"
            :class="
              activeTab === 'transaksi'
                ? 'border-primary text-primary bg-base-100'
                : 'border-transparent text-base-content/60 hover:text-base-content'
            "
            @click="activeTab = 'transaksi'"
          >
            <ReceiptText class="w-4 h-4" />
            <span>Transaksi &amp; Billing</span>
          </button>
        </div>

        <!-- TAB 1: FORM ASESMEN AWAL PERAWAT -->
        <form
          v-show="activeTab === 'perawat'"
          class="p-4 sm:p-5 space-y-5"
          @submit.prevent="handleSaveAsesmenPerawat"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="text-sm font-extrabold text-base-content flex items-center gap-2">
              <Activity class="w-4 h-4 text-primary" />
              Anamnesa &amp; Tanda-Tanda Vital (TTV)
            </h3>
            <span
              v-if="asesmenData?.updatedAt"
              class="text-[11px] text-base-content/55"
            >
              Terakhir diperbarui: {{ formatDateTime(asesmenData.updatedAt) }}
              <template v-if="asesmenData.namaPerawat">
                oleh <strong>{{ asesmenData.namaPerawat }}</strong>
              </template>
            </span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            <div class="space-y-1">
              <label class="text-xs font-bold text-base-content/75">Keluhan Utama</label>
              <textarea
                v-model="perawatForm.keluhanUtama"
                rows="2"
                :disabled="!isVisitEditable"
                placeholder="Keluhan utama yang dirasakan pasien..."
                class="textarea textarea-bordered w-full rounded-xl text-xs"
              />
            </div>

            <div class="space-y-1">
              <label class="text-xs font-bold text-base-content/75">
                Riwayat Penyakit Sekarang
              </label>
              <textarea
                v-model="perawatForm.riwayatPenyakitSekarang"
                rows="2"
                :disabled="!isVisitEditable"
                placeholder="Kronologi / lama keluhan berlangsung..."
                class="textarea textarea-bordered w-full rounded-xl text-xs"
              />
            </div>
          </div>

          <div class="space-y-1">
            <label class="text-xs font-bold text-base-content/75">
              Riwayat Alergi (Obat / Makanan / Lainnya)
            </label>
            <input
              v-model="perawatForm.riwayatAlergi"
              type="text"
              :disabled="!isVisitEditable"
              placeholder="Contoh: Tidak ada alergi / Alergi Amoxicillin"
              class="input input-bordered input-sm w-full rounded-xl text-xs"
            />
          </div>

          <!-- Grid Tanda Vital -->
          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            <div class="space-y-1">
              <label class="text-[11px] font-bold text-base-content/70">
                TD Sistolik (mmHg)
              </label>
              <input
                v-model="perawatForm.tekananDarahSistolik"
                type="number"
                step="1"
                min="40"
                max="300"
                :disabled="!isVisitEditable"
                placeholder="120"
                class="input input-bordered input-sm w-full rounded-xl text-xs"
              />
            </div>

            <div class="space-y-1">
              <label class="text-[11px] font-bold text-base-content/70">
                TD Diastolik (mmHg)
              </label>
              <input
                v-model="perawatForm.tekananDarahDiastolik"
                type="number"
                step="1"
                min="20"
                max="200"
                :disabled="!isVisitEditable"
                placeholder="80"
                class="input input-bordered input-sm w-full rounded-xl text-xs"
              />
            </div>

            <div class="space-y-1">
              <label class="text-[11px] font-bold text-base-content/70">
                Nadi (x/menit)
              </label>
              <input
                v-model="perawatForm.nadi"
                type="number"
                step="1"
                min="20"
                max="250"
                :disabled="!isVisitEditable"
                placeholder="80"
                class="input input-bordered input-sm w-full rounded-xl text-xs"
              />
            </div>

            <div class="space-y-1">
              <label class="text-[11px] font-bold text-base-content/70">
                Suhu (°C)
              </label>
              <input
                v-model="perawatForm.suhuTubuh"
                type="number"
                step="0.1"
                min="30"
                max="45"
                :disabled="!isVisitEditable"
                placeholder="36.5"
                class="input input-bordered input-sm w-full rounded-xl text-xs"
              />
            </div>

            <div class="space-y-1">
              <label class="text-[11px] font-bold text-base-content/70">
                Pernapasan (x/menit)
              </label>
              <input
                v-model="perawatForm.pernapasan"
                type="number"
                step="1"
                min="5"
                max="80"
                :disabled="!isVisitEditable"
                placeholder="20"
                class="input input-bordered input-sm w-full rounded-xl text-xs"
              />
            </div>

            <div class="space-y-1">
              <label class="text-[11px] font-bold text-base-content/70">
                SpO2 (%)
              </label>
              <input
                v-model="perawatForm.spo2"
                type="number"
                step="1"
                min="40"
                max="100"
                :disabled="!isVisitEditable"
                placeholder="98"
                class="input input-bordered input-sm w-full rounded-xl text-xs"
              />
            </div>

            <div class="space-y-1">
              <label class="text-[11px] font-bold text-base-content/70">
                Berat Badan (kg)
              </label>
              <input
                v-model="perawatForm.beratBadan"
                type="number"
                step="0.1"
                min="0.5"
                max="400"
                :disabled="!isVisitEditable"
                placeholder="60"
                class="input input-bordered input-sm w-full rounded-xl text-xs"
              />
            </div>

            <div class="space-y-1">
              <label class="text-[11px] font-bold text-base-content/70">
                Tinggi Badan (cm)
                <span v-if="calculatedBmi" class="text-primary font-extrabold ml-1">
                  (IMT: {{ calculatedBmi }})
                </span>
              </label>
              <input
                v-model="perawatForm.tinggiBadan"
                type="number"
                step="0.1"
                min="30"
                max="260"
                :disabled="!isVisitEditable"
                placeholder="165"
                class="input input-bordered input-sm w-full rounded-xl text-xs"
              />
            </div>
          </div>

          <!-- Skrining Kesadaran, Nyeri & Risiko Jatuh -->
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div class="space-y-1">
              <label class="text-xs font-bold text-base-content/75">Kesadaran</label>
              <select
                v-model="perawatForm.kesadaran"
                :disabled="!isVisitEditable"
                class="select select-bordered select-sm w-full rounded-xl text-xs font-semibold"
              >
                <option
                  v-for="opt in TINGKAT_KESADARAN_OPTIONS"
                  :key="opt.value"
                  :value="opt.value"
                >
                  {{ opt.label }}
                </option>
              </select>
            </div>

            <div class="space-y-1">
              <label class="text-xs font-bold text-base-content/75">
                Skala Nyeri (0 - 10)
              </label>
              <input
                v-model="perawatForm.skalaNyeri"
                type="number"
                min="0"
                max="10"
                :disabled="!isVisitEditable"
                class="input input-bordered input-sm w-full rounded-xl text-xs"
              />
            </div>

            <div class="space-y-1">
              <label class="text-xs font-bold text-base-content/75">Risiko Jatuh</label>
              <select
                v-model="perawatForm.risikoJatuh"
                :disabled="!isVisitEditable"
                class="select select-bordered select-sm w-full rounded-xl text-xs font-semibold"
              >
                <option
                  v-for="opt in RISIKO_JATUH_OPTIONS"
                  :key="opt.value"
                  :value="opt.value"
                >
                  {{ opt.label }}
                </option>
              </select>
            </div>
          </div>

          <div class="space-y-1">
            <label class="text-xs font-bold text-base-content/75">
              Catatan / Masalah Keperawatan
            </label>
            <textarea
              v-model="perawatForm.catatanKeperawatan"
              rows="2"
              :disabled="!isVisitEditable"
              placeholder="Catatan asuhan keperawatan..."
              class="textarea textarea-bordered w-full rounded-xl text-xs"
            />
          </div>

          <div class="flex justify-end pt-2 border-t border-base-content/10">
            <button
              v-if="isVisitEditable"
              type="submit"
              class="btn btn-primary btn-sm rounded-xl font-bold gap-1.5"
              :disabled="savingPerawat"
            >
              <Save class="w-4 h-4" />
              <span>{{ savingPerawat ? "Menyimpan..." : "Simpan Asesmen Perawat" }}</span>
            </button>
          </div>
        </form>

        <!-- TAB 2: FORM SOAP / CPPT DOKTER -->
        <div v-show="activeTab === 'dokter'" class="p-4 sm:p-5 space-y-5">
          <form class="space-y-4" @submit.prevent="handleSaveSoapDokter">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h3 class="text-sm font-extrabold text-base-content flex items-center gap-2">
                <ClipboardPlus class="w-4 h-4 text-primary" />
                Input Catatan SOAP Dokter
              </h3>
              <button
                type="button"
                class="btn btn-xs btn-ghost border border-base-content/15 rounded-lg font-bold gap-1"
                @click="copyVitalsToObjective"
              >
                <Copy class="w-3.5 h-3.5 text-primary" />
                Salin TTV Perawat ke Objective
              </button>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div class="space-y-1">
                <label class="text-xs font-bold text-base-content/75">
                  S — Subjective (Anamnesa Dokter) <span class="text-error">*</span>
                </label>
                <textarea
                  v-model="soapForm.subjective"
                  rows="3"
                  :disabled="!isVisitEditable"
                  placeholder="Keluhan & anamnesa pasien..."
                  class="textarea textarea-bordered w-full rounded-xl text-xs"
                />
              </div>

              <div class="space-y-1">
                <label class="text-xs font-bold text-base-content/75">
                  O — Objective (Pemeriksaan Fisik &amp; Penunjang) <span class="text-error">*</span>
                </label>
                <textarea
                  v-model="soapForm.objective"
                  rows="3"
                  :disabled="!isVisitEditable"
                  placeholder="Hasil pemeriksaan fisik & TTV..."
                  class="textarea textarea-bordered w-full rounded-xl text-xs"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div class="md:col-span-2 space-y-1">
                <label class="text-xs font-bold text-base-content/75">
                  A — Assessment (Diagnosa Kerja / Banding) <span class="text-error">*</span>
                </label>
                <input
                  v-model="soapForm.assessment"
                  type="text"
                  :disabled="!isVisitEditable"
                  placeholder="Diagnosa klinis pasien..."
                  class="input input-bordered input-sm w-full rounded-xl text-xs"
                />
              </div>

              <div class="space-y-1">
                <label class="text-xs font-bold text-base-content/75">
                  Kode ICD-10 (Opsional)
                </label>
                <input
                  v-model="soapForm.kodeIcd10"
                  type="text"
                  :disabled="!isVisitEditable"
                  placeholder="Contoh: J06.9"
                  class="input input-bordered input-sm w-full rounded-xl text-xs font-mono uppercase"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div class="space-y-1">
                <label class="text-xs font-bold text-base-content/75">
                  P — Plan (Terapi, Tindakan &amp; Rencana) <span class="text-error">*</span>
                </label>
                <textarea
                  v-model="soapForm.plan"
                  rows="3"
                  :disabled="!isVisitEditable"
                  placeholder="Rencana terapi obat, penunjang, atau rujukan..."
                  class="textarea textarea-bordered w-full rounded-xl text-xs"
                />
              </div>

              <div class="space-y-1">
                <label class="text-xs font-bold text-base-content/75">
                  Instruksi &amp; Edukasi Pasien
                </label>
                <textarea
                  v-model="soapForm.instruksiTindakLanjut"
                  rows="3"
                  :disabled="!isVisitEditable"
                  placeholder="Anjuran kontrol ulang / edukasi pasien..."
                  class="textarea textarea-bordered w-full rounded-xl text-xs"
                />
              </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-base-content/10">
              <label
                v-if="currentVisit.statusKunjungan === StatusKunjungan.TERDAFTAR && isVisitEditable"
                class="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer"
              >
                <input
                  v-model="soapForm.tandaiDalamPelayanan"
                  type="checkbox"
                  class="checkbox checkbox-xs checkbox-primary"
                />
                Otomatis ubah status menjadi "Dalam Pelayanan"
              </label>
              <div v-else />

              <button
                v-if="isVisitEditable"
                type="submit"
                class="btn btn-primary btn-sm rounded-xl font-bold gap-1.5"
                :disabled="savingSoap"
              >
                <Save class="w-4 h-4" />
                <span>{{ savingSoap ? "Menyimpan..." : "Simpan SOAP Dokter" }}</span>
              </button>
            </div>
          </form>

          <!-- Riwayat SOAP Kunjungan Ini -->
          <div class="pt-4 border-t border-base-content/10 space-y-3">
            <h4 class="text-xs font-extrabold uppercase tracking-wider text-base-content/60 flex items-center gap-1.5">
              <FileText class="w-3.5 h-3.5" />
              Riwayat Catatan SOAP Kunjungan Ini ({{ soapList.length }})
            </h4>

            <div
              v-if="soapList.length === 0"
              class="py-6 px-4 text-center rounded-xl border border-dashed border-base-content/15 text-xs text-base-content/55"
            >
              Belum ada catatan SOAP dokter untuk kunjungan ini.
            </div>

            <div v-else class="space-y-3">
              <div
                v-for="soap in soapList"
                :key="soap.id"
                class="rounded-xl border border-base-content/10 bg-base-200/30 p-3.5 space-y-2 text-xs"
              >
                <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-base-content/10">
                  <span class="font-bold text-primary">
                    {{ soap.namaDokter || "Dokter Pemeriksa" }}
                  </span>
                  <span class="text-[11px] text-base-content/55">
                    {{ formatDateTime(soap.waktuPemeriksaan || soap.createdAt) }}
                  </span>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <span class="font-extrabold text-base-content/70">S:</span>
                    <p class="whitespace-pre-line text-base-content/85">{{ soap.subjective }}</p>
                  </div>
                  <div>
                    <span class="font-extrabold text-base-content/70">O:</span>
                    <p class="whitespace-pre-line text-base-content/85">{{ soap.objective }}</p>
                  </div>
                  <div>
                    <span class="font-extrabold text-base-content/70">A:</span>
                    <p class="text-base-content/85">
                      {{ soap.assessment }}
                      <span
                        v-if="soap.kodeIcd10"
                        class="ml-1 badge badge-xs font-mono font-bold"
                      >
                        {{ soap.kodeIcd10 }}
                      </span>
                    </p>
                  </div>
                  <div>
                    <span class="font-extrabold text-base-content/70">P:</span>
                    <p class="whitespace-pre-line text-base-content/85">{{ soap.plan }}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- TAB 3: TRANSAKSI BIASA, LABORATORIUM, RADIOLOGI -> BILLING -->
        <div v-if="activeTab === 'transaksi'" class="p-4 sm:p-5">
          <PasienTransaksiBillingPanel
            :pendaftaran-id="pendaftaranId"
            :visit="currentVisit"
            :can-manage="canManage"
            @updated="emit('updated')"
          />
        </div>
      </div>
    </template>
  </div>
</template>

