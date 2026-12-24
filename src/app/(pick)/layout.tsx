import type { Metadata, Viewport } from "next";
import "@/components/fonts";
import "../globals.css";

export const metadata: Metadata = {
  title: "Asli ya Nakli: practise spotting scam calls",
  description: "Answer a practice scam call in your own language and learn which tricks work on you.",
};

export const viewport: Viewport = { themeColor: "#e6e9b6" };

export default function PickLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>{children}</body>
    </html>
  );
}
