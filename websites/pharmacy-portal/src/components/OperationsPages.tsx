"use client";

import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  Boxes,
  CalendarClock,
  Check,
  ClipboardCheck,
  ClipboardList,
  Download,
  PackageCheck,
  ShieldAlert,
  Thermometer,
  Truck,
} from "lucide-react";
import type {
  ActivityEvent,
  CounterReservation,
  DeliveryAssignment,
  FacilitySample,
  MedicineProduct,
  MonthlyMetric,
  PageId,
  PharmacyOrder,
} from "../domain/types";
import type { InventoryAlert } from "../domain/inventory";
import { getAvailableQuantity } from "../domain/inventory";
import { formatMoney } from "../domain/order-workflow";
import { MetricCard, OrderTable, SectionHeading } from "./ui";

export function OverviewPage({
  orders,
  recentOrders,
  products,
  pickups,
  deliveries,
  activity,
  facilitySamples,
  alerts,
  onReview,
  onNavigate,
  onCollectPickup,
}: {
  orders: PharmacyOrder[];
  recentOrders: PharmacyOrder[];
  products: MedicineProduct[];
  pickups: CounterReservation[];
  deliveries: DeliveryAssignment[];
  activity: ActivityEvent[];
  facilitySamples: FacilitySample[];
  alerts: InventoryAlert[];
  onReview: (orderId: string) => void;
  onNavigate: (page: PageId) => void;
  onCollectPickup: (pickupId: string) => void;
}) {
  const activeProducts = products.filter((product) => !product.archived);
  const lowStockCount = alerts.filter((alert) => alert.type === "low-stock").length;
  const expiryAlertCount = alerts.filter((alert) => alert.type !== "low-stock").length;
  const pendingPickups = pickups.filter((pickup) => pickup.status !== "collected").length;
  const recentOrdersToShow = recentOrders.slice(0, 4);
  const reviewCount = orders.filter((order) => order.status === "review-needed").length;
  const readyPickups = pickups.filter((pickup) => pickup.status === "ready-for-pickup");
  const courierQueue = deliveries.filter((delivery) => delivery.status === "preparing").length;

  return (
    <>
      <SectionHeading
        eyebrow="PHARMACY OPERATIONS · DEMO"
        title="Good morning, pharmacy team"
        description="A single workspace for sample catalog signals, counter pickups, and order review."
        action={<span className="readiness-pill"><span />Partner workspace preview</span>}
      />
      <section className="metric-grid" aria-label="Pharmacy operations summary">
        <MetricCard label="Catalog items" value={activeProducts.length} note="Synthetic records" icon={Boxes} tone="teal" />
        <MetricCard label="Low-stock alerts" value={lowStockCount} note="Derived from sample batches" icon={PackageCheck} tone="blue" />
        <MetricCard label="Expiry alerts" value={expiryAlertCount} note="Expired or within 30 days" icon={CalendarClock} tone="violet" />
        <MetricCard label="Pending pickups" value={pendingPickups} note="Local reservation examples" icon={ClipboardCheck} tone="amber" />
      </section>

      <div className="overview-grid">
        <section className="panel orders-panel">
          <div className="panel-heading">
            <div><span className="section-eyebrow">ORDER INBOX</span><h2>Recent requests</h2><p>Prescription lines are read-only; patient approval stays outside pharmacy authority.</p></div>
            <button type="button" className="text-button" onClick={() => onNavigate("orders")}>All orders <ArrowRight aria-hidden="true" /></button>
          </div>
          <OrderTable orders={recentOrdersToShow} onReview={onReview} />
        </section>
        <aside className="side-stack" aria-label="Quick pharmacy actions">
          <section className="panel quick-actions-panel">
            <div className="panel-heading compact-heading"><div><span className="section-eyebrow">QUICK LINKS</span><h2>Workspace actions</h2></div><Activity aria-hidden="true" className="panel-heading-icon" /></div>
            <div className="quick-action-list">
              <button type="button" onClick={() => onNavigate("orders")}><span className="quick-action-icon"><ClipboardList aria-hidden="true" /></span><span><strong>Review incoming orders</strong><small>{reviewCount} sample requests waiting</small></span><ArrowRight aria-hidden="true" /></button>
              <button type="button" onClick={() => onNavigate("inventory")}><span className="quick-action-icon"><Boxes aria-hidden="true" /></span><span><strong>Manage catalog</strong><small>Add items or record a sample receipt</small></span><ArrowRight aria-hidden="true" /></button>
              <button type="button" onClick={() => onNavigate("alerts")}><span className="quick-action-icon quick-action-alert"><AlertTriangle aria-hidden="true" /></span><span><strong>Review alerts</strong><small>{alerts.length} unresolved sample signals</small></span><ArrowRight aria-hidden="true" /></button>
              <button type="button" onClick={() => onNavigate("analytics")}><span className="quick-action-icon quick-action-report"><ClipboardList aria-hidden="true" /></span><span><strong>Open reports</strong><small>Explore synthetic operational trends</small></span><ArrowRight aria-hidden="true" /></button>
            </div>
          </section>
          <section className="panel dispatch-tile">
            <div className="dispatch-icon"><Truck aria-hidden="true" /></div><div><span className="section-eyebrow">COURIER HANDOFF</span><h2>{courierQueue} sample {courierQueue === 1 ? "assignment" : "assignments"} preparing</h2><p>Partner status feed only · no dispatch controls</p></div>
            <button type="button" className="text-button" onClick={() => onNavigate("reservations")}>View queue <ArrowRight aria-hidden="true" /></button>
          </section>
        </aside>
      </div>

      <div className="dashboard-lower-grid">
        <section className="panel pickup-panel">
          <div className="panel-heading"><div><span className="section-eyebrow">COUNTER WORKFLOW</span><h2>Today’s pickups</h2><p>Tokens and payment labels are fictional examples.</p></div><button type="button" className="text-button" onClick={() => onNavigate("reservations")}>All reservations <ArrowRight aria-hidden="true" /></button></div>
          {pickups.length ? <div className="pickup-list">{pickups.slice(0, 4).map((pickup) => (
            <article className="pickup-row" key={pickup.id}>
              <span className="pickup-token">{pickup.token}</span>
              <div><strong>{pickup.patientReference}</strong><small>{pickup.pickupAt} · {paymentLabel(pickup.paymentMethod)} · {paymentStatusLabel(pickup.paymentStatus)}</small></div>
              <span className={`simple-status simple-status-${pickup.status}`}>{pickup.status.replaceAll("-", " ")}</span>
              {pickup.status === "ready-for-pickup" && <button className="secondary-button" type="button" onClick={() => onCollectPickup(pickup.id)}>Record collection</button>}
            </article>
          ))}</div> : <div className="empty-state"><ClipboardCheck aria-hidden="true" /><strong>No sample pickups</strong></div>}
          {readyPickups.length > 0 && <p className="subtle-note pickup-note"><ShieldAlert aria-hidden="true" /> Collection changes only this demo’s local example state. Check real identity and handoff controls in a connected system.</p>}
        </section>
        <section className="panel facility-panel">
          <div className="panel-heading"><div><span className="section-eyebrow">FACILITY SAMPLES</span><h2>Storage readings</h2><p>Illustrations only; no connected telemetry.</p></div><Thermometer aria-hidden="true" className="panel-heading-icon" /></div>
          <div className="facility-sample-list">{facilitySamples.map((sample) => (
            <div className="facility-sample-row" key={sample.id}><span className={`facility-sample-icon${sample.state === "not-connected" ? " is-offline" : ""}`}><Thermometer aria-hidden="true" /></span><span><strong>{sample.name}</strong><small>{sample.reportedAt}</small></span><b>{sample.reading}</b></div>
          ))}</div>
          <p className="subtle-note">Readings do not establish safe storage, compliance, or a sensor alarm.</p>
        </section>
      </div>

      <section className="panel activity-panel">
        <div className="panel-heading"><div><span className="section-eyebrow">LOCAL ACTIVITY LOG</span><h2>Recent operations</h2><p>Example entries only; this log is not an audit trail.</p></div><Activity aria-hidden="true" className="panel-heading-icon" /></div>
        {activity.length ? <div className="activity-list">{activity.slice(0, 5).map((event) => (
          <article className="activity-row" key={event.id}><span className="activity-marker"><Check aria-hidden="true" /></span><div><strong>{event.title}</strong><p>{event.detail}</p><small>{event.occurredAt} · {event.actor}</small></div></article>
        ))}</div> : <div className="empty-state"><Activity aria-hidden="true" /><strong>No sample activity recorded</strong></div>}
      </section>
      <div className="authority-note"><ShieldAlert aria-hidden="true" /><p><strong>Professional boundary:</strong> pharmacy staff review and quote against a valid prescription. Do not prescribe, change a prescribed item, or substitute without the required prescriber and patient approvals. Emergency dispatch is not part of this workspace.</p></div>
    </>
  );
}

export function AlertsPage({
  alerts,
  products,
  onAcknowledge,
  onNavigate,
}: {
  alerts: InventoryAlert[];
  products: MedicineProduct[];
  onAcknowledge: (alertId: string) => void;
  onNavigate: (page: PageId) => void;
}) {
  const criticalCount = alerts.filter((alert) => alert.severity === "critical").length;

  return (
    <>
      <SectionHeading eyebrow="INVENTORY SIGNALS" title="Alerts" description="Review sample low-stock and expiry signals derived from the local demo catalog." action={<span className="readonly-pill">{alerts.length} OPEN</span>} />
      <div className="inventory-warning"><ShieldAlert aria-hidden="true" /><span><strong>Not clinical or operational advice.</strong> Acknowledging an alert only hides it for this browser session; it does not adjust stock, isolate a batch, or record wastage.</span></div>
      <section className="panel alert-summary-panel">
        <div className="alert-summary-icon"><AlertTriangle aria-hidden="true" /></div><div><span className="section-eyebrow">SIGNAL SUMMARY</span><h2>{alerts.length ? `${alerts.length} sample alerts need review` : "No unresolved sample alerts"}</h2><p>{criticalCount} critical example signals · {alerts.length - criticalCount} warning examples. No automated reorder or discount action is available.</p></div>
      </section>
      <section className="alert-card-list" aria-label="Inventory alerts">
        {alerts.map((alert) => {
          const product = products.find((candidate) => candidate.id === alert.productId);
          return (
            <article className={`panel alert-card alert-${alert.severity}`} key={alert.id}>
              <span className="alert-card-icon"><AlertTriangle aria-hidden="true" /></span>
              <div className="alert-card-content"><div className="alert-card-title"><span className={`simple-status simple-status-${alert.severity}`}>{alert.type.replace("-", " ")}</span><small>{alert.productId}{alert.batchNumber ? ` · ${alert.batchNumber}` : ""}</small></div><h2>{alert.summary}</h2><p>{product?.name ?? alert.productName} · {alert.detail}</p>
                {alert.type === "expired" && <p className="alert-guidance">Example only: keep expired or questionable stock out of usable stock and follow the real pharmacy’s authorized quarantine and disposal procedure.</p>}
              </div>
              <div className="alert-card-actions"><button type="button" className="secondary-button" onClick={() => onNavigate("inventory")}>Open inventory <ArrowRight aria-hidden="true" /></button><button type="button" className="text-button" onClick={() => onAcknowledge(alert.id)}>Mark reviewed</button></div>
            </article>
          );
        })}
        {!alerts.length && <div className="panel empty-state"><BadgeCheck aria-hidden="true" /><strong>All sample alerts reviewed</strong><span>Signals will reappear if the local sample catalog changes.</span></div>}
      </section>
    </>
  );
}

export function ReservationsPage({
  reservations,
  deliveries,
  orders,
  onReview,
  onCollect,
  onHandoff,
}: {
  reservations: CounterReservation[];
  deliveries: DeliveryAssignment[];
  orders: PharmacyOrder[];
  onReview: (orderId: string) => void;
  onCollect: (reservationId: string) => void;
  onHandoff: (deliveryId: string) => void;
}) {
  return (
    <>
      <SectionHeading eyebrow="PICKUP & PARTNER STATUS" title="Reservations" description="Track counter pickup examples and read-only courier updates for already-approved sample orders." />
      <div className="reservation-policy-note"><ShieldAlert aria-hidden="true" /><p>Payment labels, pickup tokens, and carrier updates are synthetic. This portal cannot collect payment, verify a patient, reserve real inventory, contact a courier, or initiate emergency dispatch.</p></div>
      <section className="panel">
        <div className="panel-heading"><div><span className="section-eyebrow">COUNTER PICKUPS</span><h2>Pickup reservations</h2><p>Only locally recorded example status; actual handoff requires a connected system.</p></div><span className="readonly-pill">{reservations.length} SAMPLE</span></div>
        <div className="table-scroll">
          <table className="order-table reservation-table">
            <thead><tr><th scope="col">Token / order</th><th scope="col">Patient reference</th><th scope="col">Pickup time</th><th scope="col">Payment label</th><th scope="col">Status</th><th scope="col"><span className="sr-only">Action</span></th></tr></thead>
            <tbody>{reservations.map((reservation) => {
              const order = orders.find((candidate) => candidate.id === reservation.orderId);
              return <tr key={reservation.id}>
                <td><strong>{reservation.token}</strong><small className="table-subtext">{reservation.orderId}{order?.quoteId ? ` · ${order.quoteId}` : ""}</small></td>
                <td><span className="patient-reference">{reservation.patientReference}</span></td>
                <td>{reservation.pickupAt}</td>
                <td><span>{paymentLabel(reservation.paymentMethod)}</span><small className="table-subtext">{paymentStatusLabel(reservation.paymentStatus)}</small></td>
                <td><span className={`simple-status simple-status-${reservation.status}`}>{reservation.status.replaceAll("-", " ")}</span></td>
                <td>{reservation.status === "ready-for-pickup" ? <button type="button" className="table-action" onClick={() => onCollect(reservation.id)}>Record collection <ArrowRight aria-hidden="true" /></button> : order && <button type="button" className="table-action" onClick={() => onReview(order.id)}>Order details <ArrowRight aria-hidden="true" /></button>}</td>
              </tr>;
            })}</tbody>
          </table>
        </div>
      </section>
      <section className="panel delivery-panel">
        <div className="panel-heading"><div><span className="section-eyebrow">PARTNER DELIVERY</span><h2>Courier status feed</h2><p>Read-only sample updates; an explicit local handoff can be recorded for a prepared parcel.</p></div><Truck aria-hidden="true" className="panel-heading-icon" /></div>
        <div className="delivery-list">{deliveries.map((delivery) => (
          <article className="delivery-row" key={delivery.id}>
            <div className="delivery-icon"><Truck aria-hidden="true" /></div>
            <div className="delivery-main"><div className="delivery-title"><strong>{delivery.id}</strong><span className={`simple-status simple-status-${delivery.status}`}>{delivery.status.replaceAll("-", " ")}</span></div><p>{delivery.partnerLabel} · {delivery.deliveryZone} · {delivery.patientReference}</p><small>Order {delivery.orderId} · Updated {delivery.updatedAt} · ETA {delivery.etaLabel}</small>
              {delivery.temperatureControlledPack && <small className="cold-pack-note"><Thermometer aria-hidden="true" /> Sample temperature-controlled pack requested; transport telemetry is not connected.</small>}
            </div>
            {delivery.status === "preparing" && <button type="button" className="secondary-button" onClick={() => onHandoff(delivery.id)}>Record demo handoff</button>}
          </article>
        ))}</div>
      </section>
    </>
  );
}

export function AnalyticsPage({
  orders,
  products,
  alerts,
  monthlyMetrics,
}: {
  orders: PharmacyOrder[];
  products: MedicineProduct[];
  alerts: InventoryAlert[];
  monthlyMetrics: MonthlyMetric[];
}) {
  const quoteOrders = orders.filter((order) => order.quoteTotalMinor !== undefined);
  const averageQuote = quoteOrders.length
    ? quoteOrders.reduce((total, order) => total + (order.quoteTotalMinor ?? 0), 0) / quoteOrders.length
    : 0;
  const fulfilledCount = orders.filter((order) => order.status === "fulfilled").length;
  const maxOrders = Math.max(...monthlyMetrics.map((metric) => metric.reviewedOrders), 1);
  const healthyCatalogCount = products.filter((product) => !product.archived && getAvailableQuantity(product) >= product.reorderPoint).length;

  function downloadSampleReport() {
    const rows = [
      ["Month", "Sample orders reviewed", "Sample orders fulfilled"],
      ...monthlyMetrics.map((metric) => [metric.month, String(metric.reviewedOrders), String(metric.fulfilledOrders)]),
    ];
    const csv = rows.map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "medipath-pharmacy-sample-report.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  return (
    <>
      <SectionHeading eyebrow="SYNTHETIC REPORTING" title="Analytics" description="Illustrative trend charts and sample workflow measures. No live performance, certification, or compliance score is produced." action={<button type="button" className="secondary-button" onClick={downloadSampleReport}><Download aria-hidden="true" /> Download sample CSV</button>} />
      <div className="inventory-warning"><ShieldAlert aria-hidden="true" /><span><strong>Example data only.</strong> Charts are fixed synthetic fixtures; the CSV contains only sample monthly aggregates. Do not use for staffing, financial, clinical, compliance, or quality decisions.</span></div>
      <section className="metric-grid analytics-metric-grid">
        <MetricCard label="Sample orders" value={orders.length} note="Current local fixture" icon={ClipboardList} tone="teal" />
        <MetricCard label="Sample fulfilments" value={fulfilledCount} note="No real handoffs recorded" icon={PackageCheck} tone="blue" />
        <MetricCard label="Average sample quote" value={formatMoney(averageQuote)} note="Across preloaded example quotes" icon={Activity} tone="violet" />
        <MetricCard label="Catalog above threshold" value={`${healthyCatalogCount} / ${products.filter((product) => !product.archived).length}`} note="Derived from synthetic stock" icon={Boxes} tone="amber" />
      </section>
      <div className="analytics-grid">
        <section className="panel trend-panel">
          <div className="panel-heading"><div><span className="section-eyebrow">SIX-MONTH TREND · SYNTHETIC</span><h2>Reviewed vs fulfilled orders</h2><p>Illustrative monthly counts; not connected to production operations.</p></div><span className="readonly-pill">FIXED SAMPLE</span></div>
          <div className="chart-legend"><span><i className="legend-reviewed" /> Reviewed</span><span><i className="legend-fulfilled" /> Fulfilled</span></div>
          <div className="trend-chart" role="img" aria-label="Bar chart showing six months of synthetic reviewed and fulfilled order totals">{monthlyMetrics.map((metric) => (
            <div className="trend-month" key={metric.month}>
              <div className="trend-bars"><span className="trend-bar trend-reviewed" style={{ height: `${Math.max(8, metric.reviewedOrders / maxOrders * 100)}%` }} title={`${metric.reviewedOrders} reviewed`} /><span className="trend-bar trend-fulfilled" style={{ height: `${Math.max(8, metric.fulfilledOrders / maxOrders * 100)}%` }} title={`${metric.fulfilledOrders} fulfilled`} /></div>
              <strong>{metric.month}</strong><small>{metric.reviewedOrders}/{metric.fulfilledOrders}</small>
            </div>
          ))}</div>
          <div className="not-measured-note"><Activity aria-hidden="true" /><span><strong>Not instrumented:</strong> patient spend, return/replacement rate, alert response time, and verified quality or trust scores.</span></div>
        </section>
        <section className="panel report-health-panel">
          <div className="panel-heading"><div><span className="section-eyebrow">INVENTORY → ALERTS</span><h2>Sample signal pipeline</h2><p>Derived from the local fixture only.</p></div><AlertTriangle aria-hidden="true" className="panel-heading-icon" /></div>
          <div className="pipeline-steps"><div><span>01</span><strong>Sample batches</strong><small>{products.filter((product) => !product.archived).reduce((total, product) => total + product.batches.length, 0)} catalog batch rows</small></div><ArrowRight aria-hidden="true" /><div><span>02</span><strong>Rule checks</strong><small>Reorder point + 30-day expiry window</small></div><ArrowRight aria-hidden="true" /><div><span>03</span><strong>Open signals</strong><small>{alerts.length} currently unresolved</small></div></div>
          <p className="subtle-note">No sensor inputs, automated ordering, wastage write-offs, or campaign discounts are connected.</p>
        </section>
      </div>
      <section className="panel lifecycle-panel">
        <div className="panel-heading"><div><span className="section-eyebrow">RESERVATION LIFECYCLE</span><h2>Approval gates</h2><p>The pharmacy may not bypass patient approval or a confirmed stock reservation.</p></div><ShieldAlert aria-hidden="true" className="panel-heading-icon" /></div>
        <div className="lifecycle-steps"><article><span>1</span><strong>Pharmacy review</strong><small>Check the signed prescription as written.</small></article><ArrowRight aria-hidden="true" /><article><span>2</span><strong>Quote prepared</strong><small>Any changed quote requires patient approval.</small></article><ArrowRight aria-hidden="true" /><article><span>3</span><strong>Patient approves</strong><small>Approval is recorded outside this portal.</small></article><ArrowRight aria-hidden="true" /><article><span>4</span><strong>Stock reserved</strong><small>Connected ledger must commit atomically.</small></article><ArrowRight aria-hidden="true" /><article><span>5</span><strong>Handoff</strong><small>Only record after the real handoff in production.</small></article></div>
      </section>
    </>
  );
}

function paymentLabel(method: CounterReservation["paymentMethod"]): string {
  if (method === "cash-at-counter") return "Cash at counter";
  if (method === "upi-prepaid") return "UPI prepaid";
  return "Online prepaid";
}

function paymentStatusLabel(status: CounterReservation["paymentStatus"]): string {
  return status === "due-at-counter" ? "Due at counter · sample" : "Paid · sample";
}
