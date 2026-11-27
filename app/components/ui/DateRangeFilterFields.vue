<script setup lang="ts">
import { computed } from "vue";
import FlatpickrDate from "@/components/ui/FlatpickrDate.vue";
import { useDate } from "@/composables/useDate";

const props = withDefaults(
  defineProps<{
    label?: string;
    fromLabel?: string;
    toLabel?: string;
    fromPlaceholder?: string;
    toPlaceholder?: string;
    showQuickPresets?: boolean;
  }>(),
  {
    label: "Rentang Tanggal",
    fromLabel: "Dari Tanggal",
    toLabel: "Sampai Tanggal",
    fromPlaceholder: "Dari tanggal...",
    toPlaceholder: "Sampai tanggal...",
    showQuickPresets: true,
  },
);

const from = defineModel<string>("from", { default: "" });
const to = defineModel<string>("to", { default: "" });

const { formatDateForInput } = useDate();

const todayDate = computed(() => formatDateForInput(new Date()));

const isTodaySelected = computed(
  () =>
    Boolean(from.value && to.value) &&
    from.value === todayDate.value &&
    to.value === todayDate.value,
);

const isAllDatesSelected = computed(() => !from.value && !to.value);

const setTodayRange = () => {
  const today = formatDateForInput(new Date());
  from.value = today;
  to.value = today;
};

const clearDateRange = () => {
  from.value = "";
  to.value = "";
};
</script>

<template>
  <div class="space-y-2">
    <div class="flex items-center justify-between gap-2">
      <label class="text-xs font-bold text-base-content/75 block">
        {{ props.label }}
      </label>

      <div v-if="props.showQuickPresets" class="flex items-center gap-1">
        <button
          type="button"
          class="px-2 py-0.5 rounded-md text-[10px] font-bold border transition"
          :class="
            isTodaySelected
              ? 'bg-primary text-primary-content border-primary shadow-2xs'
              : 'bg-base-100 text-base-content/70 border-base-content/15 hover:border-primary/40'
          "
          @click="setTodayRange"
        >
          Hari Ini
        </button>
        <button
          type="button"
          class="px-2 py-0.5 rounded-md text-[10px] font-bold border transition"
          :class="
            isAllDatesSelected
              ? 'bg-primary text-primary-content border-primary shadow-2xs'
              : 'bg-base-100 text-base-content/70 border-base-content/15 hover:border-primary/40'
          "
          @click="clearDateRange"
        >
          Semua
        </button>
      </div>
    </div>

    <div class="space-y-2">
      <div>
        <span class="text-[11px] text-base-content/55 block mb-1">
          {{ props.fromLabel }}
        </span>
        <FlatpickrDate
          v-model="from"
          size="sm"
          :placeholder="props.fromPlaceholder"
        />
      </div>
      <div>
        <span class="text-[11px] text-base-content/55 block mb-1">
          {{ props.toLabel }}
        </span>
        <FlatpickrDate
          v-model="to"
          size="sm"
          :placeholder="props.toPlaceholder"
        />
      </div>
    </div>
  </div>
</template>
