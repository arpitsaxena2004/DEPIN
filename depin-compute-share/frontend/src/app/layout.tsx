import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DePIN Compute Share — Decentralized Edge Processing Dashboard",
  description:
    "Submit compute jobs to a decentralized worker network. Lock ERC-20 tokens, upload task inputs to IPFS, and receive processed results on-chain.",
  keywords: ["DePIN", "compute", "blockchain", "IPFS", "edge computing", "decentralized"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <link
          rel="preconnect"
          href="https://fonts.googleapis.com"
        />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased min-h-screen" suppressHydrationWarning>
        {children}
      </body>
    </html>
  );
}
