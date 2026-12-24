import { Rosette } from "@/components/Rosette";
import { CALL_LANGUAGES } from "@/lib/languages";

export default function PickLanguage() {
  return (
    <main className="relative min-h-dvh overflow-hidden py-10 sm:py-16">
      <Rosette className="pointer-events-none absolute -top-24 -right-28 size-96 text-line sm:size-[34rem]" />
      <div className="shell relative">
        <h1 className="text-5xl leading-none font-extrabold sm:text-7xl">
          Asli <span className="font-light">ya</span> <span className="text-stamp">Nakli</span>
        </h1>
        <p className="mt-5 max-w-md text-xl">
          Answer a practice scam call in your own language. Find out which tricks work on you.
        </p>
        <h2 className="mt-12 text-lg font-semibold">Choose your language</h2>
        <ul className="mt-3 grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line sm:grid-cols-3 lg:grid-cols-4">
          {CALL_LANGUAGES.map((l) => (
            <li key={l.slug} className="bg-paper-light last:col-span-full lg:last:col-span-2">
              {/* A full page load: this page and the language pages have separate root layouts. */}
              <a
                href={`/${l.slug}`}
                className="flex min-h-24 flex-col justify-center px-4 py-3 hover:bg-ink hover:text-paper-light"
              >
                <span lang={l.htmlLang} className="text-2xl leading-snug font-bold">
                  {l.native}
                </span>
                {l.native !== l.english && <span className="text-base">{l.english}</span>}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
