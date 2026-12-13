/* In-place language layer for the single talkserveai.net site. */
(function () {
  var R = window.TalkServeResolve;
  if (!R) return;
  var KEY = "talkserve-lang";
  var GEO = "talkserve-geo";
  var en = null;
  var active = "en";
  var dict = null;
  var ready = false;
  var reverse = null;
  var listeners = [];

  var FONTS = {
    ar: ["Noto+Naskh+Arabic", '"Noto Naskh Arabic", "Inter", sans-serif'],
    fa: ["Noto+Naskh+Arabic", '"Noto Naskh Arabic", "Inter", sans-serif'],
    "fa-AF": ["Noto+Naskh+Arabic", '"Noto Naskh Arabic", "Inter", sans-serif'],
    ps: ["Noto+Naskh+Arabic", '"Noto Naskh Arabic", "Inter", sans-serif'],
    ur: ["Noto+Naskh+Arabic", '"Noto Naskh Arabic", "Inter", sans-serif'],
    he: ["Noto+Sans+Hebrew", '"Noto Sans Hebrew", "Inter", sans-serif'],
    dv: ["Noto+Sans+Arabic", '"Noto Sans Arabic", "Inter", sans-serif'],
    hi: ["Noto+Sans+Devanagari", '"Noto Sans Devanagari", "Inter", sans-serif'],
    "zh-CN": ["Noto+Sans+SC", '"Noto Sans SC", "Inter", sans-serif'],
    "zh-TW": ["Noto+Sans+TC", '"Noto Sans TC", "Inter", sans-serif'],
    ja: ["Noto+Sans+JP", '"Noto Sans JP", "Inter", sans-serif'],
    ko: ["Noto+Sans+KR", '"Noto Sans KR", "Inter", sans-serif'],
    th: ["Noto+Sans+Thai", '"Noto Sans Thai", "Inter", sans-serif']
  };

  var LEGAL = {
    "/privacy": { en: "/privacy", es: "/es/privacidad" },
    "/es/privacidad": { en: "/privacy", es: "/es/privacidad" },
    "/terms": { en: "/terms", es: "/es/terminos" },
    "/es/terminos": { en: "/terms", es: "/es/terminos" },
    "/aviso-legal": { en: "/aviso-legal", es: "/aviso-legal" },
    "/es/aviso-legal": { en: "/aviso-legal", es: "/aviso-legal" }
  };

  function pagePath() {
    var path = location.pathname.replace(/\/index\.html$/, "");
    if (path.length > 1 && path.charAt(path.length - 1) === "/") path = path.slice(0, -1);
    return path || "/";
  }

  function pageKey() {
    var map = {
      "/": "home",
      "/about": "about",
      "/partners": "partners",
      "/integrations": "integrations",
      "/trust": "trust",
      "/book": "book"
    };
    return map[pagePath()] || "";
  }

  function t(key) {
    if (dict && dict[key]) return dict[key];
    if (en && en[key]) return en[key];
    return "";
  }

  function safeHref(href) {
    if (!href) return false;
    if (href.indexOf("mailto:") === 0) return true;
    if (href.charAt(0) === "/" && href.indexOf("//") !== 1) return true;
    if (href === "https://noman-portfolio-production.up.railway.app") return true;
    if (href.indexOf("https://www.linkedin.com/") === 0) return true;
    return false;
  }

  function sanitizeHtml(html) {
    return String(html).replace(/<\/?[^>]+>/g, function (tag) {
      var compact = tag.replace(/\s+/g, " ").trim();
      if (/^<br\s*\/?>$/i.test(compact)) return "<br/>";
      if (/^<em>$/i.test(compact) || /^<\/em>$/i.test(compact)) return compact.toLowerCase();
      if (/^<strong>$/i.test(compact) || /^<\/strong>$/i.test(compact)) return compact.toLowerCase();
      var link = compact.match(/^<a href="([^"]+)">$/i);
      if (link && safeHref(link[1])) return '<a href="' + link[1] + '">';
      if (/^<\/a>$/i.test(compact)) return "</a>";
      return "";
    });
  }

  function buildReverse() {
    reverse = Object.create(null);
    if (!en) return;
    Object.keys(en).forEach(function (key) {
      var value = en[key];
      if (typeof value !== "string" || value.indexOf("<") !== -1) return;
      if (!reverse[value]) reverse[value] = key;
    });
  }

  function locked(node) {
    return node && node.closest && node.closest("[data-authored-lang]");
  }

  function applyHtml() {
    document.querySelectorAll("[data-i18n-html]").forEach(function (el) {
      if (locked(el)) return;
      var key = el.getAttribute("data-i18n-html");
      var value = t(key);
      if (!value) return;
      el.innerHTML = sanitizeHtml(value);
    });
  }

  function applyAttrs() {
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      if (locked(el)) return;
      var key = el.getAttribute("data-i18n");
      var value = t(key);
      if (!value) return;
      el.textContent = value;
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
      var value = t(el.getAttribute("data-i18n-placeholder"));
      if (value) el.setAttribute("placeholder", value);
    });
    var wa = t("wa.demo");
    if (wa) {
      document.querySelectorAll("[data-whatsapp]").forEach(function (el) {
        el.setAttribute("data-whatsapp-text", wa);
      });
    }
    refreshWhatsApp();
  }

  function refreshWhatsApp() {
    var cfg = window.TALKERVE_CONFIG || {};
    var number = String(cfg.WHATSAPP_NUMBER || "").replace(/\D/g, "");
    if (!number) return;
    document.querySelectorAll("[data-whatsapp]").forEach(function (el) {
      var text = el.getAttribute("data-whatsapp-text") || "";
      var href = "https://wa.me/" + number;
      if (text) href += "?text=" + encodeURIComponent(text);
      el.href = href;
      el.target = "_blank";
      el.rel = "noopener noreferrer";
    });
  }

  function applyLeaves() {
    if (!reverse) return;
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    var node;
    while ((node = walker.nextNode())) nodes.push(node);
    nodes.forEach(function (textNode) {
      var parent = textNode.parentElement;
      if (!parent || locked(parent)) return;
      if (parent.closest("script,style,textarea,noscript,[data-i18n],[data-i18n-html],.lang-picker")) return;
      var raw = textNode.nodeValue;
      var trimmed = raw.trim();
      if (!trimmed || !reverse[trimmed]) return;
      var key = reverse[trimmed];
      var value = t(key);
      if (parent.tagName === "OPTION" || parent.childNodes.length === 1) {
        parent.setAttribute("data-i18n", key);
        parent.textContent = value;
        return;
      }
      var idx = raw.indexOf(trimmed);
      var span = document.createElement("span");
      span.setAttribute("data-i18n", key);
      span.textContent = value;
      var frag = document.createDocumentFragment();
      if (idx > 0) frag.appendChild(document.createTextNode(raw.slice(0, idx)));
      frag.appendChild(span);
      if (idx + trimmed.length < raw.length) frag.appendChild(document.createTextNode(raw.slice(idx + trimmed.length)));
      parent.replaceChild(frag, textNode);
    });
    document.querySelectorAll("[placeholder]").forEach(function (el) {
      if (el.getAttribute("data-i18n-placeholder")) return;
      var current = el.getAttribute("placeholder");
      if (current && reverse[current]) {
        var key = reverse[current];
        el.setAttribute("data-i18n-placeholder", key);
        el.setAttribute("placeholder", t(key));
      }
    });
  }

  function applyMeta() {
    var id = pageKey();
    if (!id) return;
    var title = t("meta." + id + ".title");
    var description = t("meta." + id + ".description");
    if (title) document.title = title;
    setMeta("name", "description", description);
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", t("meta." + id + ".ogDescription") || description);
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", t("meta." + id + ".twitter") || description);
    var info = R.meta(active);
    setMeta("property", "og:locale", info.locale);
    var canon = document.querySelector('link[rel="canonical"]');
    var origin = "https://talkserveai.net";
    var path = pagePath();
    if (canon && (path === "/" || path === "")) {
      canon.setAttribute("href", active === "en" ? origin + "/" : origin + "/?lang=" + encodeURIComponent(active));
    }
    var ogUrl = document.querySelector('meta[property="og:url"]');
    if (ogUrl && (path === "/" || path === "")) {
      ogUrl.setAttribute("content", active === "en" ? origin + "/" : origin + "/?lang=" + encodeURIComponent(active));
    }
  }

  function setMeta(attr, name, value) {
    if (!value) return;
    var el = document.querySelector("meta[" + attr + '="' + name + '"]');
    if (el) el.setAttribute("content", value);
  }

  function lockAuthored() {
    document.querySelectorAll("[data-authored-lang]").forEach(function (el) {
      var authored = el.getAttribute("data-authored-lang") || "en";
      el.setAttribute("lang", authored);
      el.setAttribute("dir", R.dir(authored));
    });
  }

  function ensureFont(lang) {
    var spec = FONTS[lang] || FONTS[String(lang).split("-")[0]];
    var existing = document.getElementById("ts-font");
    if (!spec) {
      if (existing) existing.remove();
      document.documentElement.removeAttribute("data-font");
      document.documentElement.style.removeProperty("--ts-font");
      return Promise.resolve();
    }
    if (!existing || existing.getAttribute("data-family") !== spec[0]) {
      if (existing) existing.remove();
      var link = document.createElement("link");
      link.id = "ts-font";
      link.rel = "stylesheet";
      link.setAttribute("data-family", spec[0]);
      link.href = "https://fonts.googleapis.com/css2?family=" + spec[0] + ":wght@400;600;700&display=swap";
      document.head.appendChild(link);
    }
    document.documentElement.style.setProperty("--ts-font", spec[1]);
    document.documentElement.setAttribute("data-font", "1");
    var wait = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    return Promise.race([
      wait,
      new Promise(function (resolve) { setTimeout(resolve, 900); })
    ]);
  }

  function reveal() {
    document.documentElement.removeAttribute("data-lang-pending");
  }

  function emit() {
    var detail = { lang: active, dir: R.dir(active) };
    listeners.forEach(function (fn) { try { fn(detail); } catch (e) { /* listener */ } });
    document.dispatchEvent(new CustomEvent("talkserve:lang", { detail: detail }));
  }

  function paint(lang) {
    active = lang;
    if (!dict) dict = en;
    document.documentElement.lang = lang;
    document.documentElement.dir = R.dir(lang);
    applyHtml();
    applyAttrs();
    applyLeaves();
    applyMeta();
    lockAuthored();
    ready = true;
    mountPicker();
    emit();
  }

  function loadJson(url) {
    return fetch(url, { credentials: "same-origin" }).then(function (res) {
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    });
  }

  function loadDict(lang) {
    if (lang === "en") return Promise.resolve(en);
    var cacheKey = "talkserve-tr-" + lang;
    try {
      var cached = sessionStorage.getItem(cacheKey);
      if (cached) return Promise.resolve(JSON.parse(cached));
    } catch (e) { /* ignore */ }
    if (R.bundled(lang)) {
      return loadJson("/assets/i18n/" + encodeURIComponent(lang) + ".json");
    }
    return loadJson("/api/translate?lang=" + encodeURIComponent(lang)).then(function (data) {
      if (data && data.ok && data.strings) {
        try { sessionStorage.setItem(cacheKey, JSON.stringify(data.strings)); } catch (e) { /* ignore */ }
        return data.strings;
      }
      return null;
    }).catch(function () { return null; });
  }

  function fetchCountry() {
    var boot = window.__tsBoot || {};
    if (boot.country) return Promise.resolve(boot.country);
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 1200) : null;
    return fetch("/api/geo", { signal: ctrl ? ctrl.signal : undefined, credentials: "same-origin" })
      .then(function (res) { return res.ok ? res.json() : { country: "" }; })
      .then(function (data) {
        if (timer) clearTimeout(timer);
        var country = String((data && data.country) || "").toUpperCase();
        if (country) {
          try { sessionStorage.setItem(GEO, country); } catch (e) { /* ignore */ }
        }
        return country;
      })
      .catch(function () {
        if (timer) clearTimeout(timer);
        return "";
      });
  }

  function decide() {
    var boot = window.__tsBoot || {};
    if (!boot.pending) {
      return Promise.resolve(R.resolve({
        queryLang: boot.query,
        storedLang: boot.stored,
        country: boot.country,
        browserLanguages: navigator.languages || [navigator.language]
      }));
    }
    return fetchCountry().then(function (country) {
      return R.resolve({
        queryLang: boot.query,
        storedLang: boot.stored,
        country: country,
        browserLanguages: navigator.languages || [navigator.language]
      });
    });
  }

  function persist(lang, source) {
    if (source === "query" || source === "manual") {
      try { localStorage.setItem(KEY, lang); } catch (e) { /* ignore */ }
    }
    if (source === "manual") {
      try {
        var url = new URL(location.href);
        url.searchParams.set("lang", lang);
        history.replaceState(null, "", url.pathname + url.search + url.hash);
      } catch (e) { /* ignore */ }
    }
  }

  function legalTarget(lang) {
    var table = LEGAL[pagePath()];
    if (!table) return "";
    if (lang === "en" && table.en && table.en !== pagePath()) return table.en;
    if (lang === "es" && table.es && table.es !== pagePath()) return table.es;
    return "";
  }

  function applyLanguage(lang, source) {
    return loadDict(lang).then(function (next) {
      var used = lang;
      if (!next) {
        used = "en";
        next = en;
      }
      dict = next || en;
      if (used === lang) persist(lang, source);
      return ensureFont(used).then(function () {
        paint(used);
        reveal();
      });
    }).catch(function () {
      dict = en;
      paint("en");
      reveal();
    });
  }

  function setLang(lang) {
    var code = R.normalize(lang);
    if (!code) return;
    var hop = legalTarget(code);
    persist(code, "manual");
    if (hop) {
      location.href = hop;
      return;
    }
    applyLanguage(code, "manual");
  }

  function pickerLangs() {
    var list = R.BUNDLED.slice();
    if (list.indexOf(active) === -1) list.unshift(active);
    return list;
  }

  function mountPicker() {
    var nav = document.querySelector("nav");
    if (!nav) return;
    var old = nav.querySelector(".nav-lang");
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var slot = nav.querySelector(".lang-picker");
    if (!slot) {
      slot = document.createElement("div");
      slot.className = "lang-picker";
      var burger = nav.querySelector(".hamburger");
      if (burger) nav.insertBefore(slot, burger);
      else nav.appendChild(slot);
    }
    var info = R.meta(active);
    var label = t("nav.lang") || "Language";
    var menuId = "langPickerMenu";
    var items = pickerLangs().map(function (code) {
      var item = R.meta(code);
      var selected = code === active ? "true" : "false";
      return '<li role="presentation"><button type="button" role="option" lang="' + code + '" data-set-lang="' + code + '" aria-selected="' + selected + '">' + item.label + "</button></li>";
    }).join("");
    slot.innerHTML =
      '<button type="button" class="lang-picker-btn" aria-haspopup="listbox" aria-expanded="false" aria-controls="' + menuId + '" aria-label="' + label + ": " + info.label + '">' +
        '<span class="lang-picker-code">' + info.short + '</span><span aria-hidden="true">▾</span>' +
      "</button>" +
      '<ul class="lang-picker-menu" id="' + menuId + '" role="listbox" hidden aria-label="' + label + '">' + items + "</ul>";
    var btn = slot.querySelector(".lang-picker-btn");
    var menu = slot.querySelector(".lang-picker-menu");
    function close() {
      menu.hidden = true;
      btn.setAttribute("aria-expanded", "false");
    }
    function open() {
      menu.hidden = false;
      btn.setAttribute("aria-expanded", "true");
    }
    btn.addEventListener("click", function (event) {
      event.stopPropagation();
      if (menu.hidden) open(); else close();
    });
    menu.addEventListener("click", function (event) {
      var choice = event.target.closest("[data-set-lang]");
      if (!choice) return;
      close();
      setLang(choice.getAttribute("data-set-lang"));
    });
    btn.addEventListener("keydown", function (event) {
      if (event.key === "ArrowDown" || event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        open();
        var first = menu.querySelector("button");
        if (first) first.focus();
      }
    });
    menu.addEventListener("keydown", function (event) {
      var buttons = Array.prototype.slice.call(menu.querySelectorAll("button"));
      var index = buttons.indexOf(document.activeElement);
      if (event.key === "Escape") { close(); btn.focus(); }
      if (event.key === "ArrowDown" && index > -1) {
        event.preventDefault();
        buttons[(index + 1) % buttons.length].focus();
      }
      if (event.key === "ArrowUp" && index > -1) {
        event.preventDefault();
        buttons[(index - 1 + buttons.length) % buttons.length].focus();
      }
    });
    if (!mountPicker.bound) {
      mountPicker.bound = true;
      document.addEventListener("click", function (event) {
        var holder = document.querySelector(".lang-picker");
        var list = document.querySelector(".lang-picker-menu");
        if (!holder || !list || holder.contains(event.target)) return;
        list.hidden = true;
        var trigger = holder.querySelector(".lang-picker-btn");
        if (trigger) trigger.setAttribute("aria-expanded", "false");
      });
    }
  }

  window.TalkServeI18n = {
    t: t,
    ready: function () { return ready; },
    current: function () { return active; },
    label: function (lang) { return R.meta(lang || active).label; },
    setLang: setLang,
    onChange: function (fn) { listeners.push(fn); }
  };

  function start() {
    loadJson("/assets/i18n/en.json").then(function (catalog) {
      en = catalog;
      buildReverse();
      return decide();
    }).then(function (decision) {
      return applyLanguage(decision.lang, decision.source);
    }).catch(function () {
      reveal();
      mountPicker();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
