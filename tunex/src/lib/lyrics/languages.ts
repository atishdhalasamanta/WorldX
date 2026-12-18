export type LanguageRegion = "Indian" | "Popular" | "World";

export interface LanguageOption {
  code: string;
  label: string;
  nativeName: string;
  region: LanguageRegion;
  aliases?: string[];
  /** Provider-specific code when different from canonical BCP-47 code (e.g. he -> iw) */
  providerCode?: string;
}

/**
 * Curated baseline catalog with rich native scripts, search aliases, and regional grouping.
 * At runtime, the server dynamically retrieves the full ~250-language catalog from the
 * configured translation provider and merges it with this metadata.
 */
export const SUPPORTED_LANGUAGES: readonly LanguageOption[] = [
  // --- Special ---
  { code: "original", label: "Original", nativeName: "Original", region: "Popular" },

  // --- Indian Languages (Scheduled, Classical & Regional) ---
  { code: "hi", label: "Hindi", nativeName: "हिन्दी", region: "Indian", aliases: ["hin", "hindi"] },
  { code: "or", label: "Odia", nativeName: "ଓଡ଼ିଆ", region: "Indian", aliases: ["odia", "oriya", "ory"] },
  { code: "bn", label: "Bengali", nativeName: "বাংলা", region: "Indian", aliases: ["bangla", "ben"] },
  { code: "pa", label: "Punjabi", nativeName: "ਪੰਜਾਬੀ", region: "Indian", aliases: ["pan", "punjabi", "gurmukhi"] },
  { code: "ta", label: "Tamil", nativeName: "தமிழ்", region: "Indian", aliases: ["tam", "tamil"] },
  { code: "te", label: "Telugu", nativeName: "తెలుగు", region: "Indian", aliases: ["tel", "telugu"] },
  { code: "ml", label: "Malayalam", nativeName: "മലയാളം", region: "Indian", aliases: ["mal", "malayalam"] },
  { code: "kn", label: "Kannada", nativeName: "ಕನ್ನಡ", region: "Indian", aliases: ["kan", "kannada"] },
  { code: "mr", label: "Marathi", nativeName: "मराठी", region: "Indian", aliases: ["mar", "marathi"] },
  { code: "gu", label: "Gujarati", nativeName: "ગુજરાતી", region: "Indian", aliases: ["guj", "gujarati"] },
  { code: "ur", label: "Urdu", nativeName: "اردو", region: "Indian", aliases: ["urd", "urdu"] },
  { code: "as", label: "Assamese", nativeName: "অসমীয়া", region: "Indian", aliases: ["asm", "assamese"] },
  { code: "ne", label: "Nepali", nativeName: "नेपाली", region: "Indian", aliases: ["nep", "nepali"] },
  { code: "sa", label: "Sanskrit", nativeName: "संस्कृतम्", region: "Indian", aliases: ["san", "sanskrit"] },
  { code: "mai", label: "Maithili", nativeName: "मैथिली", region: "Indian", aliases: ["maithili"] },
  { code: "bho", label: "Bhojpuri", nativeName: "भोजपुरी", region: "Indian", aliases: ["bhojpuri"] },
  { code: "awa", label: "Awadhi", nativeName: "अवधी", region: "Indian", aliases: ["awadhi"] },
  { code: "gom", label: "Konkani", nativeName: "कोंकणी", region: "Indian", aliases: ["kok", "konkani"] },
  { code: "sd", label: "Sindhi", nativeName: "سنڌي", region: "Indian", aliases: ["snd", "sindhi"] },
  { code: "doi", label: "Dogri", nativeName: "डोगरी", region: "Indian", aliases: ["dogri"] },
  { code: "mni-Mtei", label: "Manipuri (Meitei)", nativeName: "ꯃꯩꯇꯩꯂꯣꯟ", region: "Indian", aliases: ["mni", "manipuri", "meiteilon"] },
  { code: "sat", label: "Santali", nativeName: "ᱥᱟᱱᱛᱟᱲᱤ", region: "Indian", aliases: ["santali", "ol chiki"] },
  { code: "lus", label: "Mizo", nativeName: "Mizo ṭawng", region: "Indian", aliases: ["mizo"] },
  { code: "kha", label: "Khasi", nativeName: "Ka Ktien Khasi", region: "Indian", aliases: ["khasi"] },

  // --- Popular Global Languages ---
  { code: "en", label: "English", nativeName: "English", region: "Popular", aliases: ["eng", "english"] },
  { code: "es", label: "Spanish", nativeName: "Español", region: "Popular", aliases: ["spa", "espanol"] },
  { code: "fr", label: "French", nativeName: "Français", region: "Popular", aliases: ["fra", "fre", "francais"] },
  { code: "de", label: "German", nativeName: "Deutsch", region: "Popular", aliases: ["deu", "ger", "deutsch"] },
  { code: "pt", label: "Portuguese", nativeName: "Português", region: "Popular", aliases: ["por", "portugues"] },
  { code: "it", label: "Italian", nativeName: "Italiano", region: "Popular", aliases: ["ita", "italiano"] },
  { code: "ru", label: "Russian", nativeName: "Русский", region: "Popular", aliases: ["rus", "russian"] },
  { code: "ar", label: "Arabic", nativeName: "العربية", region: "Popular", aliases: ["ara", "arabic"] },
  { code: "zh-CN", label: "Chinese (Simplified)", nativeName: "简体中文", region: "Popular", aliases: ["zh", "zho", "chi", "zh-hans", "mandarin", "chinese"] },
  { code: "zh-TW", label: "Chinese (Traditional)", nativeName: "繁體中文", region: "Popular", aliases: ["zh-hk", "zh-hant", "cantonese"] },
  { code: "ja", label: "Japanese", nativeName: "日本語", region: "Popular", aliases: ["jpn", "nihongo", "japanese"] },
  { code: "ko", label: "Korean", nativeName: "한국어", region: "Popular", aliases: ["kor", "hangul", "korean"] },
  { code: "id", label: "Indonesian", nativeName: "Bahasa Indonesia", region: "Popular", aliases: ["ind", "in", "bahasa"] },
  { code: "tr", label: "Turkish", nativeName: "Türkçe", region: "Popular", aliases: ["tur", "turkce"] },

  // --- World Languages ---
  { code: "th", label: "Thai", nativeName: "ไทย", region: "World", aliases: ["tha", "thai"] },
  { code: "vi", label: "Vietnamese", nativeName: "Tiếng Việt", region: "World", aliases: ["vie", "vietnamese"] },
  { code: "fa", label: "Persian", nativeName: "فارسی", region: "World", aliases: ["farsi", "per", "pes", "persian"] },
  { code: "he", label: "Hebrew", nativeName: "עברית", region: "World", aliases: ["heb", "iw", "hebrew"], providerCode: "iw" },
  { code: "sw", label: "Swahili", nativeName: "Kiswahili", region: "World", aliases: ["swa", "kiswahili", "swahili"] },
  { code: "pl", label: "Polish", nativeName: "Polski", region: "World", aliases: ["pol"] },
  { code: "nl", label: "Dutch", nativeName: "Nederlands", region: "World", aliases: ["nld", "dut"] },
  { code: "sv", label: "Swedish", nativeName: "Svenska", region: "World", aliases: ["swe"] },
  { code: "uk", label: "Ukrainian", nativeName: "Українська", region: "World", aliases: ["ukr"] },
  { code: "el", label: "Greek", nativeName: "Ελληνικά", region: "World", aliases: ["ell", "gre"] },
  { code: "cs", label: "Czech", nativeName: "Čeština", region: "World", aliases: ["ces", "cze"] },
  { code: "tl", label: "Filipino (Tagalog)", nativeName: "Tagalog", region: "World", aliases: ["fil", "tagalog", "filipino"] },
  { code: "ro", label: "Romanian", nativeName: "Română", region: "World", aliases: ["ron", "rum"] },
  { code: "hu", label: "Hungarian", nativeName: "Magyar", region: "World", aliases: ["hun"] },
  { code: "fi", label: "Finnish", nativeName: "Suomi", region: "World", aliases: ["fin"] },
  { code: "da", label: "Danish", nativeName: "Dansk", region: "World", aliases: ["dan"] },
  { code: "no", label: "Norwegian", nativeName: "Norsk", region: "World", aliases: ["nor", "nb", "nn"] },
  { code: "ms", label: "Malay", nativeName: "Bahasa Melayu", region: "World", aliases: ["msa"] },
  { code: "my", label: "Burmese", nativeName: "မြန်မာ", region: "World", aliases: ["mya", "bur", "myanmar"] },
  { code: "km", label: "Khmer", nativeName: "ខ្មែរ", region: "World", aliases: ["khm"] },
  { code: "si", label: "Sinhala", nativeName: "සිංහල", region: "World", aliases: ["sin"] },
  { code: "am", label: "Amharic", nativeName: "አማርኛ", region: "World", aliases: ["amh"] },
  { code: "yo", label: "Yoruba", nativeName: "Yorùbá", region: "World", aliases: ["yor"] },
  { code: "zu", label: "Zulu", nativeName: "isiZulu", region: "World", aliases: ["zul"] },
  { code: "af", label: "Afrikaans", nativeName: "Afrikaans", region: "World", aliases: ["afr"] },
  { code: "ga", label: "Irish", nativeName: "Gaeilge", region: "World", aliases: ["gle"] },
  { code: "la", label: "Latin", nativeName: "Latina", region: "World", aliases: ["lat"] },
  { code: "is", label: "Icelandic", nativeName: "Íslenska", region: "World", aliases: ["isl", "ice"] },
  { code: "hr", label: "Croatian", nativeName: "Hrvatski", region: "World", aliases: ["hrv"] },
  { code: "sr", label: "Serbian", nativeName: "Српски", region: "World", aliases: ["srp"] },
  { code: "sk", label: "Slovak", nativeName: "Slovenčina", region: "World", aliases: ["slk"] },
  { code: "bg", label: "Bulgarian", nativeName: "Български", region: "World", aliases: ["bul"] },
  { code: "lt", label: "Lithuanian", nativeName: "Lietuvių", region: "World", aliases: ["lit"] },
  { code: "sl", label: "Slovenian", nativeName: "Slovenščina", region: "World", aliases: ["slv"] },
  { code: "et", label: "Estonian", nativeName: "Eesti", region: "World", aliases: ["est"] },
  { code: "lv", label: "Latvian", nativeName: "Latviešu", region: "World", aliases: ["lav"] },
  { code: "hy", label: "Armenian", nativeName: "Հայերեն", region: "World", aliases: ["hye", "arm"] },
  { code: "ka", label: "Georgian", nativeName: "ქართული", region: "World", aliases: ["kat", "geo"] },
  { code: "az", label: "Azerbaijani", nativeName: "Azərbaycanca", region: "World", aliases: ["aze"] },
  { code: "kk", label: "Kazakh", nativeName: "Қазақша", region: "World", aliases: ["kaz"] },
  { code: "uz", label: "Uzbek", nativeName: "Oʻzbekcha", region: "World", aliases: ["uzb"] },
  { code: "mn", label: "Mongolian", nativeName: "Монгол", region: "World", aliases: ["mon"] },
  { code: "bo", label: "Tibetan", nativeName: "བོད་སྐད་", region: "World", aliases: ["bod", "tib"] },
  { code: "ku", label: "Kurdish", nativeName: "Kurdî", region: "World", aliases: ["kur", "kmr"] },
  { code: "ps", label: "Pashto", nativeName: "پښتو", region: "World", aliases: ["pus"] },
  { code: "sq", label: "Albanian", nativeName: "Shqip", region: "World", aliases: ["sqi", "alb"] },
  { code: "eu", label: "Basque", nativeName: "Euskara", region: "World", aliases: ["eus", "baq"] },
  { code: "ca", label: "Catalan", nativeName: "Català", region: "World", aliases: ["cat"] },
  { code: "gl", label: "Galician", nativeName: "Galego", region: "World", aliases: ["glg"] },
  { code: "eo", label: "Esperanto", nativeName: "Esperanto", region: "World", aliases: ["epo"] },
  { code: "yi", label: "Yiddish", nativeName: "ייִדיש", region: "World", aliases: ["yid"] },
  { code: "haw", label: "Hawaiian", nativeName: "ʻŌlelo Hawaiʻi", region: "World", aliases: ["haw"] },
  { code: "mi", label: "Maori", nativeName: "Te Reo Māori", region: "World", aliases: ["mri", "mao"] },
  { code: "jv", label: "Javanese", nativeName: "Basa Jawa", region: "World", aliases: ["jav", "jw"] },
  { code: "su", label: "Sundanese", nativeName: "Basa Sunda", region: "World", aliases: ["sun"] },
  { code: "ceb", label: "Cebuano", nativeName: "Sinugboanon", region: "World", aliases: ["ceb"] },
  { code: "mg", label: "Malagasy", nativeName: "Malagasy", region: "World", aliases: ["mlg"] },
] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number];

const CURATED_BY_CODE = new Map<string, LanguageOption>();
const ALIAS_MAP = new Map<string, string>();

for (const lang of SUPPORTED_LANGUAGES) {
  CURATED_BY_CODE.set(lang.code.toLowerCase(), lang);
  ALIAS_MAP.set(lang.code.toLowerCase(), lang.code);
  ALIAS_MAP.set(lang.label.toLowerCase(), lang.code);
  if (lang.providerCode) {
    ALIAS_MAP.set(lang.providerCode.toLowerCase(), lang.code);
  }
  if (lang.aliases) {
    for (const alias of lang.aliases) {
      ALIAS_MAP.set(alias.toLowerCase(), lang.code);
    }
  }
}

const PROVIDER_CODE_ALIAS_OVERRIDES: Record<string, string> = {
  iw: "he",
  jw: "jv",
  in: "id",
  zh: "zh-CN",
  "zh-cn": "zh-CN",
  "zh-tw": "zh-TW",
  "zh-hk": "zh-TW",
  mni: "mni-Mtei",
  fil: "tl",
};

const INDIAN_PROVIDER_CODES = new Set([
  "hi", "or", "bn", "pa", "ta", "te", "ml", "kn", "mr", "gu", "ur", "as", "ne", "sa",
  "mai", "bho", "awa", "gom", "sd", "doi", "mni-Mtei", "sat", "sat-Latn", "lus", "kha", "pa-Arab",
]);

/**
 * Normalizes any language code, name, or alias to a canonical code.
 */
export function normalizeLanguageCode(codeOrAlias: string | null | undefined): string {
  if (!codeOrAlias) return "original";
  const clean = codeOrAlias.trim();
  if (!clean) return "original";
  const lower = clean.toLowerCase();
  if (lower === "original" || lower === "auto") return lower;

  const aliasHit = ALIAS_MAP.get(lower);
  if (aliasHit) return aliasHit;

  const overrideHit = PROVIDER_CODE_ALIAS_OVERRIDES[lower];
  if (overrideHit) return overrideHit;

  // Preserve standard BCP-47 region/script casing (e.g. zh-CN, mni-Mtei, sat-Latn)
  if (clean.includes("-")) {
    const parts = clean.split("-");
    if (parts.length === 2) {
      const [lang, sub] = parts;
      if (sub.length === 2) return `${lang.toLowerCase()}-${sub.toUpperCase()}`;
      if (sub.length === 4) return `${lang.toLowerCase()}-${sub[0].toUpperCase()}${sub.slice(1).toLowerCase()}`;
    }
  }

  return lower;
}

/**
 * Resolves the translation provider code (e.g. Google NMT uses 'iw' for Hebrew, 'zh-CN' for Chinese Simplified).
 */
export function toProviderLanguageCode(canonicalCode: string): string {
  const normalized = normalizeLanguageCode(canonicalCode);
  const curated = CURATED_BY_CODE.get(normalized.toLowerCase());
  if (curated?.providerCode) return curated.providerCode;
  if (normalized === "he") return "iw";
  if (normalized === "zh") return "zh-CN";
  return normalized;
}

/**
 * Attempts to resolve a human-readable native name via Intl.DisplayNames.
 */
export function resolveNativeName(code: string, englishLabel: string): string {
  const curated = CURATED_BY_CODE.get(code.toLowerCase());
  if (curated) return curated.nativeName;

  try {
    if (typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function") {
      const dn = new Intl.DisplayNames([code], { type: "language" });
      const resolved = dn.of(code);
      if (resolved && resolved.toLowerCase() !== code.toLowerCase()) {
        // Capitalize first character for clean display
        return resolved.charAt(0).toUpperCase() + resolved.slice(1);
      }
    }
  } catch {
    // Unsupported locale tag in Intl.DisplayNames
  }

  return englishLabel;
}

/**
 * Merges a raw code->label map from a translation provider with our curated metadata.
 */
export function mergeProviderLanguages(
  providerMap: Record<string, string>
): LanguageOption[] {
  const mergedMap = new Map<string, LanguageOption>();

  // Seed with curated languages first (preserving order & rich metadata)
  for (const lang of SUPPORTED_LANGUAGES) {
    mergedMap.set(lang.code.toLowerCase(), { ...lang });
  }

  // Merge all provider-supported languages
  for (const [rawCode, rawLabel] of Object.entries(providerMap)) {
    const canonical = normalizeLanguageCode(rawCode);
    if (!canonical || canonical === "original" || canonical === "auto") continue;

    const existing = mergedMap.get(canonical.toLowerCase());
    if (existing) {
      if (rawCode !== canonical && !existing.providerCode) {
        existing.providerCode = rawCode;
      }
      continue;
    }

    const label = rawLabel?.trim() || canonical;
    const nativeName = resolveNativeName(canonical, label);
    const region: LanguageRegion = INDIAN_PROVIDER_CODES.has(canonical) ? "Indian" : "World";

    mergedMap.set(canonical.toLowerCase(), {
      code: canonical,
      label,
      nativeName,
      region,
      providerCode: rawCode !== canonical ? rawCode : undefined,
      aliases: rawCode !== canonical ? [rawCode.toLowerCase()] : undefined,
    });
  }

  return Array.from(mergedMap.values());
}

/**
 * Returns metadata for a given language code or alias, including dynamic fallback via Intl.DisplayNames.
 */
export function getLanguageOption(
  codeOrAlias: string | null | undefined,
  catalog: readonly LanguageOption[] = SUPPORTED_LANGUAGES
): LanguageOption | null {
  if (!codeOrAlias) return null;
  const normalized = normalizeLanguageCode(codeOrAlias);
  const direct =
    catalog.find((l) => l.code.toLowerCase() === normalized.toLowerCase()) ||
    CURATED_BY_CODE.get(normalized.toLowerCase());
  if (direct) return direct;

  // Dynamic fallback for valid ISO/provider language tags
  if (/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})?$/i.test(normalized)) {
    let englishLabel = normalized.toUpperCase();
    try {
      if (typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function") {
        const enNames = new Intl.DisplayNames(["en"], { type: "language" });
        const resolvedEn = enNames.of(normalized);
        if (resolvedEn && resolvedEn.toLowerCase() !== normalized.toLowerCase()) {
          englishLabel = resolvedEn;
        }
      }
    } catch {
      // ignore
    }
    return {
      code: normalized,
      label: englishLabel,
      nativeName: resolveNativeName(normalized, englishLabel),
      region: INDIAN_PROVIDER_CODES.has(normalized) ? "Indian" : "World",
    };
  }

  return null;
}

/**
 * Checks if a language code is valid in the curated list or matches a valid BCP-47 provider code.
 */
export function isSupportedLanguage(
  codeOrAlias: string | null | undefined,
  catalog?: readonly LanguageOption[]
): boolean {
  if (!codeOrAlias) return false;
  const normalized = normalizeLanguageCode(codeOrAlias);
  if (normalized === "original") return true;
  if (catalog) {
    return catalog.some((l) => l.code.toLowerCase() === normalized.toLowerCase());
  }
  return CURATED_BY_CODE.has(normalized.toLowerCase());
}

/**
 * Formats a language for display with native script:
 * E.g., "Odia (ଓଡ଼ିଆ)" or "Hindi (हिन्दी)"
 */
export function formatLanguageDisplay(
  codeOrAlias: string | null | undefined,
  catalog: readonly LanguageOption[] = SUPPORTED_LANGUAGES
): string {
  const opt = getLanguageOption(codeOrAlias, catalog);
  if (!opt) return codeOrAlias || "Unknown";
  if (opt.code === "original") return opt.label;
  if (!opt.nativeName || opt.label === opt.nativeName) return opt.label;
  return `${opt.label} (${opt.nativeName})`;
}
