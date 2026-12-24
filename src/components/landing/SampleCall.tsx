import type { Dictionary } from "@/i18n";
import { SCENARIO } from "@/lib/scenarios";
import { Rosette } from "../Rosette";

/** A picture of a call with its tricks marked, the way the report marks them. */
export function SampleCall({ t }: { t: Dictionary }) {
  const { callerName, org } = SCENARIO.kyc;
  return (
    <figure className="relative mx-auto w-full max-w-md">
      <div className="relative overflow-hidden rounded-[2rem] bg-night px-5 pt-7 pb-8 text-paper-light sm:px-7">
        <Rosette className="rosette-turn pointer-events-none absolute -top-24 -right-24 size-80 text-asli opacity-50" />
        <figcaption className="relative">
          <span className="block text-2xl font-bold">{callerName}</span>
          <span className="text-line">{org}</span>
        </figcaption>
        <div className="relative mt-7 space-y-5">
          <Line text={t.trick_authority_line} trick={t.trick_authority_name} />
          <Line text={t.trick_urgency_line} trick={t.trick_urgency_name} />
          <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-asli px-4 py-2.5">{t.sampleSlip}</p>
          <Line text={t.trick_smallstep_line} trick={t.trick_smallstep_name} />
        </div>
      </div>
      <span aria-hidden="true" className="stamp absolute -top-5 right-2 bg-paper text-3xl text-stamp uppercase sm:-right-5 sm:text-4xl">
        Nakli
      </span>
    </figure>
  );
}

function Line({ text, trick }: { text: string; trick: string }) {
  return (
    <div className="max-w-[88%]">
      <p className="w-fit rounded-2xl rounded-bl-sm bg-night-raised px-4 py-2.5">{text}</p>
      <p className="mt-1.5 flex items-center gap-2 text-base font-semibold text-paper">
        <span aria-hidden="true" className="h-0.5 w-5 bg-stamp" />
        {trick}
      </p>
    </div>
  );
}
