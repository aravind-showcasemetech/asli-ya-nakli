import { CALL_LANGUAGES, callLanguage } from "@/lib/languages";

/** A native popover: opens, closes on Escape or an outside tap, and needs no script. */
export function LanguageMenu({ lang, path, title }: { lang: string; path: string; title: string }) {
  return (
    <>
      <button type="button" popoverTarget="languages" className="min-h-11 rounded-lg px-3 hover:bg-surface">
        {callLanguage(lang)?.native}
      </button>
      <div
        id="languages"
        popover="auto"
        className="m-auto w-[min(26rem,calc(100vw-2rem))] rounded-lg border border-line bg-page p-5 text-text backdrop:bg-black/50"
      >
        <p className="text-xl font-bold">{title}</p>
        <LanguageLinks lang={lang} path={path} className="mt-3 grid grid-cols-2 gap-x-4" />
      </div>
    </>
  );
}

/** Full page loads, because "/" and the language pages have separate root layouts. */
export function LanguageLinks({ lang, path = "", className }: { lang?: string; path?: string; className: string }) {
  return (
    <ul className={className}>
      {CALL_LANGUAGES.map((l) => (
        <li key={l.slug}>
          <a
            href={`/${l.slug}${path}`}
            lang={l.htmlLang}
            aria-current={l.slug === lang ? "true" : undefined}
            className="flex min-h-12 items-center text-xl font-semibold underline-offset-4 hover:underline aria-[current]:text-accent"
          >
            {l.native}
          </a>
        </li>
      ))}
    </ul>
  );
}
