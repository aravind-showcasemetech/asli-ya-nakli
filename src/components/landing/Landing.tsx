import Link from "next/link";
import type { Dictionary } from "@/i18n";
import { SCENARIOS, TRICKS } from "@/lib/types";
import { Frame } from "../Frame";
import { LanguageLinks } from "../LanguageMenu";
import { SampleCall } from "./SampleCall";

const STEPS = [1, 2, 3, 4] as const;
const SOURCE = "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2226441";

export function Landing({ lang, t }: { lang: string; t: Dictionary }) {
  const studio = `/${lang}/studio`;
  return (
    <Frame lang={lang} t={t}>
      <section className="shell grid items-center gap-x-14 gap-y-16 pt-8 pb-20 max-lg:grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:pt-14 lg:pb-28">
        <div>
          <h1 className={`leading-[1.15] font-extrabold ${lang === "en" ? "text-5xl sm:text-6xl lg:text-7xl" : "text-4xl sm:text-5xl lg:text-6xl"}`}>{t.title}</h1>
          <p className="mt-6 max-w-xl text-xl">{t.intro}</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href={studio} className="btn btn-ink px-7 text-xl">
              {t.openStudio}
            </Link>
            <a href="#how" className="flex min-h-11 items-center font-semibold underline underline-offset-4">
              {t.navHow}
            </a>
          </div>
        </div>
        <SampleCall t={t} />
      </section>

      <section className="bg-ink text-paper-light">
        <div className="shell grid gap-x-14 gap-y-10 py-16 max-lg:grid-cols-1 lg:grid-cols-2 lg:py-24">
          <div>
            <h2 className="text-3xl sm:text-4xl">{t.problemTitle}</h2>
            <p className="mt-5 max-w-prose text-xl">{t.problemWhy}</p>
          </div>
          <div>
            <p className="text-5xl leading-tight font-extrabold text-paper sm:text-6xl">{t.problemAmount}</p>
            <p className="mt-2 text-xl">{t.problemLost}</p>
            <p className="mt-2 text-xl">{t.problemRate}</p>
            <a href={SOURCE} className="mt-5 inline-block py-2 text-base text-line underline underline-offset-4">
              {t.problemSource}
            </a>
          </div>
        </div>
      </section>

      <section id="how" className="shell scroll-mt-4 py-16 lg:py-24">
        <h2 className="max-w-2xl text-3xl sm:text-5xl">{t.howTitle}</h2>
        <div className="mt-10 grid items-start gap-x-14 gap-y-12 max-lg:grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <ol className="divide-y divide-line border-y border-line">
            {STEPS.map((n) => (
              <li key={n} className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 py-6">
                <span aria-hidden="true" className="text-4xl leading-none font-extrabold text-stamp">
                  {n}
                </span>
                <div>
                  <h3 className="text-2xl">{t[`step${n}Title`]}</h3>
                  <p className="mt-1 max-w-prose">{t[`step${n}Body`]}</p>
                </div>
              </li>
            ))}
          </ol>
          <SampleReport t={t} />
        </div>
      </section>

      <section className="bg-paper-light">
        <div className="shell py-16 lg:py-24">
          <Link
            href={`${studio}?call=mystery`}
            prefetch={false}
            className="grid items-center gap-x-10 gap-y-6 rounded-2xl bg-ink p-7 text-paper-light max-sm:grid-cols-1 sm:grid-cols-[minmax(0,1fr)_auto] sm:p-10"
          >
            <span>
              <span className="block text-line">{t.scenario_mystery_from}</span>
              <span className="mt-1 block text-3xl leading-tight font-bold sm:text-4xl">{t.scenario_mystery_title}</span>
              <span className="mt-3 block max-w-prose">{t.mysteryIntro}</span>
            </span>
            <span className="btn bg-paper text-xl text-ink max-sm:w-fit">{t.answer}</span>
          </Link>
          <h2 className="mt-16 text-3xl sm:text-4xl">{t.callsTitle}</h2>
          <ul className="mt-6 divide-y divide-line">
            {SCENARIOS.map((id) => (
              <li key={id}>
                <Link
                  href={`${studio}?call=${id}`}
                  prefetch={false}
                  className="group grid items-center gap-x-8 gap-y-1 py-5 sm:grid-cols-[13rem_1fr_auto]"
                >
                  <span className="text-ink-soft">{t[`scenario_${id}_from`]}</span>
                  <span className="text-2xl leading-snug font-bold group-hover:text-asli">{t[`scenario_${id}_title`]}</span>
                  <span className="btn btn-line text-base group-hover:bg-ink group-hover:text-paper-light max-sm:mt-2 max-sm:w-fit">
                    {t.answer}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="shell grid gap-x-14 gap-y-8 py-16 max-lg:grid-cols-1 lg:grid-cols-2 lg:py-24">
        <div>
          <h2 className="text-3xl sm:text-4xl">{t.learnTitle}</h2>
          <p className="mt-5 max-w-prose text-xl">{t.learnIntro}</p>
          <Link href={`/${lang}/learn`} className="btn btn-line mt-7">
            {t.learnLink}
          </Link>
        </div>
        <ul className="divide-y divide-line">
          {TRICKS.map((trick) => (
            <li key={trick}>
              <Link href={`/${lang}/learn#${trick}`} className="block py-3 text-2xl font-bold hover:text-stamp">
                {t[`trick_${trick}_name`]}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t border-line">
        <div className="shell grid gap-x-14 gap-y-12 py-16 max-lg:grid-cols-1 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl">{t.languagesTitle}</h2>
            <p className="mt-3 max-w-prose">{t.languagesBody}</p>
            <LanguageLinks lang={lang} className="mt-4 flex flex-wrap gap-x-7" />
          </div>
          <div>
            <h2 className="text-3xl">{t.safeTitle}</h2>
            <p className="mt-3 max-w-prose">{t.safeBody}</p>
            <p className="mt-3 max-w-prose">{t.neverReal}</p>
          </div>
        </div>
      </section>

      <section className="bg-asli text-paper-light">
        <div className="shell flex flex-wrap items-center justify-between gap-8 py-14">
          <h2 className="max-w-2xl text-3xl sm:text-5xl">{t.closingTitle}</h2>
          <Link href={studio} className="btn bg-paper px-7 text-xl text-ink hover:bg-paper-light">
            {t.openStudio}
          </Link>
        </div>
      </section>
    </Frame>
  );
}

function SampleReport({ t }: { t: Dictionary }) {
  return (
    <figure className="rounded-2xl bg-paper-light p-6 sm:p-8">
      <p className="stamp text-2xl text-stamp">{t.resultFell}</p>
      <p className="mt-8 text-base text-ink-soft">{t.youSaid}</p>
      <blockquote className="text-2xl leading-snug font-semibold">{t.sampleSlip}</blockquote>
      <p className="mt-6 text-base text-ink-soft">{t.weakSpot}</p>
      <p className="text-2xl font-bold text-stamp">{t.trick_urgency_name}</p>
      <p>{t.trick_urgency_how}</p>
      <div className="mt-6 border-t border-line pt-5">
        <p className="text-base text-ink-soft">{t.sayInstead}</p>
        <p className="text-2xl font-semibold text-asli">{t.trick_urgency_reply}</p>
      </div>
    </figure>
  );
}
