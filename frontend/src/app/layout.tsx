import type { Metadata, Viewport } from "next";
import { Inter, Cinzel } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const cinzel = Cinzel({
  variable: "--font-cinzel",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

export const metadata: Metadata = {
  title: "JOYA COLONIAL | Sistema de Gestión Comercial",
  description: "Plataforma ERP/CRM integral para Innova Group, C.A. — Marca Joya Colonial",
  manifest: "/manifest.json",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#211108",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${inter.variable} ${cinzel.variable} dark`}>
      <body className="bg-[#211108] text-white antialiased selection:bg-[#C6A15B]/30 selection:text-[#DDBB75]">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
