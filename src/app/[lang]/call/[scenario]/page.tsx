import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CallScreen } from "@/components/call/CallScreen";
import { getDictionary } from "@/i18n";
import { SCENARIO } from "@/lib/scenarios";
import { SCENARIOS, type ScenarioId } from "@/lib/types";

const isScenario = (value: string): value is ScenarioId => SCENARIOS.some((id) => id === value);

export async function generateMetadata({ params }: PageProps<"/[lang]/call/[scenario]">): Promise<Metadata> {
  const { lang, scenario } = await params;
  if (!isScenario(scenario)) return {};
  const t = await getDictionary(lang);
  return { title: t[`scenario_${scenario}_title`], robots: { index: false } };
}

export default async function CallPage({ params, searchParams }: PageProps<"/[lang]/call/[scenario]">) {
  const { lang, scenario } = await params;
  if (!isScenario(scenario)) notFound();
  const { length } = await searchParams;
  const { callerName, org, wants } = SCENARIO[scenario];
  return (
    <CallScreen
      lang={lang}
      t={await getDictionary(lang)}
      scenario={scenario}
      length={length === "quick" ? "quick" : "full"}
      caller={{ name: callerName, org, wantsCode: wants === "code" }}
    />
  );
}
