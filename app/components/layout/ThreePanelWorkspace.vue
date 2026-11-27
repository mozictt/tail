<script setup lang="ts">
import { computed, getCurrentInstance, useSlots } from "vue";
import {
  ArrowLeft,
  Filter,
  ListChecks,
  Maximize2,
  Minimize2,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  X,
} from "lucide-vue-next";
import type {
  MobileDetailSection,
  WorkspaceMode,
  WorkspacePanelWidth,
  WorkspaceRightVisibility,
} from "@/composables/useThreePanelWorkspace";

const LEFT_WIDTH_CLASSES: Record<WorkspacePanelWidth, string> = {
  sm: "w-64 xl:w-72",
  md: "w-72 xl:w-80",
  lg: "w-80 xl:w-96",
  xl: "w-96 xl:w-[420px]",
};

const RIGHT_WIDTH_CLASSES: Record<WorkspacePanelWidth, string> = {
  sm: "xl:w-72 2xl:w-80",
  md: "xl:w-80 2xl:w-96",
  lg: "xl:w-96 2xl:w-[440px]",
  xl: "xl:w-[420px] 2xl:w-[480px]",
};

const props = withDefaults(
  defineProps<{
    mode: WorkspaceMode;
    showLeftPanel?: boolean;
    showRightPanel?: boolean;
    /** Menentukan apakah panel kanan hanya tampil di mode 'detail' atau selalu ('always') */
    rightVisibility?: WorkspaceRightVisibility;
    /** Menentukan apakah item detail sedang terpilih (untuk placeholder #empty-detail) */
    hasSelection?: boolean;
    leftWidth?: WorkspacePanelWidth;
    rightWidth?: WorkspacePanelWidth;
    leftTitleBrowse?: string;
    leftTitleDetail?: string;
    rightTitleBrowse?: string;
    rightTitle?: string;
    backLabel?: string;
    mobileMainTabLabel?: string;
    mobileBrowseRightTabLabel?: string;
    mobileRightTabLabel?: string;
    leftBadgeCount?: number | null;
    rightBadgeCount?: number | null;
    /** Kelas batas tinggi sticky panel di desktop */
    stickyMaxHeightClass?: string;
    /** Sembunyikan toolbar kontrol workspace jika halaman ingin toolbar sendiri */
    hideToolbar?: boolean;
    /** Tampilkan tombol Mode Fokus 1-klik untuk memperluas area tengah */
    showFocusToggle?: boolean;
  }>(),
  {
    showLeftPanel: true,
    showRightPanel: true,
    rightVisibility: "detail-only",
    hasSelection: true,
    leftWidth: "md",
    rightWidth: "md",
    leftTitleBrowse: "Filter Data",
    leftTitleDetail: "Daftar Sebelumnya",
    rightTitleBrowse: "Ringkasan",
    rightTitle: "Panel Detail",
    backLabel: "Kembali ke Daftar",
    mobileMainTabLabel: "Utama",
    mobileBrowseRightTabLabel: "Ringkasan",
    mobileRightTabLabel: "Riwayat",
    leftBadgeCount: null,
    rightBadgeCount: null,
    stickyMaxHeightClass: "max-h-[calc(100vh-7.5rem)]",
    hideToolbar: false,
    showFocusToggle: true,
  },
);

const emit = defineEmits<{
  (e: "toggle-left"): void;
  (e: "toggle-right"): void;
  (e: "toggle-focus"): void;
  (e: "back-to-browse"): void;
}>();

const mobileLeftOpen = defineModel<boolean>("mobileLeftOpen", {
  default: false,
});
const mobileDetailSection = defineModel<MobileDetailSection>(
  "mobileDetailSection",
  { default: "main" },
);

const slots = useSlots();

const hasLeftSlot = computed(() =>
  Boolean(slots.filter || slots["list-switcher"]),
);
const hasListSwitcherSlot = computed(() => Boolean(slots["list-switcher"]));
const hasEmptyDetailSlot = computed(() => Boolean(slots["empty-detail"]));

const hasRightSlotForActiveMode = computed(() => {
  if (props.mode === "browse") {
    return Boolean(slots["right-browse"]);
  }
  return Boolean(slots.detail);
});

const canShowRightFeature = computed(
  () =>
    hasRightSlotForActiveMode.value &&
    (props.rightVisibility === "always" || props.mode === "detail"),
);

const isRightRendered = computed(
  () => canShowRightFeature.value && props.showRightPanel,
);

const isLeftRendered = computed(
  () => hasLeftSlot.value && props.showLeftPanel,
);

const isFocusActive = computed(
  () =>
    (!hasLeftSlot.value || !props.showLeftPanel) &&
    (!canShowRightFeature.value || !props.showRightPanel),
);

const canUseFocusToggle = computed(
  () =>
    props.showFocusToggle && (hasLeftSlot.value || canShowRightFeature.value),
);

const activeLeftTitle = computed(() =>
  props.mode === "browse" ? props.leftTitleBrowse : props.leftTitleDetail,
);

const activeRightTitle = computed(() =>
  props.mode === "browse" ? props.rightTitleBrowse : props.rightTitle,
);

const activeMobileRightTabLabel = computed(() =>
  props.mode === "browse"
    ? props.mobileBrowseRightTabLabel
    : props.mobileRightTabLabel,
);

const effectiveLeftWidthClass = computed(
  () => LEFT_WIDTH_CLASSES[props.leftWidth],
);

const effectiveRightWidthClass = computed(
  () => RIGHT_WIDTH_CLASSES[props.rightWidth],
);

const instance = getCurrentInstance();
const hasToggleFocusListener = computed(() =>
  Boolean(instance?.vnode.props?.onToggleFocus),
);

const handleFocusToggle = () => {
  if (hasToggleFocusListener.value) {
    emit("toggle-focus");
    return;
  }
  // Fallback otomatis bila pemanggil hanya mengikat @toggle-left & @toggle-right
  if (isFocusActive.value) {
    if (hasLeftSlot.value && !props.showLeftPanel) emit("toggle-left");
    if (canShowRightFeature.value && !props.showRightPanel) emit("toggle-right");
    return;
  }
  if (hasLeftSlot.value && props.showLeftPanel) emit("toggle-left");
  if (canShowRightFeature.value && props.showRightPanel) emit("toggle-right");
};
</script>

<template>
  <div class="space-y-4">
    <!-- Optional Header Slot -->
    <slot name="header" />

    <!-- Workspace Control Toolbar -->
    <div
      v-if="!hideToolbar"
      class="bg-base-100 border border-base-content/10 rounded-2xl px-3.5 py-2.5 shadow-sm flex flex-wrap items-center justify-between gap-2"
    >
      <div class="flex flex-wrap items-center gap-2 min-w-0">
        <!-- Mobile Drawer Button (hanya bila slot kiri tersedia) -->
        <button
          v-if="hasLeftSlot"
          type="button"
          class="btn btn-sm btn-ghost border border-base-content/10 rounded-xl lg:hidden gap-1.5 font-semibold"
          @click="mobileLeftOpen = true"
        >
          <Filter v-if="mode === 'browse'" class="w-4 h-4 text-primary" />
          <ListChecks v-else class="w-4 h-4 text-primary" />
          <span>{{ activeLeftTitle }}</span>
          <span
            v-if="leftBadgeCount !== null && leftBadgeCount > 0"
            class="badge badge-xs badge-primary font-bold"
          >
            {{ leftBadgeCount }}
          </span>
        </button>

        <!-- Desktop Toggle Left Panel -->
        <button
          v-if="hasLeftSlot"
          type="button"
          class="hidden lg:inline-flex btn btn-sm rounded-xl gap-1.5 font-semibold transition"
          :class="
            showLeftPanel
              ? 'btn-ghost border border-primary/25 bg-primary/5 text-primary'
              : 'btn-ghost border border-base-content/10 text-base-content/75'
          "
          :title="showLeftPanel ? 'Sembunyikan panel kiri' : 'Tampilkan panel kiri'"
          @click="emit('toggle-left')"
        >
          <PanelLeftClose v-if="showLeftPanel" class="w-4 h-4" />
          <PanelLeftOpen v-else class="w-4 h-4" />
          <span>{{ activeLeftTitle }}</span>
          <span
            v-if="leftBadgeCount !== null && leftBadgeCount > 0"
            class="badge badge-xs badge-primary font-bold"
          >
            {{ leftBadgeCount }}
          </span>
        </button>

        <!-- Back to Browse Button -->
        <button
          v-if="mode === 'detail'"
          type="button"
          class="btn btn-sm btn-outline btn-primary rounded-xl gap-1.5 font-bold"
          @click="emit('back-to-browse')"
        >
          <ArrowLeft class="w-4 h-4" />
          <span>{{ backLabel }}</span>
        </button>

        <slot name="toolbar-left" />
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <slot name="toolbar-right" />

        <!-- Desktop Mode Fokus 1-Klik -->
        <button
          v-if="canUseFocusToggle"
          type="button"
          class="hidden lg:inline-flex btn btn-sm btn-ghost border border-base-content/10 rounded-xl gap-1.5 font-semibold"
          :class="isFocusActive ? 'border-primary/30 bg-primary/5 text-primary' : ''"
          :title="
            isFocusActive
              ? 'Pulihkan panel samping'
              : 'Mode Fokus: perluas area utama secara penuh'
          "
          @click="handleFocusToggle"
        >
          <Minimize2 v-if="isFocusActive" class="w-4 h-4" />
          <Maximize2 v-else class="w-4 h-4 text-base-content/70" />
          <span class="hidden xl:inline">
            {{ isFocusActive ? "Pulihkan Panel" : "Mode Fokus" }}
          </span>
        </button>

        <!-- Desktop XL Toggle Right Panel -->
        <button
          v-if="canShowRightFeature"
          type="button"
          class="hidden xl:inline-flex btn btn-sm rounded-xl gap-1.5 font-semibold transition"
          :class="
            showRightPanel
              ? 'btn-ghost border border-primary/25 bg-primary/5 text-primary'
              : 'btn-ghost border border-base-content/10 text-base-content/75'
          "
          :title="showRightPanel ? 'Sembunyikan panel kanan' : 'Tampilkan panel kanan'"
          @click="emit('toggle-right')"
        >
          <PanelRightClose v-if="showRightPanel" class="w-4 h-4" />
          <PanelRightOpen v-else class="w-4 h-4" />
          <span>{{ activeRightTitle }}</span>
          <span
            v-if="rightBadgeCount !== null && rightBadgeCount > 0"
            class="badge badge-xs badge-primary font-bold"
          >
            {{ rightBadgeCount }}
          </span>
        </button>
      </div>
    </div>

    <!-- Mobile/Tablet (< xl) Segmented Switcher antara Panel Tengah & Panel Kanan -->
    <div
      v-if="canShowRightFeature && showRightPanel"
      class="xl:hidden grid grid-cols-2 gap-1.5 bg-base-100 border border-base-content/10 rounded-2xl p-1.5 shadow-xs"
    >
      <button
        type="button"
        class="btn btn-sm rounded-xl font-bold"
        :class="
          mobileDetailSection === 'main'
            ? 'btn-primary shadow-xs'
            : 'btn-ghost text-base-content/70'
        "
        @click="mobileDetailSection = 'main'"
      >
        {{ mobileMainTabLabel }}
      </button>
      <button
        type="button"
        class="btn btn-sm rounded-xl font-bold gap-1.5"
        :class="
          mobileDetailSection === 'detail'
            ? 'btn-primary shadow-xs'
            : 'btn-ghost text-base-content/70'
        "
        @click="mobileDetailSection = 'detail'"
      >
        <span>{{ activeMobileRightTabLabel }}</span>
        <span
          v-if="rightBadgeCount !== null && rightBadgeCount > 0"
          class="badge badge-xs font-bold"
          :class="mobileDetailSection === 'detail' ? 'badge-neutral' : 'badge-primary'"
        >
          {{ rightBadgeCount }}
        </span>
      </button>
    </div>

    <!-- 3-Panel Container -->
    <div class="flex items-start gap-4 min-w-0">
      <!-- ZONA 1 (KIRI): Filter saat 'browse' <-> Daftar Sebelumnya saat 'detail' -->
      <aside
        v-if="hasLeftSlot"
        v-show="isLeftRendered"
        class="hidden lg:flex flex-col shrink-0 bg-base-100 border border-base-content/10 rounded-2xl shadow-sm overflow-hidden lg:sticky lg:top-4 transition-all duration-200"
        :class="[effectiveLeftWidthClass, stickyMaxHeightClass]"
      >
        <div
          class="px-4 py-3 border-b border-base-content/10 bg-base-200/35 flex items-center justify-between gap-2"
        >
          <div class="flex items-center gap-2 min-w-0">
            <Filter
              v-if="mode === 'browse'"
              class="w-4 h-4 text-primary shrink-0"
            />
            <ListChecks v-else class="w-4 h-4 text-primary shrink-0" />
            <h2 class="text-xs font-extrabold uppercase tracking-wider truncate">
              {{ activeLeftTitle }}
            </h2>
          </div>

          <div class="flex items-center gap-1 shrink-0">
            <span
              v-if="leftBadgeCount !== null && leftBadgeCount > 0"
              class="badge badge-xs badge-primary font-bold"
            >
              {{ leftBadgeCount }}
            </span>
            <slot name="left-actions" />
            <button
              type="button"
              class="btn btn-ghost btn-xs btn-circle text-base-content/50 hover:text-base-content"
              title="Tutup panel kiri"
              aria-label="Tutup panel kiri"
              @click="emit('toggle-left')"
            >
              <PanelLeftClose class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div class="p-4 overflow-y-auto flex-1">
          <slot v-if="mode === 'browse'" name="filter" />
          <slot v-else-if="hasListSwitcherSlot" name="list-switcher" />
          <slot v-else name="filter" />
        </div>
      </aside>

      <!-- ZONA 2 (TENGAH / UTAMA): Konten Utama -->
      <section
        class="flex-1 min-w-0"
        :class="{
          'hidden xl:block':
            isRightRendered && mobileDetailSection === 'detail',
        }"
      >
        <div v-if="mode === 'browse'">
          <slot name="main" />
        </div>
        <div v-else-if="!hasSelection && hasEmptyDetailSlot">
          <slot name="empty-detail" />
        </div>
        <div v-else>
          <slot name="main-detail" />
        </div>
      </section>

      <!-- ZONA 3 (KANAN): Ringkasan / Detail Pendukung -->
      <aside
        v-if="isRightRendered"
        class="w-full shrink-0 bg-base-100 border border-base-content/10 rounded-2xl shadow-sm overflow-hidden xl:sticky xl:top-4 transition-all duration-200"
        :class="[
          effectiveRightWidthClass,
          stickyMaxHeightClass,
          mobileDetailSection === 'detail'
            ? 'flex flex-col'
            : 'hidden xl:flex flex-col',
        ]"
      >
        <div
          class="px-4 py-3 border-b border-base-content/10 bg-base-200/35 flex items-center justify-between gap-2"
        >
          <div class="flex items-center gap-2 min-w-0">
            <h2 class="text-xs font-extrabold uppercase tracking-wider truncate">
              {{ activeRightTitle }}
            </h2>
            <span
              v-if="rightBadgeCount !== null && rightBadgeCount > 0"
              class="badge badge-xs badge-primary font-bold"
            >
              {{ rightBadgeCount }}
            </span>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <slot name="right-actions" />
            <button
              type="button"
              class="hidden xl:inline-flex btn btn-ghost btn-xs btn-circle text-base-content/50 hover:text-base-content"
              title="Tutup panel kanan"
              aria-label="Tutup panel kanan"
              @click="emit('toggle-right')"
            >
              <PanelRightClose class="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div class="p-4 overflow-y-auto flex-1">
          <slot v-if="mode === 'browse'" name="right-browse" />
          <slot v-else name="detail" />
        </div>
      </aside>
    </div>

    <!-- Mobile/Tablet Slide-Over Drawer untuk Zona 1 -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="mobileLeftOpen && hasLeftSlot"
        class="fixed inset-0 z-50 lg:hidden flex"
      >
        <div
          class="fixed inset-0 bg-black/50 backdrop-blur-xs"
          @click="mobileLeftOpen = false"
        />
        <div
          class="relative w-80 max-w-[88vw] bg-base-100 h-full shadow-2xl flex flex-col z-10 border-r border-base-content/10"
        >
          <div
            class="px-4 py-3.5 border-b border-base-content/10 flex items-center justify-between gap-2 bg-base-200/40"
          >
            <div class="flex items-center gap-2 min-w-0">
              <Filter
                v-if="mode === 'browse'"
                class="w-4 h-4 text-primary shrink-0"
              />
              <ListChecks v-else class="w-4 h-4 text-primary shrink-0" />
              <span class="font-extrabold text-sm truncate">
                {{ activeLeftTitle }}
              </span>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <slot name="left-actions" />
              <button
                type="button"
                class="btn btn-xs btn-ghost btn-circle"
                aria-label="Tutup panel"
                @click="mobileLeftOpen = false"
              >
                <X class="w-4 h-4" />
              </button>
            </div>
          </div>
          <div class="p-4 overflow-y-auto flex-1">
            <slot v-if="mode === 'browse'" name="filter" />
            <slot v-else-if="hasListSwitcherSlot" name="list-switcher" />
            <slot v-else name="filter" />
          </div>
        </div>
      </div>
    </Transition>
  </div>
</template>
