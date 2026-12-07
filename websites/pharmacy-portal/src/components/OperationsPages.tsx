"use client";

import {
  Activity,
  AlertTriangle,
  Boxes,
  CalendarClock,
  ClipboardCheck,
  ClipboardList,
  Download,
  PackageCheck,
  Plus,
  Thermometer,
  Truck,
} from "lucide-react";
import type {
  ActivityEvent,
  CounterReservation,
  DeliveryAssignment,
  FacilitySample,
  MedicineProduct,
  PageId,
  PharmacyOrder,
} from "../domain/types";
import type { InventoryAlert } from "../domain/inventory";
import { getAvailableQuantity } from "../domain/inventory";
import { formatMoney } from "../domain/order-workflow";
import { Button, MetricCard, OrderTable, PageHeading, Panel, StatusBadge } from "./ui";

const todayLabel = new Intl.DateTimeFormat("en", {
  weekday: "long",
  month: "long",
  day: "numeric",
}).format(new Date());

export function OverviewPage({
  orders,
  recentOrders,
  products,
  pickups,
  deliveries,
  activity,
  facilityReadings,
  alerts,
  onReview,
  onNavigate,
  onCollectPickup,
  onNewOrder,
}: {
  orders: PharmacyOrder[];
  recentOrders: PharmacyOrder[];
  products: MedicineProduct[];
  pickups: CounterReservation[];
  deliveries: DeliveryAssignment[];
  activity: ActivityEvent[];
  facilityReadings: FacilitySample[];
  alerts: InventoryAlert[];
  onReview: (orderId: string) => void;
  onNavigate: (page: PageId) => void;
  onCollectPickup: (pickupId: string) => void;
  onNewOrder: () => void;
}) {
  const activeProducts = products.filter((product) => !product.archived);
  const lowStockCount = alerts.filter((alert) => alert.type === "low-stock").length;
  const expiryAlertCount = alerts.filter((alert) => alert.type !== "low-stock").length;
  const pendingPickups = pickups.filter((pickup) => pickup.status !== "collected").length;
  const reviewCount = orders.filter((order) => order.status === "review-needed").length;
  const courierQueue = deliveries.filter((delivery) => delivery.status === "preparing").length;
  const recentOrdersToShow = recentOrders.slice(0, 5);

  const dashboardMetrics = [
    {
      label: "Catalog items",
      value: activeProducts.length,
      note: "Active dispensary products",
      icon: <Boxes />,
      attention: false,
    },
    {
      label: "Low-stock alerts",
      value: lowStockCount,
      note: "Below reorder point",
      icon: <PackageCheck />,
      attention: lowStockCount > 0,
    },
    {
      label: "Expiry alerts",
      value: expiryAlertCount,
      note: "Expired or within 30 days",
      icon: <CalendarClock />,
      attention: expiryAlertCount > 0,
    },
    {
      label: "Pending pickups",
      value: pendingPickups,
      note: "Counter reservations",
      icon: <ClipboardCheck />,
      attention: pendingPickups > 0,
    },
  ];

  return (
    <>
      <PageHeading
        eyebrow={todayLabel}
        title="Today at the pharmacy"
        subtitle="A clear view of prescription requests, inventory batches, quotes, and pickups that need attention."
        actions={
          <>
            <Button onClick={() => onNavigate("inventory")}>
              <Boxes /> Manage inventory
            </Button>
            <Button variant="primary" onClick={onNewOrder}>
              <Plus /> New order
            </Button>
          </>
        }
      />

      <div className="metric-grid">
        {dashboardMetrics.map((metric) => (
          <MetricCard key={metric.label} {...metric} />
        ))}
      </div>

      <div className="overview-grid">
        <div className="left-stack">
          <Panel
            title="Incoming prescription orders"
            action={
              <button className="text-link" type="button" onClick={() => onNavigate("orders")}>
                All orders <span aria-hidden="true">→</span>
              </button>
            }
          >
            <div className="panel-kicker panel-header-inline">{reviewCount} awaiting review</div>
            <OrderTable orders={recentOrdersToShow} onReview={onReview} />
          </Panel>

          <Panel
            title="Today's counter pickups"
            action={
              <button className="text-link" type="button" onClick={() => onNavigate("reservations")}>
                All reservations
              </button>
            }
          >
            {pickups.length ? (
              <div className="availability-list">
                {pickups.slice(0, 4).map((pickup) => (
                  <div className="availability-list-row" key={pickup.id}>
                    <span>
                      <strong>{pickup.token} · {pickup.patientReference}</strong>
                      <small>{pickup.pickupAt} · {paymentLabel(pickup.paymentMethod)} · {paymentStatusLabel(pickup.paymentStatus)}</small>
                    </span>
                    <StatusBadge
                      label={pickup.status.replaceAll("-", " ")}
                      kind={pickup.status === "collected" ? "completed" : pickup.status === "ready-for-pickup" ? "ready" : "pending"}
                    />
                    {pickup.status === "ready-for-pickup" ? (
                      <button className="table-action" type="button" onClick={() => onCollectPickup(pickup.id)}>
                        Record collection
                      </button>
                    ) : (
                      <button className="table-action" type="button" onClick={() => onNavigate("reservations")}>
                        View
                      </button>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <strong>No counter pickups scheduled</strong>
                <span>Reserved counter handoffs will appear here once scheduled.</span>
              </div>
            )}
          </Panel>

          <Panel title="Recent operations">
            {activity.length ? (
              <div className="session-list">
                {activity.slice(0, 5).map((event) => (
                  <div className="session-row" key={event.id}>
                    <span className="session-time">{event.occurredAt}</span>
                    <span className="session-marker" aria-hidden="true" />
                    <span className="session-copy">
                      <strong>{event.title}</strong>
                      <small>{event.detail} · {event.actor}</small>
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <strong>No activity recorded yet</strong>
                <span>Catalog updates, stock receipts, and order actions appear here.</span>
              </div>
            )}
          </Panel>
        </div>

        <div className="right-stack">
          <Panel
            title="Workspace actions"
            action={<Activity style={{ width: 15, height: 15, color: "var(--brand-teal)" }} aria-hidden="true" />}
          >
            <div className="availability-list">
              <div className="availability-list-row">
                <span>
                  <strong>Review incoming orders</strong>
                  <small>{reviewCount} awaiting review</small>
                </span>
                <StatusBadge label={String(reviewCount)} kind={reviewCount > 0 ? "pending" : "current"} />
                <button className="table-action" type="button" onClick={() => onNavigate("orders")}>Open</button>
              </div>
              <div className="availability-list-row">
                <span>
                  <strong>Manage catalog &amp; stock</strong>
                  <small>{activeProducts.length} active items</small>
                </span>
                <StatusBadge label="Catalog" kind="current" />
                <button className="table-action" type="button" onClick={() => onNavigate("inventory")}>Open</button>
              </div>
              <div className="availability-list-row">
                <span>
                  <strong>Review alerts</strong>
                  <small>{alerts.length} open inventory signals</small>
                </span>
                <StatusBadge label={String(alerts.length)} kind={alerts.length > 0 ? "stale" : "current"} />
                <button className="table-action" type="button" onClick={() => onNavigate("alerts")}>Open</button>
              </div>
            </div>
          </Panel>

          <Panel
            title="Courier handoff queue"
            onClick={() => onNavigate("reservations")}
            action={<span className="text-link">Open queue →</span>}
          >
            <div className="queue-summary" style={{ padding: "16px 20px 20px" }}>
              <div className="queue-stat">
                <strong>{String(courierQueue).padStart(2, "0")}</strong>
                <span>Preparing</span>
              </div>
              <div className="queue-stat">
                <strong>{String(deliveries.length).padStart(2, "0")}</strong>
                <span>Total dispatches</span>
              </div>
            </div>
          </Panel>

          <Panel
            title="Storage telemetry"
            action={<Thermometer style={{ width: 15, height: 15, color: "var(--text-muted)" }} aria-hidden="true" />}
          >
            {facilityReadings.length ? (
              <div className="availability-list">
                {facilityReadings.map((sample) => (
                  <div className="availability-list-row" key={sample.id}>
                    <span>
                      <strong>{sample.name}</strong>
                      <small>{sample.reportedAt}</small>
                    </span>
                    <StatusBadge label={sample.reading} kind={sample.state === "connected" ? "current" : "unknown"} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state" style={{ padding: "24px 16px" }}>
                <strong>No sensors connected</strong>
                <span>Connect storage telemetry devices to view live temperature readings.</span>
              </div>
            )}
          </Panel>
        </div>
      </div>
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
  const warningCount = alerts.length - criticalCount;

  return (
    <>
      <PageHeading
        eyebrow="WORKSPACE · ALERTS"
        title="Inventory alerts"
        subtitle="Review low-stock and expiry signals derived from active dispensary batches."
        actions={
          <Button onClick={() => onNavigate("inventory")}>
            <Boxes /> Open inventory
          </Button>
        }
      />

      <div className="metric-grid metric-grid-two">
        <MetricCard
          label="Critical signals"
          value={criticalCount}
          note="Out of stock or expired"
          icon={<AlertTriangle />}
          attention={criticalCount > 0}
        />
        <MetricCard
          label="Warnings"
          value={warningCount}
          note="Low stock or expiring within 30 days"
          icon={<CalendarClock />}
          attention={warningCount > 0}
        />
      </div>

      <Panel title="Open inventory signals" action={<span className="panel-kicker">{alerts.length} open</span>}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Signal</th>
                <th scope="col">Product</th>
                <th scope="col">Detail</th>
                <th scope="col">Severity</th>
                <th scope="col"><span className="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {alerts.map((alert) => {
                const product = products.find((candidate) => candidate.id === alert.productId);
                return (
                  <tr key={alert.id}>
                    <td>
                      <span className="cell-primary">{alert.summary}</span>
                      <span className="cell-secondary">{alert.type.replace("-", " ")}</span>
                    </td>
                    <td>
                      <span className="cell-primary">{product?.name ?? alert.productName}</span>
                      <span className="cell-secondary">{alert.productId}{alert.batchNumber ? ` · ${alert.batchNumber}` : ""}</span>
                    </td>
                    <td>{alert.detail}</td>
                    <td>
                      <StatusBadge
                        label={alert.severity === "critical" ? "Critical" : "Warning"}
                        kind={alert.severity === "critical" ? "unavailable" : "stale"}
                      />
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                        <button type="button" className="table-action" onClick={() => onNavigate("inventory")}>
                          Inspect
                        </button>
                        <button type="button" className="table-action" onClick={() => onAcknowledge(alert.id)}>
                          Mark reviewed
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!alerts.length && (
            <div className="empty-state">
              <strong>No unresolved alerts</strong>
              <span>Low-stock and expiry signals will appear automatically as inventory batches change.</span>
            </div>
          )}
        </div>
      </Panel>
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
      <PageHeading
        eyebrow="WORKSPACE · RESERVATIONS & PICKUPS"
        title="Reservations & pickups"
        subtitle="Track counter pickup tokens and courier handoff status for approved orders."
      />

      <Panel title="Counter pickup reservations" action={<span className="panel-kicker">{reservations.length} records</span>}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Token / order</th>
                <th scope="col">Patient reference</th>
                <th scope="col">Pickup time</th>
                <th scope="col">Payment</th>
                <th scope="col">Status</th>
                <th scope="col"><span className="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {reservations.map((reservation) => {
                const order = orders.find((candidate) => candidate.id === reservation.orderId);
                return (
                  <tr key={reservation.id}>
                    <td>
                      <span className="cell-primary">{reservation.token}</span>
                      <span className="cell-secondary">{reservation.orderId}{order?.quoteId ? ` · ${order.quoteId}` : ""}</span>
                    </td>
                    <td><span className="cell-primary">{reservation.patientReference}</span></td>
                    <td>{reservation.pickupAt}</td>
                    <td>
                      <span className="cell-primary">{paymentLabel(reservation.paymentMethod)}</span>
                      <span className="cell-secondary">{paymentStatusLabel(reservation.paymentStatus)}</span>
                    </td>
                    <td>
                      <StatusBadge
                        label={reservation.status.replaceAll("-", " ")}
                        kind={reservation.status === "collected" ? "completed" : reservation.status === "ready-for-pickup" ? "ready" : "pending"}
                      />
                    </td>
                    <td>
                      {reservation.status === "ready-for-pickup" ? (
                        <button type="button" className="table-action" onClick={() => onCollect(reservation.id)}>
                          Record collection
                        </button>
                      ) : order ? (
                        <button type="button" className="table-action" onClick={() => onReview(order.id)}>
                          Order details
                        </button>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {reservations.length === 0 && (
            <div className="empty-state">
              <strong>No counter reservations yet</strong>
              <span>Approved pickup reservations will appear here.</span>
            </div>
          )}
        </div>
      </Panel>

      <div className="section-grid-spaced">
        <Panel
          title="Courier dispatch feed"
          action={<Truck style={{ width: 16, height: 16, color: "var(--text-muted)" }} aria-hidden="true" />}
        >
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Assignment</th>
                  <th scope="col">Partner &amp; zone</th>
                  <th scope="col">Order</th>
                  <th scope="col">ETA</th>
                  <th scope="col">Status</th>
                  <th scope="col"><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {deliveries.map((delivery) => (
                  <tr key={delivery.id}>
                    <td>
                      <span className="cell-primary">{delivery.id}</span>
                      <span className="cell-secondary">{delivery.patientReference}</span>
                    </td>
                    <td>
                      <span className="cell-primary">{delivery.partnerLabel}</span>
                      <span className="cell-secondary">{delivery.deliveryZone}</span>
                    </td>
                    <td>{delivery.orderId}</td>
                    <td>{delivery.etaLabel}</td>
                    <td>
                      <StatusBadge
                        label={delivery.status.replaceAll("-", " ")}
                        kind={delivery.status === "delivered" ? "completed" : delivery.status === "preparing" ? "pending" : "confirmed"}
                      />
                    </td>
                    <td>
                      {delivery.status === "preparing" ? (
                        <button type="button" className="table-action" onClick={() => onHandoff(delivery.id)}>
                          Record handoff
                        </button>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {deliveries.length === 0 && (
              <div className="empty-state">
                <strong>No courier dispatches</strong>
                <span>Partner delivery assignments will appear here once dispatched.</span>
              </div>
            )}
          </div>
        </Panel>
      </div>
    </>
  );
}

export function AnalyticsPage({
  orders,
  products,
  alerts,
}: {
  orders: PharmacyOrder[];
  products: MedicineProduct[];
  alerts: InventoryAlert[];
}) {
  const quoteOrders = orders.filter((order) => order.quoteTotalMinor !== undefined);
  const averageQuote = quoteOrders.length
    ? quoteOrders.reduce((total, order) => total + (order.quoteTotalMinor ?? 0), 0) / quoteOrders.length
    : 0;
  const fulfilledCount = orders.filter((order) => order.status === "fulfilled").length;
  const activeCatalog = products.filter((product) => !product.archived);
  const healthyCatalogCount = activeCatalog.filter((product) => getAvailableQuantity(product) >= product.reorderPoint).length;
  const totalBatches = activeCatalog.reduce((total, product) => total + product.batches.length, 0);

  const monthBuckets = buildMonthlyBuckets(orders);
  const maxBucketOrders = Math.max(...monthBuckets.map((metric) => metric.reviewedOrders), 1);

  function downloadReport() {
    const rows = [
      ["Month", "Orders reviewed", "Orders fulfilled"],
      ...monthBuckets.map((metric) => [metric.month, String(metric.reviewedOrders), String(metric.fulfilledOrders)]),
    ];
    const csv = rows.map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "medipath-pharmacy-report.csv";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  return (
    <>
      <PageHeading
        eyebrow="MANAGE · ANALYTICS"
        title="Pharmacy analytics"
        subtitle="Operational metrics derived directly from active dispensary orders and inventory batches."
        actions={
          <Button onClick={downloadReport} disabled={orders.length === 0}>
            <Download /> Export CSV
          </Button>
        }
      />

      <div className="metric-grid">
        <MetricCard label="Total orders" value={orders.length} note="Recorded in session" icon={<ClipboardList />} />
        <MetricCard label="Fulfilled orders" value={fulfilledCount} note="Completed handoffs" icon={<PackageCheck />} />
        <MetricCard label="Average quote" value={formatMoney(averageQuote)} note="Across quoted orders" icon={<Activity />} />
        <MetricCard
          label="Healthy stock"
          value={`${healthyCatalogCount} / ${activeCatalog.length}`}
          note="Items above reorder point"
          icon={<Boxes />}
        />
      </div>

      <div className="section-grid">
        <Panel title="Six-month order throughput" action={<span className="panel-kicker">Live aggregate</span>}>
          {orders.length ? (
            <>
              <div className="chart-legend">
                <span><i className="legend-reviewed" /> Reviewed</span>
                <span><i className="legend-fulfilled" /> Fulfilled</span>
              </div>
              <div className="trend-chart" role="img" aria-label="Bar chart showing monthly reviewed and fulfilled order totals">
                {monthBuckets.map((metric) => (
                  <div className="trend-month" key={metric.month}>
                    <div className="trend-bars">
                      <span
                        className="trend-bar trend-reviewed"
                        style={{ height: `${metric.reviewedOrders ? Math.max(10, (metric.reviewedOrders / maxBucketOrders) * 100) : 4}%` }}
                        title={`${metric.reviewedOrders} reviewed`}
                      />
                      <span
                        className="trend-bar trend-fulfilled"
                        style={{ height: `${metric.fulfilledOrders ? Math.max(10, (metric.fulfilledOrders / maxBucketOrders) * 100) : 4}%` }}
                        title={`${metric.fulfilledOrders} fulfilled`}
                      />
                    </div>
                    <strong>{metric.month}</strong>
                    <small>{metric.reviewedOrders}/{metric.fulfilledOrders}</small>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="empty-state">
              <strong>No order metrics yet</strong>
              <span>Throughput charts will populate automatically as prescription orders are reviewed and fulfilled.</span>
            </div>
          )}
        </Panel>

        <aside className="panel side-note">
          <h3>Inventory signal pipeline</h3>
          <p><strong>{totalBatches}</strong> active batch records tracked across <strong>{activeCatalog.length}</strong> catalog items.</p>
          <p>Rule checks monitor reorder thresholds and 30-day expiry windows automatically.</p>
          <p className="updated-line">{alerts.length} unresolved inventory signals open.</p>
        </aside>
      </div>

      <div className="section-grid-spaced">
        <Panel title="Reservation lifecycle &amp; approval gates" action={<span className="panel-kicker">Governance</span>}>
          <div className="pipeline-steps">
            <article className="pipeline-step-card">
              <span>1</span>
              <strong>Pharmacy review</strong>
              <small>Verify signed prescription lines against active catalog.</small>
            </article>
            <article className="pipeline-step-card">
              <span>2</span>
              <strong>Quote prepared</strong>
              <small>Prepare transparent line-item pricing for patient approval.</small>
            </article>
            <article className="pipeline-step-card">
              <span>3</span>
              <strong>Patient approves</strong>
              <small>Patient consent is captured independently before fulfilment.</small>
            </article>
            <article className="pipeline-step-card">
              <span>4</span>
              <strong>Stock reserved</strong>
              <small>Commit batch quantities before counter or courier staging.</small>
            </article>
            <article className="pipeline-step-card">
              <span>5</span>
              <strong>Handoff recorded</strong>
              <small>Mark fulfilled only after verified collection or dispatch.</small>
            </article>
          </div>
        </Panel>
      </div>
    </>
  );
}

function buildMonthlyBuckets(orders: PharmacyOrder[]) {
  const now = new Date();
  const buckets = Array.from({ length: 6 }, (_, offset) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - offset), 1);
    return {
      key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`,
      month: new Intl.DateTimeFormat("en", { month: "short" }).format(date),
      reviewedOrders: 0,
      fulfilledOrders: 0,
    };
  });

  for (const order of orders) {
    const key = order.createdAt ? order.createdAt.slice(0, 7) : buckets[buckets.length - 1].key;
    const bucket = buckets.find((item) => item.key === key) ?? buckets[buckets.length - 1];
    if (order.status !== "review-needed") bucket.reviewedOrders += 1;
    if (order.status === "fulfilled") bucket.fulfilledOrders += 1;
  }

  return buckets;
}

function paymentLabel(method: CounterReservation["paymentMethod"]): string {
  if (method === "cash-at-counter") return "Cash at counter";
  if (method === "upi-prepaid") return "UPI prepaid";
  return "Online prepaid";
}

function paymentStatusLabel(status: CounterReservation["paymentStatus"]): string {
  return status === "due-at-counter" ? "Due at counter" : "Paid";
}
