<script setup lang="ts">
import { ref, watch } from "vue";
import { CalendarClock, History, Stethoscope } from "lucide-vue-next";
import { PendaftaranService } from "@/services/pendaftaran.service";
import { PelayananKlinisService } from "@/services/pelayanan-klinis.service";
import { useDate } from "@/composables/useDate";
import {
  formatNamaGelarDokter,
  getJenisLayananBadgeClass,
  getOptionLabel,
  getStatusKunjunganBadgeClass,
  getStatusPembayaranBadgeClass,
  JENIS_LAYANAN_PENDAFTARAN_OPTIONS,
  JENIS_PERPINDAHAN_UNIT_OPTIONS,
  STATUS_KUNJUNGAN_OPTIONS,
  STATUS_PEMBAYARAN_KUNJUNGAN_OPTIONS,
  type PendaftaranUnitHistoryItem,
  type RiwayatKunjunganPasienItem,
} from "@/types/simrs";

const props = defineProps<{
  pendaftaranId: number;
  pasienId?: number | null;
  noRm?: string | null;
}>();

const pendaftaranService = PendaftaranService();
const klinisService = PelayananKlinisService();
const { formatDate, formatDateTime } = useDate();

const loading = ref(false);
const riwayatKunjungan = ref<RiwayatKunjunganPasienItem[]>([]);
const historyUnit = ref<PendaftaranUnitHistoryItem[]>([]);

const getDokterName = (item: RiwayatKunjunganPasienItem): string => {
  const d = item.dokterSaatIni;
  if (!d) return "-";
  return (
    d.namaTampilan ||
    formatNamaGelarDokter(d.gelarDepan, d.penduduk?.namaLengkap, d.gelarBelakang) ||
    d.kodeDokter
  );
};

const loadRiwayat = async () => {
  if (!props.pendaftaranId) return;
  loading.value = true;

  const historyUnitPromise = pendaftaranService
    .getHistoryUnit(props.pendaftaranId)
    .catch(() => [] as PendaftaranUnitHistoryItem[]);

  let visits: RiwayatKunjunganPasienItem[] = [];
  if (props.pasienId) {
    try {
      visits = await klinisService.getRiwayatKunjunganPasien(
        props.pasienId,
        props.pendaftaranId,
        20,
      );
    } catch {
      // Fallback aman ke endpoint pendaftaran existing jika endpoint khusus klinis belum tersedia
      try {
        const res = await pendaftaranService.getPendaftaran({
          page: 1,
          limit: 20,
          pasienId: props.pasienId,
          search: props.noRm || undefined,
          sortBy: "tanggalKunjungan",
          sortType: "DESC",
        });
        visits = res.items.filter(
          (row) =>
            Number(row.pasienId) === Number(props.pasienId) &&
            Number(row.id) !== Number(props.pendaftaranId),
        );
      } catch {
        visits = [];
      }
    }
  }

  historyUnit.value = await historyUnitPromise;
  riwayatKunjungan.value = visits;
  loading.value = false;
};

watch(
  () => [props.pendaftaranId, props.pasienId],
  () => {
    loadRiwayat();
  },
  { immediate: true },
);
</script>

<template>
  <div class="space-y-5">
    <!-- Loading -->
    <div v-if="loading" class="space-y-2.5">
      <div v-for="i in 4" :key="i" class="h-16 bg-base-200/70 rounded-xl animate-pulse" />
    </div>

    <template v-else>
      <!-- Bagian 1: Riwayat Kunjungan Pasien Sebelumnya -->
      <div class="space-y-2.5">
        <div class="flex items-center justify-between gap-2">
          <h3 class="text-xs font-extrabold uppercase tracking-wider text-base-content/70 flex items-center gap-1.5">
            <CalendarClock class="w-3.5 h-3.5 text-primary" />
            <span>Riwayat Kunjungan</span>
          </h3>
          <span class="badge badge-xs badge-ghost font-bold">
            {{ riwayatKunjungan.length }}
          </span>
        </div>

        <div
          v-if="riwayatKunjungan.length === 0"
          class="py-6 px-3 text-center rounded-xl border border-dashed border-base-content/15 text-xs text-base-content/55"
        >
          Belum ada riwayat kunjungan sebelumnya untuk pasien ini.
        </div>

        <div v-else class="space-y-2.5">
          <div
            v-for="visit in riwayatKunjungan"
            :key="visit.id"
            class="p-3 rounded-xl border border-base-content/10 bg-base-200/30 space-y-1.5 text-xs"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="font-mono font-bold text-primary">
                {{ visit.noRegistrasi }}
              </span>
              <span class="text-[11px] text-base-content/60">
                {{ formatDate(visit.tanggalKunjungan) }}
              </span>
            </div>

            <div class="flex flex-wrap items-center gap-1">
              <span
                class="text-[10px] font-bold px-1.5 py-0.5 rounded border"
                :class="getJenisLayananBadgeClass(visit.jenisLayananSaatIni)"
              >
                {{
                  getOptionLabel(
                    JENIS_LAYANAN_PENDAFTARAN_OPTIONS,
                    visit.jenisLayananSaatIni,
                  )
                }}
              </span>
              <span
                class="text-[10px] font-bold px-1.5 py-0.5 rounded border"
                :class="getStatusKunjunganBadgeClass(visit.statusKunjungan)"
              >
                {{ getOptionLabel(STATUS_KUNJUNGAN_OPTIONS, visit.statusKunjungan) }}
              </span>
              <span
                v-if="visit.statusPembayaran"
                class="text-[10px] font-bold px-1.5 py-0.5 rounded border"
                :class="getStatusPembayaranBadgeClass(visit.statusPembayaran)"
              >
                {{
                  getOptionLabel(
                    STATUS_PEMBAYARAN_KUNJUNGAN_OPTIONS,
                    visit.statusPembayaran,
                  )
                }}
              </span>
            </div>

            <div class="text-[11px] text-base-content/75 space-y-0.5">
              <div class="font-semibold">{{ visit.unitSaatIni?.nama || "-" }}</div>
              <div class="flex items-center gap-1 text-base-content/60">
                <Stethoscope class="w-3 h-3 shrink-0" />
                <span class="truncate">{{ getDokterName(visit) }}</span>
              </div>
              <div
                v-if="visit.ringkasanDiagnosa || visit.keluhanUtama"
                class="pt-1 border-t border-base-content/5 text-base-content/80"
              >
                <span v-if="visit.ringkasanDiagnosa" class="block font-semibold">
                  Dx: {{ visit.ringkasanDiagnosa }}
                </span>
                <span v-else-if="visit.keluhanUtama" class="block">
                  Keluhan: {{ visit.keluhanUtama }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Bagian 2: Timeline Unit Kunjungan Aktif -->
      <div class="space-y-2.5 pt-3 border-t border-base-content/10">
        <div class="flex items-center justify-between gap-2">
          <h3 class="text-xs font-extrabold uppercase tracking-wider text-base-content/70 flex items-center gap-1.5">
            <History class="w-3.5 h-3.5 text-primary" />
            <span>Jejak Unit Kunjungan Ini</span>
          </h3>
          <span class="badge badge-xs badge-ghost font-bold">
            {{ historyUnit.length }}
          </span>
        </div>

        <div
          v-if="historyUnit.length === 0"
          class="py-4 px-3 text-center rounded-xl border border-dashed border-base-content/15 text-xs text-base-content/55"
        >
          Belum ada riwayat perpindahan unit.
        </div>

        <div v-else class="space-y-2">
          <div
            v-for="h in historyUnit"
            :key="h.id"
            class="p-2.5 rounded-xl border border-base-content/10 bg-base-100 text-[11px] space-y-1"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-primary">
                {{ getOptionLabel(JENIS_PERPINDAHAN_UNIT_OPTIONS, h.jenisPerpindahan) }}
              </span>
              <span class="text-[10px] text-base-content/55">
                {{ formatDateTime(h.waktuMasuk) }}
              </span>
            </div>
            <div class="font-semibold text-base-content">
              {{ h.unitTujuan?.nama || "-" }}
            </div>
            <div v-if="h.alasan" class="text-base-content/65">
              {{ h.alasan }}
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

