"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/i18n";
import type { Report as ReportData } from "@/lib/types";
import { Rosette } from "../Rosette";
import { CallFailed, getReport, rewindCall, sendReply, startCall, type CallError, type Opened } from "./api";
import { CallAudio } from "./audio";
import { Report } from "./Report";

type Phase = "ready" | "ringing" | "connecting" | "speaking" | "listening" | "typing" | "thinking" | "reporting" | "report" | "failed";

type Props = {
  lang: string;
  t: Dictionary;
  scenario: string;
  length: "quick" | "full";
  caller: { name: string; org: string; wantsCode: boolean };
};

/** Two silent turns in a row and we stop waiting for a voice and offer typing. */
const MAX_SILENCES = 2;

export function CallScreen({ lang, t, scenario, length, caller }: Props) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [line, setLine] = useState("");
  const [heard, setHeard] = useState("");
  const [code, setCode] = useState("");
  const [showCode, setShowCode] = useState(false);
  const [byText, setByText] = useState(false);
  const [micBlocked, setMicBlocked] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<CallError | null>(null);
  const [report, setReport] = useState<ReportData | null>(null);

  const audio = useRef<CallAudio | null>(null);
  const opening = useRef<Promise<Opened> | null>(null);
  const token = useRef("");
  const silences = useRef(0);
  const typing = useRef(false);
  /** Changes whenever a call starts or ends, so work from an older call is ignored. */
  const callId = useRef(0);
  const meter = useRef<HTMLDivElement>(null);

  useEffect(
    () => () => {
      callId.current++;
      audio.current?.close();
    },
    [],
  );

  const showLevel = (level: number) => meter.current?.style.setProperty("scale", String(1 + level * 0.35));

  function failWith(reason: unknown) {
    audio.current?.close();
    audio.current = null;
    setError(reason instanceof CallFailed ? reason.reason : "general");
    setPhase("failed");
  }

  function ring() {
    callId.current++;
    audio.current?.close();
    audio.current = new CallAudio();
    audio.current.startRinging();
    setError(null);
    // The first line is written while the phone rings, so answering feels instant.
    opening.current = startCall(lang, scenario, length);
    opening.current.catch(() => undefined);
    setPhase("ringing");
  }

  async function connect(pending: Promise<Opened>) {
    const id = ++callId.current;
    const device = audio.current;
    if (!device) return;
    device.stopRinging();
    setPhase("connecting");
    setHeard("");
    setLine("");
    setShowCode(false);
    silences.current = 0;
    try {
      const [first, microphone] = await Promise.all([pending, device.openMicrophone()]);
      if (id !== callId.current) return;
      setMicBlocked(!microphone);
      typing.current = !microphone;
      setByText(!microphone);
      token.current = first.token;
      setCode(first.code);
      await callerTurn(id, first);
    } catch (reason) {
      if (id === callId.current) failWith(reason);
    }
  }

  async function callerTurn(id: number, reply: { line: string; audio: string | null; asking: boolean }) {
    setLine(reply.line);
    if (reply.asking && caller.wantsCode) setShowCode(true);
    setPhase("speaking");
    if (reply.audio) await audio.current?.play(reply.audio);
    if (id !== callId.current) return;
    await playerTurn(id);
  }

  async function playerTurn(id: number) {
    if (typing.current) {
      setPhase("typing");
      return;
    }
    setPhase("listening");
    const recording = await audio.current?.listen(showLevel);
    if (id !== callId.current || recording === undefined) return;
    silences.current = recording ? 0 : silences.current + 1;
    if (silences.current >= MAX_SILENCES) {
      typing.current = true;
      setByText(true);
    }
    await submit(id, recording);
  }

  async function submit(id: number, reply: Blob | string | null) {
    setPhase("thinking");
    try {
      const next = await sendReply(token.current, reply);
      if (id !== callId.current) return;
      token.current = next.token;
      setHeard(next.heard ?? "");
      if (next.outcome) await finish();
      else await callerTurn(id, next);
    } catch (reason) {
      if (id === callId.current) failWith(reason);
    }
  }

  async function finish() {
    const id = ++callId.current;
    audio.current?.close();
    audio.current = null;
    setPhase("reporting");
    try {
      const result = await getReport(token.current);
      if (id !== callId.current) return;
      token.current = result.token;
      setReport(result.report);
      setPhase("report");
    } catch (reason) {
      if (id === callId.current) failWith(reason);
    }
  }

  function replay(turn: number) {
    audio.current?.close();
    audio.current = new CallAudio();
    void connect(rewindCall(token.current, turn));
  }

  function toggleTyping() {
    typing.current = !typing.current;
    setByText(typing.current);
    silences.current = 0;
    if (phase === "listening") {
      audio.current?.cancelReply();
      setPhase("typing");
    } else if (phase === "typing") {
      void playerTurn(callId.current);
    }
  }

  if (phase === "report" && report) {
    return <Report t={t} lang={lang} report={report} onReplay={replay} />;
  }

  const status: Partial<Record<Phase, string>> = {
    ringing: t.ringing,
    connecting: t.connecting,
    speaking: t.callerSpeaking,
    listening: t.listening,
    typing: t.typeHere,
    thinking: t.thinking,
    reporting: t.preparingReport,
  };
  const errorText = { busy: t.errorBusy, limit: t.errorLimit, expired: t.errorExpired, general: t.errorGeneral };
  const live = ["speaking", "listening", "typing", "thinking"].includes(phase);

  return (
    <main className="flex min-h-dvh flex-col overflow-x-clip bg-night text-paper-light">
      <p className="bg-paper py-1.5 text-center text-base font-semibold text-ink">{t.practiceOnly}</p>

      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col px-5 pt-8 pb-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold">{caller.name}</h1>
          <p className="text-lg text-line">{caller.org}</p>
          <p className="mt-3 min-h-7 font-medium" role="status">
            {status[phase]}
          </p>
        </div>

        {showCode && live && (
          <aside className="sms-arrive mt-4 rounded-xl bg-paper-light px-4 py-3 text-ink">
            <p className="text-base font-semibold">{t.smsTitle}</p>
            <p>{t.smsBody.replace("{code}", code)}</p>
          </aside>
        )}

        <div className="relative my-6 grid flex-1 place-items-center">
          <div ref={meter} className="absolute transition-[scale] duration-75">
            <Rosette
              className={`size-72 ${phase === "listening" ? "text-paper" : "text-asli"} ${live ? "opacity-40" : ""} ${phase === "speaking" || phase === "ringing" ? "rosette-turn" : ""}`}
            />
          </div>
          {phase === "ready" ? (
            <div className="relative space-y-3 rounded-xl bg-night-raised px-5 py-5">
              <p>{t.beforeYouAnswer}</p>
              <p className="font-semibold">{t.neverReal}</p>
              <p className="text-base text-line">{t.privacy}</p>
            </div>
          ) : phase === "failed" && error ? (
            <p className="relative rounded-xl bg-night-raised px-5 py-5 text-center" role="alert">
              {errorText[error]}
            </p>
          ) : (
            live && (
              <div className="relative w-full space-y-3 text-center">
                {heard && phase !== "listening" && (
                  <p className="text-base text-line">
                    {t.youSaid}: {heard}
                  </p>
                )}
                <p className="text-xl leading-relaxed font-medium">{line}</p>
              </div>
            )
          )}
        </div>

        {micBlocked && live && <p className="mb-4 text-center text-base text-line">{t.micBlocked}</p>}

        {phase === "typing" && (
          <form
            className="mb-4 flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              const text = draft.trim();
              if (!text) return;
              setDraft("");
              void submit(callId.current, text);
            }}
          >
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              aria-label={t.typeHere}
              placeholder={t.typeHere}
              maxLength={300}
              autoFocus
              className="min-h-13 min-w-0 flex-1 rounded-lg bg-paper-light px-4 text-ink placeholder:text-ink-soft"
            />
            <button type="submit" className="btn bg-paper text-ink">
              {t.send}
            </button>
          </form>
        )}

        {phase === "ready" && (
          <button type="button" onClick={ring} className="btn bg-paper text-xl text-ink">
            {t.homeLink}
          </button>
        )}

        {phase === "ringing" && (
          <div className="grid grid-cols-2 gap-3">
            <Link href={`/${lang}`} className="btn bg-stamp text-paper-light">
              {t.decline}
            </Link>
            <button
              type="button"
              onClick={() => opening.current && void connect(opening.current)}
              className="btn bg-asli text-paper-light"
            >
              {t.answer}
            </button>
          </div>
        )}

        {live && (
          <div className="grid gap-3">
            {phase === "listening" && (
              <button type="button" onClick={() => audio.current?.finishReply()} className="btn bg-paper text-ink">
                {t.doneSpeaking}
              </button>
            )}
            <button type="button" onClick={() => void finish()} className="btn bg-stamp text-paper-light">
              {t.hangUp}
            </button>
            {!micBlocked && (
              <button type="button" onClick={toggleTyping} className="min-h-11 underline underline-offset-4">
                {byText ? t.speakInstead : t.typeInstead}
              </button>
            )}
          </div>
        )}

        {phase === "failed" && (
          <div className="grid gap-3">
            {error !== "limit" && (
              <button type="button" onClick={ring} className="btn bg-paper text-ink">
                {t.tryAgain}
              </button>
            )}
            <Link href={`/${lang}/learn`} className="btn btn-line">
              {t.learnLink}
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
