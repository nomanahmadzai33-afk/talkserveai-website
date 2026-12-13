/* TalkServe language resolution.
   Priority: ?lang= → saved localStorage choice → country from /api/geo → English.
   Afghanistan defaults to Dari, or Pashto when the browser language is ps.
   Every ISO 3166-1 alpha-2 code maps to a primary language. UK is accepted
   as an alias of GB. XK (Kosovo) is included because GeoIP databases emit it. */
(function (root) {
  var COUNTRY_LANG = {
    AD: "ca", AE: "ar", AF: "fa-AF", AG: "en", AI: "en", AL: "sq", AM: "hy", AO: "pt", AQ: "en", AR: "es",
    AS: "en", AT: "de", AU: "en", AW: "nl", AX: "sv", AZ: "az", BA: "bs", BB: "en", BD: "bn", BE: "nl",
    BF: "fr", BG: "bg", BH: "ar", BI: "rn", BJ: "fr", BL: "fr", BM: "en", BN: "ms", BO: "es", BQ: "nl",
    BR: "pt", BS: "en", BT: "dz", BV: "no", BW: "tn", BY: "ru", BZ: "en", CA: "en", CC: "en", CD: "fr",
    CF: "fr", CG: "fr", CH: "de", CI: "fr", CK: "en", CL: "es", CM: "fr", CN: "zh-CN", CO: "es", CR: "es",
    CU: "es", CV: "pt", CW: "nl", CX: "en", CY: "el", CZ: "cs", DE: "de", DJ: "fr", DK: "da", DM: "en",
    DO: "es", DZ: "ar", EC: "es", EE: "et", EG: "ar", EH: "ar", ER: "ti", ES: "es", ET: "am", FI: "fi",
    FJ: "en", FK: "en", FM: "en", FO: "fo", FR: "fr", GA: "fr", GB: "en", GD: "en", GE: "ka", GF: "fr",
    GG: "en", GH: "en", GI: "en", GL: "kl", GM: "en", GN: "fr", GP: "fr", GQ: "es", GR: "el", GS: "en",
    GT: "es", GU: "en", GW: "pt", GY: "en", HK: "zh-TW", HM: "en", HN: "es", HR: "hr", HT: "ht", HU: "hu",
    ID: "id", IE: "en", IL: "he", IM: "en", IN: "hi", IO: "en", IQ: "ar", IR: "fa", IS: "is", IT: "it",
    JE: "en", JM: "en", JO: "ar", JP: "ja", KE: "sw", KG: "ru", KH: "km", KI: "en", KM: "fr", KN: "en",
    KP: "ko", KR: "ko", KW: "ar", KY: "en", KZ: "ru", LA: "lo", LB: "ar", LC: "en", LI: "de", LK: "si",
    LR: "en", LS: "st", LT: "lt", LU: "lb", LV: "lv", LY: "ar", MA: "ar", MC: "fr", MD: "ro", ME: "sr",
    MF: "fr", MG: "mg", MH: "en", MK: "mk", ML: "fr", MM: "my", MN: "mn", MO: "zh-TW", MP: "en", MQ: "fr",
    MR: "ar", MS: "en", MT: "mt", MU: "en", MV: "dv", MW: "ny", MX: "es", MY: "ms", MZ: "pt", NA: "en",
    NC: "fr", NE: "fr", NF: "en", NG: "en", NI: "es", NL: "nl", NO: "no", NP: "ne", NR: "en", NU: "en",
    NZ: "en", OM: "ar", PA: "es", PE: "es", PF: "fr", PG: "en", PH: "fil", PK: "ur", PL: "pl", PM: "fr",
    PN: "en", PR: "es", PS: "ar", PT: "pt", PW: "en", PY: "es", QA: "ar", RE: "fr", RO: "ro", RS: "sr",
    RU: "ru", RW: "rw", SA: "ar", SB: "en", SC: "en", SD: "ar", SE: "sv", SG: "en", SH: "en", SI: "sl",
    SJ: "no", SK: "sk", SL: "en", SM: "it", SN: "fr", SO: "so", SR: "nl", SS: "en", ST: "pt", SV: "es",
    SX: "nl", SY: "ar", SZ: "ss", TC: "en", TD: "fr", TF: "fr", TG: "fr", TH: "th", TJ: "tg", TK: "en",
    TL: "pt", TM: "tk", TN: "ar", TO: "to", TR: "tr", TT: "en", TV: "en", TW: "zh-TW", TZ: "sw", UA: "uk",
    UG: "en", UM: "en", US: "en", UY: "es", UZ: "uz", VA: "it", VC: "en", VE: "es", VG: "en", VI: "en",
    VN: "vi", VU: "bi", WF: "fr", WS: "sm", YE: "ar", YT: "fr", ZA: "en", ZM: "en", ZW: "sn", UK: "en", XK: "sq"
  };

  var META = {
    en: { label: "English", short: "EN", dir: "ltr", locale: "en_US" },
    es: { label: "Español", short: "ES", dir: "ltr", locale: "es_ES" },
    "fa-AF": { label: "دری", short: "دری", dir: "rtl", locale: "fa_AF" },
    ps: { label: "پښتو", short: "پښتو", dir: "rtl", locale: "ps_AF" },
    ru: { label: "Русский", short: "RU", dir: "ltr", locale: "ru_RU" },
    ur: { label: "اردو", short: "اردو", dir: "rtl", locale: "ur_PK" },
    hi: { label: "हिन्दी", short: "हि", dir: "ltr", locale: "hi_IN" },
    "zh-CN": { label: "中文（简体）", short: "中文", dir: "ltr", locale: "zh_CN" },
    "zh-TW": { label: "中文（繁體）", short: "繁中", dir: "ltr", locale: "zh_TW" },
    ar: { label: "العربية", short: "عر", dir: "rtl", locale: "ar" },
    fr: { label: "Français", short: "FR", dir: "ltr", locale: "fr_FR" },
    de: { label: "Deutsch", short: "DE", dir: "ltr", locale: "de_DE" },
    it: { label: "Italiano", short: "IT", dir: "ltr", locale: "it_IT" },
    pt: { label: "Português", short: "PT", dir: "ltr", locale: "pt_PT" },
    fa: { label: "فارسی", short: "فا", dir: "rtl", locale: "fa_IR" },
    tr: { label: "Türkçe", short: "TR", dir: "ltr", locale: "tr_TR" },
    ja: { label: "日本語", short: "日", dir: "ltr", locale: "ja_JP" },
    ko: { label: "한국어", short: "한", dir: "ltr", locale: "ko_KR" },
    nl: { label: "Nederlands", short: "NL", dir: "ltr", locale: "nl_NL" },
    pl: { label: "Polski", short: "PL", dir: "ltr", locale: "pl_PL" },
    uk: { label: "Українська", short: "УК", dir: "ltr", locale: "uk_UA" },
    vi: { label: "Tiếng Việt", short: "VI", dir: "ltr", locale: "vi_VN" },
    th: { label: "ไทย", short: "ไทย", dir: "ltr", locale: "th_TH" },
    id: { label: "Bahasa Indonesia", short: "ID", dir: "ltr", locale: "id_ID" },
    ms: { label: "Bahasa Melayu", short: "MS", dir: "ltr", locale: "ms_MY" }
  };

  var BUNDLED = ["en", "es", "fa-AF", "ps", "ru", "ur", "hi", "zh-CN", "zh-TW", "ar", "fr", "de", "it", "pt", "fa", "tr", "ja", "ko", "nl", "pl", "uk", "vi", "th", "id", "ms"];
  var RTL = { ar: 1, fa: 1, "fa-AF": 1, ps: 1, ur: 1, he: 1, dv: 1, yi: 1, sd: 1, ug: 1, ckb: 1 };

  function bundled(lang) {
    return BUNDLED.indexOf(lang) !== -1;
  }

  function dirOf(lang) {
    if (!lang) return "ltr";
    if (META[lang] && META[lang].dir) return META[lang].dir;
    if (RTL[lang]) return "rtl";
    var primary = String(lang).split("-")[0];
    if (RTL[primary]) return "rtl";
    return "ltr";
  }

  function meta(lang) {
    if (META[lang]) return META[lang];
    var label = lang;
    try {
      if (typeof Intl !== "undefined" && Intl.DisplayNames) {
        label = new Intl.DisplayNames([lang], { type: "language" }).of(lang) || lang;
      }
    } catch (e) { /* keep the code */ }
    return { label: label, short: String(lang).slice(0, 2).toUpperCase(), dir: dirOf(lang), locale: String(lang).replace("-", "_") };
  }

  function normalize(input) {
    if (input == null) return null;
    var raw = String(input).trim().replace(/_/g, "-");
    if (!raw) return null;
    var lower = raw.toLowerCase();
    if (lower === "fa-af" || lower === "prs" || lower === "dari") return "fa-AF";
    if (lower === "zh-cn" || lower === "zh-hans" || lower === "zh-sg") return "zh-CN";
    if (lower === "zh-tw" || lower === "zh-hk" || lower === "zh-mo" || lower === "zh-hant") return "zh-TW";
    if (lower === "zh") return "zh-CN";
    if (lower === "pt-br" || lower === "pt-pt") return "pt";
    if (lower === "fa-ir") return "fa";
    if (lower === "iw") return "he";
    if (lower === "in") return "id";
    var primary = lower.split("-")[0];
    var primaries = {
      en: "en", es: "es", ps: "ps", ru: "ru", ur: "ur", hi: "hi", ar: "ar", fr: "fr", de: "de",
      it: "it", pt: "pt", fa: "fa", tr: "tr", ja: "ja", ko: "ko", nl: "nl", pl: "pl", uk: "uk",
      vi: "vi", th: "th", id: "id", ms: "ms", he: "he"
    };
    if (primaries[primary] && (lower === primary || lower.indexOf(primary + "-") === 0)) {
      if (primary === "fa" && lower !== "fa-af") return "fa";
      return primaries[primary];
    }
    if (/^[a-z]{2,3}(-[a-z0-9]{2,8})?$/.test(lower)) {
      var parts = lower.split("-");
      if (parts.length === 1) return parts[0];
      return parts[0] + "-" + parts[1].toUpperCase();
    }
    return null;
  }

  function prefersPashto(languages) {
    var list = languages || [];
    for (var i = 0; i < list.length; i++) {
      var code = String(list[i] || "").toLowerCase().replace(/_/g, "-");
      if (code === "ps" || code.indexOf("ps-") === 0) return true;
    }
    return false;
  }

  function fromCountry(country, browserLanguages) {
    var c = String(country || "").trim().toUpperCase();
    if (!c || !COUNTRY_LANG[c]) return null;
    if (c === "AF") return prefersPashto(browserLanguages) ? "ps" : "fa-AF";
    return COUNTRY_LANG[c];
  }

  function resolve(opts) {
    opts = opts || {};
    var query = normalize(opts.queryLang);
    if (query) return { lang: query, source: "query" };
    var stored = normalize(opts.storedLang);
    if (stored) return { lang: stored, source: "storage" };
    if (opts.country) {
      var geo = fromCountry(opts.country, opts.browserLanguages);
      if (geo) return { lang: geo, source: "geo" };
    }
    return { lang: "en", source: "fallback" };
  }

  root.TalkServeResolve = {
    COUNTRY_LANG: COUNTRY_LANG,
    META: META,
    BUNDLED: BUNDLED,
    bundled: bundled,
    dir: dirOf,
    meta: meta,
    normalize: normalize,
    fromCountry: fromCountry,
    resolve: resolve
  };
})(typeof window !== "undefined" ? window : globalThis);
