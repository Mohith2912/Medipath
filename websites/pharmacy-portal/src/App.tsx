"use client";

import { useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { OrderReviewDialog } from "./components/OrderReviewDialog";
import {
  AlertsPage,
  AnalyticsPage,
  OverviewPage,
  ReservationsPage,
} from "./components/OperationsPages";
import {
  FulfilmentPage,
  OrdersPage,
  QuotesPage,
} from "./components/pages";
import { InventoryPage } from "./components/InventoryPage";
import { PortalShell } from "./components/PortalShell";
import { SignInScreen } from "./components/SignInScreen";
import {
  facilitySamples,
  initialActivity,
  initialDeliveries,
  initialMedicines,
  initialOrders,
  initialPickups,
  monthlyMetrics,
} from "./domain/demo-data";
import {
  createStockBatch,
  getInventoryAlerts,
  getOnHandQuantity,
  isValidFutureExpiry,
} from "./domain/inventory";
import { createQuote, transitionOrder } from "./domain/order-workflow";
import type {
  ActivityEvent,
  CounterReservation,
  DeliveryAssignment,
  MedicineInput,
  MedicineProduct,
  OrderStatus,
  PageId,
  PharmacyOrder,
  StockReceiptInput,
} from "./domain/types";

type Theme = "light" | "dark";
type Toast = { message: string; tone: "success" | "error" };

const themeStorageKey = "medipath-pharmacy-theme";

export default function App() {
  const [theme, setTheme] = useState<Theme>("light");
  const [themeReady, setThemeReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [activePage, setActivePage] = useState<PageId>("overview");
  const [orders, setOrders] = useState<PharmacyOrder[]>(initialOrders);
  const [products, setProducts] = useState<MedicineProduct[]>(initialMedicines);
  const [pickups, setPickups] = useState<CounterReservation[]>(initialPickups);
  const [deliveries, setDeliveries] = useState<DeliveryAssignment[]>(initialDeliveries);
  const [activity, setActivity] = useState<ActivityEvent[]>(initialActivity);
  const [acknowledgedAlertIds, setAcknowledgedAlertIds] = useState<string[]>([]);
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
  const alerts = useMemo(
    () => getInventoryAlerts(products, new Set(acknowledgedAlertIds)),
    [products, acknowledgedAlertIds],
  );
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

  function recordActivity(title: string, detail: string) {
    setActivity((current) => [{
      id: `EVENT-${crypto.randomUUID()}`,
      title,
      detail,
      occurredAt: "Just now",
      actor: "Demo pharmacist",
    }, ...current]);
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
      const updatedOrder = createQuote(order, unitPricesMinor, products);
      setOrders((current) => current.map((item) => item.id === orderId ? updatedOrder : item));
      setSelectedOrderId(null);
      setActivePage("quotes");
      recordActivity("Demo quote prepared", `${order.id} · Waiting for patient approval`);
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
      if (nextStatus === "fulfilled") {
        setPickups((current) => current.map((pickup) =>
          pickup.orderId === orderId && pickup.status === "ready-for-pickup"
            ? { ...pickup, status: "collected" }
            : pickup,
        ));
      }
      recordActivity(
        nextStatus === "fulfilled" ? "Demo handoff recorded" : "Demo fulfilment status updated",
        `${order.id} · Local example state only`,
      );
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
      recordActivity("Clarification flagged", `${order.id} · No prescriber message was sent`);
      notify("Flagged for prescriber clarification in this demo. No message was sent.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Clarification could not be recorded.", "error");
    }
  }

  function reviewOrder(orderId: string) {
    setSelectedOrderId(orderId);
  }

  function handleSaveProduct(id: string | null, input: MedicineInput) {
    const currentProduct = id ? products.find((product) => product.id === id) : undefined;
    if (id && !currentProduct) {
      notify("That catalog item is no longer available.", "error");
      return;
    }

    if (currentProduct) {
      setProducts((current) => current.map((product) =>
        product.id === id ? { ...product, ...input, updatedAt: "Just now" } : product,
      ));
      recordActivity("Catalog item updated", `${currentProduct.id} · ${input.name}`);
      notify("Synthetic catalog item updated locally.");
      return;
    }

    const newProduct: MedicineProduct = {
      ...input,
      id: `CAT-DEMO-${crypto.randomUUID()}`,
      batches: [],
      archived: false,
      updatedAt: "Just now",
    };
    setProducts((current) => [newProduct, ...current]);
    recordActivity("Catalog item added", `${newProduct.id} · ${newProduct.name}`);
    notify("Synthetic catalog item added locally.");
  }

  function handleArchiveProduct(id: string) {
    const product = products.find((item) => item.id === id);
    if (!product) {
      notify("That catalog item is no longer available.", "error");
      return;
    }
    if (getOnHandQuantity(product) > 0) {
      notify("This item has sample batch quantities. Resolve the batches before archiving; stock is never deleted by this action.", "error");
      return;
    }
    setProducts((current) => current.map((item) => item.id === id ? { ...item, archived: true } : item));
    recordActivity("Catalog item archived", `${product.id} · No batch quantities were deleted`);
    notify("Catalog item archived locally.");
  }

  function handleReceiveStock(input: StockReceiptInput) {
    const product = products.find((item) => item.id === input.productId && !item.archived);
    if (!product) {
      notify("The catalog item is no longer active.", "error");
      return;
    }
    if (!Number.isSafeInteger(input.quantity) || input.quantity <= 0) {
      notify("Stock quantity must be a positive whole number.", "error");
      return;
    }
    if (!isValidFutureExpiry(input.expiryDate)) {
      notify("Batch expiry must be a valid date that is not in the past.", "error");
      return;
    }
    if (product.batches.some((batch) => batch.batchNumber.toLocaleLowerCase() === input.batchNumber.toLocaleLowerCase())) {
      notify("That batch number already exists for this catalog item.", "error");
      return;
    }

    const batch = createStockBatch(
      { batchNumber: input.batchNumber, quantity: input.quantity, expiryDate: input.expiryDate, storageType: input.storageType },
      `BATCH-${crypto.randomUUID()}`,
      new Date().toISOString().slice(0, 10),
    );
    setProducts((current) => current.map((item) =>
      item.id === product.id ? { ...item, batches: [...item.batches, batch], updatedAt: "Just now" } : item,
    ));
    recordActivity("Sample stock receipt recorded", `${product.name} · ${input.quantity} units · ${input.reason}`);
    notify("Sample batch added to the local demo catalog; no inventory ledger was updated.");
  }

  function handleAcknowledgeAlert(alertId: string) {
    setAcknowledgedAlertIds((current) => current.includes(alertId) ? current : [...current, alertId]);
    recordActivity("Sample alert marked reviewed", `${alertId} · The underlying stock record was not changed`);
    notify("Alert hidden for this demo session. No stock or batch status changed.");
  }

  function handleCollectPickup(pickupId: string) {
    const pickup = pickups.find((item) => item.id === pickupId);
    if (!pickup || pickup.status !== "ready-for-pickup") {
      notify("Only a sample pickup marked ready can be collected in this demo.", "error");
      return;
    }
    const order = orders.find((item) => item.id === pickup.orderId);
    if (!order) {
      notify("The pickup's sample order could not be found.", "error");
      return;
    }
    try {
      const fulfilledOrder = transitionOrder(order, "fulfilled");
      setOrders((current) => current.map((item) => item.id === order.id ? fulfilledOrder : item));
      setPickups((current) => current.map((item) => item.id === pickup.id ? { ...item, status: "collected" } : item));
      recordActivity("Sample pickup collected", `${pickup.token} · ${pickup.patientReference}`);
      notify("Collection recorded in local demo state only.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "The sample pickup could not be recorded.", "error");
    }
  }

  function handleDeliveryHandoff(deliveryId: string) {
    const delivery = deliveries.find((item) => item.id === deliveryId);
    if (!delivery || delivery.status !== "preparing") {
      notify("Only a sample delivery being prepared can be handed to the demo partner.", "error");
      return;
    }
    setDeliveries((current) => current.map((item) =>
      item.id === deliveryId ? { ...item, status: "handed-to-partner", updatedAt: "Just now" } : item,
    ));
    recordActivity("Demo courier handoff recorded", `${delivery.id} · No courier was contacted`);
    notify("Sample handoff recorded locally; no courier was contacted.");
  }

  function renderActivePage() {
    if (activePage === "orders") {
      return <OrdersPage orders={filteredOrders} onReview={reviewOrder} />;
    }
    if (activePage === "quotes") {
      return <QuotesPage orders={filteredOrders} onReview={reviewOrder} />;
    }
    if (activePage === "inventory") {
      return <InventoryPage products={products} onSaveProduct={handleSaveProduct} onArchive={handleArchiveProduct} onReceiveStock={handleReceiveStock} />;
    }
    if (activePage === "reservations") {
      return <ReservationsPage reservations={pickups} deliveries={deliveries} orders={orders} onReview={reviewOrder} onCollect={handleCollectPickup} onHandoff={handleDeliveryHandoff} />;
    }
    if (activePage === "alerts") {
      return <AlertsPage alerts={alerts} products={products} onAcknowledge={handleAcknowledgeAlert} onNavigate={setActivePage} />;
    }
    if (activePage === "analytics") {
      return <AnalyticsPage orders={orders} products={products} alerts={alerts} monthlyMetrics={monthlyMetrics} />;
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
        products={products}
        pickups={pickups}
        deliveries={deliveries}
        activity={activity}
        facilitySamples={facilitySamples}
        alerts={alerts}
        onReview={reviewOrder}
        onNavigate={setActivePage}
        onCollectPickup={handleCollectPickup}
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
          products={products}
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
