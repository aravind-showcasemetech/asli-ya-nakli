import "server-only";
import en from "./en.json";

export type Dictionary = Record<keyof typeof en, string>;

const loaders: Record<string, () => Promise<{ default: Dictionary }>> = {
  hi: () => import("./hi.json"),
  te: () => import("./te.json"),
  ta: () => import("./ta.json"),
  kn: () => import("./kn.json"),
  ml: () => import("./ml.json"),
  mr: () => import("./mr.json"),
  bn: () => import("./bn.json"),
  gu: () => import("./gu.json"),
  pa: () => import("./pa.json"),
  or: () => import("./or.json"),
};

export async function getDictionary(lang: string): Promise<Dictionary> {
  const load = loaders[lang];
  return load ? (await load()).default : en;
}
