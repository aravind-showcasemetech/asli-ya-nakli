import Link from "next/link";
import { CallList } from "@/components/CallList";
import { Frame } from "@/components/Frame";
import { Rosette } from "@/components/Rosette";
import { getDictionary } from "@/i18n";
import { SCENARIOS } from "@/lib/types";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  const t = await getDictionary(lang);
  return (
    <Frame lang={lang} t={t}>
      <div className="shell relative grid gap-10 pt-6 lg:grid-cols-[1fr_1.1fr] lg:gap-14 lg:pt-14">
        <Rosette className="pointer-events-none absolute -bottom-40 -left-44 -z-10 size-[30rem] text-line max-lg:hidden" />
        <div>
          <h1 className="text-4xl font-extrabold sm:text-5xl">{t.title}</h1>
          <p className="mt-5 max-w-prose text-xl">{t.intro}</p>
          <Link href={`/${lang}/learn`} className="mt-6 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
            {t.learnLink}
          </Link>
        </div>
        <CallList
          lang={lang}
          labels={{ choose: t.chooseCall, quick: t.quick, full: t.full, answer: t.answer }}
          calls={SCENARIOS.map((id) => ({
            id,
            title: t[`scenario_${id}_title`],
            from: t[`scenario_${id}_from`],
          }))}
        />
      </div>
    </Frame>
  );
}
