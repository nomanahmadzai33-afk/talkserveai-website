/* Edge-cacheable fallback for languages that are not shipped as static JSON.
   Reuses OPENAI_API_KEY from /api/chat.js. If the key is missing, or the
   model call fails, the response is a clean English fallback — the site
   never renders a blank page. The client sends only a language code; the
   English catalog stays on the server so this is not an open translation proxy. */
import https from "https";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BUNDLED = new Set(["en", "es", "fa-AF", "ps", "ru", "ur", "hi", "zh-CN", "zh-TW", "ar", "fr", "de", "it", "pt", "fa", "tr", "ja", "ko", "nl", "pl", "uk", "vi", "th", "id", "ms"]);
const memory = new Map();
const hits = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 8;

function allow(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((stamp) => now - stamp < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(ip, recent);
    return false;
  }
  recent.push(now);
  hits.set(ip, recent);
  return true;
}

function readCatalog() {
  const candidates = [
    path.join(__dirname, "..", "assets", "i18n", "en.json"),
    path.join(process.cwd(), "assets", "i18n", "en.json")
  ];
  for (const file of candidates) {
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, "utf8"));
  }
  return null;
}

function normalizeLang(input) {
  const raw = String(input || "").trim().replace(/_/g, "-");
  if (!raw) return "";
  const lower = raw.toLowerCase();
  if (lower === "fa-af" || lower === "prs") return "fa-AF";
  if (lower === "zh-cn" || lower === "zh-hans" || lower === "zh") return "zh-CN";
  if (lower === "zh-tw" || lower === "zh-hant" || lower === "zh-hk") return "zh-TW";
  if (!/^[a-z]{2,3}(-[a-z0-9]{2,8})?$/.test(lower)) return "";
  const parts = lower.split("-");
  if (parts.length === 1) return parts[0];
  return parts[0] + "-" + parts[1].toUpperCase();
}

function postOpenAI(body) {
  return new Promise((resolve, reject) => {
    const req = https.request({
      hostname: "api.openai.com",
      path: "/v1/chat/completions",
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Length": Buffer.byteLength(body)
      }
    }, (response) => {
      let data = "";
      response.on("data", (chunk) => { data += chunk; });
      response.on("end", () => {
        try { resolve(JSON.parse(data)); }
        catch (err) { reject(err); }
      });
    });
    req.on("error", reject);
    req.setTimeout(25000, () => { req.destroy(new Error("timeout")); });
    req.write(body);
    req.end();
  });
}

function keepFacts(en, translated) {
  const out = {};
  Object.keys(en).forEach((key) => {
    let value = typeof translated[key] === "string" ? translated[key] : en[key];
    if (en[key].includes("€350") && !value.includes("€350")) value = en[key];
    ["(832) 430-1032", "+34 911 677 963", "+34 691 582 624", "hello@talkserveai.net", "TalkServe AI", "Tolo Kabab House", "Du Liban"].forEach((fact) => {
      if (en[key].includes(fact) && !value.includes(fact)) value = en[key];
    });
    out[key] = value;
  });
  return out;
}

async function translateChunk(chunk, lang) {
  const body = JSON.stringify({
    model: "gpt-4o-mini",
    temperature: 0.2,
    response_format: { type: "json_object" },
    messages: [
      {
        role: "system",
        content: "You translate TalkServe AI website UI JSON from English into the target language. Return only a JSON object with the same keys. Keep unchanged: €350, phone numbers, email addresses, TalkServe AI, Tolo Kabab House, Du Liban, WhatsApp, OpenAI, Twilio, Gmail, Google Calendar, SevenRooms, LinkedIn, Noman Ahmadzai, Starter (the plan name), {tz}, {date}, {time}, {id}, and HTML tags <em>, <br/>, <strong>, <a href=\"...\">. Do not add keys or commentary."
      },
      { role: "user", content: "Target language: " + lang + "\n\n" + JSON.stringify(chunk) }
    ]
  });
  const data = await postOpenAI(body);
  const text = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  if (!text) throw new Error("empty");
  return JSON.parse(text);
}

export default async function handler(req, res) {
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Origin", "*");
    return res.status(200).end();
  }
  if (req.method !== "GET") return res.status(405).json({ ok: false, fallback: "en", reason: "method" });

  const lang = normalizeLang(req.query && req.query.lang);
  res.setHeader("Access-Control-Allow-Origin", "*");
  if (!lang || lang === "en") {
    res.setHeader("Cache-Control", "private, no-store");
    return res.status(200).json({ ok: false, fallback: "en", reason: "unsupported" });
  }
  if (BUNDLED.has(lang)) {
    res.setHeader("Cache-Control", "public, max-age=86400");
    return res.status(200).json({ ok: true, source: "static" });
  }
  if (memory.has(lang)) {
    res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
    return res.status(200).json({ ok: true, source: "cache", lang: lang, strings: memory.get(lang) });
  }
  if (!process.env.OPENAI_API_KEY) {
    res.setHeader("Cache-Control", "private, no-store");
    return res.status(200).json({ ok: false, fallback: "en", reason: "unconfigured" });
  }

  const ipHeader = req.headers["x-forwarded-for"];
  const ip = (typeof ipHeader === "string" && ipHeader.trim() ? ipHeader.split(",")[0].trim() : "") || "unknown";
  if (!allow(ip)) {
    res.setHeader("Cache-Control", "private, no-store");
    return res.status(200).json({ ok: false, fallback: "en", reason: "busy" });
  }

  const catalog = readCatalog();
  if (!catalog) {
    res.setHeader("Cache-Control", "private, no-store");
    return res.status(200).json({ ok: false, fallback: "en", reason: "catalog" });
  }

  try {
    const keys = Object.keys(catalog);
    const merged = {};
    const size = 40;
    for (let i = 0; i < keys.length; i += size) {
      const chunk = {};
      keys.slice(i, i + size).forEach((key) => { chunk[key] = catalog[key]; });
      const part = await translateChunk(chunk, lang);
      Object.assign(merged, part);
    }
    const strings = keepFacts(catalog, merged);
    memory.set(lang, strings);
    res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
    return res.status(200).json({ ok: true, source: "openai", lang: lang, strings: strings });
  } catch (err) {
    res.setHeader("Cache-Control", "private, no-store");
    return res.status(200).json({ ok: false, fallback: "en", reason: "translate_failed" });
  }
}
