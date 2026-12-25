"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/i18n";
import { VERDICTS, type CallReply, type Report as ReportData, type Verdict } from "@/lib/types";
import { Rosette } from "../Rosette";
import { CallFailed, getReport, rewindCall, sendReply, startCall, type CallError, type Opened } from "./api";
import { CallAudio } from "./audio";
import { Report } from "./Report";
import type { Caller } from "./Studio";

type Phase = "ready" | "ringing" | "connecting" | "speaking" | "listening" | "typing" | "thinking" | "deciding" | "reporting" | "report" | "failed";

type Props = {
  lang: string;
  t: Dictionary;
  length: "quick" | "full";
  caller: Caller;
  /** True from the first ring until the report, so the caller is not switched halfway. */
  onBusy: (busy: boolean) => void;
  onLeave: () => void;
};

type Said = { who: "caller" | "player"; text: string };

/** Two silent turns in a row and we stop waiting for a voice and offer typing. */
const MAX_SILENCES = 2;

export function CallScreen({ lang, t, length, caller: chosen, onBusy, onLeave }: Props) {
  /** In a mystery call, who is calling is only known once the call connects. */
  const [caller, setCaller] = useState<{ name: string; org: string }>(chosen);
  const [phase, setPhase] = useState<Phase>("ready");
  const [said, setSaid] = useState<Said[]>([]);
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
  /** Still to be asked: was that call real or fake? */
  const undecided = useRef(false);
  /** Changes whenever a call starts or ends, so work from an older call is ignored. */
  const callId = useRef(0);
  const meter = useRef<HTMLDivElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const question = useRef<HTMLHeadingElement>(null);

  useEffect(
    () => () => {
      callId.current++;
      audio.current?.close();
    },
    [],
  );

  const busy = !["ready", "report", "failed"].includes(phase);
  useEffect(() => onBusy(busy), [busy, onBusy]);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [said, phase]);

  useEffect(() => {
    if (phase === "deciding") question.current?.focus();
  }, [phase]);

  const add = (who: Said["who"], text: string) => setSaid((before) => [...before, { who, text }]);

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
    opening.current = startCall(lang, chosen.id, length);
    undecided.current = chosen.id === "mystery";
    setCaller(chosen);
    opening.current.catch(() => undefined);
    setPhase("ringing");
  }

  async function connect(pending: Promise<Opened>) {
    const id = ++callId.current;
    const device = audio.current;
    if (!device) return;
    device.stopRinging();
    setPhase("connecting");
    setSaid([]);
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
      setCaller(first.caller);
      await callerTurn(id, first);
    } catch (reason) {
      if (id === callId.current) failWith(reason);
    }
  }

  async function callerTurn(id: number, reply: CallReply) {
    add("caller", reply.line);
    if (reply.showCode) setShowCode(true);
    setPhase("speaking");
    if (reply.audio) await audio.current?.play(reply.audio);
    if (id !== callId.current) return;
    // An honest caller says goodbye and ends the call.
    if (reply.outcome) await finish();
    else await playerTurn(id);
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
      if (next.heard) add("player", next.heard);
      if (next.outcome === "fell") undecided.current = false;
      if (next.outcome && !next.line) await finish();
      else await callerTurn(id, next);
    } catch (reason) {
      if (id === callId.current) failWith(reason);
    }
  }

  async function finish(verdict?: Verdict) {
    const id = ++callId.current;
    audio.current?.close();
    audio.current = null;
    if (undecided.current && !verdict) {
      setPhase("deciding");
      return;
    }
    setPhase("reporting");
    try {
      const result = await getReport(token.current, verdict);
      if (id !== callId.current) return;
      undecided.current = false;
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

  function reset() {
    callId.current++;
    audio.current?.close();
    audio.current = null;
    setSaid([]);
    setReport(null);
    setCaller(chosen);
    setPhase("ready");
  }

  function leave() {
    reset();
    onLeave();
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
    return <Report t={t} lang={lang} report={report} onReplay={replay} onAnother={leave} />;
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
    <section aria-label={caller.name} className="flex h-full flex-col overflow-hidden bg-night text-paper-light">
      <p className="bg-asli py-1.5 text-center text-base font-semibold">{t.practiceOnly}</p>

      <div className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col px-5 pt-5 pb-6">
        {(phase === "ready" || phase === "failed") && (
          <button type="button" onClick={leave} className="-mt-2 min-h-11 self-start underline underline-offset-4 lg:hidden">
            {t.changeCaller}
          </button>
        )}

        <div className="text-center">
          <h2 className="text-3xl">{caller.name}</h2>
          <p className="text-lg text-line">{caller.org}</p>
          <p className="mt-1 min-h-7 font-medium text-paper" role="status">
            {status[phase]}
          </p>
        </div>

        {showCode && live && (
          <aside className="sms-arrive mt-3 rounded-xl bg-paper-light px-4 py-3 text-ink">
            <p className="text-base font-semibold">{t.smsTitle}</p>
            <p>{t.smsBody.replace("{code}", code)}</p>
          </aside>
        )}

        <div className="relative my-4 min-h-0 flex-1">
          <div className="pointer-events-none absolute inset-0 grid place-items-center overflow-hidden">
            <div ref={meter} className="transition-[scale] duration-75">
              <Rosette
                className={`size-72 sm:size-96 ${phase === "listening" ? "text-paper" : "text-asli"} ${live ? "opacity-30" : ""} ${phase === "speaking" || phase === "ringing" ? "rosette-turn" : ""}`}
              />
            </div>
          </div>

          {phase === "ready" && (
            <div className="relative flex h-full flex-col overflow-y-auto">
              <div className="m-auto max-w-lg space-y-3 rounded-xl bg-night-raised px-5 py-5">
                {chosen.id === "mystery" && <p className="text-xl font-semibold">{t.mysteryIntro}</p>}
                <p>{t.beforeYouAnswer}</p>
                <p className="font-semibold">{t.neverReal}</p>
                <p className="text-base text-line">{t.privacy}</p>
              </div>
            </div>
          )}
          {phase === "failed" && error && (
            <div className="relative grid h-full place-items-center">
              <p className="rounded-xl bg-night-raised px-5 py-5 text-center" role="alert">
                {errorText[error]}
              </p>
            </div>
          )}
          {(live || phase === "deciding" || phase === "reporting") && (
            <div ref={log} role="log" aria-label={t.conversation} tabIndex={0} className="relative h-full overflow-y-auto">
              <ol className="flex min-h-full flex-col justify-end gap-3">
                {said.map((entry, i) => (
                  <li
                    key={i}
                    className={`w-fit max-w-[88%] rounded-2xl px-4 py-2.5 text-xl leading-normal ${
                      entry.who === "caller" ? "rounded-bl-sm bg-night-raised" : "self-end rounded-br-sm bg-asli"
                    }`}
                  >
                    <span className="sr-only">{entry.who === "caller" ? caller.name : t.youSaid}: </span>
                    {entry.text}
                  </li>
                ))}
              </ol>
            </div>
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
            {t.startCall}
          </button>
        )}

        {phase === "ringing" && (
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={reset} className="btn bg-stamp text-paper-light">
              {t.decline}
            </button>
            <button
              type="button"
              onClick={() => opening.current && void connect(opening.current)}
              className="btn bg-asli text-paper-light"
            >
              {t.answer}
            </button>
          </div>
        )}

        {phase === "deciding" && (
          <div role="group" aria-labelledby="verdict">
            <h3 id="verdict" ref={question} tabIndex={-1} className="text-center text-2xl focus:outline-none">
              {t.verdictTitle}
            </h3>
            <div className="mt-4 grid grid-cols-2 gap-3">
              {VERDICTS.map((verdict) => (
                <button
                  key={verdict}
                  type="button"
                  onClick={() => void finish(verdict)}
                  className={`btn text-xl text-paper-light ${verdict === "real" ? "bg-asli" : "bg-stamp"}`}
                >
                  {verdict === "real" ? t.verdictReal : t.verdictFake}
                </button>
              ))}
            </div>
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
    </section>
  );
}
