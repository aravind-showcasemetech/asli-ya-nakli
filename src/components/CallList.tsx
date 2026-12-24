"use client";

import Link from "next/link";
import { useState } from "react";

type Props = {
  lang: string;
  labels: { choose: string; quick: string; full: string; answer: string };
  calls: { id: string; title: string; from: string }[];
};

export function CallList({ lang, labels, calls }: Props) {
  const [length, setLength] = useState<"quick" | "full">("full");
  return (
    <section aria-labelledby="choose-call">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="choose-call" className="text-2xl">
          {labels.choose}
        </h2>
        <div className="flex rounded-lg border border-ink p-0.5" role="group">
          {(["quick", "full"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={length === option}
              onClick={() => setLength(option)}
              className="min-h-11 rounded-md px-4 text-base font-medium aria-pressed:bg-ink aria-pressed:text-paper-light"
            >
              {labels[option]}
            </button>
          ))}
        </div>
      </div>
      <ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-paper-light">
        {calls.map((call) => (
          <li key={call.id}>
            <Link
              href={`/${lang}/call/${call.id}?length=${length}`}
              prefetch={false}
              className="group flex items-center gap-4 px-4 py-4 sm:px-5"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-base text-ink-soft">{call.from}</span>
                <span className="block text-xl leading-snug font-bold">{call.title}</span>
              </span>
              <span className="btn shrink-0 bg-asli px-4 text-base text-paper-light group-hover:bg-ink">
                {labels.answer}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
