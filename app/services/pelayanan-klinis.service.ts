import { useApi } from "@/composables/useApi";
import { compactPayload } from "@/utils/payload.util";
import type {
  AsesmenPerawatItem,
  PelayananKlinisDetailResponse,
  RiwayatKunjunganPasienItem,
  SaveAsesmenPerawatPayload,
  SaveSoapDokterPayload,
  SoapDokterItem,
} from "@/types/simrs";

const BASE_ENDPOINT = "/transaksi/pelayanan-klinis";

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

const unwrapArray = <T>(res: unknown): T[] => {
  const payload = unwrapData<unknown>(res);
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === "object" && "items" in payload) {
    const items = (payload as { items?: unknown }).items;
    if (Array.isArray(items)) return items as T[];
  }
  return [];
};

/**
 * Service HTTP untuk Pelayanan Klinis (Asesmen Awal Perawat & SOAP Dokter).
 */
export const PelayananKlinisService = () => {
  const api = useApi();

  const getDetailKlinisKunjungan = async (
    pendaftaranId: number,
  ): Promise<PelayananKlinisDetailResponse> => {
    const res = await api<unknown>(
      `${BASE_ENDPOINT}/kunjungan/${Number(pendaftaranId)}`,
      { method: "GET" },
    );
    const data = unwrapData<PelayananKlinisDetailResponse>(res);
    return {
      pendaftaranId: data?.pendaftaranId ?? pendaftaranId,
      asesmenPerawat: data?.asesmenPerawat ?? null,
      soapList: Array.isArray(data?.soapList) ? data.soapList : [],
    };
  };

  const saveAsesmenPerawat = async (
    pendaftaranId: number,
    payload: SaveAsesmenPerawatPayload,
  ): Promise<AsesmenPerawatItem> => {
    const body = compactPayload(payload as unknown as Record<string, unknown>);
    const res = await api<unknown>(
      `${BASE_ENDPOINT}/kunjungan/${Number(pendaftaranId)}/asesmen-perawat`,
      {
        method: "PUT",
        body,
      },
    );
    return unwrapData<AsesmenPerawatItem>(res);
  };

  const saveSoapDokter = async (
    pendaftaranId: number,
    payload: SaveSoapDokterPayload,
  ): Promise<SoapDokterItem> => {
    const body = compactPayload(payload as unknown as Record<string, unknown>);
    const res = await api<unknown>(
      `${BASE_ENDPOINT}/kunjungan/${Number(pendaftaranId)}/soap-dokter`,
      {
        method: "POST",
        body,
      },
    );
    return unwrapData<SoapDokterItem>(res);
  };

  const getRiwayatKunjunganPasien = async (
    pasienId: number,
    excludePendaftaranId?: number,
    limit = 20,
  ): Promise<RiwayatKunjunganPasienItem[]> => {
    const query = compactPayload({
      excludePendaftaranId: excludePendaftaranId
        ? Number(excludePendaftaranId)
        : undefined,
      limit: Math.max(1, Math.min(50, Number(limit))),
    });
    const res = await api<unknown>(
      `${BASE_ENDPOINT}/pasien/${Number(pasienId)}/riwayat-kunjungan`,
      {
        method: "GET",
        params: Object.keys(query).length > 0 ? query : undefined,
      },
    );
    return unwrapArray<RiwayatKunjunganPasienItem>(res);
  };

  return {
    getDetailKlinisKunjungan,
    saveAsesmenPerawat,
    saveSoapDokter,
    getRiwayatKunjunganPasien,
  };
};

