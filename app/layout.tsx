import type { Metadata } from "next";

import { Navbar } from "@/components/layout/Navbar";
import "@/app/globals.css";

export const metadata: Metadata = {
  title: "Math Kids AI",
  description: "Образовательный генератор математических тестов для детей"
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ru">
      <body>
        <Navbar />
        <main>{children}</main>
      </body>
    </html>
  );
}
