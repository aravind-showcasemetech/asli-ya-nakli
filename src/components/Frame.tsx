import Link from "next/link";
import type { Dictionary } from "@/i18n";

export function Frame({ lang, t, children }: { lang: string; t: Dictionary; children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <header className="shell flex items-center justify-between gap-4 py-4">
        <Link href={`/${lang}`} className="text-xl font-extrabold">
          Asli <span className="font-light">ya</span> <span className="text-stamp">Nakli</span>
        </Link>
        <Link href="/" className="flex min-h-11 items-center underline underline-offset-4">
          {t.changeLanguage}
        </Link>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="mt-16 bg-ink text-paper-light">
        <p className="shell py-6 font-medium">{t.helpline}</p>
      </footer>
    </div>
  );
}
