import type {
  MedicineProduct,
  PharmacyOrder,
  StockBatch,
} from "./types";

export type InventoryAlert = {
  id: string;
  productId: string;
  productName: string;
  batchNumber?: string;
  type: "low-stock" | "expiring" | "expired";
  severity: "warning" | "critical";
  summary: string;
  detail: string;
};

function localDate(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function daysUntilExpiry(expiryDate: string, now = new Date()): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)) return Number.NaN;
  const [year, month, day] = expiryDate.split("-").map(Number);
  const expiry = new Date(year, month - 1, day);
  if (expiry.getFullYear() !== year || expiry.getMonth() !== month - 1 || expiry.getDate() !== day) return Number.NaN;
  return Math.floor((expiry.getTime() - localDate(now).getTime()) / 86_400_000);
}

export function getOnHandQuantity(product: MedicineProduct): number {
  return product.batches.reduce((total, batch) => total + batch.quantity, 0);
}

export function getAvailableQuantity(product: MedicineProduct, now = new Date()): number {
  return product.batches.reduce((total, batch) => {
    const days = daysUntilExpiry(batch.expiryDate, now);
    if (batch.status !== "active" || !Number.isFinite(days) || days < 0) return total;
    return total + Math.max(0, batch.quantity - batch.reservedQuantity);
  }, 0);
}

export function getInventoryAlerts(
  products: MedicineProduct[],
  acknowledgedIds: ReadonlySet<string>,
  now = new Date(),
): InventoryAlert[] {
  const alerts: InventoryAlert[] = [];

  for (const product of products) {
    if (product.archived) continue;

    const available = getAvailableQuantity(product, now);
    if (available < product.reorderPoint) {
      const id = `low:${product.id}`;
      if (!acknowledgedIds.has(id)) {
        alerts.push({
          id,
          productId: product.id,
          productName: product.name,
          type: "low-stock",
          severity: available === 0 ? "critical" : "warning",
          summary: available === 0 ? "No usable sample stock" : "Below configured reorder point",
          detail: `${available} available · reorder point ${product.reorderPoint}`,
        });
      }
    }

    for (const batch of product.batches) {
      if (batch.quantity <= 0) continue;
      const days = daysUntilExpiry(batch.expiryDate, now);
      if (!Number.isFinite(days) || days > 30) continue;
      const type = days < 0 ? "expired" : "expiring";
      const id = `expiry:${batch.id}`;
      if (acknowledgedIds.has(id)) continue;
      alerts.push({
        id,
        productId: product.id,
        productName: product.name,
        batchNumber: batch.batchNumber,
        type,
        severity: days < 0 ? "critical" : "warning",
        summary: days < 0 ? "Expired batch — isolate and review" : `Batch expires in ${days} days`,
        detail: `${batch.batchNumber} · ${batch.quantity} units · ${batch.expiryDate}`,
      });
    }
  }

  return alerts.sort((a, b) => {
    const severity = (a.severity === "critical" ? 0 : 1) - (b.severity === "critical" ? 0 : 1);
    return severity || a.summary.localeCompare(b.summary);
  });
}

export function getOrderAvailability(
  order: PharmacyOrder,
  products: MedicineProduct[],
  now = new Date(),
): { available: boolean; issues: string[] } {
  const demandedByProduct = new Map<string, number>();
  const issues: string[] = [];

  for (const line of order.lines) {
    const product = products.find((candidate) => candidate.id === line.catalogProductId && !candidate.archived);
    if (!product) {
      issues.push(`${line.label} has no active catalog match.`);
      continue;
    }

    const required = (demandedByProduct.get(product.id) ?? 0) + line.quantity;
    demandedByProduct.set(product.id, required);
    if (getAvailableQuantity(product, now) < required) {
      issues.push(`${line.label} is short in the synthetic stock snapshot.`);
    }
  }

  return { available: issues.length === 0, issues };
}

export function isValidFutureExpiry(expiryDate: string, now = new Date()): boolean {
  const days = daysUntilExpiry(expiryDate, now);
  return Number.isFinite(days) && days >= 0;
}

export function createStockBatch(
  input: Omit<StockBatch, "id" | "reservedQuantity" | "status" | "receivedAt">,
  id: string,
  receivedAt: string,
): StockBatch {
  return {
    ...input,
    id,
    reservedQuantity: 0,
    status: "active",
    receivedAt,
  };
}
