<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from "vue";
import {
  Check,
  CheckCircle2,
  Layers,
  Search,
  Sparkles,
  X,
} from "lucide-vue-next";
import AppPagination from "@/components/ui/AppPagination.vue";
import { useCurrency } from "@/composables/useCurrency";
import { KelasService } from "@/services/kelas.service";
import { TarifService } from "@/services/tarif.service";
import {
  JENIS_TARIF_OPTIONS,
  JenisTarif,
  getOptionLabel,
  type KelasOptionItem,
  type TarifKatalogItem,
} from "@/types/simrs";

const props = withDefaults(
  defineProps<{
    open: boolean;
    title?: string;
    jenisTarif?: JenisTarif | "";
    lockJenisTarif?: boolean;
    multiple?: boolean;
    selectedIds?: number[];
    unitId?: number | null;
    unitLabel?: string | null;
    penjaminId?: number | null;
    penjaminLabel?: string | null;
    kelasId?: number | null;
    kelasLabel?: string | null;
  }>(),
  {
    title: "Pilih Master Tarif Tindakan",
    jenisTarif: "",
    lockJenisTarif: false,
    multiple: false,
    selectedIds: () => [],
    unitId: null,
    unitLabel: null,
    penjaminId: null,
    penjaminLabel: null,
    kelasId: null,
    kelasLabel: null,
  },
);

const emit = defineEmits<{
  (e: "update:open", value: boolean): void;
  (e: "select", item: TarifKatalogItem): void;
  (e: "select-multiple", items: TarifKatalogItem[]): void;
}>();

const tarifService = TarifService();
const kelasService = KelasService();
const { formatRupiah } = useCurrency();

const loading = ref(false);
const items = ref<TarifKatalogItem[]>([]);
const kelasOptions = ref<KelasOptionItem[]>([]);

const searchQuery = ref("");
const activeJenis = ref<JenisTarif | "">(props.jenisTarif);
const activeKelasId = ref<number | undefined>(
  props.kelasId ? Number(props.kelasId) : undefined,
);
const currentPage = ref(1);
const limit = ref(20);
const totalItems = ref(0);
const totalPages = ref(1);

// Untuk mode multi-select (misal Laboratorium)
const pickedMap = ref<Map<number, TarifKatalogItem>>(new Map());

const activeKelasName = computed(() => {
  if (!activeKelasId.value) return "Umum / Tanpa Kelas Spesifik";
  const found = kelasOptions.value.find(
    (k) => Number(k.id) === Number(activeKelasId.value),
  );
  if (found) return found.nama;
  if (props.kelasId && Number(props.kelasId) === Number(activeKelasId.value)) {
    return props.kelasLabel || `Kelas #${props.kelasId}`;
  }
  return `Kelas #${activeKelasId.value}`;
});

const pickedList = computed(() => Array.from(pickedMap.value.values()));
const pickedTotalTarif = computed(() =>
  pickedList.value.reduce(
    (acc, item) => acc + Number(item.tarifEfektif?.totalTarif ?? 0),
    0,
  ),
);

const loadKelasOptionsIfNeeded = async () => {
  if (kelasOptions.value.length > 0) return;
  try {
    kelasOptions.value = await kelasService.getKelasOptions();
  } catch {
    kelasOptions.value = [];
  }
};

const fetchKatalog = async () => {
  if (!props.open) return;
  loading.value = true;
  try {
    const res = await tarifService.getTarifKatalog({
      page: currentPage.value,
      limit: limit.value,
      search: searchQuery.value.trim(),
      jenisTarif: activeJenis.value,
      unitId: props.unitId ? Number(props.unitId) : undefined,
      penjaminId: props.penjaminId ? Number(props.penjaminId) : undefined,
      kelasId: activeKelasId.value ? Number(activeKelasId.value) : undefined,
    });
    items.value = res.items;
    totalItems.value = res.meta.totalItems;
    totalPages.value = res.meta.totalPages || 1;
    currentPage.value = res.meta.currentPage || currentPage.value;

    // Sinkronkan detail item ke pickedMap bila sudah terpilih sebelumnya
    for (const row of res.items) {
      if (pickedMap.value.has(row.id)) {
        pickedMap.value.set(row.id, row);
      }
    }
  } catch {
    items.value = [];
    totalItems.value = 0;
    totalPages.value = 1;
  } finally {
    loading.value = false;
  }
};

watch(
  () => props.open,
  async (isOpen) => {
    if (!isOpen) return;
    activeJenis.value = props.jenisTarif;
    activeKelasId.value = props.kelasId ? Number(props.kelasId) : undefined;
    currentPage.value = 1;
    searchQuery.value = "";

    const nextMap = new Map<number, TarifKatalogItem>();
    for (const id of props.selectedIds) {
      const existing = items.value.find((i) => i.id === id);
      if (existing) {
        nextMap.set(id, existing);
      } else {
        nextMap.set(id, {
          id,
          kode: `#${id}`,
          nama: `Tindakan #${id}`,
          jenisTarif: (props.jenisTarif || JenisTarif.BIASA) as JenisTarif,
          satuan: "Item",
          tarifTersedia: true,
          tarifEfektif: null,
          skorKecocokan: null,
          keteranganKecocokan: "",
        });
      }
    }
    pickedMap.value = nextMap;

    await loadKelasOptionsIfNeeded();
    await fetchKatalog();
  },
);

let searchTimer: ReturnType<typeof setTimeout> | null = null;
watch(searchQuery, () => {
  if (!props.open) return;
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    currentPage.value = 1;
    fetchKatalog();
  }, 300);
});

watch([activeJenis, activeKelasId], () => {
  if (!props.open) return;
  currentPage.value = 1;
  fetchKatalog();
});

const closeModal = () => {
  emit("update:open", false);
};

const isItemSelected = (id: number): boolean => {
  if (props.multiple) return pickedMap.value.has(id);
  return props.selectedIds.includes(id);
};

const handleRowClick = (item: TarifKatalogItem) => {
  if (props.multiple) {
    const next = new Map(pickedMap.value);
    if (next.has(item.id)) {
      next.delete(item.id);
    } else {
      next.set(item.id, item);
    }
    pickedMap.value = next;
    return;
  }

  emit("select", item);
  closeModal();
};

const handleConfirmMultiple = () => {
  emit("select-multiple", pickedList.value);
  closeModal();
};

const handlePageChange = (page: number) => {
  currentPage.value = page;
  fetchKatalog();
};

onUnmounted(() => {
  if (searchTimer) clearTimeout(searchTimer);
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
    >
      <div
        class="bg-base-100 border border-base-content/10 rounded-2xl shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden"
      >
        <!-- Header Modal -->
        <div
          class="px-4 sm:px-5 py-3.5 border-b border-base-content/10 bg-base-200/40 flex items-start justify-between gap-3"
        >
          <div class="min-w-0">
            <h3 class="font-extrabold text-sm sm:text-base text-base-content flex items-center gap-2">
              <Layers class="w-4 h-4 text-primary shrink-0" />
              <span class="truncate">{{ title }}</span>
            </h3>
            <div class="flex flex-wrap items-center gap-1.5 mt-1.5 text-[11px]">
              <span class="badge badge-sm badge-primary badge-outline font-bold">
                Kelas: {{ activeKelasName }}
              </span>
              <span
                v-if="unitLabel"
                class="badge badge-sm badge-ghost font-semibold"
              >
                Unit: {{ unitLabel }}
              </span>
              <span
                v-if="penjaminLabel"
                class="badge badge-sm badge-ghost font-semibold"
              >
                Penjamin: {{ penjaminLabel }}
              </span>
            </div>
          </div>

          <button
            type="button"
            class="btn btn-xs btn-ghost btn-circle shrink-0"
            aria-label="Tutup popup master tarif"
            @click="closeModal"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <!-- Bar Filter: Search, Kelas Pasien, Jenis Tarif -->
        <div
          class="px-4 sm:px-5 py-3 border-b border-base-content/10 bg-base-100 grid grid-cols-1 sm:grid-cols-12 gap-2.5"
        >
          <div class="sm:col-span-5 relative">
            <Search
              class="w-4 h-4 text-base-content/45 absolute left-3 top-1/2 -translate-y-1/2"
            />
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Cari kode, nama tindakan, atau kelompok..."
              class="input input-bordered input-sm w-full pl-9 rounded-xl text-xs"
            />
          </div>

          <div class="sm:col-span-4">
            <select
              v-model="activeKelasId"
              aria-label="Filter Kelas Pasien"
              class="select select-bordered select-sm w-full rounded-xl text-xs font-semibold"
            >
              <option :value="undefined">Umum / Tanpa Kelas Spesifik</option>
              <option v-for="k in kelasOptions" :key="k.id" :value="k.id">
                Kelas: {{ k.nama }}
              </option>
            </select>
          </div>

          <div class="sm:col-span-3">
            <select
              v-model="activeJenis"
              :disabled="lockJenisTarif"
              aria-label="Filter Jenis Tarif"
              class="select select-bordered select-sm w-full rounded-xl text-xs font-semibold"
            >
              <option value="">Semua Kategori Tarif</option>
              <option
                v-for="opt in JENIS_TARIF_OPTIONS"
                :key="opt.value"
                :value="opt.value"
              >
                {{ opt.label }}
              </option>
            </select>
          </div>
        </div>

        <!-- Body Daftar Master Tarif -->
        <div class="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          <div v-if="loading" class="space-y-2.5">
            <div
              v-for="i in 6"
              :key="i"
              class="h-14 bg-base-200/70 rounded-xl animate-pulse"
            />
          </div>

          <div
            v-else-if="items.length === 0"
            class="py-12 text-center rounded-2xl border border-dashed border-base-content/15 text-xs text-base-content/60"
          >
            Tidak ada master data tarif yang cocok dengan pencarian atau filter.
          </div>

          <template v-else>
            <!-- Desktop Table -->
            <div class="hidden md:block overflow-x-auto">
              <table class="table table-sm w-full">
                <thead>
                  <tr class="bg-base-200/60 text-[11px] uppercase text-base-content/65">
                    <th v-if="multiple" class="w-10 text-center">Pilih</th>
                    <th>Kode &amp; Nama Tindakan</th>
                    <th>Kategori</th>
                    <th class="text-right">Sarana / BHP</th>
                    <th class="text-right">Jasa Medis</th>
                    <th class="text-right">Tarif Kelas Pasien</th>
                    <th v-if="!multiple" class="text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-base-content/5 text-xs">
                  <tr
                    v-for="item in items"
                    :key="item.id"
                    class="cursor-pointer transition-colors"
                    :class="
                      isItemSelected(item.id)
                        ? 'bg-primary/10 hover:bg-primary/15'
                        : 'hover:bg-base-200/45'
                    "
                    @click="handleRowClick(item)"
                  >
                    <td v-if="multiple" class="text-center" @click.stop>
                      <input
                        type="checkbox"
                        class="checkbox checkbox-xs checkbox-primary"
                        :checked="isItemSelected(item.id)"
                        @change="handleRowClick(item)"
                      />
                    </td>
                    <td>
                      <div class="font-bold text-base-content flex items-center gap-1.5">
                        <span class="font-mono text-primary">{{ item.kode }}</span>
                        <span>—</span>
                        <span>{{ item.nama }}</span>
                      </div>
                      <div class="text-[11px] text-base-content/60 mt-0.5">
                        {{ item.kelompokTarif || "Umum" }} • Satuan: {{ item.satuan }}
                      </div>
                    </td>
                    <td>
                      <span class="badge badge-xs badge-ghost font-bold">
                        {{ getOptionLabel(JENIS_TARIF_OPTIONS, item.jenisTarif) }}
                      </span>
                    </td>
                    <td class="text-right font-mono text-[11px] text-base-content/75">
                      <template v-if="item.tarifEfektif">
                        <div>Sarana: {{ formatRupiah(item.tarifEfektif.jasaSarana) }}</div>
                        <div>BHP: {{ formatRupiah(item.tarifEfektif.bhp) }}</div>
                      </template>
                      <span v-else class="text-base-content/40">-</span>
                    </td>
                    <td class="text-right font-mono text-[11px] text-base-content/75">
                      <template v-if="item.tarifEfektif">
                        <div>Dokter: {{ formatRupiah(item.tarifEfektif.jasaDokter) }}</div>
                        <div>Nakes: {{ formatRupiah(item.tarifEfektif.jasaNakes) }}</div>
                      </template>
                      <span v-else class="text-base-content/40">-</span>
                    </td>
                    <td class="text-right">
                      <template v-if="item.tarifTersedia && item.tarifEfektif">
                        <div class="font-mono font-extrabold text-primary text-sm">
                          {{ formatRupiah(item.tarifEfektif.totalTarif) }}
                        </div>
                        <div class="text-[10px] text-base-content/60 inline-flex items-center gap-1">
                          <Sparkles class="w-2.5 h-2.5 text-primary" />
                          <span>
                            {{
                              item.ruleMatched?.kelas?.nama ||
                              item.keteranganKecocokan
                            }}
                          </span>
                        </div>
                      </template>
                      <span v-else class="badge badge-xs badge-error badge-outline">
                        Belum ada tarif
                      </span>
                    </td>
                    <td v-if="!multiple" class="text-right" @click.stop>
                      <button
                        type="button"
                        class="btn btn-xs rounded-lg font-bold gap-1"
                        :class="
                          isItemSelected(item.id) ? 'btn-success text-white' : 'btn-primary'
                        "
                        @click="handleRowClick(item)"
                      >
                        <Check class="w-3.5 h-3.5" />
                        <span>{{ isItemSelected(item.id) ? "Terpilih" : "Pilih" }}</span>
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Mobile Cards -->
            <div class="md:hidden space-y-2.5">
              <div
                v-for="item in items"
                :key="item.id"
                class="p-3 rounded-xl border transition space-y-2 text-xs cursor-pointer"
                :class="
                  isItemSelected(item.id)
                    ? 'border-primary bg-primary/10'
                    : 'border-base-content/10 bg-base-100'
                "
                @click="handleRowClick(item)"
              >
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0">
                    <div class="font-mono font-bold text-primary text-[11px]">
                      {{ item.kode }}
                    </div>
                    <div class="font-bold text-base-content">{{ item.nama }}</div>
                    <div class="text-[11px] text-base-content/60">
                      {{ item.kelompokTarif || "Umum" }} • {{ item.satuan }}
                    </div>
                  </div>
                  <CheckCircle2
                    v-if="isItemSelected(item.id)"
                    class="w-4 h-4 text-primary shrink-0"
                  />
                </div>

                <div class="flex items-center justify-between pt-2 border-t border-base-content/10">
                  <span class="text-[11px] text-base-content/60">
                    {{
                      item.ruleMatched?.kelas?.nama ||
                      item.keteranganKecocokan ||
                      "-"
                    }}
                  </span>
                  <span
                    v-if="item.tarifTersedia && item.tarifEfektif"
                    class="font-mono font-extrabold text-primary"
                  >
                    {{ formatRupiah(item.tarifEfektif.totalTarif) }}
                  </span>
                  <span v-else class="badge badge-xs badge-error badge-outline">
                    Belum ada tarif
                  </span>
                </div>
              </div>
            </div>

            <AppPagination
              :current-page="currentPage"
              :total-pages="totalPages"
              :total-items="totalItems"
              @page-change="handlePageChange"
            />
          </template>
        </div>

        <!-- Footer Modal -->
        <div
          class="px-4 sm:px-5 py-3 border-t border-base-content/10 bg-base-200/35 flex flex-wrap items-center justify-between gap-2"
        >
          <div class="text-xs text-base-content/70">
            <template v-if="multiple">
              <strong>{{ pickedList.length }}</strong> item dipilih
              <span v-if="pickedTotalTarif > 0" class="ml-1 font-mono font-bold text-primary">
                (Est. {{ formatRupiah(pickedTotalTarif) }})
              </span>
            </template>
            <template v-else>
              Klik tindakan pada tabel untuk langsung memilih sesuai kelas pasien.
            </template>
          </div>

          <div class="flex items-center gap-2">
            <button
              type="button"
              class="btn btn-sm btn-ghost rounded-xl"
              @click="closeModal"
            >
              Tutup
            </button>
            <button
              v-if="multiple"
              type="button"
              class="btn btn-sm btn-primary rounded-xl font-bold gap-1.5"
              :disabled="pickedList.length === 0"
              @click="handleConfirmMultiple"
            >
              <Check class="w-4 h-4" />
              <span>Gunakan {{ pickedList.length }} Pemeriksaan</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

