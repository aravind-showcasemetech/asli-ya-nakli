import Link from "next/link";
import type { Dictionary } from "@/i18n";
import { LanguageMenu } from "./LanguageMenu";
import { Wordmark } from "./Wordmark";

type Props = { lang: string; t: Dictionary; path?: string; children: React.ReactNode };

export function Frame({ lang, t, path = "", children }: Props) {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <header className="shell flex items-center gap-x-6 py-4">
        <Link href={`/${lang}`} className="mr-auto text-xl font-extrabold whitespace-nowrap">
          <Wordmark />
        </Link>
        <nav className="flex gap-6 max-md:hidden">
          <Link href={`/${lang}#how`} className="flex min-h-11 items-center underline-offset-4 hover:underline">
            {t.navHow}
          </Link>
          <Link href={`/${lang}/learn`} className="flex min-h-11 items-center underline-offset-4 hover:underline">
            {t.navTricks}
          </Link>
        </nav>
        <LanguageMenu key={lang} lang={lang} path={path} title={t.menuTitle} />
        <Link href={`/${lang}/studio`} className="btn btn-ink min-h-11 px-4 text-base max-md:hidden">
          {t.openStudio}
        </Link>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-ink text-paper-light">
        <div className="shell flex flex-wrap items-center justify-between gap-x-10 gap-y-3 py-7">
          <div>
            <p className="max-w-prose font-medium">{t.helpline}</p>
            <a href="https://www.sarvam.ai" className="inline-block py-2 text-base text-line underline underline-offset-4">
              {t.builtWith}
            </a>
          </div>
          <Link href={`/${lang}/learn`} className="flex min-h-11 items-center underline underline-offset-4">
            {t.learnLink}
          </Link>
        </div>
      </footer>
    </div>
  );
}
