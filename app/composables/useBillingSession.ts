import { computed, reactive, ref } from "vue";
import { BillingService } from "@/services/billing.service";
import { useCompanyProfileStore } from "@/stores/company-profile";
import { useToast } from "@/composables/useToast";
import { extractApiErrorMessage } from "@/utils/api-error.util";
import { printBillingDocument } from "@/utils/billing-print.util";
import {
  StatusBillingItem,
  StatusBillingTagihan,
  type BillingItemRow,
  type BillingPembayaranItem,
  type BillingTagihanItem,
  type CreateBillingPembayaranPayload,
  type PostBillingCustomItemPayload,
  type PostBillingTindakanPayload,
  type UpdateBillingSummaryPayload,
} from "@/types/simrs";

export interface UseBillingSessionOptions {
  onMutated?: (updated: BillingTagihanItem) => void;
}

/**
 * Mengelola state & aksi transaksi billing tunggal agar Zona 2 (Ledger)
 * dan Zona 3 (Loket Kasir & Kwitansi) selalu tersinkronisasi tanpa double-fetch.
 */
export function useBillingSession(options: UseBillingSessionOptions = {}) {
  const billingService = BillingService();
  const companyStore = useCompanyProfileStore();
  const { showToast } = useToast();

  const detail = ref<BillingTagihanItem | null>(null);
  const loading = ref(false);
  const submittingCharge = ref(false);
  const submittingSummary = ref(false);
  const submittingPayment = ref(false);
  const submittingVoid = ref(false);
  const selectedItemIds = ref<number[]>([]);

  // Token sekuensial mencegah race-condition saat berpindah pasien cepat
  let activeRequestSeq = 0;

  const voidDialog = reactive<{
    open: boolean;
    targetType: "item" | "payment";
    targetId: number | null;
    label: string;
    alasan: string;
  }>({
    open: false,
    targetType: "item",
    targetId: null,
    label: "",
    alasan: "",
  });

  const isLocked = computed(() => Boolean(detail.value?.isLocked));
  const isLunas = computed(
    () => detail.value?.statusBilling === StatusBillingTagihan.LUNAS,
  );
  const isTutup = computed(
    () => detail.value?.statusBilling === StatusBillingTagihan.TUTUP,
  );

  const selectedBillingItems = computed<BillingItemRow[]>(() => {
    const activeMap = new Map(
      (detail.value?.items ?? [])
        .filter(
          (item) =>
            item.statusItem === StatusBillingItem.AKTIF &&
            Number(item.porsiPasien || 0) > 0,
        )
        .map((item) => [item.id, item]),
    );
    return selectedItemIds.value
      .map((id) => activeMap.get(id))
      .filter((item): item is BillingItemRow => Boolean(item));
  });

  const syncSelectedItems = (data: BillingTagihanItem) => {
    const activeIds = new Set(
      (data.items ?? [])
        .filter((i) => i.statusItem === StatusBillingItem.AKTIF)
        .map((i) => i.id),
    );
    selectedItemIds.value = selectedItemIds.value.filter((id) =>
      activeIds.has(id),
    );
  };

  const applyUpdatedDetail = (updated: BillingTagihanItem) => {
    detail.value = updated;
    syncSelectedItems(updated);
    options.onMutated?.(updated);
  };

  const loadByBillingId = async (
    billingId: number,
  ): Promise<BillingTagihanItem | null> => {
    const seq = ++activeRequestSeq;
    loading.value = true;
    try {
      const res = await billingService.getById(billingId);
      if (seq !== activeRequestSeq) return null;
      detail.value = res;
      syncSelectedItems(res);
      return res;
    } catch (err: unknown) {
      if (seq === activeRequestSeq) {
        showToast(
          extractApiErrorMessage(err, "Gagal memuat detail billing"),
          "error",
        );
      }
      return null;
    } finally {
      if (seq === activeRequestSeq) {
        loading.value = false;
      }
    }
  };

  const loadByPendaftaranId = async (
    pendaftaranId: number,
  ): Promise<BillingTagihanItem | null> => {
    const seq = ++activeRequestSeq;
    loading.value = true;
    try {
      const res = await billingService.getByPendaftaranId(pendaftaranId);
      if (seq !== activeRequestSeq) return null;
      detail.value = res;
      syncSelectedItems(res);
      return res;
    } catch (err: unknown) {
      if (seq === activeRequestSeq) {
        showToast(
          extractApiErrorMessage(err, "Gagal memuat billing kunjungan"),
          "error",
        );
      }
      return null;
    } finally {
      if (seq === activeRequestSeq) {
        loading.value = false;
      }
    }
  };

  const reloadDetail = async (): Promise<BillingTagihanItem | null> => {
    if (detail.value?.id) {
      return loadByBillingId(detail.value.id);
    }
    if (detail.value?.pendaftaranId) {
      return loadByPendaftaranId(detail.value.pendaftaranId);
    }
    return null;
  };

  const postTindakan = async (
    payload: PostBillingTindakanPayload,
  ): Promise<BillingTagihanItem | null> => {
    if (!detail.value || submittingCharge.value) return null;
    submittingCharge.value = true;
    try {
      const updated = await billingService.postTindakan(
        detail.value.pendaftaranId,
        {
          ...payload,
          expectedVersion: detail.value.version,
        },
      );
      applyUpdatedDetail(updated);
      showToast("Item tindakan berhasil ditambahkan ke billing", "success");
      return updated;
    } catch (err: unknown) {
      showToast(
        extractApiErrorMessage(err, "Gagal mem-posting tindakan"),
        "error",
      );
      await reloadDetail();
      return null;
    } finally {
      submittingCharge.value = false;
    }
  };

  const postCustomItem = async (
    payload: PostBillingCustomItemPayload,
  ): Promise<BillingTagihanItem | null> => {
    if (!detail.value || submittingCharge.value) return null;
    submittingCharge.value = true;
    try {
      const updated = await billingService.postCustomItem(
        detail.value.pendaftaranId,
        {
          ...payload,
          expectedVersion: detail.value.version,
        },
      );
      applyUpdatedDetail(updated);
      showToast("Item biaya berhasil ditambahkan ke billing", "success");
      return updated;
    } catch (err: unknown) {
      showToast(
        extractApiErrorMessage(err, "Gagal menambah item biaya"),
        "error",
      );
      await reloadDetail();
      return null;
    } finally {
      submittingCharge.value = false;
    }
  };

  const updateSummary = async (
    payload: UpdateBillingSummaryPayload,
    successMessage = "Penyesuaian tagihan berhasil disimpan",
  ): Promise<BillingTagihanItem | null> => {
    if (!detail.value || submittingSummary.value) return null;
    submittingSummary.value = true;
    try {
      const updated = await billingService.updateSummary(detail.value.id, {
        ...payload,
        expectedVersion: detail.value.version,
      });
      applyUpdatedDetail(updated);
      showToast(successMessage, "success");
      return updated;
    } catch (err: unknown) {
      showToast(
        extractApiErrorMessage(err, "Gagal menyimpan perubahan tagihan"),
        "error",
      );
      await reloadDetail();
      return null;
    } finally {
      submittingSummary.value = false;
    }
  };

  const toggleLock = async (): Promise<BillingTagihanItem | null> => {
    if (!detail.value) return null;
    const nextLocked = !detail.value.isLocked;
    return updateSummary(
      { isLocked: nextLocked },
      nextLocked
        ? "Billing berhasil dikunci untuk finalisasi kasir"
        : "Kunci billing berhasil dibuka kembali",
    );
  };

  const submitSinglePayment = async (
    payload: CreateBillingPembayaranPayload,
    callbacks?: {
      onSuccess?: () => void;
      onError?: () => void;
    },
  ): Promise<BillingTagihanItem | null> => {
    if (!detail.value || submittingPayment.value) return null;
    submittingPayment.value = true;
    try {
      const updated = await billingService.createPembayaran(detail.value.id, {
        ...payload,
        expectedVersion: detail.value.version,
      });
      applyUpdatedDetail(updated);
      callbacks?.onSuccess?.();
      showToast(
        updated.idempotentReplay
          ? "Transaksi sebelumnya terdeteksi (idempotent replay aman)"
          : "Transaksi pembayaran berhasil diproses",
        "success",
      );
      return updated;
    } catch (err: unknown) {
      showToast(
        extractApiErrorMessage(err, "Gagal memproses pembayaran"),
        "error",
      );
      callbacks?.onError?.();
      await reloadDetail();
      return null;
    } finally {
      submittingPayment.value = false;
    }
  };

  const submitSplitPayment = async (
    legs: CreateBillingPembayaranPayload[],
    callbacks?: {
      onLegSuccess?: (idempotencyKey: string) => void;
      onFailure?: () => void;
    },
  ): Promise<boolean> => {
    if (!detail.value || submittingPayment.value || legs.length === 0) {
      return false;
    }
    submittingPayment.value = true;
    let successCount = 0;

    try {
      for (const leg of legs) {
        const updated = await billingService.createPembayaran(detail.value.id, {
          ...leg,
          expectedVersion: detail.value.version,
        });
        applyUpdatedDetail(updated);
        successCount += 1;
        callbacks?.onLegSuccess?.(leg.idempotencyKey);
      }

      showToast(
        `Berhasil memproses ${successCount} pembayaran split multi-metode`,
        "success",
      );
      return true;
    } catch (err: unknown) {
      const errMsg = extractApiErrorMessage(
        err,
        "Gagal memproses pembayaran split",
      );
      if (successCount > 0) {
        showToast(
          `${successCount} metode pertama berhasil tercatat, metode berikutnya gagal: ${errMsg}`,
          "warning",
        );
      } else {
        showToast(errMsg, "error");
      }
      callbacks?.onFailure?.();
      await reloadDetail();
      return false;
    } finally {
      submittingPayment.value = false;
    }
  };

  const openVoidDialog = (
    targetType: "item" | "payment",
    targetId: number,
    label: string,
  ) => {
    voidDialog.open = true;
    voidDialog.targetType = targetType;
    voidDialog.targetId = targetId;
    voidDialog.label = label;
    voidDialog.alasan = "";
  };

  const confirmVoid = async (): Promise<BillingTagihanItem | null> => {
    if (
      !detail.value ||
      !voidDialog.targetId ||
      !voidDialog.alasan.trim() ||
      submittingVoid.value
    ) {
      return null;
    }
    submittingVoid.value = true;
    try {
      const updated =
        voidDialog.targetType === "item"
          ? await billingService.voidItem(detail.value.id, voidDialog.targetId, {
              alasan: voidDialog.alasan.trim(),
              expectedVersion: detail.value.version,
            })
          : await billingService.voidPembayaran(
              detail.value.id,
              voidDialog.targetId,
              {
                alasan: voidDialog.alasan.trim(),
                expectedVersion: detail.value.version,
              },
            );
      applyUpdatedDetail(updated);
      voidDialog.open = false;
      showToast(
        voidDialog.targetType === "item"
          ? "Item billing berhasil di-void"
          : "Kwitansi pembayaran berhasil dibatalkan",
        "success",
      );
      return updated;
    } catch (err: unknown) {
      showToast(
        extractApiErrorMessage(err, "Gagal memproses pembatalan"),
        "error",
      );
      await reloadDetail();
      return null;
    } finally {
      submittingVoid.value = false;
    }
  };

  const printDocument = (kwitansi?: BillingPembayaranItem | null) => {
    if (!detail.value) return;
    printBillingDocument({
      tagihan: detail.value,
      facilityName: companyStore.profile?.name || "SIMRS Rumah Sakit",
      kwitansi,
    });
  };

  const clearSession = () => {
    activeRequestSeq += 1;
    detail.value = null;
    selectedItemIds.value = [];
    voidDialog.open = false;
  };

  return {
    detail,
    loading,
    submittingCharge,
    submittingSummary,
    submittingPayment,
    submittingVoid,
    selectedItemIds,
    selectedBillingItems,
    voidDialog,
    isLocked,
    isLunas,
    isTutup,
    loadByBillingId,
    loadByPendaftaranId,
    reloadDetail,
    postTindakan,
    postCustomItem,
    updateSummary,
    toggleLock,
    submitSinglePayment,
    submitSplitPayment,
    openVoidDialog,
    confirmVoid,
    printDocument,
    clearSession,
  };
}
