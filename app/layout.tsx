import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Intent MRI — Prompt Diagnostics",
  description:
    "Scan any prompt for hidden ambiguity, unstated assumptions, missing constraints, and misunderstanding risk — then get precise, creative, and concise rewrites.",
};

export const viewport: Viewport = {
  themeColor: "#04070a",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="font-sans">{children}</body>
    </html>
  );
}
