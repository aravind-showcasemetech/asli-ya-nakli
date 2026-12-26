"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { Dictionary } from "@/i18n";
import type { Choice } from "@/lib/types";
import { CALL_PICTURE } from "../pictures";
import { ThemeButton } from "../ThemeButton";
import { Wordmark } from "../Wordmark";
import { CallScreen } from "./CallScreen";

export type Caller = { id: Choice; name: string; org: string };

type Props = {
  lang: string;
  t: Dictionary;
  callers: Caller[];
  picked: Choice | null;
  startLength: "quick" | "full";
  languageMenu: React.ReactNode;
};

/** Callers on the left, the phone on the right. On a small screen, one at a time. */
export function Studio({ lang, t, callers, picked, startLength, languageMenu }: Props) {
  const [chosen, setChosen] = useState<Choice>(picked ?? callers[0].id);
  const [length, setLength] = useState(startLength);
  /** Only matters on a small screen. */
  const [onPhone, setOnPhone] = useState(picked !== null);
  const [busy, setBusy] = useState(false);
  const caller = callers.find((c) => c.id === chosen) ?? callers[0];

  return (
    <div className="flex h-dvh flex-col overflow-hidden lg:grid lg:grid-cols-[25rem_1fr]">
      <div className={`flex min-h-0 flex-1 flex-col overflow-y-auto border-line lg:border-r ${onPhone ? "max-lg:hidden" : ""}`}>
        <header className="flex items-center gap-2 px-5 py-4">
          <Link href={`/${lang}`} className="mr-auto text-xl font-bold">
            <Wordmark />
          </Link>
          {languageMenu}
          <ThemeButton label={t.themeLabel} />
        </header>
        <div className="px-5 pb-8">
          <h1 className="mt-3 text-4xl">{t.studioTitle}</h1>
          <p className="mt-1 text-lg text-muted">{t.studioIntro}</p>

          <fieldset disabled={busy} className="mt-6 min-w-0 disabled:opacity-50">
            <legend className="text-base text-muted">{t.callLength}</legend>
            <div className="mt-1.5 grid grid-cols-2 rounded-lg bg-surface p-1">
              {(["quick", "full"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={length === option}
                  onClick={() => setLength(option)}
                  className="min-h-11 rounded-lg px-3 font-medium aria-pressed:bg-accent aria-pressed:text-on-fill"
                >
                  {t[option]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset disabled={busy} className="mt-6 min-w-0 disabled:opacity-50">
            <legend className="text-base text-muted">{t.chooseCall}</legend>
            <ul className="mt-1.5 space-y-1.5">
              {callers.map(({ id }) => (
                <li key={id}>
                  <button
                    type="button"
                    aria-pressed={id === chosen}
                    onClick={() => {
                      setChosen(id);
                      setOnPhone(true);
                    }}
                    className="flex w-full items-center gap-4 overflow-hidden rounded-lg bg-surface pr-4 text-left hover:outline-2 hover:outline-line lg:aria-pressed:outline-2 lg:aria-pressed:outline-accent"
                  >
                    <Image src={CALL_PICTURE[id]} alt="" sizes="6rem" className="w-20 shrink-0 self-stretch sm:w-24 object-cover" />
                    <span className="min-w-0 py-3">
                      <span className="block text-base text-muted">{t[`scenario_${id}_from`]}</span>
                      <span className="block text-xl leading-snug font-semibold">{t[`scenario_${id}_title`]}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </fieldset>
        </div>
      </div>

      <main className={`min-h-0 flex-1 lg:h-dvh ${onPhone ? "" : "max-lg:hidden"}`}>
        <CallScreen
          key={`${chosen}-${length}`}
          lang={lang}
          t={t}
          length={length}
          caller={caller}
          onBusy={setBusy}
          onLeave={() => setOnPhone(false)}
        />
      </main>
    </div>
  );
}
