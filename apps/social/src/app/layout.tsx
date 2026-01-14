import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Kaziki Social — Turn photos into posts",
  description:
    "Send a photo. Get posts everywhere. Turn one photo into ready-to-publish content for Instagram, Facebook, and TikTok — in seconds.",
  keywords: ["social media", "content creation", "Instagram", "Facebook", "TikTok", "AI"],
  authors: [{ name: "Kaziki" }],
  openGraph: {
    title: "Kaziki Social — Turn photos into posts",
    description:
      "Turn one photo into ready-to-publish content for Instagram, Facebook, and TikTok — in seconds.",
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
    <html lang="en">
      <body className={`${inter.variable} font-sans antialiased`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
