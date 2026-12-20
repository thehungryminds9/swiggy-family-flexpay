import type { Metadata, Viewport } from "next";
import { WinterSnowOverlay } from "@/components/WinterSnowOverlay";
import "./globals.css";

export const metadata: Metadata = {
  title: "Family FlexPay — Swiggy Student Food Budget & Split Checkout",
  description:
    "Your family supports. You decide how to pay the rest. Parent-authorised food sponsorship combined with flexible student UPI and cash checkout.",
  applicationName: "Family FlexPay",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Family FlexPay",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  viewportFit: "cover",
  themeColor: "#E8F2FC",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased selection:bg-[#DBEAFE] selection:text-[#0C4A6E]">
        <WinterSnowOverlay />
        {children}
      </body>
    </html>
  );
}
