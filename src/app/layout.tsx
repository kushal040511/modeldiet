import type { Metadata } from "next";
import localFont from "next/font/local";
import { APP_NAME } from "@/lib/constants";
import "./globals.css";

// Self-hosted so builds never depend on reaching Google Fonts.
const bricolage = localFont({
  src: "./fonts/bricolage-grotesque.woff2",
  weight: "200 800",
  display: "swap",
  variable: "--font-bricolage",
});

const siteUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: `${APP_NAME}: find the waste in your LLM bill`,
  description:
    "A free tool for teams building on LLM APIs. See which cheaper models and pricing options would cut your bill.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${bricolage.variable} antialiased`}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
