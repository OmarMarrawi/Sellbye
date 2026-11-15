import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";
import { Providers } from "./providers";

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
  icons: { icon: "/logo.svg" },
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
        <Toaster position="top-center" richColors />
      </body>
    </html>
  );
}
