"use client";

import Link from "next/link";
import { useState } from "react";
import type { Dictionary } from "@/i18n";
import type { ScenarioId } from "@/lib/types";
import { Wordmark } from "../Wordmark";
import { CallScreen } from "./CallScreen";

export type Caller = { id: ScenarioId; name: string; org: string; wantsCode: boolean };

type Props = {
  lang: string;
  t: Dictionary;
  callers: Caller[];
  picked: ScenarioId | null;
  startLength: "quick" | "full";
  languageMenu: React.ReactNode;
};

/** Callers on the left, the phone on the right. On a small screen, one at a time. */
export function Studio({ lang, t, callers, picked, startLength, languageMenu }: Props) {
  const [chosen, setChosen] = useState<ScenarioId>(picked ?? callers[0].id);
  const [length, setLength] = useState(startLength);
  /** Only matters on a small screen. */
  const [onPhone, setOnPhone] = useState(picked !== null);
  const [busy, setBusy] = useState(false);
  const caller = callers.find((c) => c.id === chosen) ?? callers[0];

  return (
    <div className="flex h-dvh flex-col overflow-hidden lg:grid lg:grid-cols-[25rem_1fr]">
      <div className={`flex min-h-0 flex-1 flex-col overflow-y-auto ${onPhone ? "max-lg:hidden" : ""}`}>
        <header className="flex items-center justify-between gap-4 px-5 py-4">
          <Link href={`/${lang}`} className="text-xl font-extrabold">
            <Wordmark />
          </Link>
          {languageMenu}
        </header>
        <div className="px-5 pb-8">
          <h1 className="mt-3 text-4xl font-extrabold">{t.studioTitle}</h1>
          <p className="mt-1 text-xl">{t.studioIntro}</p>

          <fieldset disabled={busy} className="mt-6 disabled:opacity-50">
            <legend className="text-base text-ink-soft">{t.callLength}</legend>
            <div className="mt-1.5 grid grid-cols-2 rounded-lg border border-ink p-0.5">
              {(["quick", "full"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={length === option}
                  onClick={() => setLength(option)}
                  className="min-h-11 rounded-md px-3 font-medium aria-pressed:bg-ink aria-pressed:text-paper-light"
                >
                  {t[option]}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset disabled={busy} className="mt-6 disabled:opacity-50">
            <legend className="text-base text-ink-soft">{t.chooseCall}</legend>
            <ul className="mt-1.5 divide-y divide-line overflow-hidden rounded-xl border border-line bg-paper-light">
              {callers.map(({ id }) => (
                <li key={id}>
                  <button
                    type="button"
                    aria-pressed={id === chosen}
                    onClick={() => {
                      setChosen(id);
                      setOnPhone(true);
                    }}
                    className="block w-full px-4 py-3 text-left -outline-offset-4 hover:bg-paper lg:aria-pressed:bg-ink lg:aria-pressed:text-paper-light"
                  >
                    <span className="block text-base opacity-80">{t[`scenario_${id}_from`]}</span>
                    <span className="block text-xl leading-snug font-bold">{t[`scenario_${id}_title`]}</span>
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
