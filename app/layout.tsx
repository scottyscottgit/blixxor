import type { Metadata, Viewport } from "next";
import "./globals.css";
import RegisterServiceWorker from "@/components/RegisterServiceWorker";
import { OfflineSyncWrapper } from "@/components/OfflineSyncWrapper";
import OfflineCacheHydrator from "@/components/OfflineCacheHydrator";

export const viewport: Viewport = {
  themeColor: "#09090b",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "Blixxor - Chiffrage & Devis BTP Chantier",
  description: "Application mobile de suivi et chiffrage ultra-rapide de chantier",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Blixxor",
  },
  icons: {
    icon: "/icons/icon-192x192.png",
    apple: "/icons/apple-touch-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className="dark">
      <body className="antialiased bg-zinc-950 text-zinc-100 min-h-screen">
        <RegisterServiceWorker />
        <OfflineSyncWrapper />
        <OfflineCacheHydrator />
        {children}
      </body>
    </html>
  );
}