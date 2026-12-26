import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Document } from "@/components/Document";
import { getDictionary } from "@/i18n";
import { CALL_LANGUAGES, callLanguage } from "@/lib/languages";

export { viewport } from "@/components/Document";

export const dynamicParams = false;

export function generateStaticParams() {
  return CALL_LANGUAGES.map((l) => ({ lang: l.slug }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const t = await getDictionary((await params).lang);
  return { title: { default: `Asli ya Nakli: ${t.title}`, template: "%s | Asli ya Nakli" }, description: t.intro };
}

export default async function LanguageLayout({ children, params }: LayoutProps<"/[lang]">) {
  const language = callLanguage((await params).lang);
  if (!language) notFound();
  return <Document lang={language.htmlLang}>{children}</Document>;
}
