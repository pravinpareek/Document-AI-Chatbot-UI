import type { Metadata } from "next";
import "./globals.css";
import { HealthBanner } from "@/components/HealthBanner";

export const metadata: Metadata = {
  title: "Document RAG Chat",
  description: "Chat over your uploaded PDFs",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <HealthBanner />
        {children}
      </body>
    </html>
  );
}
