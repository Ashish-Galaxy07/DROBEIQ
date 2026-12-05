import type { Metadata } from "next";
import {
  Cormorant_Garamond,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google";
import { Toaster } from "sonner";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const cormorantGaramond = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  applicationName: "DROBEIQ",
  title: {
    default: "DROBEIQ — Digital Wardrobe & Outfit Planner",
    template: "%s · DROBEIQ",
  },
  description:
    "Your wardrobe. Your style. Smarter choices. Digitize your wardrobe, compose curated outfits, get explainable recommendations, and plan your week with DROBEIQ.",
  keywords: [
    "DROBEIQ",
    "digital wardrobe",
    "outfit planner",
    "capsule wardrobe",
    "AI stylist",
    "personal styling",
  ],
  openGraph: {
    title: "DROBEIQ — Digital Wardrobe & Outfit Planner",
    description:
      "Your wardrobe. Your style. Smarter choices. Digitize your wardrobe, compose curated outfits, get explainable recommendations, and plan your week.",
    siteName: "DROBEIQ",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "DROBEIQ — Digital Wardrobe & Outfit Planner",
    description:
      "Your wardrobe. Your style. Smarter choices. Digitize your wardrobe, compose curated outfits, and plan your week.",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${plusJakartaSans.variable} ${cormorantGaramond.variable} ${jetbrainsMono.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground antialiased">
        {children}
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#FFFFFF",
              color: "#1C1917",
              border: "1px solid #E6DFD5",
              borderRadius: "10px",
              boxShadow: "0 10px 30px -10px rgba(28, 25, 23, 0.12)",
            },
          }}
        />
      </body>
    </html>
  );
}
