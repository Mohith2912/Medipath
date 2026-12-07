"use client";

export default function AppError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="not-found-page" role="alert">
      <p className="eyebrow">WORKSPACE ERROR</p>
      <h1>We couldn&apos;t load this view.</h1>
      <p>Try loading the pharmacy workspace again.</p>
      <button className="button button-primary" type="button" onClick={reset}>Try again</button>
    </main>
  );
}
