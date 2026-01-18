import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#2563eb',
};

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Kaziki Social — Turn photos into posts",
  description:
    "Send a photo. Get posts everywhere. Turn one photo into ready-to-publish content for Instagram, Facebook, TikTok, LinkedIn, and WhatsApp — in seconds.",
  keywords: ["social media", "content creation", "Instagram", "Facebook", "TikTok", "LinkedIn", "WhatsApp", "AI"],
  authors: [{ name: "Kaziki" }],
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Kaziki Social",
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    title: "Kaziki Social — Turn photos into posts",
    description:
      "Turn one photo into ready-to-publish content for Instagram, Facebook, TikTok, LinkedIn, and WhatsApp — in seconds.",
    url: "https://social.kaziki.app",
    siteName: "Kaziki Social",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="application-name" content="Kaziki Social" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="Kaziki Social" />
        <meta name="mobile-web-app-capable" content="yes" />
        <link rel="apple-touch-icon" href="/icon-192" />
      </head>
      <body className={`${inter.variable} font-sans antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
