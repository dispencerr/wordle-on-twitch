import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import "@/app/styles/globals.css";
import {
  BACKGROUND_COLOR,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
} from "@/app/lib/site";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL), // Turns relative URLs (canonical, og:image) into absolute ones
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`, // Pages that set a title get e.g. "myusername | Wordle on Twitch"
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "wordle",
    "twitch",
    "twitch chat game",
    "twitch overlay",
    "obs browser source",
    "stream game",
    "word game",
  ],
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  verification: { google: "eHaeLCtymxI1DvT2QNXaBaONrSK9r4Xct4gNoAeUVus" }
};

export const viewport: Viewport = {
  themeColor: BACKGROUND_COLOR,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
