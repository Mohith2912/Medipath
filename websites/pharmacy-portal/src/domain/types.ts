export type PageId = "overview" | "orders" | "quotes" | "inventory" | "fulfilment";

export type OrderStatus =
  | "review-needed"
  | "needs-clarification"
  | "awaiting-patient-approval"
  | "reserved"
  | "ready-for-pickup"
  | "fulfilled";

export type StockCondition = "in-stock" | "limited" | "unavailable";

export interface PrescriptionLine {
  id: string;
  label: string;
  quantity: number;
  unit: string;
  availableQuantity: number;
  suggestedUnitPriceMinor: number;
}

export interface QuoteLine {
  prescriptionLineId: string;
  unitPriceMinor: number;
}

export interface PharmacyOrder {
  id: string;
  patientReference: string;
  prescriptionReference: string;
  prescriberLabel: string;
  receivedAt: string;
  updatedAt: string;
  status: OrderStatus;
  lines: PrescriptionLine[];
  quoteId?: string;
  quoteLines?: QuoteLine[];
  quoteTotalMinor?: number;
  patientApprovedQuoteId?: string;
  stockReservationReference?: string;
}

export interface CatalogSnapshot {
  id: string;
  label: string;
  category: string;
  onHand: number;
  reorderAt: number;
  lastCounted: string;
}
