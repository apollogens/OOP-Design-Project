import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/bodoni-moda/wght-italic.css";
import "@fontsource-variable/manrope";
import "@fontsource-variable/oswald";
import "./globals.css";

export const metadata: Metadata = {
  title: "OOP. — Objects of Protest",
  description: "Design objects with character.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
