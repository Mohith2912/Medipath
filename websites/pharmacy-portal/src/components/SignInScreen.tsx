"use client";

import { ArrowRight, CheckCircle2, ClipboardCheck, Moon, ShieldCheck, Sun } from "lucide-react";

export function SignInScreen({
  theme,
  onToggleTheme,
  onEnter,
}: {
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onEnter: () => void;
}) {
  return (
    <main className="auth-screen">
      <div className="auth-orb auth-orb-one" aria-hidden="true" />
      <div className="auth-orb auth-orb-two" aria-hidden="true" />

      <header className="auth-topbar">
        <span className="secure-node"><span className="connection-dot" />MEDIPATH · PHARMACY WORKSPACE</span>
        <button className="icon-button theme-button" type="button" onClick={onToggleTheme} aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}>
          {theme === "light" ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
        </button>
      </header>

      <div className="auth-layout">
        <section className="auth-intro">
          <BrandLockup />
          <span className="eyebrow">ACCOUNTABLE PHARMACY WORKFLOWS</span>
          <h1>Review with care.<br /><span>Fulfil with clarity.</span></h1>
          <p>One focused workspace for reviewing prescription requests, preparing transparent quotes, and coordinating approved fulfilment.</p>

          <div className="auth-features">
            <div className="auth-feature"><span><ClipboardCheck aria-hidden="true" /></span><div><strong>Professional review stays in control</strong><small>Prescription decisions remain with authorised people.</small></div></div>
            <div className="auth-feature"><span><CheckCircle2 aria-hidden="true" /></span><div><strong>Patient approval comes before fulfilment</strong><small>Changed quotes wait for an explicit patient decision.</small></div></div>
            <div className="auth-feature"><span><ShieldCheck aria-hidden="true" /></span><div><strong>Stock and handoff remain accountable</strong><small>Reservation and fulfilment are distinct workflow steps.</small></div></div>
          </div>
        </section>

        <section className="auth-card" aria-labelledby="auth-title">
          <div className="auth-brand-mobile"><BrandLockup /></div>
          <span className="auth-kicker"><ShieldCheck aria-hidden="true" /> PHARMACY TEAM ACCESS</span>
          <h2 id="auth-title">Welcome to your workspace</h2>
          <p className="auth-card-copy">Continue to the MediPath pharmacy workflow preview.</p>

          <div className="demo-account">
            <span className="demo-avatar">PR</span>
            <span><strong>Pharmacy reviewer</strong><small>Role-based demo profile</small></span>
            <span className="role-pill">REVIEWER</span>
          </div>

          <button className="primary-button auth-submit" type="button" onClick={onEnter}>
            Enter demo workspace <ArrowRight aria-hidden="true" />
          </button>

          <p className="demo-auth-note">
            <strong>Prototype access only.</strong> Authentication, partner integrations, prescriptions, and inventory are not connected. Do not enter real patient or medicine data.
          </p>
          <div className="auth-card-footer"><ShieldCheck aria-hidden="true" /> Demonstration workspace · Synthetic records only</div>
        </section>
      </div>
    </main>
  );
}

function BrandLockup() {
  return (
    <a className="brand-lockup" href="/" aria-label="MediPath Pharmacy">
      <span className="brand-logo"><img src="/medipath-logo.png" alt="" /></span>
      <span className="brand-name"><img src="/medipath-wordmark.png" alt="MediPath" /><small>PHARMACY WORKSPACE</small></span>
    </a>
  );
}
