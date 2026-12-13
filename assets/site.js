(function () {
  var cfg = window.TALKERVE_CONFIG || {};
  var number = String(cfg.WHATSAPP_NUMBER || "").replace(/\D/g, "");

  document.querySelectorAll("[data-whatsapp]").forEach(function (el) {
    if (!number) {
      el.setAttribute("data-whatsapp-state", "pending");
      if (!el.getAttribute("title")) {
        el.setAttribute("title", "WhatsApp is not published yet. This opens the demo booking page.");
      }
      return;
    }
    var text = el.getAttribute("data-whatsapp-text") || "";
    var href = "https://wa.me/" + number;
    if (text) href += "?text=" + encodeURIComponent(text);
    el.href = href;
    el.target = "_blank";
    el.rel = "noopener noreferrer";
    el.removeAttribute("title");
    el.setAttribute("data-whatsapp-state", "ready");
  });

  if (cfg.GOOGLE_SITE_VERIFICATION) {
    var google = document.createElement("meta");
    google.name = "google-site-verification";
    google.content = cfg.GOOGLE_SITE_VERIFICATION;
    document.head.appendChild(google);
  }
  if (cfg.BING_SITE_VERIFICATION) {
    var bing = document.createElement("meta");
    bing.name = "msvalidate.01";
    bing.content = cfg.BING_SITE_VERIFICATION;
    document.head.appendChild(bing);
  }
  if (cfg.PLAUSIBLE_DOMAIN) {
    var plausible = document.createElement("script");
    plausible.defer = true;
    plausible.dataset.domain = cfg.PLAUSIBLE_DOMAIN;
    plausible.src = "https://plausible.io/js/script.js";
    document.head.appendChild(plausible);
  }
})();
