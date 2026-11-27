import {
  getBillingPatientName,
  getBillingPatientNoRm,
} from "@/utils/billing-patient.util";
import {
  getOptionLabel,
  JENIS_TRANSAKSI_BILLING_OPTIONS,
  METODE_PEMBAYARAN_BILLING_OPTIONS,
  STATUS_BILLING_TAGIHAN_OPTIONS,
  StatusBillingPembayaran,
  type BillingItemRow,
  type BillingPembayaranItem,
  type BillingTagihanItem,
} from "@/types/simrs";

const escapeHtml = (val?: string | number | null): string => {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
};

const formatRp = (val?: number | null): string => {
  const num = Number(val ?? 0);
  return `Rp ${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(
    Number.isFinite(num) ? num : 0,
  )}`;
};

const formatTgl = (val?: string | null): string => {
  if (!val) return "-";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return val;
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
};

/**
 * Membuka jendela cetak struk/kwitansi pembayaran atau rincian tagihan billing pasien.
 */
export function printBillingDocument(params: {
  tagihan: BillingTagihanItem;
  facilityName?: string;
  kwitansi?: BillingPembayaranItem | null;
}): void {
  if (typeof window === "undefined") return;
  const { tagihan, facilityName = "SIMRS Rumah Sakit", kwitansi } = params;
  const visit = tagihan.pendaftaran;
  const activeItems: BillingItemRow[] = (tagihan.items ?? []).filter(
    (item) => item.statusItem === "AKTIF",
  );

  const itemsHtml = activeItems
    .map(
      (item, idx) => `
      <tr>
        <td style="text-align:center;">${idx + 1}</td>
        <td>
          <strong>${escapeHtml(item.namaItemSnapshot)}</strong>
          <div style="font-size:11px;color:#555;">
            ${escapeHtml(item.kategoriItem)} • ${escapeHtml(item.namaUnitSnapshot || "-")}
          </div>
        </td>
        <td style="text-align:center;">${item.qty}</td>
        <td style="text-align:right;">${formatRp(item.hargaSatuan)}</td>
        <td style="text-align:right;">${formatRp(item.diskonNominal)}</td>
        <td style="text-align:right;">${formatRp(item.porsiPenjamin)}</td>
        <td style="text-align:right;"><strong>${formatRp(item.porsiPasien)}</strong></td>
      </tr>`,
    )
    .join("");

  const jenisLabel = kwitansi
    ? getOptionLabel(JENIS_TRANSAKSI_BILLING_OPTIONS, kwitansi.jenisTransaksi)
    : "";
  const metodeLabel = kwitansi
    ? getOptionLabel(METODE_PEMBAYARAN_BILLING_OPTIONS, kwitansi.metodeBayar)
    : "";
  const statusLabel = getOptionLabel(
    STATUS_BILLING_TAGIHAN_OPTIONS,
    tagihan.statusBilling,
  );

  const kwitansiSection = kwitansi
    ? `
      <div style="margin-top:16px;padding:12px;border:1px solid #333;border-radius:6px;background:#f8fafc;">
        <div style="display:flex;justify-content:space-between;font-size:13px;">
          <span><strong>No. Kwitansi:</strong> ${escapeHtml(kwitansi.noKwitansi)} ${
            kwitansi.statusPembayaran === StatusBillingPembayaran.BATAL
              ? '<span style="color:#dc2626;font-weight:bold;">[BATAL]</span>'
              : ""
          }</span>
          <span><strong>Waktu Bayar:</strong> ${escapeHtml(formatTgl(kwitansi.waktuBayar))}</span>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:13px;margin-top:6px;">
          <span><strong>Jenis / Metode:</strong> ${escapeHtml(jenisLabel)} (${escapeHtml(metodeLabel)})</span>
          <span><strong>Nominal:</strong> ${formatRp(kwitansi.nominal)}</span>
        </div>
        ${
          kwitansi.metodeBayar === "TUNAI"
            ? `<div style="display:flex;justify-content:space-between;font-size:12px;margin-top:4px;color:#444;">
                <span>Uang Diterima: ${formatRp(kwitansi.uangDiterima)}</span>
                <span>Kembalian: ${formatRp(kwitansi.uangKembalian)}</span>
              </div>`
            : `<div style="display:flex;justify-content:space-between;font-size:12px;margin-top:4px;color:#1f2937;">
                <span><strong>No. Referensi / Approval:</strong> ${escapeHtml(kwitansi.noReferensi || "-")}</span>
                <span>${escapeHtml(kwitansi.keterangan || "")}</span>
              </div>`
        }
        ${
          kwitansi.metodeBayar === "TUNAI" && kwitansi.keterangan
            ? `<div style="font-size:11px;margin-top:4px;color:#4b5563;"><strong>Catatan:</strong> ${escapeHtml(kwitansi.keterangan)}</div>`
            : ""
        }
        <div style="display:flex;justify-content:space-between;font-size:11px;margin-top:6px;color:#4b5563;border-top:1px dashed #cbd5e1;padding-top:4px;">
          <span><strong>Kasir:</strong> ${escapeHtml(kwitansi.namaKasirSnapshot || "-")}</span>
          <span><strong>Status Tagihan:</strong> ${escapeHtml(statusLabel)}${
            Number(tagihan.sisaTagihanPasien) > 0
              ? ` (Sisa: ${formatRp(tagihan.sisaTagihanPasien)})`
              : ""
          }</span>
        </div>
        ${
          kwitansi.statusPembayaran === StatusBillingPembayaran.BATAL && kwitansi.alasanBatal
            ? `<div style="font-size:11px;margin-top:4px;color:#dc2626;"><strong>Alasan Batal:</strong> ${escapeHtml(kwitansi.alasanBatal)}</div>`
            : ""
        }
      </div>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>${kwitansi ? `Kwitansi ${escapeHtml(kwitansi.noKwitansi)}` : `Tagihan ${escapeHtml(tagihan.noBilling)}`}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 24px; color: #111827; font-size: 12px; }
    h1 { margin: 0; font-size: 18px; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #111827; padding-bottom: 10px; margin-bottom: 14px; }
    .meta { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 14px; font-size: 12px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { border: 1px solid #d1d5db; padding: 6px 8px; vertical-align: top; }
    th { background: #f3f4f6; text-align: left; font-size: 11px; text-transform: uppercase; }
    .summary { margin-top: 14px; width: 340px; margin-left: auto; }
    .summary-row { display: flex; justify-content: space-between; padding: 3px 0; }
    .summary-row span:last-child { text-align: right; font-variant-numeric: tabular-nums; }
    .summary-total { border-top: 2px solid #111827; margin-top: 4px; padding-top: 6px; font-size: 14px; font-weight: bold; }
    @media print { body { margin: 10mm; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1>${escapeHtml(facilityName)}</h1>
      <div style="color:#4b5563;margin-top:2px;">${kwitansi ? "KWITANSI PEMBAYARAN PASIEN" : "RINCIAN BILLING PASIEN"}</div>
    </div>
    <div style="text-align:right;">
      <div><strong>No. Billing:</strong> ${escapeHtml(tagihan.noBilling)}</div>
      <div><strong>Status:</strong> ${escapeHtml(statusLabel)}</div>
    </div>
  </div>

  <div class="meta">
    <div>
      <div><strong>Nama Pasien:</strong> ${escapeHtml(getBillingPatientName(tagihan))}</div>
      <div><strong>No. RM:</strong> ${escapeHtml(getBillingPatientNoRm(tagihan))}</div>
      <div><strong>No. Registrasi:</strong> ${escapeHtml(visit?.noRegistrasi || "-")}</div>
    </div>
    <div>
      <div><strong>Unit Layanan:</strong> ${escapeHtml(visit?.unitSaatIni?.nama || "-")}</div>
      <div><strong>Penjamin:</strong> ${escapeHtml(visit?.namaPenjaminSnapshot || "-")}</div>
      <div><strong>Tanggal Cetak:</strong> ${escapeHtml(formatTgl(new Date().toISOString()))}</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:32px;text-align:center;">No</th>
        <th>Uraian Transaksi</th>
        <th style="width:45px;text-align:center;">Qty</th>
        <th style="width:100px;text-align:right;">Harga</th>
        <th style="width:90px;text-align:right;">Diskon</th>
        <th style="width:105px;text-align:right;">Penjamin</th>
        <th style="width:105px;text-align:right;">Beban Pasien</th>
      </tr>
    </thead>
    <tbody>
      ${itemsHtml || `<tr><td colspan="7" style="text-align:center;padding:16px;">Belum ada item transaksi aktif</td></tr>`}
    </tbody>
  </table>

  <div class="summary">
    <div class="summary-row"><span>Total Bruto</span><span>${formatRp(tagihan.totalBruto)}</span></div>
    <div class="summary-row"><span>Total Diskon</span><span>- ${formatRp(tagihan.totalDiskon)}</span></div>
    <div class="summary-row"><span>Biaya Administrasi</span><span>${formatRp(tagihan.totalAdministrasi)}</span></div>
    <div class="summary-row"><span>Total Tagihan Netto</span><span>${formatRp(tagihan.totalNetto)}</span></div>
    <div class="summary-row"><span>Ditanggung Penjamin</span><span>- ${formatRp(tagihan.totalDitanggungPenjamin)}</span></div>
    <div class="summary-row"><span>Total Beban Pasien</span><span>${formatRp(tagihan.totalBebanPasien)}</span></div>
    <div class="summary-row"><span>Deposit + Terbayar</span><span>- ${formatRp(Number(tagihan.totalDeposit) + Number(tagihan.totalTerbayarPasien))}</span></div>
    <div class="summary-row summary-total"><span>Sisa Tagihan Pasien</span><span>${formatRp(tagihan.sisaTagihanPasien)}</span></div>
  </div>

  ${kwitansiSection}

  <script>
    window.onload = function() { window.print(); };
  </script>
</body>
</html>`;

  const win = window.open("", "_blank", "width=920,height=720");
  if (win) {
    win.document.open();
    win.document.write(html);
    win.document.close();
  }
}

