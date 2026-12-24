import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import "@/components/fonts";
import { getDictionary } from "@/i18n";
import { CALL_LANGUAGES, callLanguage } from "@/lib/languages";
import "../globals.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return CALL_LANGUAGES.map((l) => ({ lang: l.slug }));
}

export const viewport: Viewport = { themeColor: "#e6e9b6" };

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const t = await getDictionary((await params).lang);
  return { title: { default: `Asli ya Nakli: ${t.title}`, template: "%s | Asli ya Nakli" }, description: t.intro };
}

export default async function LanguageLayout({ children, params }: LayoutProps<"/[lang]">) {
  const language = callLanguage((await params).lang);
  if (!language) notFound();
  return (
    <html lang={language.htmlLang}>
      <body>{children}</body>
    </html>
  );
}
