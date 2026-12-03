import type { Metadata, Viewport } from "next";
import "./globals.css";
import RegisterServiceWorker from "@/components/RegisterServiceWorker";
import { OfflineSyncWrapper } from "@/components/OfflineSyncWrapper";

export const viewport: Viewport = {
  themeColor: "#2563eb",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: "Blixxor",
  description: "Application mobile de suivi de chantier",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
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
    <html lang="fr">
      <body className="antialiased bg-slate-50 text-slate-900">
        <RegisterServiceWorker />
        <OfflineSyncWrapper />
        {children}
      </body>
    </html>
  );
}