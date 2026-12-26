import type { Metadata } from "next";
import Link from "next/link";
import { Frame } from "@/components/Frame";
import { getDictionary } from "@/i18n";
import { TRICKS } from "@/lib/types";

export async function generateMetadata({ params }: PageProps<"/[lang]/learn">): Promise<Metadata> {
  const t = await getDictionary((await params).lang);
  return { title: t.learnTitle, description: t.learnIntro };
}

export default async function Learn({ params }: PageProps<"/[lang]/learn">) {
  const { lang } = await params;
  const t = await getDictionary(lang);
  return (
    <Frame lang={lang} t={t} path="/learn">
      <div className="shell pt-6 lg:pt-12">
        <h1 className="max-w-3xl text-4xl sm:text-5xl">{t.learnTitle}</h1>
        <p className="mt-5 max-w-prose text-xl text-muted">{t.learnIntro}</p>
        <section className="mt-10 rounded-lg bg-surface px-6 py-7">
          <h2 className="text-2xl">{t.goldenTitle}</h2>
          <p className="mt-2 text-xl">{t.goldenBody}</p>
        </section>
        <ul className="mt-6 divide-y divide-line">
          {TRICKS.map((trick) => (
            <li key={trick} id={trick} className="grid scroll-mt-6 gap-x-10 gap-y-4 py-8 lg:grid-cols-2">
              <div>
                <h2 className="text-2xl">{t[`trick_${trick}_name`]}</h2>
                <p className="mt-2 max-w-prose">{t[`trick_${trick}_how`]}</p>
              </div>
              <dl className="grid gap-3 sm:grid-cols-2">
                <div>
                  <dt className="text-base text-muted">{t.itSounds}</dt>
                  <dd className="text-xl font-semibold text-bad">{t[`trick_${trick}_line`]}</dd>
                </div>
                <div>
                  <dt className="text-base text-muted">{t.yourReply}</dt>
                  <dd className="text-xl font-semibold text-good">{t[`trick_${trick}_reply`]}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
        <Link href={`/${lang}/studio`} className="btn btn-accent my-8">
          {t.openStudio}
        </Link>
      </div>
    </Frame>
  );
}
