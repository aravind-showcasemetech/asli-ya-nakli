import type { Metadata } from "next";
import { Studio } from "@/components/call/Studio";
import { LanguageMenu } from "@/components/LanguageMenu";
import { getDictionary } from "@/i18n";
import { callerOf } from "@/lib/scenarios";
import { CHOICES } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/[lang]/studio">): Promise<Metadata> {
  const t = await getDictionary((await params).lang);
  return { title: t.studioTitle, description: t.studioIntro };
}

export default async function StudioPage({ params, searchParams }: PageProps<"/[lang]/studio">) {
  const { lang } = await params;
  const { call, length } = await searchParams;
  const t = await getDictionary(lang);
  return (
    <Studio
      key={`${lang}-${call}`}
      lang={lang}
      t={t}
      picked={CHOICES.find((id) => id === call) ?? null}
      startLength={length === "quick" ? "quick" : "full"}
      callers={CHOICES.map((id) =>
        id === "mystery"
          ? { id, name: t.scenario_mystery_from, org: t.scenario_mystery_title }
          : { id, ...callerOf({ scenario: id }) },
      )}
      languageMenu={<LanguageMenu lang={lang} path="/studio" title={t.menuTitle} />}
    />
  );
}
