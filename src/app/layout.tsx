import type { Metadata, Viewport } from "next";
import "./globals.css";
import { PwaRegister } from "@/components/PwaRegister";
import { UiFeedbackProvider } from "@/components/providers/UiFeedbackProvider";

export const metadata: Metadata = {
  title: "Laporan Hafalan SMPIT Amal Insani Jepara",
  description:
    "Pantau progres hafalan Al-Qur'an, absensi, nilai bacaan, dan e-Sertifikat tahfidz siswa SMPIT Amal Insani Jepara.",
  manifest: "/manifest.json",
  icons: {
    icon: "/logo-smpit.jpg",
    apple: "/logo-smpit.jpg",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Hafalan AIJ",
  },
};

export const viewport: Viewport = {
  themeColor: "#1D267D",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#F3F6FC] text-slate-900 antialiased min-h-dvh">
        <PwaRegister />
        <UiFeedbackProvider>{children}</UiFeedbackProvider>
      </body>
    </html>
  );
}
