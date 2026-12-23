import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { Suspense } from "react";
import { Umpan } from "@/components/umpan";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", weight: ["400", "500", "600", "700", "800"] });

export const metadata: Metadata = {
  title: "Simpul",
  description: "Business matching Coach Dedy Dahlan",
  icons: { apple: "/ikon/apple-icon.png" },
  appleWebApp: { capable: true, title: "Simpul", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#c8102e", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body>{children}<Suspense fallback={null}><Umpan /></Suspense></body>
    </html>
  );
}
