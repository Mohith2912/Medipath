"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
} from "lucide-react";

export type PharmacyRole = "pharmacist" | "technician";

export function SignInScreen({
  onEnter,
  portalName = "MediPath Pharmacy",
  portalSubtitle = "PHARMACY OS & ERP",
  currentTheme = "light",
  onToggleTheme,
}: {
  onEnter: (role: PharmacyRole) => void;
  portalName?: string;
  portalSubtitle?: string;
  currentTheme?: "light" | "dark";
  onToggleTheme?: () => void;
}) {
  const [role, setRole] = useState<PharmacyRole>("pharmacist");
  const [email, setEmail] = useState("pharmacist@medipath.health");
  const [password, setPassword] = useState("••••••••••••");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const roleProfiles: Record<
    PharmacyRole,
    { title: string; email: string; initials: string; desc: string; avatarClass: string }
  > = {
    pharmacist: {
      title: "Lead Pharmacist",
      email: "pharmacist@medipath.health",
      initials: "PH",
      desc: "Prescription review, quote preparation & clinical sign-off",
      avatarClass: "avatar-pharmacist",
    },
    technician: {
      title: "Pharmacy Technician",
      email: "dispensary@medipath.health",
      initials: "PT",
      desc: "Dispensary catalog, stock receipts, pickups & handoffs",
      avatarClass: "avatar-technician",
    },
  };

  const handleSelectRole = (selectedRole: PharmacyRole) => {
    setRole(selectedRole);
    setEmail(roleProfiles[selectedRole].email);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      onEnter(role);
    }, 240);
  };

  return (
    <main className="spatial-auth-screen">
      <div className="spatial-backdrop" aria-hidden="true">
        <div className="spatial-grid-pattern" />
        <div className="liquid-orb liquid-orb-teal" />
        <div className="liquid-orb liquid-orb-cyan" />
        <div className="liquid-orb liquid-orb-violet" />
      </div>

      <header className="spatial-top-bar">
        <div className="spatial-node-badge">
          <span className="node-pulse-dot" aria-hidden="true" />
          <span>MediPath Node · 256-bit TLS Encrypted</span>
        </div>

        {onToggleTheme && (
          <button
            type="button"
            className="spatial-theme-pill"
            onClick={onToggleTheme}
            aria-label={currentTheme === "light" ? "Switch to dark theme" : "Switch to light theme"}
          >
            {currentTheme === "light" ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
            <span>{currentTheme === "light" ? "Dark mode" : "Light mode"}</span>
          </button>
        )}
      </header>

      <div className="spatial-glass-stage">
        <div className="spatial-auth-layout">
          <aside className="spatial-welcome-panel" aria-labelledby="spatial-welcome-title">
            <div className="spatial-brand-lockup">
              <div className="spatial-emblem-prism">
                <img src="/medipath-logo.png" alt="MediPath Emblem" />
              </div>

              <div className="spatial-wordmark-wrap">
                <img src="/medipath-wordmark.png" alt="MediPath" />
                <span className="spatial-os-tag">
                  <Sparkles style={{ width: 11, height: 11 }} aria-hidden="true" />
                  {portalSubtitle}
                </span>
              </div>
            </div>

            <div className="spatial-welcome-copy">
              <span className="spatial-welcome-eyebrow">ACCOUNTABLE PHARMACY WORKFLOWS</span>
              <h1 id="spatial-welcome-title">Review with care. Fulfil with clarity.</h1>
              <p>
                One calm, connected workspace for reviewing prescription requests, preparing
                transparent quotes, managing dispensary inventory, and coordinating approved handoffs.
              </p>
            </div>

            <div className="spatial-feature-list" aria-label="Workspace features">
              <article className="spatial-feature-card">
                <span className="spatial-feature-icon"><ClipboardCheck aria-hidden="true" /></span>
                <span className="spatial-feature-copy">
                  <strong>Professional review stays in control</strong>
                  <span>Prescription verification and substitution decisions remain with authorised staff.</span>
                </span>
                <ArrowUpRight className="spatial-feature-arrow" aria-hidden="true" />
              </article>
              <article className="spatial-feature-card">
                <span className="spatial-feature-icon spatial-feature-icon-blue"><CheckCircle2 aria-hidden="true" /></span>
                <span className="spatial-feature-copy">
                  <strong>Patient approval comes before fulfilment</strong>
                  <span>Quotes wait for explicit patient approval before stock reservation.</span>
                </span>
                <ArrowUpRight className="spatial-feature-arrow" aria-hidden="true" />
              </article>
              <article className="spatial-feature-card">
                <span className="spatial-feature-icon spatial-feature-icon-violet"><ShieldCheck aria-hidden="true" /></span>
                <span className="spatial-feature-copy">
                  <strong>Stock and handoff remain accountable</strong>
                  <span>Batch inventory, counter pickups, and courier handoffs stay clearly separated.</span>
                </span>
                <ArrowUpRight className="spatial-feature-arrow" aria-hidden="true" />
              </article>
            </div>

            <div className="spatial-workspace-note">
              <span className="spatial-workspace-note-icon"><ShieldCheck aria-hidden="true" /></span>
              <span>
                <strong>One workspace, role-specific views</strong>
                <small>Sign in to continue to your pharmacy workspace.</small>
              </span>
              <span className="spatial-workspace-status"><span />TEAM</span>
            </div>
          </aside>

          <section className="spatial-liquid-card" aria-label={`${portalName} sign in`}>
            <div className="spatial-card-header">
              <span className="spatial-login-kicker">
                <Lock aria-hidden="true" />
                WORKSPACE ACCESS
              </span>
              <h2 className="spatial-card-title">Welcome back</h2>
              <p className="spatial-card-subtitle">
                Sign in to continue to your {portalName} workspace.
              </p>
            </div>

            <div className="spatial-role-group">
              <div className="spatial-role-label-row">
                <span className="spatial-role-label">Assigned Workstation Role</span>
                <span className="spatial-role-hint">1-click Fast Profile</span>
              </div>

              <div className="spatial-role-tiles" role="radiogroup" aria-label="Workstation Role Selection">
                {(Object.keys(roleProfiles) as PharmacyRole[]).map((r) => {
                  const profile = roleProfiles[r];
                  const isSelected = role === r;
                  return (
                    <button
                      type="button"
                      key={r}
                      role="radio"
                      aria-checked={isSelected}
                      className={`spatial-role-tile ${isSelected ? "is-active" : ""}`}
                      onClick={() => handleSelectRole(r)}
                    >
                      <div className={`spatial-tile-avatar ${profile.avatarClass}`}>
                        {profile.initials}
                      </div>
                      <div className="spatial-tile-content">
                        <strong className="spatial-tile-title">{profile.title}</strong>
                        <span className="spatial-tile-desc">{profile.desc}</span>
                      </div>
                      <div className="spatial-tile-check" aria-hidden="true">
                        {isSelected && <Check aria-hidden="true" />}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <form className="spatial-form" onSubmit={handleSubmit}>
              <div className="spatial-field">
                <label htmlFor="login-email" className="spatial-field-label">
                  Workstation Email
                </label>
                <div className="spatial-input-wrapper">
                  <Mail className="spatial-input-icon" aria-hidden="true" />
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@medipath.health"
                    className="spatial-glass-input"
                  />
                </div>
              </div>

              <div className="spatial-field">
                <label htmlFor="login-password" className="spatial-field-label">
                  Security Passkey
                </label>
                <div className="spatial-input-wrapper">
                  <Lock className="spatial-input-icon" aria-hidden="true" />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="spatial-glass-input spatial-pw-input"
                  />
                  <button
                    type="button"
                    className="spatial-pw-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="spatial-liquid-button"
                disabled={isSubmitting}
              >
                <span>{isSubmitting ? "Signing in..." : `Enter ${portalName} Workspace`}</span>
                <ArrowRight aria-hidden="true" />
              </button>
            </form>

            <div className="spatial-security-capsule">
              <ShieldCheck aria-hidden="true" />
              <span>Role-specific access · Pharmacy workspace · Live node status</span>
            </div>

            <p className="spatial-login-help">
              Having trouble signing in? <span>Contact your pharmacy lead.</span>
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
