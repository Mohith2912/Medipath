"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { OrderReviewDialog } from "./components/OrderReviewDialog";
import {
  FulfilmentPage,
  InventoryPage,
  OrdersPage,
  OverviewPage,
  QuotesPage,
} from "./components/pages";
import { PortalShell } from "./components/PortalShell";
import { SignInScreen } from "./components/SignInScreen";
import { catalogSnapshots, initialOrders } from "./domain/demo-data";
import { createQuote, transitionOrder } from "./domain/order-workflow";
import type { OrderStatus, PageId, PharmacyOrder } from "./domain/types";

type Theme = "light" | "dark";
type Toast = { message: string; tone: "success" | "error" };

const themeStorageKey = "medipath-pharmacy-theme";

export default function App() {
  const [theme, setTheme] = useState<Theme>("light");
  const [themeReady, setThemeReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [activePage, setActivePage] = useState<PageId>("overview");
  const [orders, setOrders] = useState<PharmacyOrder[]>(initialOrders);
  const [query, setQuery] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem(themeStorageKey);
    if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
    setThemeReady(true);
  }, []);

  useEffect(() => {
    if (!themeReady) return;
    window.localStorage.setItem(themeStorageKey, theme);
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.setAttribute("content", theme === "dark" ? "#090d1e" : "#edf3fa");
    });
  }, [theme, themeReady]);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  const selectedOrder = orders.find((order) => order.id === selectedOrderId) ?? null;
  const filteredOrders = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (!normalizedQuery) return orders;
    return orders.filter((order) =>
      [order.id, order.patientReference, order.prescriptionReference, order.status]
        .join(" ")
        .toLocaleLowerCase()
        .includes(normalizedQuery),
    );
  }, [orders, query]);

  function notify(message: string, tone: Toast["tone"] = "success") {
    setToast({ message, tone });
  }

  function getOrder(orderId: string): PharmacyOrder | null {
    const order = orders.find((item) => item.id === orderId);
    if (!order) notify(`Order ${orderId} is no longer available.`, "error");
    return order ?? null;
  }

  function handleCreateQuote(orderId: string, unitPricesMinor: Record<string, number>) {
    const order = getOrder(orderId);
    if (!order) return;
    try {
      const updatedOrder = createQuote(order, unitPricesMinor);
      setOrders((current) => current.map((item) => item.id === orderId ? updatedOrder : item));
      setSelectedOrderId(null);
      setActivePage("quotes");
      notify("Demo quote prepared. It is waiting for patient approval; no message was sent.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "The quote could not be prepared.", "error");
    }
  }

  function handleTransition(orderId: string, nextStatus: OrderStatus) {
    const order = getOrder(orderId);
    if (!order) return;
    try {
      const updatedOrder = transitionOrder(order, nextStatus);
      setOrders((current) => current.map((item) => item.id === orderId ? updatedOrder : item));
      notify(nextStatus === "fulfilled"
        ? "Demo handoff recorded locally; no real order was fulfilled."
        : "Demo fulfilment status updated locally; inventory was not changed.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "The order status could not be updated.", "error");
    }
  }

  function handleRequestClarification(orderId: string) {
    const order = getOrder(orderId);
    if (!order) return;
    try {
      const updatedOrder = transitionOrder(order, "needs-clarification");
      setOrders((current) => current.map((item) => item.id === orderId ? updatedOrder : item));
      setSelectedOrderId(null);
      notify("Flagged for prescriber clarification in this demo. No message was sent.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Clarification could not be recorded.", "error");
    }
  }

  function reviewOrder(orderId: string) {
    setSelectedOrderId(orderId);
  }

  function renderActivePage() {
    if (activePage === "orders") {
      return <OrdersPage orders={filteredOrders} onReview={reviewOrder} />;
    }
    if (activePage === "quotes") {
      return <QuotesPage orders={filteredOrders} onReview={reviewOrder} />;
    }
    if (activePage === "inventory") {
      return <InventoryPage catalog={catalogSnapshots} />;
    }
    if (activePage === "fulfilment") {
      return (
        <FulfilmentPage
          orders={filteredOrders}
          onReview={reviewOrder}
          onAdvance={(orderId, nextStatus) => handleTransition(orderId, nextStatus)}
        />
      );
    }
    return (
      <OverviewPage
        orders={orders}
        recentOrders={filteredOrders}
        onReview={reviewOrder}
        onNavigate={setActivePage}
      />
    );
  }

  return (
    <div className="pharmacy-root" data-theme={theme} style={{ colorScheme: theme }}>
      {!signedIn ? (
        <SignInScreen
          theme={theme}
          onToggleTheme={() => setTheme((current) => current === "light" ? "dark" : "light")}
          onEnter={() => setSignedIn(true)}
        />
      ) : (
        <PortalShell
          activePage={activePage}
          onNavigate={setActivePage}
          query={query}
          onQueryChange={setQuery}
          reviewCount={orders.filter((order) => order.status === "review-needed").length}
          theme={theme}
          onToggleTheme={() => setTheme((current) => current === "light" ? "dark" : "light")}
          onSignOut={() => {
            setSignedIn(false);
            setActivePage("overview");
            setSelectedOrderId(null);
            setQuery("");
          }}
        >
          {renderActivePage()}
        </PortalShell>
      )}

      {selectedOrder && (
        <OrderReviewDialog
          key={selectedOrder.id}
          order={selectedOrder}
          onClose={() => setSelectedOrderId(null)}
          onCreateQuote={handleCreateQuote}
          onRequestClarification={handleRequestClarification}
        />
      )}
      {toast && (
        <div className={`toast toast-${toast.tone}`} role={toast.tone === "error" ? "alert" : "status"}>
          {toast.tone === "error" ? <AlertCircle aria-hidden="true" /> : <CheckCircle2 aria-hidden="true" />}
          <span>{toast.message}</span>
          <button type="button" onClick={() => setToast(null)} aria-label="Dismiss message">×</button>
        </div>
      )}
    </div>
  );
}
