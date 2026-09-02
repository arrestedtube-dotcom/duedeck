import type { Metadata } from "next";
import { PhoneScale } from "./_components/phone-scale";

export const metadata: Metadata = {
  title: "Phone Scale — DueDeck",
  description:
    "Weigh small objects by placing them on your phone screen. Uses the vibration motor and motion sensors to estimate weight.",
};

export default function ScalePage() {
  return <PhoneScale />;
}
