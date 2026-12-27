/* Launch day: put the store address between the quotes and every "coming soon" plate on all pages becomes a button. */
var PLAY_URL = "";
(function () {
  var d = document;
  if (PLAY_URL) {
    d.querySelectorAll(".soon").forEach(function (p) {
      var a = d.createElement("a");
      a.className = "btn"; a.href = PLAY_URL; a.textContent = p.getAttribute("data-live");
      p.replaceWith(a);
    });
    d.querySelectorAll("[data-before-launch]").forEach(function (e) { e.remove(); });
  }
  d.addEventListener("click", function (ev) {
    var lang = ev.target.closest("[data-lang]");
    if (lang) try { localStorage.setItem("bagslide-lang", lang.getAttribute("data-lang")); } catch (e) {}
    var menu = d.querySelector("details.lang[open]");
    if (menu && !menu.contains(ev.target)) menu.open = false;
  });
  d.addEventListener("keydown", function (ev) {
    var menu = d.querySelector("details.lang[open]");
    if (ev.key === "Escape" && menu) { menu.open = false; menu.querySelector("summary").focus(); }
  });
})();
