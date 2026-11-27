import { useApi } from "@/composables/useApi";
import { compactPayload, normalizePaginatedResponse } from "@/utils/payload.util";
import type { MasterPaginatedResponse } from "@/types/master-data";
import type {
  BillingItemRow,
  BillingSummaryStats,
  BillingTagihanItem,
  CreateBillingPembayaranPayload,
  KategoriBillingItem,
  PostBillingCustomItemPayload,
  PostBillingTindakanPayload,
  QueryBillingTagihanParams,
  StatusBillingItem,
  UpdateBillingSummaryPayload,
} from "@/types/simrs";

const BASE_ENDPOINT = "/transaksi/billing";

interface ApiEnvelope<T> {
  data?: T;
}

const unwrapData = <T>(res: unknown): T => {
  if (res && typeof res === "object" && "data" in res) {
    const envelope = res as ApiEnvelope<T>;
    if (envelope.data !== undefined) return envelope.data;
  }
  return res as T;
};

/**
 * Menghasilkan UUID v4 untuk idempotencyKey transaksi pembayaran kasir.
 */
export const createBillingIdempotencyKey = (): string => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `kwt-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
};

/**
 * Service HTTP untuk Transaksi Billing & Kasir (/transaksi/billing).
 */
export const BillingService = () => {
  const api = useApi();

  const getTagihanList = async (
    params?: QueryBillingTagihanParams,
  ): Promise<MasterPaginatedResponse<BillingTagihanItem>> => {
    const safePage = Math.max(1, Number(params?.page ?? 1));
    const safeLimit = Math.max(1, Math.min(100, Number(params?.limit ?? 10)));

    const query = compactPayload({
      page: safePage,
      limit: safeLimit,
      search: params?.search,
      statusBilling: params?.statusBilling,
      tanggalDari: params?.tanggalDari,
      tanggalSampai: params?.tanggalSampai,
      unitId: params?.unitId ? Number(params.unitId) : undefined,
      sortBy: params?.sortBy || "updatedAt",
      sortType: params?.sortType || "DESC",
    });

    const res = await api<unknown>(BASE_ENDPOINT, {
      method: "GET",
      params: query,
    });
    return normalizePaginatedResponse<BillingTagihanItem>(
      res,
      safePage,
      safeLimit,
    );
  };

  const getSummaryStats = async (): Promise<BillingSummaryStats> => {
    const res = await api<unknown>(`${BASE_ENDPOINT}/summary`, {
      method: "GET",
    });
    return unwrapData<BillingSummaryStats>(res);
  };

  const getByPendaftaranId = async (
    pendaftaranId: number,
  ): Promise<BillingTagihanItem> => {
    const res = await api<unknown>(
      `${BASE_ENDPOINT}/kunjungan/${Number(pendaftaranId)}`,
      { method: "GET" },
    );
    return unwrapData<BillingTagihanItem>(res);
  };

  const getById = async (id: number): Promise<BillingTagihanItem> => {
    const res = await api<unknown>(`${BASE_ENDPOINT}/${Number(id)}`, {
      method: "GET",
    });
    return unwrapData<BillingTagihanItem>(res);
  };

  const getItems = async (
    billingTagihanId: number,
    params?: {
      page?: number;
      limit?: number;
      kategoriItem?: KategoriBillingItem | "";
      statusItem?: StatusBillingItem | "";
    },
  ): Promise<MasterPaginatedResponse<BillingItemRow>> => {
    const safePage = Math.max(1, Number(params?.page ?? 1));
    const safeLimit = Math.max(1, Math.min(200, Number(params?.limit ?? 50)));
    const query = compactPayload({
      page: safePage,
      limit: safeLimit,
      kategoriItem: params?.kategoriItem,
      statusItem: params?.statusItem,
    });

    const res = await api<unknown>(
      `${BASE_ENDPOINT}/${Number(billingTagihanId)}/items`,
      { method: "GET", params: query },
    );
    return normalizePaginatedResponse<BillingItemRow>(res, safePage, safeLimit);
  };

  const postTindakan = async (
    pendaftaranId: number,
    payload: PostBillingTindakanPayload,
  ): Promise<BillingTagihanItem> => {
    const body = compactPayload({
      expectedVersion: payload.expectedVersion,
      idempotencyKey: payload.idempotencyKey || createBillingIdempotencyKey(),
      items: payload.items.map((item) =>
        compactPayload({
          tindakanId: Number(item.tindakanId),
          qty: item.qty ? Number(item.qty) : 1,
          dokterPelaksanaId: item.dokterPelaksanaId
            ? Number(item.dokterPelaksanaId)
            : undefined,
          diskonNominal:
            item.diskonNominal !== undefined
              ? Number(item.diskonNominal)
              : undefined,
          overridePorsiPenjamin:
            item.overridePorsiPenjamin !== undefined
              ? Number(item.overridePorsiPenjamin)
              : undefined,
          keterangan: item.keterangan,
        }),
      ),
    });

    const res = await api<unknown>(
      `${BASE_ENDPOINT}/kunjungan/${Number(pendaftaranId)}/tindakan`,
      { method: "POST", body },
    );
    return unwrapData<BillingTagihanItem>(res);
  };

  const postCustomItem = async (
    pendaftaranId: number,
    payload: PostBillingCustomItemPayload,
  ): Promise<BillingTagihanItem> => {
    const body = compactPayload({
      ...payload,
      hargaSatuan: Number(payload.hargaSatuan),
      qty: payload.qty ? Number(payload.qty) : 1,
      diskonNominal:
        payload.diskonNominal !== undefined
          ? Number(payload.diskonNominal)
          : undefined,
      overridePorsiPenjamin:
        payload.overridePorsiPenjamin !== undefined
          ? Number(payload.overridePorsiPenjamin)
          : undefined,
      idempotencyKey: payload.idempotencyKey || createBillingIdempotencyKey(),
    });

    const res = await api<unknown>(
      `${BASE_ENDPOINT}/kunjungan/${Number(pendaftaranId)}/custom-item`,
      { method: "POST", body },
    );
    return unwrapData<BillingTagihanItem>(res);
  };

  const updateSummary = async (
    id: number,
    payload: UpdateBillingSummaryPayload,
  ): Promise<BillingTagihanItem> => {
    const body = compactPayload(payload as unknown as Record<string, unknown>);
    const res = await api<unknown>(`${BASE_ENDPOINT}/${Number(id)}/summary`, {
      method: "PATCH",
      body,
    });
    return unwrapData<BillingTagihanItem>(res);
  };

  const voidItem = async (
    id: number,
    itemId: number,
    payload: { alasan: string; expectedVersion?: number },
  ): Promise<BillingTagihanItem> => {
    const body = compactPayload(payload);
    const res = await api<unknown>(
      `${BASE_ENDPOINT}/${Number(id)}/items/${Number(itemId)}/void`,
      { method: "PATCH", body },
    );
    return unwrapData<BillingTagihanItem>(res);
  };

  const createPembayaran = async (
    id: number,
    payload: CreateBillingPembayaranPayload,
  ): Promise<BillingTagihanItem> => {
    const body = compactPayload({
      ...payload,
      nominal: Number(payload.nominal),
      uangDiterima:
        payload.uangDiterima !== undefined
          ? Number(payload.uangDiterima)
          : undefined,
      idempotencyKey: payload.idempotencyKey || createBillingIdempotencyKey(),
    });

    const res = await api<unknown>(
      `${BASE_ENDPOINT}/${Number(id)}/pembayaran`,
      { method: "POST", body },
    );
    return unwrapData<BillingTagihanItem>(res);
  };

  const voidPembayaran = async (
    id: number,
    pembayaranId: number,
    payload: { alasan: string; expectedVersion?: number },
  ): Promise<BillingTagihanItem> => {
    const body = compactPayload(payload);
    const res = await api<unknown>(
      `${BASE_ENDPOINT}/${Number(id)}/pembayaran/${Number(pembayaranId)}/void`,
      { method: "PATCH", body },
    );
    return unwrapData<BillingTagihanItem>(res);
  };

  return {
    getTagihanList,
    getSummaryStats,
    getByPendaftaranId,
    getById,
    getItems,
    postTindakan,
    postCustomItem,
    updateSummary,
    voidItem,
    createPembayaran,
    voidPembayaran,
  };
};

