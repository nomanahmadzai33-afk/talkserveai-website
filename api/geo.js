/* Country for first-visit language selection.
   Vercel sets x-vercel-ip-country (ISO 3166-1 alpha-2). The response is
   private so one visitor's country is never cached for another. */
export default function handler(req, res) {
  const header = req.headers["x-vercel-ip-country"] || req.headers["x-vercel-ip-country-code"] || "";
  const country = String(header).trim().toUpperCase();
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.status(200).json({ country: country });
}
