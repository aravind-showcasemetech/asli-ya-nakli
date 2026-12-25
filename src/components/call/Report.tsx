"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/i18n";
import type { Report as ReportData } from "@/lib/types";

const RESULT = {
  fell: "resultFell",
  spotted: "resultSpotted",
  hungup: "resultHungup",
  survived: "resultSurvived",
} as const;

/** After a mystery call, the first thing to say is whether they judged it right. */
function resultKey({ outcome, genuine, verdict }: ReportData) {
  if (outcome === "fell" || !verdict) return RESULT[outcome];
  if (genuine) return verdict === "real" ? "resultRightReal" : "resultWrongReal";
  return verdict === "fake" ? "resultRightFake" : "resultWrongFake";
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

type Props = { t: Dictionary; lang: string; report: ReportData; onReplay: (turn: number) => void; onAnother: () => void };

export function Report({ t, lang, report, onReplay, onAnother }: Props) {
  const missed = report.outcome === "fell" || (!report.genuine && report.verdict === "real");
  const [copied, setCopied] = useState(false);
  const player = useRef<HTMLAudioElement | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
    return () => player.current?.pause();
  }, []);

  function listen() {
    player.current?.pause();
    player.current = new Audio(`data:audio/mpeg;base64,${report.summaryAudio}`);
    void player.current.play();
  }

  async function share() {
    const url = `${location.origin}/${lang}`;
    const text = t.shareText.replace("{score}", String(report.score));
    try {
      if (navigator.share) {
        await navigator.share({ text, url });
      } else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setCopied(true);
      }
    } catch {
      // The player closed the share sheet.
    }
  }

  return (
    <section className="h-full overflow-y-auto bg-paper">
      <div className="shell max-w-3xl py-10 sm:py-12">
      <h1
        ref={heading}
        tabIndex={-1}
        className={`stamp stamp-press text-4xl focus:outline-[1.5px] sm:text-5xl ${missed ? "text-stamp" : "text-asli"}`}
      >
        {t[resultKey(report)]}
      </h1>

      <p className="mt-10 max-w-prose text-xl">{report.summary}</p>
      {report.summaryAudio && (
        <button type="button" onClick={listen} className="btn btn-line mt-4">
          {t.listenSummary}
        </button>
      )}

      <section className="mt-8 grid rounded-xl bg-ink text-paper-light sm:grid-cols-[auto_1fr]">
        <p className="border-ink-soft px-6 py-5 max-sm:border-b sm:border-r">
          <span className="block text-base">{t.scoreLabel}</span>
          <span className="text-6xl leading-none font-extrabold tabular-nums">{report.score}</span>
          <span className="text-xl"> / 100</span>
        </p>
        <div className="px-6 py-5">
          {report.genuine || (missed && !report.weakSpot) ? (
            <>
              <h2 className="text-2xl">{t.tellTitle}</h2>
              <p className="mt-2">{t.tellBody}</p>
            </>
          ) : report.weakSpot ? (
            <>
              <h2 className="text-base font-normal">{t.weakSpot}</h2>
              <p className="text-3xl leading-tight font-bold">{t[`trick_${report.weakSpot}_name`]}</p>
              <p className="mt-2">{t[`trick_${report.weakSpot}_how`]}</p>
            </>
          ) : (
            <h2 className="text-2xl">{t.noWeakSpot}</h2>
          )}
        </div>
      </section>

      {report.moments.length > 0 && (
        <section className="mt-12">
          <h2 className="text-2xl">{t.moments}</h2>
          <ul className="mt-2 divide-y divide-line">
            {report.moments.map((moment) => (
              <li key={moment.turn} className="py-7">
                <p className="text-base text-ink-soft">
                  <span className="tabular-nums">{clock(moment.at)}</span> {t.youSaid}
                </p>
                <blockquote className="text-2xl leading-snug font-semibold">{moment.quote}</blockquote>
                <p className="mt-3">
                  <strong className={moment.good ? "text-asli" : "text-stamp"}>
                    {moment.good ? t.wellDone : t[`trick_${moment.trick}_name`]}
                  </strong>
                </p>
                <p className="max-w-prose">{moment.why}</p>
                <div className="mt-4 rounded-lg bg-paper-light px-5 py-4">
                  <p className="text-base text-ink-soft">{t.sayInstead}</p>
                  <p className="text-xl font-semibold text-asli">{moment.say}</p>
                </div>
                {!moment.good && (
                  <button type="button" onClick={() => onReplay(moment.turn)} className="btn btn-ink mt-4">
                    {t.replayMoment}
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-8 flex flex-wrap gap-3">
        <button type="button" onClick={onAnother} className="btn btn-ink">
          {t.practiseAnother}
        </button>
        <button type="button" onClick={() => void share()} className="btn btn-line">
          {copied ? t.copied : t.share}
        </button>
        <Link href={`/${lang}/learn`} className="btn btn-line">
          {t.learnLink}
        </Link>
      </div>
      <p className="mt-10 border-t border-line pt-5 font-medium">{t.helpline}</p>
      </div>
    </section>
  );
}
