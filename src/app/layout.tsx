import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { Providers } from "./providers";
import { ServiceWorkerRegistration } from "@/components/marketplace/service-worker-registration";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Sellbye — Buy & Sell Worldwide",
  description:
    "Sellbye is the global classifieds marketplace: post ads, browse thousands of listings across the world's cities, chat with sellers in realtime. A Kleinanzeigen-style app built for global use.",
  keywords: ["classifieds", "marketplace", "sellbye", "kleinanzeigen", "buy", "sell", "global"],
  manifest: "/manifest.webmanifest",
  applicationName: "Sellbye",
  appleWebApp: {
    capable: true,
    title: "Sellbye",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f6bdf",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <Providers>{children}</Providers>
        <ServiceWorkerRegistration />
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
