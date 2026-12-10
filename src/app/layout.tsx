import { Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/react";
import "@/app/styles/globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata = {
  title: "Wordle on Twitch",
  description:
    "A wordle-like game with Twitch integration that reads Twitch chat for guesses and gives points to chatters.",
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
