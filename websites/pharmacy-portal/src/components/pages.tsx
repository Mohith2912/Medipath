import {
  ArrowRight,
  BadgeCheck,
  Boxes,
  ClipboardCheck,
  ClipboardList,
  PackageCheck,
  PackageSearch,
  ShieldAlert,
} from "lucide-react";
import type { CatalogSnapshot, PharmacyOrder, PageId } from "../domain/types";
import { formatMoney } from "../domain/order-workflow";
import { MetricCard, OrderTable, SectionHeading, StatusBadge } from "./ui";

export function OverviewPage({
  orders,
  recentOrders,
  onReview,
  onNavigate,
}: {
  orders: PharmacyOrder[];
  recentOrders: PharmacyOrder[];
  onReview: (orderId: string) => void;
  onNavigate: (page: PageId) => void;
}) {
  const reviewCount = orders.filter((order) => order.status === "review-needed").length;
  const patientApprovalCount = orders.filter((order) => order.status === "awaiting-patient-approval").length;
  const reservedCount = orders.filter((order) => order.status === "reserved" || order.status === "ready-for-pickup").length;
  const fulfilledCount = orders.filter((order) => order.status === "fulfilled").length;
  const visibleRecentOrders = recentOrders.slice(0, 4);

  return (
    <>
      <SectionHeading
        eyebrow="PHARMACY OPERATIONS · DEMO"
        title="Good morning, pharmacy team"
        description="Review incoming requests and keep each quote and handoff in its proper state."
        action={<span className="readiness-pill"><span />Partner workspace preview</span>}
      />

      <section className="metric-grid" aria-label="Order workflow summary">
        <MetricCard label="Needs pharmacy review" value={reviewCount} note="Synthetic orders awaiting review" icon={ClipboardList} tone="teal" />
        <MetricCard label="Awaiting patient approval" value={patientApprovalCount} note="No pharmacy-side approval action" icon={ClipboardCheck} tone="blue" />
        <MetricCard label="Reserved / preparing" value={reservedCount} note="Example fulfilment states" icon={PackageCheck} tone="violet" />
        <MetricCard label="Fulfilled in demo" value={fulfilledCount} note="Illustrative records only" icon={BadgeCheck} tone="amber" />
      </section>

      <div className="overview-grid">
        <section className="panel orders-panel">
          <div className="panel-heading">
            <div><span className="section-eyebrow">ORDER INBOX</span><h2>Recent requests</h2><p>Prescription items stay read-only during pharmacy review.</p></div>
            <button type="button" className="text-button" onClick={() => onNavigate("orders")}>All orders <ArrowRight aria-hidden="true" /></button>
          </div>
          <OrderTable orders={visibleRecentOrders} onReview={onReview} />
        </section>

        <aside className="side-stack" aria-label="Workflow guidance">
          <section className="panel workflow-panel">
            <div className="panel-heading compact-heading"><div><span className="section-eyebrow">SAFE HANDOFF</span><h2>Quote before fulfilment</h2></div><ShieldAlert aria-hidden="true" className="panel-heading-icon" /></div>
            <ol className="workflow-steps">
              <li className="is-complete"><span>1</span><div><strong>Pharmacy review</strong><small>Check the signed prescription and availability.</small></div></li>
              <li className="is-active"><span>2</span><div><strong>Patient approves quote</strong><small>Wait for the patient to accept any price changes.</small></div></li>
              <li><span>3</span><div><strong>Reserve, then fulfil</strong><small>Confirm stock reservation before preparing handoff.</small></div></li>
            </ol>
            <p className="workflow-footnote">The pharmacy workspace cannot approve a quote on the patient’s behalf.</p>
          </section>

          <section className="panel inventory-preview">
            <div className="panel-heading compact-heading"><div><span className="section-eyebrow">CATALOG SNAPSHOT</span><h2>Stock signals</h2></div><Boxes aria-hidden="true" className="panel-heading-icon" /></div>
            <div className="stock-signal-row"><span className="stock-signal-icon stock-signal-warning"><PackageSearch aria-hidden="true" /></span><span><strong>2 items need review</strong><small>Low or unavailable in synthetic snapshot</small></span><button type="button" className="icon-link" onClick={() => onNavigate("inventory")} aria-label="Open inventory snapshot"><ArrowRight aria-hidden="true" /></button></div>
            <p className="subtle-note">This snapshot is illustrative, not live stock. Reservation must be atomic in a connected pharmacy system.</p>
          </section>
        </aside>
      </div>

      <div className="authority-note"><ShieldAlert aria-hidden="true" /><p><strong>Professional boundary:</strong> pharmacy staff review and quote against a valid prescription. Do not prescribe, change a prescribed item, or substitute without the required prescriber and patient approvals.</p></div>
    </>
  );
}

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

export function InventoryPage({ catalog }: { catalog: CatalogSnapshot[] }) {
  return (
    <>
      <SectionHeading eyebrow="PHARMACY OPERATIONS" title="Inventory snapshot" description="A read-only example of stock signals. The live inventory ledger and reservations are not connected." />
      <div className="inventory-warning"><ShieldAlert aria-hidden="true" /><span><strong>Not a source of truth.</strong> Never use this synthetic snapshot to promise availability, reserve stock, or fulfil an order.</span></div>
      <section className="panel">
        <div className="panel-heading"><div><span className="section-eyebrow">SYNTHETIC CATALOG</span><h2>Sample stock records</h2><p>Counts and timestamps are fictional; no stock adjustment controls are available.</p></div><span className="readonly-pill">READ ONLY</span></div>
        <div className="table-scroll">
          <table className="order-table inventory-table">
            <thead><tr><th scope="col">Catalog item</th><th scope="col">Category</th><th scope="col">On-hand snapshot</th><th scope="col">Reorder point</th><th scope="col">Signal</th><th scope="col">Last counted</th></tr></thead>
            <tbody>{catalog.map((item) => {
              const signal = item.onHand === 0 ? "Out of stock" : item.onHand <= item.reorderAt ? "Review level" : "Within sample range";
              return <tr key={item.id}>
                <td><strong>{item.label}</strong><small className="table-subtext">{item.id}</small></td>
                <td>{item.category}</td>
                <td className="tabular">{item.onHand}</td>
                <td className="tabular">{item.reorderAt}</td>
                <td><span className={`stock-state ${item.onHand === 0 ? "stock-empty" : item.onHand <= item.reorderAt ? "stock-low" : "stock-ok"}`}>{signal}</span></td>
                <td>{item.lastCounted}</td>
              </tr>;
            })}</tbody>
          </table>
        </div>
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
