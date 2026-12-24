import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CALL_LANGUAGES, callLanguage, isWrittenIn, LANGUAGES } from "@/lib/languages";

const read = (lang: string): Record<string, string> =>
  JSON.parse(readFileSync(new URL(`../src/i18n/${lang}.json`, import.meta.url), "utf8"));
const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
const english = read("en");

it("covers all 23 languages, 11 of them with voices", () => {
  expect(new Set(LANGUAGES.map((l) => l.code)).size).toBe(23);
  expect(CALL_LANGUAGES).toHaveLength(11);
});

describe.each(CALL_LANGUAGES.filter((l) => l.slug !== "en").map((l) => l.slug))("%s text", (lang) => {
  const text = read(lang);

  it("has every key, with the same placeholders", () => {
    expect(Object.keys(text)).toEqual(Object.keys(english));
    for (const key of Object.keys(english)) expect(placeholders(text[key]), key).toEqual(placeholders(english[key]));
  });

  it("is really translated", () => {
    expect(Object.keys(english).filter((key) => text[key] === english[key])).toEqual([]);
  });
});

it("notices an answer in the wrong language, but allows mixed English words", () => {
  const odia = callLanguage("or")!;
  expect(isWrittenIn("You stayed safe by hanging up.", odia)).toBe(false);
  expect(isWrittenIn("ମୁଁ ଆମର main sorting hub ରୁ କହୁଛି", odia)).toBe(true);
});
