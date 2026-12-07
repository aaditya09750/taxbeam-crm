import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Inter } from "next/font/google";
import { Toaster } from "sonner";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import { AuthProvider, QueryProvider } from "@/providers";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-inter",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#F6F7F2",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  title: {
    default: "Tax Beam CRM — Sales & Client Management Platform",
    template: "%s | Tax Beam CRM",
  },
  description:
    "Centralized CRM platform for Tax Beam leads, Zoom Phone & RingCentral calling, pipeline stages, tasks, follow-ups, and Customer Portal.",
  icons: {
    icon: "/icons/taxbeam-mark.svg",
    apple: "/icons/taxbeam-mark.svg",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body suppressHydrationWarning>
        <QueryProvider>
          <NuqsAdapter>
            <AuthProvider>{children}</AuthProvider>
          </NuqsAdapter>
        </QueryProvider>
        <Toaster
          position="bottom-right"
          theme="light"
          toastOptions={{
            className:
              "!rounded-[18px] !border !border-line-strong !bg-surface !text-ink !shadow-[var(--shadow-float)]",
          }}
        />
      </body>
    </html>
  );
}
