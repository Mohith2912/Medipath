"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  Bell,
  Boxes,
  ClipboardList,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Rows,
  Search,
  Sun,
} from "lucide-react";
import { navItems } from "../domain/data";
import type { CounterReservation, MedicineProduct, PageId, PharmacyOrder } from "../domain/types";
import type { PharmacyRole } from "./SignInScreen";
import { Button, IconButton } from "./ui";

const navCategories: Array<{
  category: string;
  items: PageId[];
}> = [
  {
    category: "Dispensary Operations",
    items: ["overview", "orders", "quotes", "fulfilment"],
  },
  {
    category: "Inventory & Logistics",
    items: ["inventory", "reservations", "alerts"],
  },
  {
    category: "Reporting & Settings",
    items: ["analytics", "settings"],
  },
];

const roleLabels: Record<PharmacyRole, string> = {
  pharmacist: "Lead Pharmacist",
  technician: "Pharmacy Tech",
};

export function PortalShell({
  activePage,
  onNavigate,
  children,
  query,
  onQueryChange,
  reviewCount,
  alertCount,
  orders,
  products,
  pickups,
  onOpenOrder,
  onNewOrder,
  onOpenNotifications,
  theme,
  onToggleTheme,
  density,
  onToggleDensity,
  role,
  isOffline,
  onSignOut,
  mainRef,
}: {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  children: ReactNode;
  query: string;
  onQueryChange: (value: string) => void;
  reviewCount: number;
  alertCount: number;
  orders: PharmacyOrder[];
  products: MedicineProduct[];
  pickups: CounterReservation[];
  onOpenOrder: (orderId: string) => void;
  onNewOrder: () => void;
  onOpenNotifications: () => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  density: "comfortable" | "compact";
  onToggleDensity: () => void;
  role: PharmacyRole;
  isOffline: boolean;
  onSignOut: () => void;
  mainRef: React.RefObject<HTMLElement | null>;
}) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if (
        (event.key.toLowerCase() === "k" && (event.metaKey || event.ctrlKey)) ||
        (event.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName ?? ""))
      ) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, []);

  const currentTitle = navItems.find((item) => item.id === activePage)?.label ?? "Overview";
  const searchTerm = query.trim().toLowerCase();
  const globalSearchResults = searchTerm
    ? [
        ...orders
          .filter((item) => `${item.id} ${item.patientReference} ${item.prescriptionReference} ${item.status}`.toLowerCase().includes(searchTerm))
          .map((item) => ({
            kind: "order" as const,
            id: item.id,
            title: item.id,
            detail: `${item.patientReference} · ${item.prescriptionReference}`,
          })),
        ...products
          .filter((item) => !item.archived && `${item.name} ${item.id} ${item.category} ${item.manufacturer}`.toLowerCase().includes(searchTerm))
          .map((item) => ({
            kind: "product" as const,
            id: item.id,
            title: item.name,
            detail: `${item.category} · ${item.id}`,
          })),
        ...pickups
          .filter((item) => `${item.token} ${item.patientReference} ${item.orderId}`.toLowerCase().includes(searchTerm))
          .map((item) => ({
            kind: "pickup" as const,
            id: item.orderId,
            title: item.token,
            detail: `${item.patientReference} · Pickup ${item.pickupAt}`,
          })),
      ].slice(0, 7)
    : [];

  function navigate(page: PageId) {
    onNavigate(page);
    setMobileNavOpen(false);
  }

  return (
    <div
      className={`portal-root ${density === "compact" ? "density-compact" : ""}`.trim()}
      data-theme={theme}
      style={{ colorScheme: theme }}
    >
      <a className="skip-link" href="#main-content">Skip to content</a>
      <div className="app-shell">
        <aside
          className={`sidebar${mobileNavOpen ? " is-open" : ""}${sidebarCollapsed ? " is-collapsed" : ""}`}
          aria-label="Pharmacy navigation"
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px" }}>
            <a
              className="brand"
              href="#overview"
              onClick={(event) => {
                event.preventDefault();
                navigate("overview");
              }}
              aria-label="MediPath Pharmacy home"
            >
              <span className="brand-mark" aria-hidden="true"><img src="/medipath-logo.png" alt="" /></span>
              <span className="brand-wordmark">
                <img src="/medipath-wordmark.png" alt="" />
                <span>PHARMACY ERP</span>
              </span>
            </a>
            {!sidebarCollapsed && (
              <button
                type="button"
                className="sidebar-collapse-toggle"
                onClick={() => setSidebarCollapsed(true)}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
              >
                <PanelLeftClose />
              </button>
            )}
          </div>
          {sidebarCollapsed && (
            <button
              type="button"
              className="sidebar-collapse-toggle"
              onClick={() => setSidebarCollapsed(false)}
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <PanelLeftOpen />
            </button>
          )}
          <div className="branch-switcher">
            <span className="branch-avatar" aria-hidden="true">MP</span>
            <span className="branch-copy">
              <strong>MediPath Campus</strong>
              <small><span className="branch-status-dot" aria-hidden="true" /> Central Pharmacy · Live</small>
            </span>
          </div>
          <nav className="primary-nav" aria-label="Workspace sections">
            {navCategories.map((group) => (
              <div className="nav-group" key={group.category}>
                <p className="nav-label">{group.category}</p>
                {group.items.map((id) => {
                  const item = navItems.find((n) => n.id === id);
                  if (!item) return null;
                  const Icon = item.icon;
                  return (
                    <button
                      className={`nav-item${activePage === item.id ? " is-active" : ""}`}
                      type="button"
                      key={item.id}
                      data-view={item.id}
                      onClick={() => navigate(item.id)}
                      aria-current={activePage === item.id ? "page" : undefined}
                      title={sidebarCollapsed ? item.label : undefined}
                    >
                      <span className="nav-icon"><Icon /></span>
                      <span>{item.label}</span>
                      {item.id === "orders" && <span className="nav-count">{reviewCount}</span>}
                      {item.id === "alerts" && alertCount > 0 && <span className="nav-alert" aria-label="Open alerts" />}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
          <div className="sidebar-bottom">
            <div className="profile-summary" aria-label="Staff profile">
              <span className="profile-avatar" aria-hidden="true">
                {role === "pharmacist" ? "PH" : "PT"}
              </span>
              <span className="profile-copy">
                <strong>{roleLabels[role]}</strong>
                <small>Connected · Pharmacy Access</small>
              </span>
            </div>
          </div>
        </aside>

        <div className={`page-column${sidebarCollapsed ? " sidebar-collapsed" : ""}`}>
          {isOffline && (
            <div className="offline-banner" role="status">
              <span aria-hidden="true">!</span> Network offline. Working with local cached records.
            </div>
          )}
          <header className="topbar">
            <IconButton
              className="menu-button"
              label={mobileNavOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen((open) => !open)}
            >
              <Menu />
            </IconButton>
            <div className="breadcrumb">
              <span>MediPath Pharmacy</span>
              <span className="crumb-separator">/</span>
              <strong>{currentTitle}</strong>
            </div>
            <div className="topbar-tools">
              <Button variant="primary" className="topbar-book" onClick={onNewOrder}>
                <Plus />New order
              </Button>
              <div className="search-container">
                <label className="global-search">
                  <Search aria-hidden="true" />
                  <input
                    ref={searchRef}
                    type="search"
                    value={query}
                    onFocus={() => setSearchOpen(true)}
                    onChange={(event) => {
                      onQueryChange(event.target.value);
                      setSearchOpen(true);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") setSearchOpen(false);
                    }}
                    placeholder="Search pharmacy..."
                    aria-label="Search orders, catalog items, and reservations"
                    aria-expanded={searchOpen && Boolean(searchTerm)}
                    aria-controls="global-search-results"
                  />
                  <kbd>⌘ K</kbd>
                </label>
                {searchOpen && searchTerm && (
                  <div className="search-results" id="global-search-results" role="region" aria-label="Search results">
                    {globalSearchResults.length ? (
                      globalSearchResults.map((result) => (
                        <button
                          type="button"
                          className="search-result"
                          key={`${result.kind}-${result.id}-${result.title}`}
                          onClick={() => {
                            setSearchOpen(false);
                            if (result.kind === "order") {
                              navigate("orders");
                              onOpenOrder(result.id);
                            } else if (result.kind === "product") {
                              navigate("inventory");
                              onQueryChange(result.title);
                            } else {
                              navigate("reservations");
                              onQueryChange(result.title);
                            }
                          }}
                        >
                          <span className="search-result-icon">
                            {result.kind === "product" ? <Boxes /> : <ClipboardList />}
                          </span>
                          <span>
                            <strong>{result.title}</strong>
                            <small>{result.detail}</small>
                          </span>
                        </button>
                      ))
                    ) : (
                      <p className="search-empty">No orders, catalog items, or pickups found.</p>
                    )}
                  </div>
                )}
              </div>
              <IconButton label="Notifications" onClick={onOpenNotifications}>
                <Bell />
              </IconButton>
              <IconButton
                className="theme-toggle"
                label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
                aria-pressed={theme === "dark"}
                onClick={onToggleTheme}
              >
                {theme === "light" ? <Moon /> : <Sun />}
              </IconButton>
              <IconButton
                label={density === "comfortable" ? "Switch to compact table density" : "Switch to comfortable density"}
                title={density === "comfortable" ? "Compact density" : "Comfortable density"}
                onClick={onToggleDensity}
              >
                <Rows />
              </IconButton>
              <IconButton label="Sign out" onClick={onSignOut}>
                <LogOut />
              </IconButton>
            </div>
          </header>
          <main className="main-content" id="main-content" tabIndex={-1} ref={mainRef}>
            <div className="page-transition-enter" key={activePage}>
              {children}
            </div>
          </main>
        </div>
        {mobileNavOpen && (
          <button
            className="sidebar-scrim is-visible"
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileNavOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
