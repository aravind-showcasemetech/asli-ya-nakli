import type { Metadata } from "next";
import { Document } from "@/components/Document";

export { viewport } from "@/components/Document";

export const metadata: Metadata = {
  title: "Asli ya Nakli: practise a scam call before a real one comes",
  description: "Answer a practice scam call in your own language and learn which tricks work on you.",
};

export default function PickLayout({ children }: { children: React.ReactNode }) {
  return (
    <Document lang="en-IN">{children}</Document>
  );
}
