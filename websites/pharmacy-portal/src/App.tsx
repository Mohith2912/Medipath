"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { FormEvent } from "react";
import { Plus } from "lucide-react";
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
  SettingsPage,
} from "./components/pages";
import { InventoryPage } from "./components/InventoryPage";
import { PortalShell } from "./components/PortalShell";
import { SignInScreen } from "./components/SignInScreen";
import type { PharmacyRole } from "./components/SignInScreen";
import { Button, DialogFrame } from "./components/ui";
import {
  initialActivity,
  initialDeliveries,
  initialFacilityReadings,
  initialMedicines,
  initialOrders,
  initialPickups,
} from "./domain/data";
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
type ToastMessage = { text: string; tone: "success" | "info" };
type Overlay =
  | { kind: "new-order" }
  | { kind: "info"; title: string; body: string; result: string }
  | null;

const themeStorageKey = "medipath-pharmacy-theme";

export default function App() {
  const [theme, setTheme] = useState<Theme>("light");
  const [themeReady, setThemeReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [role, setRole] = useState<PharmacyRole>("pharmacist");
  const [activePage, setActivePage] = useState<PageId>("overview");
  const [density, setDensity] = useState<"comfortable" | "compact">("comfortable");
  const [isOffline, setIsOffline] = useState(false);

  const [orders, setOrders] = useState<PharmacyOrder[]>(initialOrders);
  const [products, setProducts] = useState<MedicineProduct[]>(initialMedicines);
  const [pickups, setPickups] = useState<CounterReservation[]>(initialPickups);
  const [deliveries, setDeliveries] = useState<DeliveryAssignment[]>(initialDeliveries);
  const [activity, setActivity] = useState<ActivityEvent[]>(initialActivity);
  const [acknowledgedAlertIds, setAcknowledgedAlertIds] = useState<string[]>([]);
  const [settingsToggles, setSettingsToggles] = useState({
    orderAlerts: true,
    expiryAlerts: true,
    trustedDevice: false,
  });

  const [query, setQuery] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [showLoadingPreview, setShowLoadingPreview] = useState(false);

  const mainRef = useRef<HTMLElement>(null);
  const loadingPreviewTimeout = useRef<number | null>(null);
  const closeOverlay = useCallback(() => setOverlay(null), []);

  useEffect(() => {
    const savedTheme = window.localStorage.getItem(themeStorageKey);
    if (savedTheme === "light" || savedTheme === "dark") {
      setTheme(savedTheme);
    } else if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      setTheme("dark");
    }
    setThemeReady(true);
  }, []);

  useEffect(() => {
    if (!themeReady) return;
    window.localStorage.setItem(themeStorageKey, theme);
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.setAttribute("content", theme === "dark" ? "#0E1624" : "#EDF5FF");
    });
  }, [theme, themeReady]);

  useEffect(() => {
    let isMounted = true;
    async function loadLiveData() {
      try {
        const [ordersRes, invRes, resvRes, actRes] = await Promise.all([
          fetch("/api/orders").then((r) => (r.ok ? r.json() : null)),
          fetch("/api/inventory").then((r) => (r.ok ? r.json() : null)),
          fetch("/api/reservations").then((r) => (r.ok ? r.json() : null)),
          fetch("/api/activity").then((r) => (r.ok ? r.json() : null)),
        ]);
        if (!isMounted) return;
        if (ordersRes?.orders?.length) setOrders(ordersRes.orders);
        if (invRes?.products?.length) setProducts(invRes.products);
        if (resvRes?.pickups?.length) setPickups(resvRes.pickups);
        if (resvRes?.deliveries?.length) setDeliveries(resvRes.deliveries);
        if (actRes?.activity?.length) setActivity(actRes.activity);
      } catch (err) {
        console.error("Live pharmacy data load error:", err);
      }
    }
    loadLiveData();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    const updateConnection = () => setIsOffline(!navigator.onLine);
    updateConnection();
    window.addEventListener("online", updateConnection);
    window.addEventListener("offline", updateConnection);
    return () => {
      window.removeEventListener("online", updateConnection);
      window.removeEventListener("offline", updateConnection);
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 3600);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => () => {
    if (loadingPreviewTimeout.current !== null) {
      window.clearTimeout(loadingPreviewTimeout.current);
    }
  }, []);

  const selectedOrder = orders.find((order) => order.id === selectedOrderId) ?? null;
  const alerts = useMemo(
    () => getInventoryAlerts(products, new Set(acknowledgedAlertIds)),
    [products, acknowledgedAlertIds],
  );
  const filteredOrders = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase();
    if (!normalizedQuery) return orders;
    return orders.filter((order) =>
      [order.id, order.patientReference, order.prescriptionReference, order.prescriberLabel, order.status]
        .join(" ")
        .toLocaleLowerCase()
        .includes(normalizedQuery),
    );
  }, [orders, query]);

  function notify(text: string, tone: ToastMessage["tone"] = "success") {
    setToast({ text, tone });
  }

  function navigate(nextPage: PageId) {
    setActivePage(nextPage);
    setQuery("");
    window.requestAnimationFrame(() => mainRef.current?.focus({ preventScroll: true }));
  }

  function previewLoading() {
    if (loadingPreviewTimeout.current !== null) {
      window.clearTimeout(loadingPreviewTimeout.current);
    }
    setShowLoadingPreview(true);
    loadingPreviewTimeout.current = window.setTimeout(() => {
      setShowLoadingPreview(false);
      loadingPreviewTimeout.current = null;
    }, 1400);
  }

  function recordActivity(title: string, detail: string) {
    const event: ActivityEvent = {
      id: `EVENT-${crypto.randomUUID()}`,
      title,
      detail,
      occurredAt: new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date()),
      actor: role === "pharmacist" ? "Lead Pharmacist" : "Pharmacy Tech",
    };
    setActivity((current) => [event, ...current]);
    try {
      fetch("/api/activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(event),
      });
    } catch {}
  }

  function getOrder(orderId: string): PharmacyOrder | null {
    const order = orders.find((item) => item.id === orderId);
    if (!order) notify(`Order ${orderId} is no longer available.`, "info");
    return order ?? null;
  }

  function handleCreateOrder(input: {
    patientReference: string;
    prescriptionReference: string;
    prescriberLabel: string;
    catalogProductId: string;
    itemLabel: string;
    quantity: number;
    unit: string;
  }) {
    const id = `ORD-${Date.now().toString().slice(-4)}`;
    const nowTime = new Intl.DateTimeFormat("en", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
    const order: PharmacyOrder = {
      id,
      patientReference: input.patientReference,
      prescriptionReference: input.prescriptionReference,
      prescriberLabel: input.prescriberLabel,
      receivedAt: `Today, ${nowTime}`,
      updatedAt: "Just now",
      createdAt: new Date().toISOString().slice(0, 10),
      status: "review-needed",
      lines: [
        {
          id: `${id}-1`,
          label: input.itemLabel,
          catalogProductId: input.catalogProductId,
          quantity: input.quantity,
          unit: input.unit,
        },
      ],
    };
    setOrders((current) => [order, ...current]);
    try {
      fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(order),
      });
    } catch {}
    recordActivity("Prescription order logged", `${order.id} · ${order.patientReference}`);
    closeOverlay();
    notify(`Order ${order.id} added to incoming queue.`);
  }

  function handleCreateQuote(orderId: string, unitPricesMinor: Record<string, number>) {
    const order = getOrder(orderId);
    if (!order) return;
    try {
      const updatedOrder = createQuote(order, unitPricesMinor, products);
      setOrders((current) => current.map((item) => (item.id === orderId ? updatedOrder : item)));
      try {
        fetch("/api/orders", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedOrder),
        });
      } catch {}
      setSelectedOrderId(null);
      setActivePage("quotes");
      recordActivity("Quote prepared", `${order.id} · Awaiting patient approval`);
      notify("Quote prepared and recorded in quote register.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "The quote could not be prepared.", "info");
    }
  }

  function handleTransition(orderId: string, nextStatus: OrderStatus) {
    const order = getOrder(orderId);
    if (!order) return;
    try {
      const updatedOrder = transitionOrder(order, nextStatus);
      setOrders((current) => current.map((item) => (item.id === orderId ? updatedOrder : item)));
      try {
        fetch("/api/orders", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedOrder),
        });
      } catch {}
      if (nextStatus === "fulfilled") {
        setPickups((current) =>
          current.map((pickup) =>
            pickup.orderId === orderId && pickup.status === "ready-for-pickup"
              ? { ...pickup, status: "collected" }
              : pickup,
          ),
        );
      }
      recordActivity(
        nextStatus === "fulfilled" ? "Order handoff recorded" : "Order status updated",
        `${order.id} · ${nextStatus.replaceAll("-", " ")}`,
      );
      notify(
        nextStatus === "fulfilled"
          ? `Order ${order.id} marked fulfilled.`
          : `Order ${order.id} status updated to ready for pickup.`,
      );
    } catch (error) {
      notify(error instanceof Error ? error.message : "The order status could not be updated.", "info");
    }
  }

  function handleRequestClarification(orderId: string) {
    const order = getOrder(orderId);
    if (!order) return;
    try {
      const updatedOrder = transitionOrder(order, "needs-clarification");
      setOrders((current) => current.map((item) => (item.id === orderId ? updatedOrder : item)));
      try {
        fetch("/api/orders", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedOrder),
        });
      } catch {}
      setSelectedOrderId(null);
      recordActivity("Clarification flagged", `${order.id} · Prescriber review requested`);
      notify("Order flagged for prescriber clarification.");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Clarification could not be recorded.", "info");
    }
  }

  function handleSaveProduct(id: string | null, input: MedicineInput) {
    const currentProduct = id ? products.find((product) => product.id === id) : undefined;
    if (id && !currentProduct) {
      notify("That catalog item is no longer available.", "info");
      return;
    }

    if (currentProduct) {
      const updated: MedicineProduct = { ...currentProduct, ...input, updatedAt: "Just now" };
      setProducts((current) => current.map((product) => (product.id === id ? updated : product)));
      try {
        fetch("/api/inventory", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updated),
        });
      } catch {}
      recordActivity("Catalog item updated", `${updated.id} · ${input.name}`);
      notify("Catalog item updated successfully.");
      return;
    }

    const newProduct: MedicineProduct = {
      ...input,
      id: `MED-${Date.now().toString().slice(-4)}`,
      batches: [],
      archived: false,
      updatedAt: "Just now",
    };
    setProducts((current) => [newProduct, ...current]);
    try {
      fetch("/api/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newProduct),
      });
    } catch {}
    recordActivity("Catalog item added", `${newProduct.id} · ${newProduct.name}`);
    notify("Catalog item added to dispensary inventory.");
  }

  function handleArchiveProduct(id: string) {
    const product = products.find((item) => item.id === id);
    if (!product) {
      notify("That catalog item is no longer available.", "info");
      return;
    }
    if (getOnHandQuantity(product) > 0) {
      notify("Resolve existing batch quantities before archiving this catalog item.", "info");
      return;
    }
    const archived: MedicineProduct = { ...product, archived: true, updatedAt: "Just now" };
    setProducts((current) => current.map((item) => (item.id === id ? archived : item)));
    try {
      fetch("/api/inventory", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(archived),
      });
    } catch {}
    recordActivity("Catalog item archived", `${product.id} · ${product.name}`);
    notify("Catalog item archived.");
  }

  function handleReceiveStock(input: StockReceiptInput) {
    const product = products.find((item) => item.id === input.productId && !item.archived);
    if (!product) {
      notify("The selected catalog item is no longer active.", "info");
      return;
    }
    if (!Number.isSafeInteger(input.quantity) || input.quantity <= 0) {
      notify("Stock quantity must be a positive whole number.", "info");
      return;
    }
    if (!isValidFutureExpiry(input.expiryDate)) {
      notify("Batch expiry must be a valid date that is not in the past.", "info");
      return;
    }
    if (product.batches.some((batch) => batch.batchNumber.toLocaleLowerCase() === input.batchNumber.toLocaleLowerCase())) {
      notify("That batch number already exists for this catalog item.", "info");
      return;
    }

    const batch = createStockBatch(
      {
        batchNumber: input.batchNumber,
        quantity: input.quantity,
        expiryDate: input.expiryDate,
        storageType: input.storageType,
      },
      `BATCH-${crypto.randomUUID()}`,
      new Date().toISOString().slice(0, 10),
    );
    const updatedProduct: MedicineProduct = {
      ...product,
      batches: [...product.batches, batch],
      updatedAt: "Just now",
    };
    setProducts((current) => current.map((item) => (item.id === product.id ? updatedProduct : item)));
    try {
      fetch("/api/inventory", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedProduct),
      });
    } catch {}
    recordActivity("Stock batch received", `${product.name} · ${input.quantity} units · ${input.reason}`);
    notify(`Recorded ${input.quantity} units into batch ${input.batchNumber}.`);
  }

  function handleAcknowledgeAlert(alertId: string) {
    setAcknowledgedAlertIds((current) => (current.includes(alertId) ? current : [...current, alertId]));
    recordActivity("Alert reviewed", `${alertId} · Acknowledged in dispensary session`);
    notify("Inventory alert marked as reviewed.");
  }

  function handleCollectPickup(pickupId: string) {
    const pickup = pickups.find((item) => item.id === pickupId);
    if (!pickup || pickup.status !== "ready-for-pickup") {
      notify("Only reservations marked ready for pickup can be collected.", "info");
      return;
    }
    const order = orders.find((item) => item.id === pickup.orderId);
    if (!order) {
      notify("The associated order could not be found.", "info");
      return;
    }
    try {
      const fulfilledOrder = transitionOrder(order, "fulfilled");
      const updatedPickup: CounterReservation = { ...pickup, status: "collected" };
      setOrders((current) => current.map((item) => (item.id === order.id ? fulfilledOrder : item)));
      setPickups((current) => current.map((item) => (item.id === pickup.id ? updatedPickup : item)));
      try {
        fetch("/api/orders", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(fulfilledOrder),
        });
        fetch("/api/reservations", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind: "pickup", item: updatedPickup }),
        });
      } catch {}
      recordActivity("Counter pickup collected", `${pickup.token} · ${pickup.patientReference}`);
      notify(`Pickup ${pickup.token} recorded as collected.`);
    } catch (error) {
      notify(error instanceof Error ? error.message : "The pickup could not be recorded.", "info");
    }
  }

  function handleDeliveryHandoff(deliveryId: string) {
    const delivery = deliveries.find((item) => item.id === deliveryId);
    if (!delivery || delivery.status !== "preparing") {
      notify("Only deliveries in preparation can be handed off.", "info");
      return;
    }
    const updatedDelivery: DeliveryAssignment = {
      ...delivery,
      status: "handed-to-partner",
      updatedAt: "Just now",
    };
    setDeliveries((current) => current.map((item) => (item.id === deliveryId ? updatedDelivery : item)));
    try {
      fetch("/api/reservations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "delivery", item: updatedDelivery }),
      });
    } catch {}
    recordActivity("Courier handoff recorded", `${delivery.id} · Handed to partner`);
    notify(`Dispatch ${delivery.id} handed to courier partner.`);
  }

  async function handleClearWorkspace() {
    try {
      await fetch("/api/clear", { method: "POST" });
    } catch {}
    setOrders([]);
    setProducts([]);
    setPickups([]);
    setDeliveries([]);
    setActivity([]);
    setAcknowledgedAlertIds([]);
    setSelectedOrderId(null);
    notify("Workspace records cleared.");
  }

  function renderActivePage() {
    switch (activePage) {
      case "orders":
        return (
          <OrdersPage
            orders={filteredOrders}
            onReview={setSelectedOrderId}
            onNewOrder={() => setOverlay({ kind: "new-order" })}
          />
        );
      case "quotes":
        return <QuotesPage orders={filteredOrders} onReview={setSelectedOrderId} />;
      case "inventory":
        return (
          <InventoryPage
            products={products}
            globalQuery={query}
            density={density}
            onToggleDensity={() => setDensity((d) => (d === "comfortable" ? "compact" : "comfortable"))}
            onSaveProduct={handleSaveProduct}
            onArchive={handleArchiveProduct}
            onReceiveStock={handleReceiveStock}
          />
        );
      case "reservations":
        return (
          <ReservationsPage
            reservations={pickups}
            deliveries={deliveries}
            orders={orders}
            onReview={setSelectedOrderId}
            onCollect={handleCollectPickup}
            onHandoff={handleDeliveryHandoff}
          />
        );
      case "alerts":
        return (
          <AlertsPage
            alerts={alerts}
            products={products}
            onAcknowledge={handleAcknowledgeAlert}
            onNavigate={navigate}
          />
        );
      case "analytics":
        return <AnalyticsPage orders={orders} products={products} alerts={alerts} />;
      case "fulfilment":
        return (
          <FulfilmentPage
            orders={filteredOrders}
            onReview={setSelectedOrderId}
            onAdvance={(orderId, nextStatus) => handleTransition(orderId, nextStatus)}
          />
        );
      case "settings":
        return (
          <SettingsPage
            settingsToggles={settingsToggles}
            onToggleSetting={(key, title, value) => {
              setSettingsToggles((current) => ({ ...current, [key]: value }));
              notify(`${title} ${value ? "enabled" : "disabled"} successfully.`);
            }}
            showLoadingPreview={showLoadingPreview}
            onPreviewLoading={previewLoading}
            onClearWorkspace={handleClearWorkspace}
            onShowAccessInfo={() =>
              setOverlay({
                kind: "info",
                title: "Workspace access",
                body: "Pharmacy workflows enforce role-based separation between clinical review, patient quote approval, stock reservation, and physical handoff.",
                result: "Role-based dispensary permissions active.",
              })
            }
          />
        );
      default:
        return (
          <OverviewPage
            orders={orders}
            recentOrders={filteredOrders}
            products={products}
            pickups={pickups}
            deliveries={deliveries}
            activity={activity}
            facilityReadings={initialFacilityReadings}
            alerts={alerts}
            onReview={setSelectedOrderId}
            onNavigate={navigate}
            onCollectPickup={handleCollectPickup}
            onNewOrder={() => setOverlay({ kind: "new-order" })}
          />
        );
    }
  }

  if (!signedIn) {
    return (
      <div className="portal-root" data-theme={theme} style={{ colorScheme: theme }}>
        <SignInScreen
          onEnter={(nextRole) => {
            setRole(nextRole);
            setSignedIn(true);
            setActivePage("overview");
          }}
          portalName="MediPath Pharmacy"
          portalSubtitle="PHARMACY OS & ERP"
          currentTheme={theme}
          onToggleTheme={() => setTheme((current) => (current === "light" ? "dark" : "light"))}
        />
      </div>
    );
  }

  return (
    <>
      <PortalShell
        activePage={activePage}
        onNavigate={navigate}
        query={query}
        onQueryChange={setQuery}
        reviewCount={orders.filter((order) => order.status === "review-needed").length}
        alertCount={alerts.length}
        orders={orders}
        products={products}
        pickups={pickups}
        onOpenOrder={setSelectedOrderId}
        onNewOrder={() => setOverlay({ kind: "new-order" })}
        onOpenNotifications={() =>
          setOverlay({
            kind: "info",
            title: "Notifications",
            body: alerts.length
              ? `There are ${alerts.length} open inventory signals requiring review.`
              : "No urgent alerts or dispensary reminders at this time.",
            result: "System operational.",
          })
        }
        theme={theme}
        onToggleTheme={() => setTheme((current) => (current === "light" ? "dark" : "light"))}
        density={density}
        onToggleDensity={() => setDensity((d) => (d === "comfortable" ? "compact" : "comfortable"))}
        role={role}
        isOffline={isOffline}
        onSignOut={() => {
          setSignedIn(false);
          setActivePage("overview");
          setSelectedOrderId(null);
          setQuery("");
        }}
        mainRef={mainRef}
      >
        {renderActivePage()}
      </PortalShell>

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

      {overlay?.kind === "new-order" && (
        <NewOrderDialog
          products={products.filter((product) => !product.archived)}
          onClose={closeOverlay}
          onCreate={handleCreateOrder}
        />
      )}

      {overlay?.kind === "info" && (
        <DialogFrame title={overlay.title} onClose={closeOverlay}>
          <div className="modal-body">
            <p className="detail-note detail-note-plain">
              {overlay.body}
              <br />
              <br />
              {overlay.result}
            </p>
            <div className="modal-actions">
              <Button variant="primary" onClick={closeOverlay}>Close</Button>
            </div>
          </div>
        </DialogFrame>
      )}

      <div className="toast-region" aria-live="polite" aria-atomic="true">
        {toast && (
          <div className={`toast${toast.tone === "info" ? " toast-info" : ""}`} role="status">
            {toast.text}
          </div>
        )}
      </div>
    </>
  );
}

function NewOrderDialog({
  products,
  onClose,
  onCreate,
}: {
  products: MedicineProduct[];
  onClose: () => void;
  onCreate: (input: {
    patientReference: string;
    prescriptionReference: string;
    prescriberLabel: string;
    catalogProductId: string;
    itemLabel: string;
    quantity: number;
    unit: string;
  }) => void;
}) {
  const [patientReference, setPatientReference] = useState("");
  const [prescriptionReference, setPrescriptionReference] = useState("");
  const [prescriberLabel, setPrescriberLabel] = useState("");
  const [selectedProductId, setSelectedProductId] = useState(products[0]?.id ?? "");
  const [customItem, setCustomItem] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [unit, setUnit] = useState(products[0]?.unit ?? "units");
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const qty = Number(quantity);
    const chosenProduct = products.find((product) => product.id === selectedProductId);
    const itemLabel = chosenProduct ? chosenProduct.name : customItem.trim();
    if (!patientReference.trim() || !prescriptionReference.trim() || !prescriberLabel.trim() || !itemLabel) {
      setError("Complete patient reference, prescription ID, prescriber, and medication item.");
      return;
    }
    if (!Number.isSafeInteger(qty) || qty <= 0) {
      setError("Quantity must be a positive whole number.");
      return;
    }
    onCreate({
      patientReference: patientReference.trim(),
      prescriptionReference: prescriptionReference.trim(),
      prescriberLabel: prescriberLabel.trim(),
      catalogProductId: chosenProduct?.id ?? "UNMAPPED",
      itemLabel,
      quantity: qty,
      unit: chosenProduct?.unit ?? (unit.trim() || "units"),
    });
  }

  return (
    <DialogFrame
      title="Log incoming prescription order"
      description="Record a prescription request for pharmacist review and quote preparation."
      onClose={onClose}
    >
      <form className="modal-body" onSubmit={submit}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div className="form-field">
            <label htmlFor="ord-patient">Patient reference</label>
            <input
              id="ord-patient"
              required
              placeholder="e.g. PT-1001"
              value={patientReference}
              onChange={(event) => setPatientReference(event.target.value)}
              autoFocus
            />
          </div>
          <div className="form-field">
            <label htmlFor="ord-rx">Prescription reference</label>
            <input
              id="ord-rx"
              required
              placeholder="e.g. RX-2041"
              value={prescriptionReference}
              onChange={(event) => setPrescriptionReference(event.target.value)}
            />
          </div>
        </div>
        <div className="form-field">
          <label htmlFor="ord-prescriber">Prescribing clinician</label>
          <input
            id="ord-prescriber"
            required
            placeholder="e.g. Dr. Maya Chen"
            value={prescriberLabel}
            onChange={(event) => setPrescriberLabel(event.target.value)}
          />
        </div>
        {products.length > 0 ? (
          <div className="form-field">
            <label htmlFor="ord-product">Catalog medication</label>
            <select
              id="ord-product"
              value={selectedProductId}
              onChange={(event) => {
                setSelectedProductId(event.target.value);
                const found = products.find((p) => p.id === event.target.value);
                if (found) setUnit(found.unit);
              }}
            >
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} ({product.id})
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="form-field">
            <label htmlFor="ord-custom-item">Medication name</label>
            <input
              id="ord-custom-item"
              required
              placeholder="Enter prescribed medication"
              value={customItem}
              onChange={(event) => setCustomItem(event.target.value)}
            />
          </div>
        )}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div className="form-field">
            <label htmlFor="ord-qty">Quantity</label>
            <input
              id="ord-qty"
              type="number"
              min="1"
              step="1"
              required
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="ord-unit">Unit</label>
            <input
              id="ord-unit"
              required
              value={unit}
              onChange={(event) => setUnit(event.target.value)}
            />
          </div>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit">
            <Plus /> Log order
          </Button>
        </div>
      </form>
    </DialogFrame>
  );
}
