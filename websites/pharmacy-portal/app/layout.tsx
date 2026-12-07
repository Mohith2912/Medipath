import type { Metadata, Viewport } from "next";
import "../styles.css";

const description =
  "Coordinate incoming prescription orders, transparent pricing quotes, dispensary inventory, and approved fulfilment in one calm, role-based workspace.";

export const metadata: Metadata = {
  title: "MediPath Pharmacy Portal",
  description,
  openGraph: {
    title: "MediPath Pharmacy Portal",
    description,
    type: "website",
    siteName: "MediPath Pharmacy",
  },
  icons: {
    icon: "/medipath-logo.png",
    apple: "/medipath-logo.png",
  },
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#EDF5FF" },
    { media: "(prefers-color-scheme: dark)", color: "#0E1624" },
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
