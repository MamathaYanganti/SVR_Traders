import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "SVR Traders", description: "Rice business management" };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
