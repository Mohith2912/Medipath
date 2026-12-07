"use client";

import { useState } from "react";
import {
  BadgeCheck,
  Boxes,
  CheckCircle2,
  ClipboardCheck,
  PackageCheck,
  Plus,
  Trash2,
} from "lucide-react";
import type { OrderStatus, PharmacyOrder } from "../domain/types";
import { formatMoney } from "../domain/order-workflow";
import {
  Button,
  HeartbeatLoader,
  MetricCard,
  OrderStatusBadge,
  OrderTable,
  PageHeading,
  Panel,
  StatusBadge,
} from "./ui";

export function OrdersPage({
  orders,
  onReview,
  onNewOrder,
}: {
  orders: PharmacyOrder[];
  onReview: (orderId: string) => void;
  onNewOrder: () => void;
}) {
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const filtered = orders.filter((order) => statusFilter === "all" || order.status === (statusFilter as OrderStatus));
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, pageCount);
  const paginated = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  return (
    <>
      <PageHeading
        eyebrow="WORKSPACE · INCOMING ORDERS"
        title="Incoming orders"
        subtitle="Review prescription requests against active inventory. No prescribing or substitution happens without prescriber sign-off."
        actions={
          <Button variant="primary" onClick={onNewOrder}>
            <Plus /> New order
          </Button>
        }
      />

      <div className="panel">
        <div className="table-controls">
          <div className="filter-row">
            <select
              className="filter-select"
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
              aria-label="Filter orders by workflow status"
            >
              <option value="all">All statuses</option>
              <option value="review-needed">Needs review</option>
              <option value="needs-clarification">Clarification needed</option>
              <option value="awaiting-patient-approval">Awaiting patient</option>
              <option value="reserved">Reserved</option>
              <option value="ready-for-pickup">Ready for pickup</option>
              <option value="fulfilled">Fulfilled</option>
            </select>
          </div>
          <span className="table-count">{filtered.length} matching {filtered.length === 1 ? "order" : "orders"}</span>
        </div>

        <OrderTable orders={paginated} onReview={onReview} />

        <div className="pagination-controls">
          <span className="table-count">
            Showing {filtered.length ? (safePage - 1) * pageSize + 1 : 0}–{Math.min(safePage * pageSize, filtered.length)} of {filtered.length}
          </span>
          <nav aria-label="Orders pagination">
            <Button
              className="pagination-button"
              disabled={safePage === 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Previous
            </Button>
            <span>Page {safePage} of {pageCount}</span>
            <Button
              className="pagination-button"
              disabled={safePage >= pageCount}
              onClick={() => setPage((current) => Math.min(pageCount, current + 1))}
            >
              Next
            </Button>
          </nav>
        </div>
      </div>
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
  const awaitingApproval = quoteOrders.filter((order) => order.status === "awaiting-patient-approval").length;
  const approvedQuotes = quoteOrders.filter((order) => Boolean(order.patientApprovedQuoteId)).length;

  return (
    <>
      <PageHeading
        eyebrow="WORKSPACE · QUOTES"
        title="Prescription quotes"
        subtitle="Track proposed pricing and patient approval state before stock reservation."
      />

      <div className="metric-grid metric-grid-two">
        <MetricCard
          label="Awaiting patient approval"
          value={awaitingApproval}
          note="Pending patient decision"
          icon={<ClipboardCheck />}
          attention={awaitingApproval > 0}
        />
        <MetricCard
          label="Approved quotes"
          value={approvedQuotes}
          note="Ready for reservation or handoff"
          icon={<CheckCircle2 />}
        />
      </div>

      <Panel title="Quote register" action={<span className="panel-kicker">{quoteOrders.length} quotes</span>}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Quote</th>
                <th scope="col">Order</th>
                <th scope="col">Patient reference</th>
                <th scope="col">Total</th>
                <th scope="col">Status</th>
                <th scope="col"><span className="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {quoteOrders.map((order) => (
                <tr key={order.id}>
                  <td>
                    <span className="cell-primary">{order.quoteId}</span>
                    <span className="cell-secondary">{order.updatedAt}</span>
                  </td>
                  <td>{order.id}</td>
                  <td><span className="cell-primary">{order.patientReference}</span></td>
                  <td className="tabular">{formatMoney(order.quoteTotalMinor ?? 0)}</td>
                  <td><OrderStatusBadge status={order.status} /></td>
                  <td>
                    <button className="table-action" type="button" onClick={() => onReview(order.id)}>
                      View details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {quoteOrders.length === 0 && (
            <div className="empty-state">
              <strong>No quotes yet</strong>
              <span>Quotes prepared after prescription review will appear here.</span>
            </div>
          )}
        </div>
      </Panel>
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
  const reservedCount = orders.filter((order) => order.status === "reserved").length;
  const readyCount = orders.filter((order) => order.status === "ready-for-pickup").length;
  const fulfilledCount = orders.filter((order) => order.status === "fulfilled").length;

  return (
    <>
      <PageHeading
        eyebrow="WORKSPACE · FULFILMENT"
        title="Order fulfilment"
        subtitle="Prepare only orders with a patient-approved quote and a confirmed stock reservation."
      />

      <div className="metric-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))" }}>
        <MetricCard label="Reserved orders" value={reservedCount} note="Stock committed" icon={<Boxes />} />
        <MetricCard label="Ready for pickup" value={readyCount} note="Awaiting handoff" icon={<BadgeCheck />} />
        <MetricCard label="Fulfilled" value={fulfilledCount} note="Completed handoffs" icon={<PackageCheck />} />
      </div>

      <Panel title="Handoff queue" action={<span className="panel-kicker">Reserved &amp; ready</span>}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Order</th>
                <th scope="col">Patient reference</th>
                <th scope="col">Items &amp; total</th>
                <th scope="col">Status</th>
                <th scope="col"><span className="visually-hidden">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {activeOrders.map((order) => (
                <tr key={order.id}>
                  <td>
                    <button
                      type="button"
                      className="text-link"
                      style={{ padding: 0, fontSize: "13px" }}
                      onClick={() => onReview(order.id)}
                    >
                      {order.id}
                    </button>
                    <span className="cell-secondary">{order.stockReservationReference ?? order.updatedAt}</span>
                  </td>
                  <td><span className="cell-primary">{order.patientReference}</span></td>
                  <td className="tabular">
                    {order.lines.length} {order.lines.length === 1 ? "line" : "lines"} · {formatMoney(order.quoteTotalMinor ?? 0)}
                  </td>
                  <td><OrderStatusBadge status={order.status} /></td>
                  <td>
                    <div style={{ display: "flex", gap: "8px", justifyContent: "flex-end" }}>
                      <Button
                        variant={order.status === "ready-for-pickup" ? "primary" : "secondary"}
                        className="table-action-button"
                        onClick={() =>
                          onAdvance(order.id, order.status === "reserved" ? "ready-for-pickup" : "fulfilled")
                        }
                      >
                        {order.status === "reserved" ? "Mark ready" : "Record handoff"}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {activeOrders.length === 0 && (
            <div className="empty-state">
              <strong>No orders in fulfilment</strong>
              <span>Patient approval and a stock reservation must precede preparation and handoff.</span>
            </div>
          )}
        </div>
      </Panel>
    </>
  );
}

export function SettingsPage({
  settingsToggles,
  onToggleSetting,
  showLoadingPreview,
  onPreviewLoading,
  onClearWorkspace,
  onShowAccessInfo,
}: {
  settingsToggles: {
    orderAlerts: boolean;
    expiryAlerts: boolean;
    trustedDevice: boolean;
  };
  onToggleSetting: (key: "orderAlerts" | "expiryAlerts" | "trustedDevice", title: string, value: boolean) => void;
  showLoadingPreview: boolean;
  onPreviewLoading: () => void;
  onClearWorkspace: () => void;
  onShowAccessInfo: () => void;
}) {
  return (
    <>
      <PageHeading
        eyebrow="MANAGE · STAFF & SETTINGS"
        title="Staff & settings"
        subtitle="Review dispensary branch context, notification preferences, and workspace controls."
        actions={
          <>
            <Button onClick={onShowAccessInfo}>Access guidance</Button>
            <Button variant="danger" onClick={onClearWorkspace}>
              <Trash2 /> Clear workspace data
            </Button>
          </>
        }
      />

      <div className="section-grid">
        <Panel title="Workspace details">
          <div className="availability-list">
            <div className="availability-list-row">
              <span>
                <strong>Hospital</strong>
                <small>MediPath Central Hospital</small>
              </span>
              <StatusBadge label="Active" kind="available" />
            </div>
            <div className="availability-list-row">
              <span>
                <strong>Dispensary</strong>
                <small>Central Outpatient Pharmacy</small>
              </span>
              <StatusBadge label="Primary" kind="available" />
            </div>
            <div className="availability-list-row">
              <span>
                <strong>Access control</strong>
                <small>Role-based authentication active</small>
              </span>
              <StatusBadge label="Secured" kind="available" />
            </div>
            <div className="availability-list-row">
              <span>
                <strong>Persistence</strong>
                <small>Live API session repository</small>
              </span>
              <StatusBadge label="Connected" kind="available" />
            </div>
          </div>
        </Panel>

        <aside className="panel side-note">
          <h3>Dispensary governance</h3>
          <p>Prescription decisions, clinical substitutions, and batch quarantines require authorised pharmacist review.</p>
          <p className="updated-line">Audit events recorded per session.</p>
        </aside>
      </div>

      <Panel title="Notifications & devices" className="settings-panel">
        <div className="settings-list">
          {(
            [
              ["orderAlerts", "Incoming order alerts", "Get notified when a new prescription order arrives for review."],
              ["expiryAlerts", "Expiry & low-stock alerts", "Highlight batches expiring within 30 days or below reorder point."],
              ["trustedDevice", "Remember this device", "Maintain active session preferences on this workstation."],
            ] as const
          ).map(([key, title, description]) => (
            <label className="settings-row" key={key}>
              <span>
                <strong>{title}</strong>
                <small>{description}</small>
              </span>
              <input
                type="checkbox"
                role="switch"
                checked={settingsToggles[key]}
                onChange={(event) => onToggleSetting(key, title, event.target.checked)}
              />
            </label>
          ))}
        </div>
      </Panel>

      <Panel title="Loading feedback & motion system" className="loading-preview-panel">
        <div className="loading-preview">
          <span className="field-hint">
            Preview the signature glass heartbeat and skeleton transitions used during data refresh.
          </span>
          <div className="loading-preview-actions">
            {showLoadingPreview && <HeartbeatLoader label="Synchronizing dispensary ledger..." />}
            <Button onClick={onPreviewLoading} disabled={showLoadingPreview}>
              {showLoadingPreview ? "Preview running" : "Preview glass loader"}
            </Button>
          </div>
        </div>
        {showLoadingPreview && (
          <div style={{ padding: "0 20px 20px" }}>
            <div className="skeleton-grid">
              <div className="skeleton-card"><div className="skeleton-bar" style={{ width: "40%" }} /><div className="skeleton-bar" style={{ width: "70%", height: "22px", margin: "10px 0" }} /><div className="skeleton-bar" style={{ width: "50%" }} /></div>
              <div className="skeleton-card"><div className="skeleton-bar" style={{ width: "45%" }} /><div className="skeleton-bar" style={{ width: "65%", height: "22px", margin: "10px 0" }} /><div className="skeleton-bar" style={{ width: "40%" }} /></div>
              <div className="skeleton-card"><div className="skeleton-bar" style={{ width: "35%" }} /><div className="skeleton-bar" style={{ width: "80%", height: "22px", margin: "10px 0" }} /><div className="skeleton-bar" style={{ width: "55%" }} /></div>
              <div className="skeleton-card"><div className="skeleton-bar" style={{ width: "50%" }} /><div className="skeleton-bar" style={{ width: "60%", height: "22px", margin: "10px 0" }} /><div className="skeleton-bar" style={{ width: "45%" }} /></div>
            </div>
            <div className="panel" style={{ padding: "10px 0", background: "var(--surface-solid)" }}>
              <div className="skeleton-table-row"><div className="skeleton-bar" style={{ width: "22%" }} /><div className="skeleton-bar" style={{ width: "28%" }} /><div className="skeleton-bar" style={{ width: "16%" }} /><div className="skeleton-bar" style={{ width: "12%", marginLeft: "auto" }} /></div>
              <div className="skeleton-table-row"><div className="skeleton-bar" style={{ width: "18%" }} /><div className="skeleton-bar" style={{ width: "32%" }} /><div className="skeleton-bar" style={{ width: "20%" }} /><div className="skeleton-bar" style={{ width: "12%", marginLeft: "auto" }} /></div>
            </div>
          </div>
        )}
      </Panel>
    </>
  );
}
