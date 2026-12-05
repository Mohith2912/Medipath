"use client";

import { useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Bell,
  BarChart3,
  Boxes,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  CalendarDays,
  PackageCheck,
  Search,
  Sun,
  X,
} from "lucide-react";
import type { ReactNode } from "react";
import type { PageId } from "../domain/types";

const navigation: Array<{ id: PageId; label: string; icon: typeof LayoutDashboard }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "orders", label: "Incoming orders", icon: ClipboardList },
  { id: "quotes", label: "Quotes", icon: Activity },
  { id: "inventory", label: "Inventory", icon: Boxes },
  { id: "reservations", label: "Reservations", icon: CalendarDays },
  { id: "fulfilment", label: "Fulfilment", icon: PackageCheck },
  { id: "alerts", label: "Alerts", icon: AlertTriangle },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
];

const pageTitles: Record<PageId, string> = {
  overview: "Overview",
  orders: "Incoming orders",
  quotes: "Quotes",
  inventory: "Inventory",
  reservations: "Reservations",
  fulfilment: "Fulfilment",
  alerts: "Alerts",
  analytics: "Analytics",
};

export function PortalShell({
  activePage,
  onNavigate,
  children,
  query,
  onQueryChange,
  reviewCount,
  theme,
  onToggleTheme,
  onSignOut,
}: {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  children: ReactNode;
  query: string;
  onQueryChange: (value: string) => void;
  reviewCount: number;
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onSignOut: () => void;
}) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    }

    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  function navigate(page: PageId) {
    onNavigate(page);
    setMobileNavOpen(false);
  }

  return (
    <div className="pharmacy-root" data-theme={theme}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      {mobileNavOpen && <button className="nav-backdrop" type="button" onClick={() => setMobileNavOpen(false)} aria-label="Close navigation" />}

      <aside className={`sidebar${mobileNavOpen ? " is-open" : ""}`} aria-label="Pharmacy workspace navigation">
        <div className="sidebar-brand">
          <a className="brand-lockup" href="/" aria-label="MediPath Pharmacy home" onClick={(event) => { event.preventDefault(); navigate("overview"); }}>
            <span className="brand-logo"><img src="/medipath-logo.png" alt="" /></span>
            <span className="brand-name"><img src="/medipath-wordmark.png" alt="" /><small>PHARMACY WORKSPACE</small></span>
          </a>
          <button className="icon-button mobile-nav-close" type="button" onClick={() => setMobileNavOpen(false)} aria-label="Close navigation"><X aria-hidden="true" /></button>
        </div>

        <div className="organisation-card">
          <span className="organisation-avatar">MP</span>
          <span><strong>MediPath Demo</strong><small><span className="connection-dot" /> Partner workspace</small></span>
        </div>

        <nav className="side-nav" aria-label="Workspace sections">
          <p className="nav-label">PHARMACY OPERATIONS</p>
          {navigation.map(({ id, label, icon: Icon }) => (
            <button
              className={`nav-item${activePage === id ? " is-active" : ""}`}
              type="button"
              key={id}
              onClick={() => navigate(id)}
              aria-current={activePage === id ? "page" : undefined}
            >
              <Icon aria-hidden="true" />
              <span>{label}</span>
              {id === "orders" && reviewCount > 0 && <span className="nav-count">{reviewCount}</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="profile-summary">
            <span className="profile-avatar">PR</span>
            <span><strong>Pharmacy reviewer</strong><small>Demo role · Not authenticated</small></span>
          </div>
          <button className="nav-item signout-button" type="button" onClick={onSignOut}>
            <LogOut aria-hidden="true" /><span>Exit demo</span>
          </button>
        </div>
      </aside>

      <div className="page-column">
        <header className="topbar">
          <button className="icon-button mobile-menu-button" type="button" onClick={() => setMobileNavOpen(true)} aria-label="Open navigation" aria-expanded={mobileNavOpen}>
            <Menu aria-hidden="true" />
          </button>
          <div className="breadcrumb"><span>MediPath</span><span className="breadcrumb-separator">/</span><strong>{pageTitles[activePage]}</strong></div>
          <div className="topbar-actions">
            <label className="search-field">
              <Search aria-hidden="true" />
              <input ref={searchInputRef} type="search" value={query} onChange={(event) => onQueryChange(event.target.value)} placeholder="Search orders..." aria-label="Search synthetic pharmacy orders" />
              <kbd>⌘ K</kbd>
            </label>
            <span className="demo-topbar-chip"><CheckCircle2 aria-hidden="true" /> Demo mode</span>
            <button className="icon-button theme-button" type="button" onClick={onToggleTheme} aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}>
              {theme === "light" ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
            </button>
            <button className="icon-button notification-button" type="button" aria-label="No notifications" title="No connected notifications" disabled><Bell aria-hidden="true" /></button>
          </div>
        </header>
        <main className="main-content" id="main-content" tabIndex={-1}>
          <div className="demo-banner" role="note">
            <span className="demo-banner-icon"><Activity aria-hidden="true" /></span>
            <span><strong>Prototype · Synthetic records only.</strong> No real prescriptions, patient messages, inventory, reservations, or fulfilment are connected.</span>
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
