import type { Metadata, Viewport } from "next";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { ThemeSync } from "@/components/ThemeSync";
import { TabBar } from "@/components/TabBar";

export const metadata: Metadata = {
  title: "Money Mate",
  description: "Track your income, direct debits, budgets, and savings goals.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Money Mate",
  },
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#000000",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <StoreProvider>
          <ThemeSync />
          <div className="flex-1 mx-auto w-full max-w-md pb-24">{children}</div>
          <TabBar />
        </StoreProvider>
      </body>
    </html>
  );
}
