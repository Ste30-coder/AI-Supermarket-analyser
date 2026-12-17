import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "RetailPulse AI", description: "Supermarket Growth & Leakage Command Center" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}

