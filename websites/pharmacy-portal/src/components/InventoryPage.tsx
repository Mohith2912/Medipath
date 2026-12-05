"use client";

import { useMemo, useState } from "react";
import {
  Archive,
  Boxes,
  ClipboardPlus,
  LayoutGrid,
  List,
  PackagePlus,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  X,
} from "lucide-react";
import type { FormEvent } from "react";
import type {
  MedicineCategory,
  MedicineInput,
  MedicineProduct,
  StockReceiptInput,
  StorageType,
} from "../domain/types";
import { getAvailableQuantity, getOnHandQuantity } from "../domain/inventory";
import { SectionHeading } from "./ui";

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
  onSaveProduct: (id: string | null, input: MedicineInput) => void;
  onArchive: (id: string) => void;
  onReceiveStock: (input: StockReceiptInput) => void;
};

export function InventoryPage({ products, onSaveProduct, onArchive, onReceiveStock }: Props) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All categories");
  const [view, setView] = useState<"grid" | "table">("table");
  const [editorProduct, setEditorProduct] = useState<MedicineProduct | null | undefined>(undefined);
  const [stockProduct, setStockProduct] = useState<MedicineProduct | null>(null);

  const visibleProducts = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    return products.filter((product) => {
      if (product.archived || (category !== "All categories" && product.category !== category)) return false;
      return !normalized || [product.id, product.name, product.manufacturer, product.category, ...product.batches.map((batch) => batch.batchNumber)]
        .join(" ")
        .toLocaleLowerCase()
        .includes(normalized);
    });
  }, [products, query, category]);

  return (
    <>
      <SectionHeading
        eyebrow="SYNTHETIC CATALOG"
        title="Inventory"
        description="Manage example catalog items, batches, and expiry details. All changes remain in this browser session."
        action={<button className="primary-button" type="button" onClick={() => setEditorProduct(null)}><Plus aria-hidden="true" /> Add catalog item</button>}
      />
      <div className="inventory-warning"><ShieldAlert aria-hidden="true" /><span><strong>Demo ledger only.</strong> Stock entries, counts, and pricing are not connected to a pharmacy system and cannot reserve or fulfil real orders.</span></div>
      <section className="panel inventory-manager">
        <div className="inventory-toolbar">
          <label className="inventory-search"><Search aria-hidden="true" /><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search item, category, batch..." aria-label="Search synthetic inventory" /></label>
          <label className="filter-select"><span className="sr-only">Filter category</span><select value={category} onChange={(event) => setCategory(event.target.value)}><option>All categories</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
          <div className="view-toggle" role="group" aria-label="Inventory view">
            <button type="button" className={view === "table" ? "is-selected" : ""} onClick={() => setView("table")} aria-pressed={view === "table"} aria-label="Table view"><List aria-hidden="true" /></button>
            <button type="button" className={view === "grid" ? "is-selected" : ""} onClick={() => setView("grid")} aria-pressed={view === "grid"} aria-label="Grid view"><LayoutGrid aria-hidden="true" /></button>
          </div>
        </div>
        <div className="inventory-results-heading"><div><span className="section-eyebrow">CATALOG RECORDS</span><h2>{visibleProducts.length} {visibleProducts.length === 1 ? "item" : "items"}</h2></div><span className="readonly-pill">LOCAL DEMO</span></div>
        {visibleProducts.length ? view === "table" ? (
          <div className="table-scroll">
            <table className="order-table inventory-table">
              <thead><tr><th scope="col">Item</th><th scope="col">Category</th><th scope="col">Available / on hand</th><th scope="col">Reorder point</th><th scope="col">Nearest expiry</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>{visibleProducts.map((product) => <tr key={product.id}>
                <td><strong>{product.name}</strong><small className="table-subtext">{product.id} · {product.manufacturer}</small></td>
                <td>{product.category}</td>
                <td className="tabular">{getAvailableQuantity(product)} / {getOnHandQuantity(product)} <small className="table-subtext">{product.unit}</small></td>
                <td className="tabular">{product.reorderPoint}</td>
                <td>{nearestExpiry(product)}</td>
                <td><div className="inventory-row-actions"><button type="button" className="icon-button" onClick={() => setStockProduct(product)} aria-label={`Receive stock for ${product.name}`} title="Receive stock"><PackagePlus aria-hidden="true" /></button><button type="button" className="icon-button" onClick={() => setEditorProduct(product)} aria-label={`Edit ${product.name}`} title="Edit"><Pencil aria-hidden="true" /></button><button type="button" className="icon-button archive-action" onClick={() => onArchive(product.id)} aria-label={`Archive ${product.name}`} title="Archive"><Archive aria-hidden="true" /></button></div></td>
              </tr>)}</tbody>
            </table>
          </div>
        ) : (
          <div className="inventory-card-grid">{visibleProducts.map((product) => (
            <article className="inventory-item-card" key={product.id}>
              <div className="inventory-item-card-top"><span className="inventory-product-icon"><Boxes aria-hidden="true" /></span><span className="inventory-category-pill">{product.category}</span></div>
              <h3>{product.name}</h3><p>{product.manufacturer} · {product.id}</p>
              <div className="inventory-card-stats"><span><small>Available</small><strong>{getAvailableQuantity(product)} {product.unit}</strong></span><span><small>On hand</small><strong>{getOnHandQuantity(product)} {product.unit}</strong></span></div>
              <p className="inventory-nearest-expiry">Nearest expiry <strong>{nearestExpiry(product)}</strong></p>
              <div className="inventory-card-actions"><button type="button" className="secondary-button" onClick={() => setStockProduct(product)}><PackagePlus aria-hidden="true" /> Receive stock</button><button type="button" className="icon-button" onClick={() => setEditorProduct(product)} aria-label={`Edit ${product.name}`}><Pencil aria-hidden="true" /></button><button type="button" className="icon-button archive-action" onClick={() => onArchive(product.id)} aria-label={`Archive ${product.name}`}><Archive aria-hidden="true" /></button></div>
            </article>
          ))}</div>
        ) : <div className="empty-state"><Boxes aria-hidden="true" /><strong>No catalog items match</strong><span>Try a different search or category.</span></div>}
      </section>
      {editorProduct !== undefined && <MedicineEditor product={editorProduct} onClose={() => setEditorProduct(undefined)} onSave={onSaveProduct} />}
      {stockProduct && <StockReceiptDialog product={stockProduct} onClose={() => setStockProduct(null)} onReceive={onReceiveStock} />}
    </>
  );
}

function nearestExpiry(product: MedicineProduct): string {
  const nearest = product.batches.filter((batch) => batch.quantity > 0).sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))[0];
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
    <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="review-dialog inventory-dialog" role="dialog" aria-modal="true" aria-labelledby="medicine-editor-title">
        <header className="dialog-header"><div><span className="section-eyebrow">SYNTHETIC CATALOG</span><h2 id="medicine-editor-title">{product ? "Edit item" : "Add catalog item"}</h2><p>No live inventory is changed.</p></div><button type="button" className="icon-button" onClick={onClose} aria-label="Close editor"><X aria-hidden="true" /></button></header>
        <form className="inventory-form" onSubmit={submit}>
          <label>Item name<input required value={name} onChange={(event) => setName(event.target.value)} autoFocus /></label>
          <label>Manufacturer<input required value={manufacturer} onChange={(event) => setManufacturer(event.target.value)} /></label>
          <label>Category<select value={category} onChange={(event) => setCategory(event.target.value as MedicineCategory)}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
          <div className="inventory-form-row"><label>Unit<input required value={unit} onChange={(event) => setUnit(event.target.value)} /></label><label>Unit price (₹)<input type="number" min="0" step="0.01" required value={price} onChange={(event) => setPrice(event.target.value)} /></label></div>
          <label>Reorder point<input type="number" min="0" step="1" required value={reorderPoint} onChange={(event) => setReorderPoint(event.target.value)} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <footer className="dialog-footer"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button"><ClipboardPlus aria-hidden="true" /> Save item</button></footer>
        </form>
      </section>
    </div>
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
  const [reason, setReason] = useState("Sample stock receipt");
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsedQuantity = Number(quantity);
    if (!batchNumber.trim() || !reason.trim() || !Number.isSafeInteger(parsedQuantity) || parsedQuantity <= 0 || !expiryDate) {
      setError("Enter a batch, a positive whole-number quantity, an expiry date, and a reason.");
      return;
    }
    onReceive({ productId: product.id, batchNumber: batchNumber.trim(), quantity: parsedQuantity, expiryDate, storageType, reason: reason.trim() });
    onClose();
  }

  return (
    <div className="dialog-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="review-dialog inventory-dialog" role="dialog" aria-modal="true" aria-labelledby="stock-receipt-title">
        <header className="dialog-header"><div><span className="section-eyebrow">LOCAL DEMO STOCK</span><h2 id="stock-receipt-title">Receive sample batch</h2><p>{product.name} · {product.id}</p></div><button type="button" className="icon-button" onClick={onClose} aria-label="Close stock receipt"><X aria-hidden="true" /></button></header>
        <form className="inventory-form" onSubmit={submit}>
          <label>Batch number<input required value={batchNumber} onChange={(event) => setBatchNumber(event.target.value)} autoFocus /></label>
          <div className="inventory-form-row"><label>Quantity<input type="number" min="1" step="1" required value={quantity} onChange={(event) => setQuantity(event.target.value)} /></label><label>Expiry date<input type="date" required value={expiryDate} onChange={(event) => setExpiryDate(event.target.value)} /></label></div>
          <label>Storage type<select value={storageType} onChange={(event) => setStorageType(event.target.value as StorageType)}><option value="ambient">Ambient</option><option value="temperature-controlled">Temperature-controlled</option></select></label>
          <label>Receipt note<input required value={reason} onChange={(event) => setReason(event.target.value)} /></label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <p className="subtle-note">This local sample entry is not an audited stock-ledger transaction.</p>
          <footer className="dialog-footer"><button type="button" className="secondary-button" onClick={onClose}>Cancel</button><button type="submit" className="primary-button"><PackagePlus aria-hidden="true" /> Record sample receipt</button></footer>
        </form>
      </section>
    </div>
  );
}
