import type { Metadata } from "next";
import { Geist, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { ConvexClientProvider } from "@/components/providers/convex-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Clarence Sadiaza — Software Engineer",
  description:
    "Developer portfolio and interactive IDE workspace built with Next.js, Convex, and UI SDK.",
  openGraph: {
    title: "Clarence Sadiaza — Software Engineer",
    description:
      "Developer portfolio and interactive IDE workspace built with Next.js, Convex, and UI SDK.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Clarence Sadiaza — Software Engineer",
    description:
      "Developer portfolio and interactive IDE workspace built with Next.js, Convex, and UI SDK.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      data-theme="carbon-dark"
      suppressHydrationWarning
      className={`${geistSans.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[var(--ide-chrome)] text-[var(--ide-fg)] selection:bg-[var(--ide-accent-subtle)] selection:text-[var(--ide-accent)]">
        <ThemeProvider>
          <ConvexClientProvider>{children}</ConvexClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
