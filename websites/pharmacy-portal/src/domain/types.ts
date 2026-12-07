export type PageId =
  | "overview"
  | "orders"
  | "quotes"
  | "inventory"
  | "reservations"
  | "fulfilment"
  | "alerts"
  | "analytics"
  | "settings";

export type StatusKind =
  | "pending"
  | "confirmed"
  | "arrived"
  | "cancelled"
  | "current"
  | "stale"
  | "unknown"
  | "available"
  | "unavailable"
  | "not-offered"
  | "review"
  | "completed"
  | "ready";

export type OrderStatus =
  | "review-needed"
  | "needs-clarification"
  | "awaiting-patient-approval"
  | "reserved"
  | "ready-for-pickup"
  | "fulfilled";

export interface PrescriptionLine {
  id: string;
  label: string;
  catalogProductId: string;
  quantity: number;
  unit: string;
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
  createdAt?: string;
  status: OrderStatus;
  lines: PrescriptionLine[];
  quoteId?: string;
  quoteLines?: QuoteLine[];
  quoteTotalMinor?: number;
  patientApprovedQuoteId?: string;
  stockReservationReference?: string;
}

export type MedicineCategory =
  | "Antibiotic"
  | "Analgesic"
  | "Cardiac"
  | "Antidiabetic"
  | "Gastro"
  | "Respiratory"
  | "Supplement"
  | "Topical"
  | "Other";

export type StorageType = "ambient" | "temperature-controlled";

export interface StockBatch {
  id: string;
  batchNumber: string;
  quantity: number;
  reservedQuantity: number;
  expiryDate: string;
  storageType: StorageType;
  status: "active" | "quarantined";
  receivedAt: string;
}

export interface MedicineProduct {
  id: string;
  name: string;
  manufacturer: string;
  category: MedicineCategory;
  unit: string;
  unitPriceMinor: number;
  reorderPoint: number;
  batches: StockBatch[];
  archived: boolean;
  updatedAt: string;
}

export type MedicineInput = Omit<MedicineProduct, "id" | "batches" | "archived" | "updatedAt">;

export interface StockReceiptInput {
  productId: string;
  batchNumber: string;
  quantity: number;
  expiryDate: string;
  storageType: StorageType;
  reason: string;
}

export interface CounterReservation {
  id: string;
  orderId: string;
  token: string;
  patientReference: string;
  pickupAt: string;
  status: "scheduled" | "waiting" | "ready-for-pickup" | "collected";
  paymentMethod: "online-prepaid" | "cash-at-counter" | "upi-prepaid";
  paymentStatus: "paid" | "due-at-counter";
}

export interface DeliveryAssignment {
  id: string;
  orderId: string;
  patientReference: string;
  partnerLabel: string;
  deliveryZone: string;
  etaLabel: string;
  status: "preparing" | "handed-to-partner" | "in-transit" | "delivered";
  temperatureControlledPack: boolean;
  updatedAt: string;
}

export interface ActivityEvent {
  id: string;
  title: string;
  detail: string;
  occurredAt: string;
  actor: string;
}

export interface FacilitySample {
  id: string;
  name: string;
  reading: string;
  reportedAt: string;
  state: "connected" | "not-connected";
}

export interface MonthlyMetric {
  month: string;
  reviewedOrders: number;
  fulfilledOrders: number;
}
