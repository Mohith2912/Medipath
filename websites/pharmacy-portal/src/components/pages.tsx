import {
  ArrowRight,
  BadgeCheck,
  Boxes,
  ClipboardCheck,
  PackageCheck,
} from "lucide-react";
import type { PharmacyOrder } from "../domain/types";
import { formatMoney } from "../domain/order-workflow";
import { MetricCard, OrderTable, SectionHeading, StatusBadge } from "./ui";

export function OrdersPage({
  orders,
  onReview,
}: {
  orders: PharmacyOrder[];
  onReview: (orderId: string) => void;
}) {
  return (
    <>
      <SectionHeading eyebrow="PHARMACY OPERATIONS" title="Incoming orders" description="Review patient-selected requests against a signed prescription. No prescribing or substitution happens here." />
      <section className="panel">
        <div className="panel-heading"><div><span className="section-eyebrow">ORDER QUEUE</span><h2>{orders.length} matching {orders.length === 1 ? "order" : "orders"}</h2><p>Patient references are synthetic and contain no real health information.</p></div></div>
        <OrderTable orders={orders} onReview={onReview} />
      </section>
    </>
  );
}

export function QuotesPage({
  orders,
  onReview,
}: {
  orders: PharmacyOrder[];
  onReview: (orderId: string) => void;
}) {
  const quoteOrders = orders.filter((order) => order.quoteId);

  return (
    <>
      <SectionHeading eyebrow="PATIENT-APPROVED PRICING" title="Quotes" description="Track proposed totals and the approval state. A quote is not an accepted order until the patient approves it." />
      <section className="panel">
        <div className="panel-heading"><div><span className="section-eyebrow">QUOTE REGISTER</span><h2>Quote history</h2><p>Approval is shown as a separate step from stock reservation and fulfilment.</p></div></div>
        {quoteOrders.length ? (
          <div className="table-scroll">
            <table className="order-table">
              <thead><tr><th scope="col">Quote</th><th scope="col">Order</th><th scope="col">Patient reference</th><th scope="col">Total</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>{quoteOrders.map((order) => (
                <tr key={order.id}>
                  <td><strong>{order.quoteId}</strong><small className="table-subtext">{order.updatedAt}</small></td>
                  <td>{order.id}</td>
                  <td><span className="patient-reference">{order.patientReference}</span></td>
                  <td className="money-cell">{formatMoney(order.quoteTotalMinor ?? 0)}</td>
                  <td><StatusBadge status={order.status} /></td>
                  <td><button className="table-action" type="button" onClick={() => onReview(order.id)}>Details <ArrowRight aria-hidden="true" /></button></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <div className="empty-state"><ClipboardCheck aria-hidden="true" /><strong>No quotes yet</strong><span>Quotes created after pharmacy review will be listed here.</span></div>}
      </section>
    </>
  );
}

export function FulfilmentPage({
  orders,
  onReview,
  onAdvance,
}: {
  orders: PharmacyOrder[];
  onReview: (orderId: string) => void;
  onAdvance: (orderId: string, nextStatus: "ready-for-pickup" | "fulfilled") => void;
}) {
  const activeOrders = orders.filter((order) => order.status === "reserved" || order.status === "ready-for-pickup");

  return (
    <>
      <SectionHeading eyebrow="APPROVED ORDER HANDOFF" title="Fulfilment" description="Prepare only orders with a patient-approved quote and a confirmed stock reservation." />
      <div className="fulfilment-gates">
        <article><span className="gate-icon"><BadgeCheck aria-hidden="true" /></span><div><strong>Patient-approved quote</strong><small>Required before confirming the order total.</small></div></article>
        <article><span className="gate-icon gate-icon-blue"><Boxes aria-hidden="true" /></span><div><strong>Stock reserved</strong><small>Must be committed by the pharmacy inventory system.</small></div></article>
        <article><span className="gate-icon gate-icon-violet"><PackageCheck aria-hidden="true" /></span><div><strong>Handoff recorded</strong><small>Record collection only after the actual handoff.</small></div></article>
      </div>
      <section className="panel">
        <div className="panel-heading"><div><span className="section-eyebrow">HANDOFF QUEUE</span><h2>Reserved and ready</h2><p>Sample statuses only; this demo cannot create a real reservation or handoff.</p></div></div>
        {activeOrders.length ? (
          <div className="fulfilment-list">{activeOrders.map((order) => (
            <article className="fulfilment-row" key={order.id}>
              <div className="fulfilment-order-icon"><PackageCheck aria-hidden="true" /></div>
              <div className="fulfilment-order-copy"><button type="button" className="table-link" onClick={() => onReview(order.id)}>{order.id} <ArrowRight aria-hidden="true" /></button><span>{order.patientReference} · {order.lines.length} {order.lines.length === 1 ? "line" : "lines"} · {formatMoney(order.quoteTotalMinor ?? 0)}</span></div>
              <StatusBadge status={order.status} />
              <button
                type="button"
                className={`secondary-button${order.status === "ready-for-pickup" ? " is-primary" : ""}`}
                onClick={() => onAdvance(order.id, order.status === "reserved" ? "ready-for-pickup" : "fulfilled")}
              >
                {order.status === "reserved" ? "Mark ready" : "Record handoff"}
              </button>
            </article>
          ))}</div>
        ) : <div className="empty-state"><PackageCheck aria-hidden="true" /><strong>No orders in fulfilment</strong><span>Patient approval and a successful reservation must precede this step.</span></div>}
      </section>
    </>
  );
}
