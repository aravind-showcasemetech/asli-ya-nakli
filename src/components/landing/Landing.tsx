import Image from "next/image";
import Link from "next/link";
import type { Dictionary } from "@/i18n";
import { CHOICES } from "@/lib/types";
import { Frame } from "../Frame";
import { LanguageLinks } from "../LanguageMenu";
import { CALL_PICTURE, familyPicture } from "../pictures";

const STEPS = [1, 2, 3, 4] as const;
const SOURCE = "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2226441";

/** In the order they run while the player waits for the caller to answer. */
const MODELS = [
  ["Saaras", "techHear"],
  ["Prism", "techJudge"],
  ["Sarvam 105B", "techWrite"],
  ["Bulbul", "techSpeak"],
] as const;

export function Landing({ lang, t }: { lang: string; t: Dictionary }) {
  const studio = `/${lang}/studio`;
  const h2 = "text-3xl sm:text-4xl";
  return (
    <Frame lang={lang} t={t}>
      <section className="shell grid min-h-[calc(100svh-4.25rem)] content-center items-center gap-x-12 gap-y-9 py-8 max-lg:grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div>
          <h1 className={lang === "en" ? "text-4xl sm:text-5xl lg:text-[3.375rem]" : "text-3xl sm:text-4xl"}>{t.title}</h1>
          <p className="mt-5 max-w-xl text-muted">{t.intro}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href={studio} className="btn btn-accent">
              {t.openStudio}
            </Link>
            <a href="#demo" className="btn btn-line">
              {t.demoTitle}
            </a>
          </div>
          <p className="mt-4 text-base text-muted">{t.freeNote}</p>
        </div>
        <Image src={familyPicture} alt="" preload sizes="(min-width: 64rem) 38rem, 100vw" className="w-full rounded-lg" />
      </section>

      <section className="screen bg-surface">
        <div className="shell">
          <p className="text-[clamp(2.75rem,11vw,9rem)] leading-tight font-semibold tracking-tight">{t.problemAmount}</p>
          <p className="mt-2 max-w-3xl text-2xl sm:text-3xl">{t.problemLost}</p>
          <p className="mt-10 max-w-2xl text-xl text-muted">
            {t.problemRate} {t.problemWhy}
          </p>
          <a href={SOURCE} className="link mt-6 inline-block py-2 text-base text-muted">
            {t.problemSource}
          </a>
        </div>
      </section>

      <section id="demo" className="shell flex min-h-svh flex-col justify-center py-10">
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
          <h2 className={h2}>{t.demoTitle}</h2>
          <p className="text-muted">{t.demoNote}</p>
        </div>
        <video
          controls
          playsInline
          preload="none"
          poster="/demo.jpg"
          width={1920}
          height={1080}
          aria-label={t.demoTitle}
          className="mt-6 h-auto w-full rounded-lg border border-line bg-surface lg:max-w-[max(40rem,calc((100svh-10rem)*16/9))]"
        >
          <source src="/demo.mp4" type="video/mp4" />
        </video>
      </section>

      <section className="screen bg-surface lg:h-svh lg:min-h-[44rem]">
        <div className="shell flex min-h-0 flex-1 flex-col">
          <h2 className={h2}>{t.callsTitle}</h2>
          <ul className="mt-6 grid min-h-0 flex-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:grid-rows-2">
            {CHOICES.map((id) => (
              <li key={id} className="min-h-0">
                <Link
                  href={`${studio}?call=${id}`}
                  prefetch={false}
                  className="group flex h-full flex-col overflow-hidden rounded-lg border border-line bg-page hover:border-accent"
                >
                  <Image
                    src={CALL_PICTURE[id]}
                    alt=""
                    sizes="(min-width: 64rem) 23rem, (min-width: 40rem) 50vw, 100vw"
                    className="w-full object-cover object-[50%_12%] max-lg:aspect-[3/2] lg:h-0 lg:min-h-0 lg:flex-1"
                  />
                  <span className="flex flex-col px-5 pt-3 pb-4 max-lg:flex-1">
                    <span className="text-base text-muted">{t[`scenario_${id}_from`]}</span>
                    <span className="text-xl leading-snug font-semibold">{t[`scenario_${id}_title`]}</span>
                    <span className="mt-auto pt-2 text-base font-semibold text-accent group-hover:underline">{t.startCall}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="how" className="shell grid min-h-svh content-center items-center gap-x-12 gap-y-10 py-16 max-lg:grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div>
          <h2 className={h2}>{t.navHow}</h2>
          <ol className="mt-4 divide-y divide-line">
            {STEPS.map((n) => (
              <li key={n} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-3 py-5">
                <span className="text-muted tabular-nums">{n}</span>
                <div>
                  <h3>{t[`step${n}Title`]}</h3>
                  <p className="mt-1 text-base text-muted">{t[`step${n}Body`]}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
        <SampleReport t={t} />
      </section>

      <section className="screen bg-surface">
        <div className="shell">
          <h2 className={h2}>{t.techTitle}</h2>
          <p className="mt-3 text-xl text-muted">{t.techIntro}</p>
          <dl className="mt-10 divide-y divide-line border-y border-line">
            {MODELS.map(([model, does]) => (
              <div key={model} className="grid gap-x-12 gap-y-1 py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:py-7">
                <dt className="text-2xl font-semibold">{model}</dt>
                <dd className="text-xl">{t[does]}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="shell grid min-h-svh content-center gap-x-16 gap-y-12 py-16 max-lg:grid-cols-1 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div>
          <h2 className={h2}>{t.safeTitle}</h2>
          <p className="mt-4 max-w-prose text-xl text-muted">{t.safeBody}</p>
          <p className="mt-4 max-w-prose text-xl text-muted">{t.neverReal}</p>
        </div>
        <div>
          <h2 className={h2}>{t.languagesTitle}</h2>
          <p className="mt-4 max-w-prose text-xl text-muted">{t.languagesBody}</p>
          <LanguageLinks lang={lang} className="mt-4 grid grid-cols-2 gap-x-6 sm:grid-cols-3" />
        </div>
      </section>
    </Frame>
  );
}

/** The report, as it looks after someone gives in to being rushed. */
function SampleReport({ t }: { t: Dictionary }) {
  return (
    <figure className="overflow-hidden rounded-lg border border-line">
      <figcaption className="border-b border-line bg-surface px-6 py-3 text-base text-muted">{t.sampleTitle}</figcaption>
      <div className="p-6 sm:p-8">
        <p className="text-2xl font-semibold text-bad">{t.resultFell}</p>
        <dl className="mt-5 space-y-5">
          <div>
            <dt className="text-base text-muted">{t.youSaid}</dt>
            <dd className="font-semibold">{t.sampleSlip}</dd>
          </div>
          <div>
            <dt className="text-base text-muted">{t.weakSpot}</dt>
            <dd className="font-semibold">{t.trick_urgency_name}</dd>
            <dd>{t.trick_urgency_how}</dd>
          </div>
          <div>
            <dt className="text-base text-muted">{t.sayInstead}</dt>
            <dd className="font-semibold text-good">{t.trick_urgency_reply}</dd>
          </div>
        </dl>
      </div>
    </figure>
  );
}
