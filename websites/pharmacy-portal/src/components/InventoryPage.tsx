"use client";

import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import {
  Archive,
  Boxes,
  ClipboardPlus,
  PackagePlus,
  Pencil,
  Plus,
  Rows,
} from "lucide-react";
import type {
  MedicineCategory,
  MedicineInput,
  MedicineProduct,
  StockReceiptInput,
  StorageType,
} from "../domain/types";
import { getAvailableQuantity, getOnHandQuantity } from "../domain/inventory";
import { formatMoney } from "../domain/order-workflow";
import { Button, DialogFrame, IconButton, PageHeading, StatusBadge } from "./ui";

const categories: MedicineCategory[] = [
  "Antibiotic",
  "Analgesic",
  "Cardiac",
  "Antidiabetic",
  "Gastro",
  "Respiratory",
  "Supplement",
  "Topical",
  "Other",
];

type Props = {
  products: MedicineProduct[];
  globalQuery: string;
  density: "comfortable" | "compact";
  onToggleDensity: () => void;
  onSaveProduct: (id: string | null, input: MedicineInput) => void;
  onArchive: (id: string) => void;
  onReceiveStock: (input: StockReceiptInput) => void;
};

export function InventoryPage({
  products,
  globalQuery,
  density,
  onToggleDensity,
  onSaveProduct,
  onArchive,
  onReceiveStock,
}: Props) {
  const [category, setCategory] = useState("All categories");
  const [view, setView] = useState<"table" | "grid">("table");
  const [editorProduct, setEditorProduct] = useState<MedicineProduct | null | undefined>(undefined);
  const [stockProduct, setStockProduct] = useState<MedicineProduct | null>(null);

  const visibleProducts = useMemo(() => {
    const normalized = globalQuery.trim().toLocaleLowerCase();
    return products.filter((product) => {
      if (product.archived || (category !== "All categories" && product.category !== category)) return false;
      return (
        !normalized ||
        [product.id, product.name, product.manufacturer, product.category, ...product.batches.map((batch) => batch.batchNumber)]
          .join(" ")
          .toLocaleLowerCase()
          .includes(normalized)
      );
    });
  }, [products, globalQuery, category]);

  return (
    <>
      <PageHeading
        eyebrow="WORKSPACE · INVENTORY"
        title="Dispensary inventory"
        subtitle="Manage active catalog items, batch quantities, and expiry tracking."
        actions={
          <Button variant="primary" onClick={() => setEditorProduct(null)}>
            <Plus /> Add catalog item
          </Button>
        }
      />

      <div className="panel">
        <div className="table-controls">
          <div className="filter-row">
            <select
              className="filter-select"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              aria-label="Filter inventory by category"
            >
              <option>All categories</option>
              {categories.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
            <span className="table-count">{visibleProducts.length} catalog items</span>
          </div>
          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            <button
              type="button"
              className="density-toggle-btn"
              onClick={onToggleDensity}
              title="Toggle table density"
            >
              <Rows /> {density === "compact" ? "Compact view" : "Comfortable view"}
            </button>
            <div className="view-switch" role="group" aria-label="Inventory view">
              <button type="button" aria-pressed={view === "table"} onClick={() => setView("table")}>Table</button>
              <button type="button" aria-pressed={view === "grid"} onClick={() => setView("grid")}>Grid</button>
            </div>
          </div>
        </div>

        {visibleProducts.length ? (
          view === "table" ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Item</th>
                    <th scope="col">Category</th>
                    <th scope="col">Unit price</th>
                    <th scope="col">Available / on hand</th>
                    <th scope="col">Reorder point</th>
                    <th scope="col">Nearest expiry</th>
                    <th scope="col"><span className="visually-hidden">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {visibleProducts.map((product) => {
                    const available = getAvailableQuantity(product);
                    const onHand = getOnHandQuantity(product);
                    const isLow = available < product.reorderPoint;
                    return (
                      <tr key={product.id}>
                        <td>
                          <span className="cell-primary">{product.name}</span>
                          <span className="cell-secondary">{product.id} · {product.manufacturer}</span>
                        </td>
                        <td>{product.category}</td>
                        <td className="tabular">{formatMoney(product.unitPriceMinor)}</td>
                        <td className="tabular">
                          <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                            <span>{available} / {onHand} {product.unit}</span>
                            {isLow && <StatusBadge label="Low" kind="stale" />}
                          </span>
                        </td>
                        <td className="tabular">{product.reorderPoint}</td>
                        <td>{nearestExpiry(product)}</td>
                        <td>
                          <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end" }}>
                            <IconButton label={`Receive stock for ${product.name}`} title="Receive stock" onClick={() => setStockProduct(product)}>
                              <PackagePlus />
                            </IconButton>
                            <IconButton label={`Edit ${product.name}`} title="Edit item" onClick={() => setEditorProduct(product)}>
                              <Pencil />
                            </IconButton>
                            <IconButton label={`Archive ${product.name}`} title="Archive item" onClick={() => onArchive(product.id)}>
                              <Archive />
                            </IconButton>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="inventory-card-grid">
              {visibleProducts.map((product) => (
                <article className="inventory-item-card" key={product.id}>
                  <div className="inventory-item-card-top">
                    <span className="metric-icon" style={{ width: 34, height: 34, flex: "0 0 34px", borderRadius: 10 }}>
                      <Boxes aria-hidden="true" style={{ width: 16, height: 16 }} />
                    </span>
                    <StatusBadge label={product.category} kind="current" />
                  </div>
                  <h3>{product.name}</h3>
                  <p>{product.manufacturer} · {product.id}</p>
                  <div className="inventory-card-stats">
                    <span>
                      <small>Available</small>
                      <strong>{getAvailableQuantity(product)} {product.unit}</strong>
                    </span>
                    <span>
                      <small>On hand</small>
                      <strong>{getOnHandQuantity(product)} {product.unit}</strong>
                    </span>
                  </div>
                  <p>Nearest expiry: <strong>{nearestExpiry(product)}</strong></p>
                  <div className="inventory-card-actions">
                    <Button onClick={() => setStockProduct(product)}>
                      <PackagePlus aria-hidden="true" /> Receive
                    </Button>
                    <IconButton label={`Edit ${product.name}`} onClick={() => setEditorProduct(product)}>
                      <Pencil />
                    </IconButton>
                    <IconButton label={`Archive ${product.name}`} onClick={() => onArchive(product.id)}>
                      <Archive />
                    </IconButton>
                  </div>
                </article>
              ))}
            </div>
          )
        ) : (
          <div className="empty-state">
            <strong>No catalog items yet</strong>
            <span>Add a catalog item to start tracking dispensary batches and stock levels.</span>
          </div>
        )}
      </div>

      {editorProduct !== undefined && (
        <MedicineEditor
          product={editorProduct}
          onClose={() => setEditorProduct(undefined)}
          onSave={onSaveProduct}
        />
      )}
      {stockProduct && (
        <StockReceiptDialog
          product={stockProduct}
          onClose={() => setStockProduct(null)}
          onReceive={onReceiveStock}
        />
      )}
    </>
  );
}

function nearestExpiry(product: MedicineProduct): string {
  const nearest = product.batches
    .filter((batch) => batch.quantity > 0)
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))[0];
  return nearest ? nearest.expiryDate : "No batches";
}

function MedicineEditor({
  product,
  onClose,
  onSave,
}: {
  product: MedicineProduct | null;
  onClose: () => void;
  onSave: Props["onSaveProduct"];
}) {
  const [name, setName] = useState(product?.name ?? "");
  const [manufacturer, setManufacturer] = useState(product?.manufacturer ?? "");
  const [category, setCategory] = useState<MedicineCategory>(product?.category ?? "Other");
  const [unit, setUnit] = useState(product?.unit ?? "unit");
  const [price, setPrice] = useState(product ? (product.unitPriceMinor / 100).toFixed(2) : "");
  const [reorderPoint, setReorderPoint] = useState(String(product?.reorderPoint ?? 0));
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedPrice = Number(price);
    const parsedReorderPoint = Number(reorderPoint);
    if (!name.trim() || !manufacturer.trim() || !unit.trim()) {
      setError("Enter an item name, manufacturer, and unit.");
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0 || !Number.isSafeInteger(Math.round(parsedPrice * 100))) {
      setError("Enter a valid non-negative unit price.");
      return;
    }
    if (!Number.isSafeInteger(parsedReorderPoint) || parsedReorderPoint < 0) {
      setError("Reorder point must be a non-negative whole number.");
      return;
    }
    onSave(product?.id ?? null, {
      name: name.trim(),
      manufacturer: manufacturer.trim(),
      category,
      unit: unit.trim(),
      unitPriceMinor: Math.round(parsedPrice * 100),
      reorderPoint: parsedReorderPoint,
    });
    onClose();
  }

  return (
    <DialogFrame
      title={product ? "Edit catalog item" : "Add catalog item"}
      description="Configure dispensary item metadata, unit pricing, and reorder threshold."
      onClose={onClose}
    >
      <form className="modal-body" onSubmit={submit}>
        <div className="form-field">
          <label htmlFor="med-name">Item name</label>
          <input id="med-name" required value={name} onChange={(event) => setName(event.target.value)} autoFocus />
        </div>
        <div className="form-field">
          <label htmlFor="med-manufacturer">Manufacturer</label>
          <input id="med-manufacturer" required value={manufacturer} onChange={(event) => setManufacturer(event.target.value)} />
        </div>
        <div className="form-field">
          <label htmlFor="med-category">Category</label>
          <select id="med-category" value={category} onChange={(event) => setCategory(event.target.value as MedicineCategory)}>
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div className="form-field">
            <label htmlFor="med-unit">Unit</label>
            <input id="med-unit" required value={unit} onChange={(event) => setUnit(event.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="med-price">Unit price (₹)</label>
            <input id="med-price" type="number" min="0" step="0.01" required value={price} onChange={(event) => setPrice(event.target.value)} />
          </div>
        </div>
        <div className="form-field">
          <label htmlFor="med-reorder">Reorder point</label>
          <input id="med-reorder" type="number" min="0" step="1" required value={reorderPoint} onChange={(event) => setReorderPoint(event.target.value)} />
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit">
            <ClipboardPlus aria-hidden="true" /> Save item
          </Button>
        </div>
      </form>
    </DialogFrame>
  );
}

function StockReceiptDialog({
  product,
  onClose,
  onReceive,
}: {
  product: MedicineProduct;
  onClose: () => void;
  onReceive: Props["onReceiveStock"];
}) {
  const [batchNumber, setBatchNumber] = useState("");
  const [quantity, setQuantity] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const [storageType, setStorageType] = useState<StorageType>("ambient");
  const [reason, setReason] = useState("Supplier stock receipt");
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedQuantity = Number(quantity);
    if (!batchNumber.trim() || !reason.trim() || !Number.isSafeInteger(parsedQuantity) || parsedQuantity <= 0 || !expiryDate) {
      setError("Enter a batch number, positive whole-number quantity, expiry date, and receipt note.");
      return;
    }
    onReceive({
      productId: product.id,
      batchNumber: batchNumber.trim(),
      quantity: parsedQuantity,
      expiryDate,
      storageType,
      reason: reason.trim(),
    });
    onClose();
  }

  return (
    <DialogFrame
      title="Receive stock batch"
      description={`${product.name} · ${product.id}`}
      onClose={onClose}
    >
      <form className="modal-body" onSubmit={submit}>
        <div className="form-field">
          <label htmlFor="batch-number">Batch number</label>
          <input id="batch-number" required value={batchNumber} onChange={(event) => setBatchNumber(event.target.value)} autoFocus />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
          <div className="form-field">
            <label htmlFor="batch-qty">Quantity</label>
            <input id="batch-qty" type="number" min="1" step="1" required value={quantity} onChange={(event) => setQuantity(event.target.value)} />
          </div>
          <div className="form-field">
            <label htmlFor="batch-expiry">Expiry date</label>
            <input id="batch-expiry" type="date" required value={expiryDate} onChange={(event) => setExpiryDate(event.target.value)} />
          </div>
        </div>
        <div className="form-field">
          <label htmlFor="batch-storage">Storage type</label>
          <select id="batch-storage" value={storageType} onChange={(event) => setStorageType(event.target.value as StorageType)}>
            <option value="ambient">Ambient</option>
            <option value="temperature-controlled">Temperature-controlled</option>
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="batch-note">Receipt note</label>
          <input id="batch-note" required value={reason} onChange={(event) => setReason(event.target.value)} />
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="modal-actions">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit">
            <PackagePlus aria-hidden="true" /> Record receipt
          </Button>
        </div>
      </form>
    </DialogFrame>
  );
}
