/**
 * Writes src/i18n/<lang>.json from en.json with Sarvam 105B.
 *
 *   npm run i18n              only the keys that are missing
 *   npm run i18n -- --all     every key again
 *   npm run i18n -- te hi     only these languages
 *
 * Needs SARVAM_API_KEY. Have a native speaker read the result before relying on it.
 */
import { readFile, writeFile } from "node:fs/promises";

/** Language name for the prompt, and the script every translation must be written in. */
const LANGUAGES = {
  hi: ["Hindi", "Devanagari"],
  te: ["Telugu", "Telugu"],
  ta: ["Tamil", "Tamil"],
  kn: ["Kannada", "Kannada"],
  ml: ["Malayalam", "Malayalam"],
  mr: ["Marathi", "Devanagari"],
  bn: ["Bengali", "Bengali"],
  gu: ["Gujarati", "Gujarati"],
  pa: ["Punjabi", "Gurmukhi"],
  or: ["Odia", "Oriya"],
};
/** What a short text means, for the ones that are unclear when read alone. */
const NOTES = {
  openStudio: "Button. The Studio is the page in this app where people practise calls. Write the word Studio in the local script.",
  navHow: "Menu link: how this app works.",
  navTricks: "Menu link to the lesson about the seven tricks scammers use.",
  sampleSlip: "Example of what a frightened person says to a scammer on the phone.",
  problemAmount: "An amount of money in rupees. Keep the digits and the rupee sign, write crore in the local script.",
  problemLost: "Follows the amount of money: this much is what people reported losing.",
  problemRate: "Complaints made to the police about fraud. One about every 13 seconds.",
  problemSource: "Where the number comes from.",
  safeTitle: "Heading: it is safe to practise here.",
  callLength: "Label above a choice of 1 minute or 3 minutes.",
  changeCaller: "Button that goes back to the list of callers.",
  conversation: "Label for the written conversation between the caller and the player.",
  answer: "Button that picks up a ringing phone call. Not an answer to a question.",
  decline: "Button that rejects a ringing phone call.",
  startCall: "Button that starts a pretend phone call for practice.",
  builtWith: "Credit line: this app was made using Sarvam AI.",
  quick: "Length of a call: one minute.",
  full: "Length of a call: three minutes.",
  smsBody: "Text message. The code is a made-up one, for practice. Translate the word pretend too.",
  resultHungup: "The player ended the phone call in time.",
  noWeakSpot: "No trick fooled the player this time.",
  goldenTitle: "Heading: one habit is stronger than all seven scam tricks.",
  itSounds: "Label above a sentence that scammers say.",
  yourReply: "Label above the sentence the reader should say back.",
  title: "The main headline: rehearse with a pretend scam phone call, so that you are ready for a real one.",
  openStudio: "Button that begins a rehearsal phone call.",
  demoTitle: "Label of a video showing one rehearsal phone call.",
  callsTitle: "Heading above a list of practice phone calls.",
  studioTitle: "Page title: rehearsal phone calls.",
  techTitle: "Heading above a table of the steps the app takes each time the player speaks.",
  techWrite: "Says what a computer model does: it writes the next thing the caller will say, and the player's report.",
  techSpeak: "Says what a computer model does: it speaks the caller's line aloud.",
  sampleTitle: "Label above an example report.",
  themeLabel: "Button that changes the screen colours between light mode and dark mode.",
  scenario_mystery_from: "Label: the player does not know who is calling.",
  scenario_mystery_title: "Heading of a practice call. Is the caller real or fake? The player decides.",
  verdictTitle: "Question after a phone call: was the caller genuine, or a fraud?",
  verdictReal: "Button. The call was genuine, not a fraud.",
  verdictFake: "Button. The call was a fraud.",
  resultRightReal: "The player guessed correctly. The caller was genuine.",
  resultRightFake: "The player guessed correctly. The caller was a fraud.",
  resultWrongReal: "The player guessed wrong. The caller was genuine.",
  resultWrongFake: "The player guessed wrong. The caller was a fraud.",
  tellTitle: "Heading: signs that show a caller is honest.",
  trick_authority_name: "Name of a trick: the scammer pretends to be an important officer.",
  trick_fear_name: "Name of a trick: the scammer frightens you.",
  trick_urgency_name: "Name of a trick: the scammer makes you hurry.",
  trick_secrecy_name: "Name of a trick: the scammer keeps you away from family and friends who could help.",
  trick_greed_name: "Name of a trick: the scammer tempts you with money or a prize.",
  trick_trust_name: "Name of a trick: the scammer behaves like a friend to win your trust.",
  trick_smallstep_name: "Name of a trick: the scammer asks for something small first, then for more.",
};
const CHUNK = 4;
/** Below this, Prism thinks the translation says something else. */
const SAME_MEANING = 0.5;
const ATTEMPTS = 5;
const args = process.argv.slice(2);
const all = args.includes("--all");
const wanted = args.filter((a) => a in LANGUAGES);
const file = (lang) => new URL(`../src/i18n/${lang}.json`, import.meta.url);
const read = async (lang) => JSON.parse(await readFile(file(lang), "utf8").catch(() => "{}"));
const placeholders = (text) => (text.match(/\{\w+\}/g) ?? []).sort().join();

/** Numbers of two or more digits, in any script's digits. One-digit numbers may become words. */
const numbers = (text) =>
  text
    .replace(/\p{Nd}/gu, (d) => {
      const zero = [...Array(10).keys()].find((n) => !/\p{Nd}/u.test(String.fromCodePoint(d.codePointAt(0) - n - 1)));
      return zero === undefined ? d : String(zero);
    })
    .match(/\d{2,}/g) ?? [];
const sameNumbers = (a, b) => numbers(a).sort().join() === numbers(b).sort().join();

/** Stays inside the pay-as-you-go rate limit of 60 chat requests a minute. */
const MIN_GAP_MS = 1100;
let nextSlot = 0;
async function takeSlot() {
  const wait = Math.max(0, nextSlot - Date.now());
  nextSlot = Math.max(Date.now(), nextSlot) + MIN_GAP_MS;
  await new Promise((resolve) => setTimeout(resolve, wait));
}

async function sarvam(path, body) {
  for (let attempt = 1; ; attempt++) {
    await takeSlot();
    const response = await fetch(`https://api.sarvam.ai${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "api-subscription-key": process.env.SARVAM_API_KEY },
      signal: AbortSignal.timeout(60_000),
      body: JSON.stringify(body),
    });
    if (response.ok) return response.json();
    if (attempt === 5 || (response.status !== 429 && response.status < 500)) throw new Error(`Sarvam ${response.status}`);
    await new Promise((resolve) => setTimeout(resolve, attempt * 3000));
  }
}

async function translate([language, script], strings) {
  const keys = Object.keys(strings);
  const data = await sarvam("/v2/chat/completions", {
    model: "sarvam-105b",
    reasoning_effort: null,
    temperature: 0.3,
    max_tokens: 3000,
    messages: [
      {
        role: "system",
        content: `You translate English into ${language}, written in ${script} script, for a phone app that teaches people aged 10 to 70 to spot scam phone calls. Use simple, everyday spoken ${language}, not formal or literary words, and address the reader politely. Write common English words (OTP, SMS, scam, call, practice) in ${script} script. Short labels stay short. Keep {placeholders}, digits and "Sarvam AI" exactly as they are. Translate only what is written; add nothing. Translate the meaning: never just spell an English sentence out in ${script} letters.
The keys tell you where a text is used: "answer" and "decline" are phone call buttons; keys ending in _line are said by a scammer; keys ending in _reply are what the reader answers, in the first person.`,
      },
      // Plain lines, not JSON: given JSON, the model tends to hand short labels back in English.
      {
        role: "user",
        content: `${keys.map((key) => `${key}\n  English: ${strings[key]}${NOTES[key] ? `\n  Used as: ${NOTES[key]}` : ""}`).join("\n\n")}

Now write every one of these in ${language}, in ${script} script. Translate the English line only, not the "Used as" note.`,
      },
    ],
    response_format: {
      type: "json_schema",
      json_schema: {
        name: "translations",
        strict: true,
        schema: {
          type: "object",
          additionalProperties: false,
          required: keys,
          properties: Object.fromEntries(
            keys.map((key) => [key, { type: "string", description: `${language} in ${script} script` }]),
          ),
        },
      },
    },
  });
  return JSON.parse(data.choices[0].message.content);
}

/** Keeps only translations in the right script, with placeholders intact and the same meaning. */
async function accept([language, script], strings, translated) {
  // Placeholders are Latin in every language, so they do not count for or against.
  const letters = new RegExp(`\\p{Script=${script}}`, "gu");
  const passed = Object.keys(strings).filter((key) => {
    const text = translated[key]?.trim() ?? "";
    const own = text.match(letters)?.length ?? 0;
    const latin = text.replace(/\{\w+\}|Sarvam AI/g, "").match(/[a-z]/gi)?.length ?? 0;
    const tooLong = text.length > strings[key].length * 2 + 15; // it translated the note as well
    return !tooLong && sameNumbers(text, strings[key]) && own > latin * 2 && own > 1 && placeholders(text) === placeholders(strings[key]);
  });
  if (passed.length === 0) return {};
  const { answers } = await sarvam("/v2/systemone", {
    model: "sarvam-prism",
    state: Object.fromEntries(passed.map((key) => [key, { english: strings[key], use: NOTES[key] ?? "", translation: translated[key] }])),
    questions: Object.fromEntries(
      passed.map((key) => [
        key,
        {
          type: "noul",
          instructions: `Look only at "${key}". Is the ${language} translation correct for how the text is used, with nothing added, missing or changed?`,
        },
      ]),
    ),
  });
  if (process.env.VERBOSE) {
    for (const key of Object.keys(strings)) {
      const score = answers[key]?.noul.toFixed(2) ?? "script";
      console.log(score, key, "|", strings[key], "|", translated[key]);
    }
  }
  return Object.fromEntries(
    passed.filter((key) => answers[key].noul >= SAME_MEANING).map((key) => [key, translated[key].trim()]),
  );
}

async function translateChecked(language, strings) {
  const done = {};
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    const left = Object.fromEntries(Object.entries(strings).filter(([key]) => !done[key]));
    if (Object.keys(left).length === 0) break;
    const translated = await translate(language, left).catch((error) => {
      if (error instanceof SyntaxError) return {};
      throw error;
    });
    Object.assign(done, await accept(language, left, translated));
  }
  return done;
}

const english = await read("en");
const results = await Promise.allSettled(
  (wanted.length ? wanted : Object.keys(LANGUAGES)).map(async (lang) => {
    const current = all ? {} : await read(lang);
    const missing = Object.keys(english).filter((key) => !current[key]);
    const chunks = [];
    for (let i = 0; i < missing.length; i += CHUNK) chunks.push(missing.slice(i, i + CHUNK));
    const parts = await Promise.all(
      chunks.map((keys) =>
        translateChecked(LANGUAGES[lang], Object.fromEntries(keys.map((key) => [key, english[key]]))),
      ),
    );
    const merged = Object.assign(current, ...parts);
    const ordered = Object.fromEntries(Object.keys(english).map((key) => [key, merged[key]]).filter(([, text]) => text));
    const gaps = Object.keys(english).filter((key) => !merged[key]);
    await writeFile(file(lang), JSON.stringify(ordered, null, 2) + "\n");
    if (gaps.length) throw new Error(`${lang}: could not translate ${gaps.join(", ")}`);
    return `${lang}: ${missing.length} translated`;
  }),
);
for (const r of results) console.log(r.status === "fulfilled" ? r.value : `FAILED ${r.reason.message}`);
if (results.some((r) => r.status === "rejected")) process.exit(1);
