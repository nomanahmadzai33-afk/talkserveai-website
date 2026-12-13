/**
 * TalkServe site config — change shared values here only.
 *
 * WHATSAPP_NUMBER
 *   Digits only, country code included, no + and no spaces.
 *   Example: "34691582624"
 *   Leave "" until the WhatsApp Business number is confirmed.
 *   While it is empty, every [data-whatsapp] control keeps its href
 *   (the demo booking page) so the site never links to a broken wa.me URL.
 *   When a number is set, those controls become https://wa.me/<number>.
 *
 * STARTER_MONTHLY_EUR
 *   Founder-stated Starter rate shown on the site as "from €249/mo".
 *   Confirm or replace this before merging to main. Setup fee and VAT
 *   are not published until they are confirmed.
 *
 * Analytics and webmaster tokens stay empty on purpose. Do not paste a
 * GA4 id here until a cookie banner exists (Spanish LSSI). Plausible can
 * be enabled by setting PLAUSIBLE_DOMAIN to "talkserveai.net".
 */
window.TALKERVE_CONFIG = {
  WHATSAPP_NUMBER: "",
  BOOK_PATH: "/book",
  PORTFOLIO_URL: "https://noman-portfolio-production.up.railway.app",
  STARTER_MONTHLY_EUR: 249,
  PLAUSIBLE_DOMAIN: "",
  GA4_MEASUREMENT_ID: "",
  GOOGLE_SITE_VERIFICATION: "",
  BING_SITE_VERIFICATION: ""
};
