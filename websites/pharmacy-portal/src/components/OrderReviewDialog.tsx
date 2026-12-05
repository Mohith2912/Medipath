"use client";

import { useState } from "react";
import { AlertTriangle, Check, ChevronRight, LockKeyhole, X } from "lucide-react";
import type { FormEvent } from "react";
import type { MedicineProduct, PharmacyOrder } from "../domain/types";
import { getAvailableQuantity, getOrderAvailability } from "../domain/inventory";
import { formatMoney } from "../domain/order-workflow";
import { StatusBadge } from "./ui";

export function OrderReviewDialog({
  order,
  products,
  onClose,
  onCreateQuote,
  onRequestClarification,
}: {
  order: PharmacyOrder;
  products: MedicineProduct[];
  onClose: () => void;
  onCreateQuote: (orderId: string, unitPricesMinor: Record<string, number>) => void;
  onRequestClarification: (orderId: string) => void;
}) {
  const [unitPrices, setUnitPrices] = useState<Record<string, string>>(() =>
    Object.fromEntries(order.lines.map((line) => {
      const product = products.find((candidate) => candidate.id === line.catalogProductId);
      return [line.id, ((product?.unitPriceMinor ?? 0) / 100).toFixed(2)];
    })),
  );
  const stockCheck = getOrderAvailability(order, products);
  const stockShortage = !stockCheck.available;

  function submitQuote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedPrices = Object.fromEntries(
      Object.entries(unitPrices).map(([lineId, value]) => [lineId, Math.round(Number(value) * 100)]),
    );
    onCreateQuote(order.id, parsedPrices);
  }

  return (
    <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="review-dialog" role="dialog" aria-modal="true" aria-labelledby="review-dialog-title">
        <header className="dialog-header">
          <div><span className="section-eyebrow">ORDER REVIEW · SYNTHETIC</span><h2 id="review-dialog-title">{order.id}</h2><p>{order.patientReference} · Prescription {order.prescriptionReference}</p></div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close order details"><X aria-hidden="true" /></button>
        </header>

        <div className="dialog-content">
          <div className="review-summary">
            <div><span>Prescriber</span><strong>{order.prescriberLabel}</strong></div>
            <div><span>Received</span><strong>{order.receivedAt}</strong></div>
            <div><span>Current status</span><StatusBadge status={order.status} /></div>
          </div>

          <div className="line-items-heading"><div><h3>Prescription lines</h3><p>Read-only from the prescriber's signed order.</p></div><LockKeyhole aria-hidden="true" /></div>
          {order.status === "review-needed" ? (
            <form onSubmit={submitQuote}>
              <div className="quote-lines">
                {order.lines.map((line) => {
                  const product = products.find((candidate) => candidate.id === line.catalogProductId);
                  const available = product ? getAvailableQuantity(product) : 0;
                  return (
                    <div className="quote-line" key={line.id}>
                      <div className="quote-line-description"><strong>{line.label}</strong><span>{line.quantity} {line.unit} requested · {available} synthetic units shown available</span></div>
                      <label className="price-input"><span>Unit price</span><div><span>₹</span><input type="number" min="0" step="0.01" required value={unitPrices[line.id] ?? ""} onChange={(event) => setUnitPrices((current) => ({ ...current, [line.id]: event.target.value }))} aria-label={`Unit price for ${line.label}`} /></div></label>
                    </div>
                  );
                })}
              </div>
              {stockShortage && <div className="dialog-alert alert-danger"><AlertTriangle aria-hidden="true" /><span><strong>Do not substitute.</strong> {stockCheck.issues.join(" ")} Request clarification from the prescriber; the quote cannot proceed.</span></div>}
              <div className="dialog-alert"><AlertTriangle aria-hidden="true" /><span>Prices are synthetic. Creating this demo quote only changes local screen state; no patient notification is sent.</span></div>
              <footer className="dialog-footer">
                {stockShortage ? (
                  <button type="button" className="secondary-button" onClick={() => onRequestClarification(order.id)}>Flag for clarification</button>
                ) : (
                  <button type="submit" className="primary-button">Prepare quote <ChevronRight aria-hidden="true" /></button>
                )}
              </footer>
            </form>
          ) : (
            <div className="quote-readonly">
              {order.quoteId ? (
                <>
                  <div className="readonly-quote-total"><span>{order.quoteId} · Quoted total</span><strong>{formatMoney(order.quoteTotalMinor ?? 0)}</strong></div>
                  <div className="quote-step-list">
                    <div className={order.status === "awaiting-patient-approval" ? "step-current" : "step-complete"}><span>1</span><strong>Pharmacy quote prepared</strong></div>
                    <div className={order.patientApprovedQuoteId ? "step-complete" : "step-current"}><span>2</span><strong>{order.patientApprovedQuoteId ? "Patient approval recorded" : "Waiting for patient approval"}</strong></div>
                    <div className={order.stockReservationReference ? "step-complete" : "step-pending"}><span>3</span><strong>{order.stockReservationReference ? "Stock reservation recorded" : "Reservation not recorded"}</strong></div>
                  </div>
                </>
              ) : <p className="subtle-note">No quote has been prepared for this order.</p>}
              {order.status === "awaiting-patient-approval" && <div className="dialog-alert"><Check aria-hidden="true" /><span>Wait for the patient's decision. Pharmacy staff cannot approve this quote on their behalf.</span></div>}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
