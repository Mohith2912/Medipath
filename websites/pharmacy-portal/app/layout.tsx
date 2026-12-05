import type { Metadata, Viewport } from "next";
import "../styles.css";

const description =
  "A role-specific pharmacy workspace for professionally reviewed quotes and accountable fulfilment. Demo data only.";

export const metadata: Metadata = {
  title: "MediPath Pharmacy Workspace",
  description,
  openGraph: {
    title: "MediPath Pharmacy Workspace",
    description,
    type: "website",
    siteName: "MediPath",
  },
  icons: {
    icon: "/medipath-logo.png",
    apple: "/medipath-logo.png",
  },
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#edf3fa" },
    { media: "(prefers-color-scheme: dark)", color: "#090d1e" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
