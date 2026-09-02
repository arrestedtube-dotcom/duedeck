import type { Metadata, Viewport } from "next";
import { PhoneScale } from "./_components/phone-scale";

export const metadata: Metadata = {
  title: "Phone Scale — DueDeck",
  description:
    "Weigh small objects by placing them on your phone screen. Uses the vibration motor and motion sensors to estimate weight.",
  manifest: "/scale.webmanifest",
  icons: {
    icon: [
      { url: "/scale-icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/scale-icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/scale-icon-apple-180.png", sizes: "180x180" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Phone Scale",
  },
};

export const viewport: Viewport = {
  themeColor: "#2563eb",
};

export default function ScalePage() {
  return <PhoneScale />;
}
