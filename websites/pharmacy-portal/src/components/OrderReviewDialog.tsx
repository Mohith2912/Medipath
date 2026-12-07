"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { AlertTriangle, Check, ChevronRight, LockKeyhole } from "lucide-react";
import type { MedicineProduct, PharmacyOrder } from "../domain/types";
import { getAvailableQuantity, getOrderAvailability } from "../domain/inventory";
import { formatMoney } from "../domain/order-workflow";
import { Button, DialogFrame, OrderStatusBadge } from "./ui";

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
    Object.fromEntries(
      order.lines.map((line) => {
        const product = products.find((candidate) => candidate.id === line.catalogProductId);
        return [line.id, ((product?.unitPriceMinor ?? 0) / 100).toFixed(2)];
      }),
    ),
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
    <DialogFrame
      title="Prescription order"
      description={`${order.patientReference} · Prescription ${order.prescriptionReference}`}
      onClose={onClose}
      variant="drawer"
    >
      <div className="drawer-body">
        <div className="detail-patient">
          <span className="patient-avatar">{order.patientReference.slice(0, 2).toUpperCase()}</span>
          <span>
            <strong>{order.patientReference}</strong>
            <small>Order {order.id}</small>
          </span>
        </div>

        <dl className="detail-list">
          <div>
            <dt>Prescriber</dt>
            <dd>{order.prescriberLabel}</dd>
          </div>
          <div>
            <dt>Prescription ref</dt>
            <dd>{order.prescriptionReference}</dd>
          </div>
          <div>
            <dt>Received</dt>
            <dd>{order.receivedAt}</dd>
          </div>
          <div>
            <dt>Workflow status</dt>
            <dd><OrderStatusBadge status={order.status} /></dd>
          </div>
          <div>
            <dt>Last updated</dt>
            <dd>{order.updatedAt}</dd>
          </div>
          <div>
            <dt>Branch</dt>
            <dd>Central Pharmacy</dd>
          </div>
        </dl>

        <div style={{ marginTop: "22px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "8px" }}>
          <div>
            <strong style={{ display: "block", fontSize: "13px" }}>Prescription lines</strong>
            <small style={{ color: "var(--text-muted)", fontSize: "11.5px" }}>
              Read-only from the prescriber&apos;s signed order.
            </small>
          </div>
          <LockKeyhole style={{ width: 16, height: 16, color: "var(--text-muted)" }} aria-hidden="true" />
        </div>

        {order.status === "review-needed" ? (
          <form id="quote-review-form" onSubmit={submitQuote}>
            <div className="quote-lines-list">
              {order.lines.map((line) => {
                const product = products.find((candidate) => candidate.id === line.catalogProductId);
                const available = product ? getAvailableQuantity(product) : 0;
                return (
                  <div className="quote-line-card" key={line.id}>
                    <div className="quote-line-info">
                      <strong>{line.label}</strong>
                      <small>{line.quantity} {line.unit} requested · {available} available</small>
                    </div>
                    <div className="quote-price-field">
                      <label htmlFor={`price-${line.id}`}>Unit price</label>
                      <div className="quote-price-input-wrap">
                        <span>₹</span>
                        <input
                          id={`price-${line.id}`}
                          type="number"
                          min="0"
                          step="0.01"
                          required
                          value={unitPrices[line.id] ?? ""}
                          onChange={(event) =>
                            setUnitPrices((current) => ({ ...current, [line.id]: event.target.value }))
                          }
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {stockShortage && (
              <div className="detail-note" style={{ borderColor: "rgba(239, 68, 68, 0.35)", background: "var(--danger-bg)", color: "var(--status-danger-text)" }}>
                <AlertTriangle style={{ width: 14, height: 14, verticalAlign: "text-bottom", marginRight: 6 }} aria-hidden="true" />
                <strong>Do not substitute.</strong> {stockCheck.issues.join(" ")} Request clarification from the prescriber before quoting.
              </div>
            )}
          </form>
        ) : (
          <div style={{ marginTop: "14px" }}>
            <div className="quote-lines-list">
              {order.lines.map((line) => (
                <div className="quote-line-card" key={line.id}>
                  <div className="quote-line-info">
                    <strong>{line.label}</strong>
                    <small>{line.quantity} {line.unit}</small>
                  </div>
                </div>
              ))}
            </div>

            {order.quoteId ? (
              <div className="payment-summary" style={{ marginTop: "12px" }}>
                <span>{order.quoteId} · Quoted total</span>
                <strong>{formatMoney(order.quoteTotalMinor ?? 0)}</strong>
                <small>
                  {order.patientApprovedQuoteId ? "Patient approved" : "Waiting for patient approval"} ·{" "}
                  {order.stockReservationReference ? `Reserved (${order.stockReservationReference})` : "Not yet reserved"}
                </small>
              </div>
            ) : (
              <p className="detail-note">No quote has been prepared for this order.</p>
            )}

            {order.status === "awaiting-patient-approval" && (
              <p className="detail-note">
                <Check style={{ width: 14, height: 14, verticalAlign: "text-bottom", marginRight: 6 }} aria-hidden="true" />
                Waiting for the patient&apos;s approval. Pharmacy staff cannot approve quotes on a patient&apos;s behalf.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="drawer-foot">
        <Button onClick={onClose}>Close</Button>
        {order.status === "review-needed" && (
          stockShortage ? (
            <Button variant="danger" onClick={() => onRequestClarification(order.id)}>
              Flag for clarification
            </Button>
          ) : (
            <Button variant="primary" type="submit" form="quote-review-form">
              Prepare quote <ChevronRight aria-hidden="true" />
            </Button>
          )
        )}
      </div>
    </DialogFrame>
  );
}
