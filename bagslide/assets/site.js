(function () {
  var d = document;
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
