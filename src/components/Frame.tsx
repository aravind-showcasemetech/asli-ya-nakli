import Link from "next/link";
import type { Dictionary } from "@/i18n";
import { LanguageMenu } from "./LanguageMenu";
import { ThemeButton } from "./ThemeButton";
import { Wordmark } from "./Wordmark";

type Props = { lang: string; t: Dictionary; path?: string; children: React.ReactNode };

export function Frame({ lang, t, path = "", children }: Props) {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <header className="shell flex items-center gap-x-2 py-3 sm:gap-x-4">
        <Link href={`/${lang}`} className="mr-auto text-xl font-bold whitespace-nowrap">
          <Wordmark />
        </Link>
        <nav className="mr-2 flex gap-6 max-lg:hidden">
          <Link href={`/${lang}#how`} className="flex min-h-11 items-center underline-offset-4 hover:underline">
            {t.navHow}
          </Link>
          <Link href={`/${lang}/learn`} className="flex min-h-11 items-center underline-offset-4 hover:underline">
            {t.navTricks}
          </Link>
        </nav>
        <LanguageMenu key={lang} lang={lang} path={path} title={t.menuTitle} />
        <ThemeButton label={t.themeLabel} />
        <Link href={`/${lang}/studio`} className="btn btn-accent min-h-11 px-4 text-base max-md:hidden">
          {t.openStudio}
        </Link>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-line">
        <div className="shell flex flex-wrap items-start justify-between gap-x-10 gap-y-2 py-7">
          <p className="max-w-prose font-medium">{t.helpline}</p>
          <div className="flex flex-wrap gap-x-6 text-base">
            <Link href={`/${lang}/learn`} className="link flex min-h-11 items-center">
              {t.learnLink}
            </Link>
            <a href="https://www.sarvam.ai" className="link flex min-h-11 items-center">
              {t.builtWith}
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
