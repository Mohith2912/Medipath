"use client";

import { useEffect, useRef } from "react";
import type { ButtonHTMLAttributes, ReactNode, RefObject } from "react";
import {
  CheckCircle2,
  Clock3,
  HeartPulse,
  X,
} from "lucide-react";
import type { OrderStatus, PharmacyOrder, StatusKind } from "../domain/types";

const orderStatusMap: Record<OrderStatus, { label: string; kind: StatusKind }> = {
  "review-needed": { label: "Needs review", kind: "pending" },
  "needs-clarification": { label: "Clarification needed", kind: "review" },
  "awaiting-patient-approval": { label: "Awaiting patient", kind: "pending" },
  reserved: { label: "Reserved", kind: "confirmed" },
  "ready-for-pickup": { label: "Ready for pickup", kind: "ready" },
  fulfilled: { label: "Fulfilled", kind: "completed" },
};

export function StatusBadge({ label, kind }: { label: string; kind: StatusKind }) {
  const Icon = ["confirmed", "ready", "completed", "arrived", "current", "available"].includes(kind)
    ? CheckCircle2
    : ["cancelled", "unavailable"].includes(kind)
      ? X
      : Clock3;
  return (
    <span className={`status status-${kind}`}>
      <Icon aria-hidden="true" />
      {label}
    </span>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const mapped = orderStatusMap[status];
  return <StatusBadge label={mapped.label} kind={mapped.kind} />;
}

export function Button({
  children,
  variant = "secondary",
  className = "",
  ...props
}: {
  children: ReactNode;
  variant?: "primary" | "secondary" | "quiet" | "danger";
  className?: string;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={`button button-${variant} ${className}`.trim()} type="button" {...props}>
      {children}
    </button>
  );
}

export function IconButton({
  children,
  label,
  className = "",
  ...props
}: {
  children: ReactNode;
  label: string;
  className?: string;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={`icon-button ${className}`.trim()} type="button" aria-label={label} {...props}>
      {children}
    </button>
  );
}

export function PageHeading({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  actions?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p className="page-subtitle">{subtitle}</p>
      </div>
      {actions && <div className="heading-actions">{actions}</div>}
    </div>
  );
}

export function Panel({
  title,
  children,
  action,
  className = "",
  onClick,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <section
      className={`panel ${className} ${onClick ? "panel-interactive" : ""}`.trim()}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } } : undefined}
    >
      <div className="panel-header">
        <div className="panel-heading"><h2>{title}</h2></div>
        {action}
      </div>
      {children}
    </section>
  );
}

export function DemoNotice({ children }: { children: ReactNode }) {
  return <div className="demo-notice">{children}</div>;
}

export function HeartbeatLoader({ label }: { label: string }) {
  return (
    <div className="heartbeat-loader" role="status">
      <HeartPulse className="heartbeat-icon" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function MetricCard({
  label,
  value,
  note,
  icon,
  attention = false,
}: {
  label: string;
  value: ReactNode;
  note: string;
  icon: ReactNode;
  attention?: boolean;
}) {
  return (
    <article className="metric-card">
      <div className="metric-top">
        <span>{label}</span>
        <span className="metric-icon">{icon}</span>
      </div>
      <div className="metric-value">{value}</div>
      <div className={`metric-foot${attention ? " attention" : ""}`}>{note}</div>
    </article>
  );
}

export function DialogFrame({
  title,
  description,
  children,
  onClose,
  variant = "modal",
  className = "",
}: {
  title: string;
  description?: string;
  children: ReactNode;
  onClose: () => void;
  variant?: "modal" | "drawer";
  className?: string;
}) {
  const dialogRef = useRef<HTMLElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const dialog = dialogRef.current;
    const focusableSelector = 'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]';
    dialog?.querySelector<HTMLElement>(focusableSelector)?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeRef.current();
        return;
      }
      if (event.key !== "Tab" || !dialog) return;
      const focusable = [...dialog.querySelectorAll<HTMLElement>(focusableSelector)]
        .filter((element) => element.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      previousFocus?.focus();
    };
  }, []);

  if (variant === "drawer") {
    return (
      <>
        <div className="drawer-backdrop" onMouseDown={onClose} />
        <aside
          ref={dialogRef as RefObject<HTMLElement>}
          className="drawer"
          role="dialog"
          aria-modal="true"
          aria-labelledby="overlay-title"
          aria-describedby={description ? "overlay-description" : undefined}
        >
          <div className="drawer-head">
            <div>
              <h2 id="overlay-title">{title}</h2>
              {description && <p className="overlay-description" id="overlay-description">{description}</p>}
            </div>
            <IconButton label="Close details" onClick={onClose}><X /></IconButton>
          </div>
          {children}
        </aside>
      </>
    );
  }

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogRef as RefObject<HTMLElement>}
        className={`modal ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="overlay-title"
        aria-describedby={description ? "overlay-description" : undefined}
      >
        <div className="modal-head">
          <div>
            <h2 id="overlay-title">{title}</h2>
            {description && <p id="overlay-description">{description}</p>}
          </div>
          <IconButton label="Close dialog" onClick={onClose}><X /></IconButton>
        </div>
        {children}
      </section>
    </div>
  );
}

export function OrderTable({
  orders,
  onReview,
  emptyTitle = "No incoming orders yet",
  emptySubtitle = "New prescription requests will appear here when submitted.",
}: {
  orders: PharmacyOrder[];
  onReview: (orderId: string) => void;
  emptyTitle?: string;
  emptySubtitle?: string;
}) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">Order</th>
            <th scope="col">Patient reference</th>
            <th scope="col">Prescription</th>
            <th scope="col">Items</th>
            <th scope="col">Status</th>
            <th scope="col"><span className="visually-hidden">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td>
                <span className="cell-primary">{order.id}</span>
                <span className="cell-secondary">{order.receivedAt}</span>
              </td>
              <td><span className="cell-primary">{order.patientReference}</span></td>
              <td>
                <span className="cell-primary">{order.prescriptionReference}</span>
                <span className="cell-secondary">{order.prescriberLabel}</span>
              </td>
              <td>{order.lines.length} {order.lines.length === 1 ? "line" : "lines"}</td>
              <td><OrderStatusBadge status={order.status} /></td>
              <td>
                <button className="table-action" type="button" onClick={() => onReview(order.id)}>
                  {order.status === "review-needed" ? "Review" : "View details"}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {orders.length === 0 && (
        <div className="empty-state">
          <strong>{emptyTitle}</strong>
          <span>{emptySubtitle}</span>
        </div>
      )}
    </div>
  );
}
