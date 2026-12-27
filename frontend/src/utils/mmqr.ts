import { OrderRecord } from '../types/marketplace';

/**
 * Cash on Delivery (COD) mandatory deposit policy:
 * - Grand total < 100,000 MMK => 5,000 MMK deposit
 * - Grand total >= 100,000 MMK => 10,000 MMK deposit
 */
export function calculateCodDepositMmk(grandTotalMmk: number): number {
  return grandTotalMmk < 100_000 ? 5_000 : 10_000;
}

export function calculateShippingFeeMmk(region: string, netSubtotalMmk: number): number {
  if (netSubtotalMmk >= 120_000) return 0; // Free shipping over 120,000 MMK
  const lower = region.toLowerCase();
  if (lower.includes('yangon')) return 2_500;
  if (lower.includes('mandalay')) return 3_500;
  return 4_500;
}

function tlv(tag: string, value: string): string {
  const len = value.length.toString().padStart(2, '0');
  return `${tag}${len}${value}`;
}

function crc16CcittFalse(input: string): string {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i++) {
    crc ^= (input.charCodeAt(i) & 0xff) << 8;
    for (let bit = 0; bit < 8; bit++) {
      crc = (crc & 0x8000) !== 0 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Generates an EMVCo Merchant-Presented Dynamic MMQR string (Tag 01 = 12 Dynamic,
 * Currency 104 = MMK, locked exact amount, unique transactionRef, CRC-16 checksum).
 */
export function generateDynamicMmqrPayload(
  amountMmk: number,
  transactionRef: string,
  merchantId = 'MM104YOURSSTUDIO001'
): string {
  const merchantAccount = tlv('00', 'mm.gov.cbm.mmqr') + tlv('01', merchantId);
  const additionalData = tlv('01', transactionRef);

  const withoutCrc =
    tlv('00', '01') + // Payload Format Indicator
    tlv('01', '12') + // 12 = Dynamic single-use QR with locked amount
    tlv('26', merchantAccount) +
    tlv('52', '5691') + // Apparel & Fashion MCC
    tlv('53', '104') + // ISO 4217 Myanmar Kyat (MMK)
    tlv('54', String(Math.round(amountMmk))) +
    tlv('58', 'MM') +
    tlv('59', 'YOURS STUDIO MYANMAR') +
    tlv('60', 'YANGON') +
    tlv('62', additionalData) +
    '6304';

  return withoutCrc + crc16CcittFalse(withoutCrc);
}

/**
 * Exports sales orders to a UTF-8 BOM CSV file compatible with Microsoft Excel (preserving Myanmar script).
 */
export function downloadSalesReportCsv(orders: OrderRecord[]): void {
  const headers = [
    'Order Number',
    'Date',
    'Customer',
    'Region',
    'Township',
    'Payment Method',
    'Status',
    'Subtotal (MMK)',
    'Discount (MMK)',
    'Shipping (MMK)',
    'Grand Total (MMK)',
    'Paid / Deposit (MMK)',
    'COD Balance Due (MMK)',
  ];

  const escapeCsv = (val: string | number) => {
    const s = String(val ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s;
  };

  const rows = orders.map((o) =>
    [
      o.orderNumber,
      new Date(o.createdAt).toLocaleString(),
      o.customerName,
      o.address.region,
      o.address.township,
      o.paymentMethod,
      o.status,
      o.subtotalMmk,
      o.discountMmk,
      o.shippingFeeMmk,
      o.grandTotalMmk,
      o.paidAmountMmk,
      o.codRemainingMmk,
    ]
      .map(escapeCsv)
      .join(',')
  );

  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `yours-studio-sales-report-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
