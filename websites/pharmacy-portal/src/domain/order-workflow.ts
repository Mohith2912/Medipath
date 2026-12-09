import type { OrderStatus, PharmacyOrder } from "./types";
import type { MedicineProduct } from "./types";
import { getOrderAvailability } from "./inventory";

const permittedTransitions: Record<OrderStatus, readonly OrderStatus[]> = {
  "review-needed": ["needs-clarification"],
  "needs-clarification": [],
  "awaiting-patient-approval": ["reserved"],
  reserved: ["ready-for-pickup"],
  "ready-for-pickup": ["fulfilled"],
  fulfilled: [],
};

export function formatMoney(minorUnits: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(minorUnits / 100);
}

export function quoteTotal(
  order: PharmacyOrder,
  unitPricesMinor: Record<string, number>,
): number {
  return order.lines.reduce((total, line) => {
    const unitPrice = unitPricesMinor[line.id];
    if (!Number.isSafeInteger(unitPrice) || unitPrice < 0) {
      throw new Error(`Enter a valid unit price for ${line.label}.`);
    }
    return total + line.quantity * unitPrice;
  }, 0);
}

export function createQuote(
  order: PharmacyOrder,
  unitPricesMinor: Record<string, number>,
  products: MedicineProduct[],
): PharmacyOrder {
  if (order.status !== "review-needed") {
    throw new Error("Only an order awaiting pharmacy review can be quoted.");
  }
  const availability = getOrderAvailability(order, products);
  if (!availability.available) {
    throw new Error(`Request prescriber clarification. ${availability.issues.join(" ")}`);
  }

  const quoteLines = order.lines.map((line) => ({
    prescriptionLineId: line.id,
    unitPriceMinor: unitPricesMinor[line.id],
  }));
  const quoteTotalMinor = quoteTotal(order, unitPricesMinor);

  return {
    ...order,
    status: "awaiting-patient-approval",
    quoteId: `QT-${order.id}`,
    quoteLines,
    quoteTotalMinor,
    updatedAt: "Just now",
  };
}

export function transitionOrder(
  order: PharmacyOrder,
  nextStatus: OrderStatus,
): PharmacyOrder {
  if (!permittedTransitions[order.status].includes(nextStatus)) {
    throw new Error(`Cannot move this order from ${order.status} to ${nextStatus}.`);
  }

  if (
    nextStatus === "reserved" &&
    (!order.patientApprovedQuoteId || !order.stockReservationReference)
  ) {
    throw new Error("Patient approval and a stock reservation reference are required before reserving stock.");
  }

  if (
    nextStatus === "ready-for-pickup" &&
    (!order.patientApprovedQuoteId || !order.stockReservationReference)
  ) {
    throw new Error("A patient-approved quote and stock reservation are required before fulfilment.");
  }

  return { ...order, status: nextStatus, updatedAt: "Just now" };
}
