import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gacvla Gamocvla",
  description: "Browse listings and discover what is nearby.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ka">
      <body>{children}</body>
    </html>
  );
}
