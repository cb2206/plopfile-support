/* Plopfile language selection (loaded in <head> of every page except 404).
 *
 * - Auto-select: when a visitor arrives from outside the site on one of the English pages (the default URLs /,
 *   /support/, /privacy/), they are sent to the same page in their saved language or, if none is saved, in the first
 *   of their browser languages that the site has (English counts, so an English-first browser stays English).
 *   Language URLs (/de/…) are never redirected, and links inside the site are followed as they are, so the
 *   authoritative English privacy policy and the footer's "English" stay reachable.
 * - Remembering: picking a language in the header picker, or clicking one in the footer language list, saves it in
 *   localStorage ("plopfile_lang"; the privacy policy mentions it). Nothing is sent anywhere.
 * - The picker is hidden until this script runs, so without JavaScript only the footer language list shows.
 */
(function () {
  "use strict";
  var LANGS = ["en", "de", "fr", "es", "it", "nl", "pt-br"];
  var KEY = "plopfile_lang";
  // Pages that exist in every language; anything else (a future English-only page) is never redirected.
  var SHARED = /^\/(support\/|privacy\/)?(index\.html)?$/;

  function parse(path) {
    path = (path || "/").replace(/^\/+/, "/");
    var m = path.match(/^\/(de|fr|es|it|nl|pt-br)(\/.*)?$/);
    var rest = m ? (m[2] || "/") : path;
    return { lang: m ? m[1] : "en", rest: rest.replace(/^\/+/, "/") };
  }
  function urlFor(lang, rest) { return lang === "en" ? rest : "/" + lang + rest; }
  function supported(code) {
    code = String(code || "").toLowerCase();
    if (code.indexOf("pt") === 0) return "pt-br";
    if (LANGS.indexOf(code) >= 0) return code;
    var base = code.split("-")[0];
    return LANGS.indexOf(base) >= 0 && base !== "pt" ? base : null;
  }
  function browserLang() {
    var list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "en"];
    for (var i = 0; i < list.length; i++) {
      var code = supported(list[i]);
      if (code) return code;
    }
    return "en";
  }
  function saved() { try { return supported(localStorage.getItem(KEY)); } catch (e) { return null; } }
  function save(code) { try { localStorage.setItem(KEY, code); } catch (e) { /* storage blocked: just navigate */ } }
  function fromThisSite() {
    try { return !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) { return false; }
  }

  var here = parse(location.pathname);

  function autoSelect() {
    if (here.lang !== "en" || !SHARED.test(here.rest) || fromThisSite()) return false;
    var want = saved() || browserLang();
    if (want === "en") return false;
    // Hide the English page for the moment the redirect takes (unhide if it doesn't happen).
    document.documentElement.style.visibility = "hidden";
    setTimeout(function () { document.documentElement.style.visibility = ""; }, 1500);
    location.replace(urlFor(want, here.rest) + location.search + location.hash);
    return true;
  }
  if (autoSelect()) return;

  document.addEventListener("click", function (e) {
    var a = e.target && e.target.closest ? e.target.closest(".langs a[hreflang]") : null;
    var code = a && supported(a.getAttribute("hreflang"));
    if (code) save(code);
  });

  document.addEventListener("DOMContentLoaded", function () {
    var select = document.getElementById("lang-select");
    if (!select) return;
    var picker = select.closest(".picker");
    if (picker) picker.hidden = false;
    select.value = here.lang;
    select.addEventListener("change", function () {
      save(select.value);
      location.href = urlFor(select.value, here.rest) + location.search + location.hash;
    });
    // Back/forward cache and form restore can bring the page back showing the language picked before leaving.
    window.addEventListener("pageshow", function () { select.value = here.lang; });
  });
})();
