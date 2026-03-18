import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VanillaDex — Pokémon Encyclopedia",
  description: "A high-performance Vanilla JS Pokémon encyclopedia using PokéAPI",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
