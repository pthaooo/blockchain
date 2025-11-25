import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google"; // Import font từ Google (Next.js 15)
import "./globals.css";

// Khai báo font Geist Sans
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Khai báo font Geist Mono
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Blockchain Marketplace",
  description: "NFT Supply Chain & Marketplace",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      {/* Thêm suppressHydrationWarning để tránh lỗi extension trình duyệt (Grammarly, Color picker...) gây crash */}
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
        suppressHydrationWarning={true} 
      >
        {children}
      </body>
    </html>
  );
}
