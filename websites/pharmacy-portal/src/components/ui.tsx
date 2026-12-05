import { ArrowUpRight, ClipboardList } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { PharmacyOrder, OrderStatus } from "../domain/types";

const statusLabels: Record<OrderStatus, string> = {
  "review-needed": "Needs review",
  "needs-clarification": "Clarification needed",
  "awaiting-patient-approval": "Awaiting patient",
  reserved: "Reserved",
  "ready-for-pickup": "Ready for pickup",
  fulfilled: "Fulfilled",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`status-badge status-${status}`}>
      <span className="status-dot" aria-hidden="true" />
      {statusLabels[status]}
    </span>
  );
}

export function MetricCard({
  label,
  value,
  note,
  icon: Icon,
  tone = "teal",
}: {
  label: string;
  value: number | string;
  note: string;
  icon: LucideIcon;
  tone?: "teal" | "blue" | "violet" | "amber";
}) {
  return (
    <article className={`metric-card metric-${tone}`}>
      <div className="metric-card-top">
        <span className="metric-icon"><Icon aria-hidden="true" /></span>
        <ArrowUpRight aria-hidden="true" className="metric-trend-icon" />
      </div>
      <p>{label}</p>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}

export function OrderTable({
  orders,
  onReview,
  emptyMessage = "No orders match this view.",
}: {
  orders: PharmacyOrder[];
  onReview: (orderId: string) => void;
  emptyMessage?: string;
}) {
  if (!orders.length) {
    return <div className="empty-state"><ClipboardList aria-hidden="true" /><strong>{emptyMessage}</strong><span>New requests will appear when a connected workflow is configured.</span></div>;
  }

  return (
    <div className="table-scroll">
      <table className="order-table">
        <thead>
          <tr>
            <th scope="col">Order</th>
            <th scope="col">Patient reference</th>
            <th scope="col">Prescription</th>
            <th scope="col">Items</th>
            <th scope="col">Workflow</th>
            <th scope="col"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td>
                <button className="table-link" type="button" onClick={() => onReview(order.id)}>
                  {order.id}
                </button>
                <small className="table-subtext">{order.receivedAt}</small>
              </td>
              <td><span className="patient-reference">{order.patientReference}</span></td>
              <td>
                <span>{order.prescriptionReference}</span>
                <small className="table-subtext">{order.prescriberLabel}</small>
              </td>
              <td>{order.lines.length} {order.lines.length === 1 ? "line" : "lines"}</td>
              <td><StatusBadge status={order.status} /></td>
              <td>
                <button className="table-action" type="button" onClick={() => onReview(order.id)}>
                  {order.status === "review-needed" ? "Review" : "Details"}
                  <ArrowUpRight aria-hidden="true" />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="section-heading">
      <div>
        <span className="section-eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}
