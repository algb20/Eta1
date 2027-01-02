import type React from "react";
import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { APP_CONFIG } from "@/lib/app-config";
import { ThemeProvider } from "@/components/theme-provider";
import "./globals.css";

const appName = APP_CONFIG.NAME;
const appDescription = APP_CONFIG.DESCRIPTION;

export const metadata: Metadata = {
  metadataBase: new URL("https://eta-app.vercel.app"),
  title: `${appName} — Pi Innovation Hub`,
  description: appDescription,
  applicationName: appName,
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: "/icon.svg",
    apple: "/apple-icon.png",
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    url: "/",
    siteName: appName,
    title: `${appName} — Pi Innovation Hub`,
    description: appDescription,
    images: [
      { url: "/og.png", width: 1200, height: 630, alt: `${appName} — Pi Innovation Hub` },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${appName} — Pi Innovation Hub`,
    description: appDescription,
    images: ["/og.png"],
  },
  generator: "Eta",
};

export const viewport: Viewport = {
  themeColor: "#0A0A0A",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={GeistSans.className} suppressHydrationWarning>
      <head>
        {/* Pi Network SDK — required for authentication inside the Pi Browser. */}
        <script src="https://sdk.minepi.com/pi-sdk.js" async />
      </head>
      <body className="bg-background text-foreground antialiased">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} disableTransitionOnChange>
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
