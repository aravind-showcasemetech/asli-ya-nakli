/**
 * The one language table. `tts` voices exist for the 11 languages Bulbul speaks, so only those can
 * host a call. The rest are understood by Saaras and Sarvam Translate and get written training.
 */
type Voices = { male: string; female: string };

export type Language = {
  /** URL segment. */
  slug: string;
  /** Code sent to Sarvam (Odia is `od-IN` on every endpoint used here). */
  code: string;
  /** Valid BCP-47 tag for the HTML `lang` attribute. */
  htmlLang: string;
  english: string;
  native: string;
  rtl?: boolean;
  /** Unicode script name, used to check that the model answered in the right language. */
  script?: string;
  voices?: Voices;
  /** Voices to use instead when the expressive model is on, where the usual one does not support it. */
  expressive?: { male: string | null; female: string | null };
};

export const LANGUAGES = [
  { slug: "hi", code: "hi-IN", htmlLang: "hi", english: "Hindi", native: "हिन्दी", script: "Devanagari", voices: { male: "ratan_hi_customer_expressive", female: "ritu_hi_customer" } },
  { slug: "te", code: "te-IN", htmlLang: "te", english: "Telugu", native: "తెలుగు", script: "Telugu", voices: { male: "srinath_te_customer", female: "bindu_te_customer" }, expressive: { male: "tarun_te_narration", female: "kavitha_te_conversation" } },
  { slug: "ta", code: "ta-IN", htmlLang: "ta", english: "Tamil", native: "தமிழ்", script: "Tamil", voices: { male: "arun_ta_customer", female: "nila_ta_customer" }, expressive: { male: "gokul_ta_narration", female: null } },
  { slug: "kn", code: "kn-IN", htmlLang: "kn", english: "Kannada", native: "ಕನ್ನಡ", script: "Kannada", voices: { male: "darshan_kn_customer", female: "spoorthi_kn_customer" }, expressive: { male: "chetan_kn_conversation", female: "chaitra_kn_conversation" } },
  { slug: "ml", code: "ml-IN", htmlLang: "ml", english: "Malayalam", native: "മലയാളം", script: "Malayalam", voices: { male: "sreejith_ml_customer", female: "anagha_ml_companion" }, expressive: { male: null, female: null } },
  { slug: "mr", code: "mr-IN", htmlLang: "mr", english: "Marathi", native: "मराठी", script: "Devanagari", voices: { male: "nilesh_mr_conversation", female: "ishita_mr_conversational" } },
  { slug: "bn", code: "bn-IN", htmlLang: "bn", english: "Bengali", native: "বাংলা", script: "Bengali", voices: { male: "arnab_bn_conversation", female: "roopa_bn_conversational" } },
  { slug: "gu", code: "gu-IN", htmlLang: "gu", english: "Gujarati", native: "ગુજરાતી", script: "Gujarati", voices: { male: "bhavik_gu_conversation", female: "pooja_gu_customer" } },
  { slug: "pa", code: "pa-IN", htmlLang: "pa", english: "Punjabi", native: "ਪੰਜਾਬੀ", script: "Gurmukhi", voices: { male: "jaspal_pa_banking", female: "simran_enhi_customer" } },
  { slug: "or", code: "od-IN", htmlLang: "or", english: "Odia", native: "ଓଡ଼ିଆ", script: "Oriya", voices: { male: "ashis_or_customer", female: "ipsita_or_customer" }, expressive: { male: null, female: null } },
  { slug: "en", code: "en-IN", htmlLang: "en-IN", english: "English", native: "English", script: "Latin", voices: { male: "shubh_enhi_banking", female: "ishita_en_customer" } },
  { slug: "as", code: "as-IN", htmlLang: "as", english: "Assamese", native: "অসমীয়া" },
  { slug: "ur", code: "ur-IN", htmlLang: "ur", english: "Urdu", native: "اردو", rtl: true },
  { slug: "ne", code: "ne-IN", htmlLang: "ne", english: "Nepali", native: "नेपाली" },
  { slug: "kok", code: "kok-IN", htmlLang: "kok", english: "Konkani", native: "कोंकणी" },
  { slug: "ks", code: "ks-IN", htmlLang: "ks", english: "Kashmiri", native: "کٲشُر", rtl: true },
  { slug: "sd", code: "sd-IN", htmlLang: "sd", english: "Sindhi", native: "سنڌي", rtl: true },
  { slug: "sa", code: "sa-IN", htmlLang: "sa", english: "Sanskrit", native: "संस्कृतम्" },
  { slug: "sat", code: "sat-IN", htmlLang: "sat", english: "Santali", native: "ᱥᱟᱱᱛᱟᱲᱤ" },
  { slug: "mni", code: "mni-IN", htmlLang: "mni", english: "Manipuri", native: "ꯃꯩꯇꯩꯂꯣꯟ" },
  { slug: "brx", code: "brx-IN", htmlLang: "brx", english: "Bodo", native: "बर'" },
  { slug: "mai", code: "mai-IN", htmlLang: "mai", english: "Maithili", native: "मैथिली" },
  { slug: "doi", code: "doi-IN", htmlLang: "doi", english: "Dogri", native: "डोगरी" },
] satisfies Language[] as Language[];

export type CallLanguage = Language & { voices: Voices; script: string };

export const CALL_LANGUAGES = LANGUAGES.filter((l): l is CallLanguage => Boolean(l.voices && l.script));

export function callLanguage(slug: string): CallLanguage | undefined {
  return CALL_LANGUAGES.find((l) => l.slug === slug);
}

/** People mix in English words, so a third of the letters in the language's own script is enough. */
export function isWrittenIn(text: string, language: CallLanguage): boolean {
  const letters = text.match(/\p{L}/gu)?.length ?? 0;
  const own = text.match(new RegExp(`(?=\\p{L})\\p{Script=${language.script}}`, "gu"))?.length ?? 0;
  return letters > 0 && own / letters >= 1 / 3;
}
