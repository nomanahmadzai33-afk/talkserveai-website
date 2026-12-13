/* Runs in the head, before paint. Hides the page until a non-English
   language is applied, and until geo returns on a first visit. */
(function () {
  var KEY = "talkserve-lang";
  var GEO = "talkserve-geo";
  function readQuery() {
    try { return new URLSearchParams(location.search).get("lang"); }
    catch (e) { return null; }
  }
  function readStore(area, key) {
    try { return area.getItem(key); }
    catch (e) { return null; }
  }
  var query = readQuery();
  var stored = readStore(localStorage, KEY);
  var country = readStore(sessionStorage, GEO);
  var R = window.TalkServeResolve;
  var pending = !query && !stored && !country;
  var lang = "en";
  var source = "fallback";
  if (!pending && R) {
    var decision = R.resolve({
      queryLang: query,
      storedLang: stored,
      country: country,
      browserLanguages: navigator.languages || [navigator.language]
    });
    lang = decision.lang;
    source = decision.source;
  }
  document.documentElement.lang = lang;
  document.documentElement.dir = R ? R.dir(lang) : "ltr";
  if (pending || lang !== "en") document.documentElement.setAttribute("data-lang-pending", "");
  window.__tsBoot = { query: query, stored: stored, country: country, pending: pending, lang: lang, source: source };
})();
