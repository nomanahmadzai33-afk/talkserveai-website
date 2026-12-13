/* Sticky call strip, missed-call estimator, and call-flow tabs. */
(function () {
  var SCENES = [
    { id: "res", tab: "sim.tab.res", lines: [["g", "sim.res.g1"], ["a", "sim.res.a1"], ["a", "sim.res.a2"]], team: "sim.res.team" },
    { id: "rush", tab: "sim.tab.rush", lines: [["g", "sim.rush.g1"], ["a", "sim.rush.a1"], ["g", "sim.rush.g2"], ["a", "sim.rush.a2"]], team: "sim.rush.team", chip: "sim.rush.chip", note: "sim.rush.note" },
    { id: "menu", tab: "sim.tab.menu", lines: [["g", "sim.menu.g1"], ["a", "sim.menu.a1"], ["g", "sim.menu.g2"], ["a", "sim.menu.a2"]], team: "sim.menu.team", note: "sim.menu.owner" },
    { id: "wa", tab: "sim.tab.wa", lines: [["a", "sim.wa.msg"]], team: "sim.wa.team", wa: true }
  ];

  function t(key) {
    if (window.TalkServeI18n && TalkServeI18n.t(key)) return TalkServeI18n.t(key);
    return "";
  }

  function money(amount) {
    var lang = document.documentElement.lang || "en";
    try {
      return new Intl.NumberFormat(lang, { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(amount);
    } catch (err) {
      return "€" + amount;
    }
  }

  function readCalc() {
    function val(id) {
      var el = document.getElementById(id);
      return el ? Number(el.value) : 0;
    }
    var missed = val("calcMissed");
    var value = val("calcValue");
    var days = val("calcDays");
    var rate = val("calcRate");
    var raw = missed * days * (rate / 100) * value;
    var atRisk = Math.round(raw / 10) * 10;
    var times = atRisk / 350;
    var result = document.getElementById("calcResult");
    var sub = document.getElementById("calcSub");
    if (!t("calc.result") || !result) return;
    result.textContent = t("calc.result").replace("{amount}", money(atRisk));
    if (sub) sub.textContent = t("calc.vsStarter").replace("{times}", (Math.round(times * 10) / 10).toLocaleString(document.documentElement.lang || "en"));
  }

  function bindPair(rangeId, numId) {
    var range = document.getElementById(rangeId);
    var num = document.getElementById(numId);
    if (!range || !num) return;
    function sync(from, to) {
      var min = Number(from.min);
      var max = Number(from.max);
      var next = Math.min(max, Math.max(min, Number(from.value) || 0));
      from.value = String(next);
      to.value = String(next);
      readCalc();
    }
    range.addEventListener("input", function () { sync(range, num); });
    num.addEventListener("input", function () { sync(num, range); });
  }

  function renderScene(id) {
    var stage = document.getElementById("simStage");
    if (!stage || !t("sim.team")) return;
    var scene = SCENES.filter(function (item) { return item.id === id; })[0];
    if (!scene) return;
    var bubbles = scene.lines.map(function (line) {
      var kind = line[0] === "g" ? "msg-user" : "msg-ai";
      return '<div class="msg ' + kind + '">' + t(line[1]) + "</div>";
    }).join("");
    var extra = "";
    if (scene.chip) extra += '<div class="sim-chip">' + t(scene.chip) + "</div>";
    if (scene.note) extra += '<p class="sim-note">' + t(scene.note) + "</p>";
    stage.innerHTML =
      '<div class="sim-layout">' +
        '<div class="sim-thread" role="tabpanel">' + bubbles + extra + "</div>" +
        '<aside class="sim-team"><h3>' + t("sim.team") + "</h3><p>" + t(scene.team) + "</p></aside>" +
      "</div>";
    document.querySelectorAll("[data-sim]").forEach(function (btn) {
      var on = btn.getAttribute("data-sim") === id;
      btn.setAttribute("aria-selected", on ? "true" : "false");
      btn.tabIndex = on ? 0 : -1;
    });
  }

  function bindTabs() {
    var tabs = Array.prototype.slice.call(document.querySelectorAll("[data-sim]"));
    tabs.forEach(function (btn, index) {
      btn.addEventListener("click", function () { renderScene(btn.getAttribute("data-sim")); });
      btn.addEventListener("keydown", function (event) {
        var next = index;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (index - 1 + tabs.length) % tabs.length;
        else return;
        event.preventDefault();
        tabs[next].focus();
        renderScene(tabs[next].getAttribute("data-sim"));
      });
    });
    if (tabs[0]) renderScene(tabs[0].getAttribute("data-sim"));
  }

  function madridFirst() {
    var lang = (document.documentElement.lang || "").toLowerCase();
    var country = "";
    try { country = sessionStorage.getItem("talkserve-geo") || ""; } catch (err) { country = ""; }
    return lang.indexOf("es") === 0 || country === "ES";
  }

  function orderStrip() {
    var madrid = document.querySelector("[data-hear='madrid']");
    var houston = document.querySelector("[data-hear='houston']");
    if (!madrid || !houston) return;
    var first = madridFirst();
    madrid.style.order = first ? "1" : "2";
    houston.style.order = first ? "2" : "1";
    var dismiss = document.querySelector(".hear-dismiss");
    if (dismiss && t("strip.dismiss")) dismiss.setAttribute("aria-label", t("strip.dismiss"));
  }

  function bindStrip() {
    var strip = document.getElementById("hearStrip");
    if (!strip) return;
    var dismissed = false;
    try { dismissed = sessionStorage.getItem("talkserve-strip-dismissed") === "1"; } catch (err) { dismissed = false; }
    var heroVisible = false;
    var heroBtnVisible = false;
    var ctaVisible = false;
    function update() {
      var desktop = window.matchMedia("(min-width: 769px)").matches;
      var scrolled = window.scrollY > 600;
      var show = !dismissed && !heroVisible && !heroBtnVisible && !ctaVisible && (!desktop || scrolled);
      strip.hidden = !show;
      document.body.classList.toggle("hear-open", show);
    }
    var dismiss = strip.querySelector(".hear-dismiss");
    if (dismiss) dismiss.addEventListener("click", function () {
      dismissed = true;
      try { sessionStorage.setItem("talkserve-strip-dismissed", "1"); } catch (err) { /* ignore */ }
      update();
    });
    if ("IntersectionObserver" in window) {
      var watcher = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.target.id === "cta") ctaVisible = entry.isIntersecting;
          else if (entry.target.classList.contains("hero")) heroVisible = entry.isIntersecting;
          else heroBtnVisible = entry.isIntersecting;
        });
        update();
      }, { threshold: 0.2 });
      var heroBtn = document.querySelector(".hero-call-badge");
      var hero = document.querySelector(".hero");
      var cta = document.getElementById("cta");
      if (heroBtn) watcher.observe(heroBtn);
      if (hero) watcher.observe(hero);
      if (cta) watcher.observe(cta);
    }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
  }

  function refreshFaqSchema() {
    var script = document.querySelector('script[type="application/ld+json"]');
    if (!script) return;
    var data;
    try { data = JSON.parse(script.textContent); } catch (err) { return; }
    var graph = data["@graph"] || [];
    var faq = null;
    graph.forEach(function (node) { if (node["@type"] === "FAQPage") faq = node; });
    if (!faq) return;
    var items = [];
    for (var i = 1; i <= 16; i++) {
      var q = t("faq.q" + i);
      var a = t("faq.a" + i);
      if (!q || !a) continue;
      items.push({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } });
    }
    if (!items.length) return;
    faq.mainEntity = items;
    script.textContent = JSON.stringify(data);
  }

  function boot() {
    bindPair("calcMissed", "calcMissedNum");
    bindPair("calcValue", "calcValueNum");
    bindPair("calcDays", "calcDaysNum");
    bindPair("calcRate", "calcRateNum");
    readCalc();
    bindTabs();
    orderStrip();
    bindStrip();
    refreshFaqSchema();
  }

  document.addEventListener("talkserve:lang", function () {
    readCalc();
    var current = document.querySelector("[data-sim][aria-selected='true']");
    renderScene(current ? current.getAttribute("data-sim") : "res");
    orderStrip();
    refreshFaqSchema();
  });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
