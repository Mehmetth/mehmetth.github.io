/* Lambalar ve dil secimi. Ag istegi yapmaz. */
(function () {
  var d = document, root = d.documentElement;
  d.addEventListener("click", function (ev) {
    var lamp = ev.target.closest(".cord,.pic");
    if (lamp) {
      var on = lamp.getAttribute("aria-pressed") !== "true";
      lamp.setAttribute("aria-pressed", on);
      if (lamp.classList.contains("cord")) root.classList.toggle("lit", on);
    }
    var lang = ev.target.closest("[data-lang]");
    if (lang) try { localStorage.setItem("lampabel-lang", lang.getAttribute("data-lang")); } catch (e) {}
    var menu = d.querySelector("details.lang[open]");
    if (menu && !menu.contains(ev.target)) menu.open = false;
  });
  d.addEventListener("keydown", function (ev) {
    var menu = d.querySelector("details.lang[open]");
    if (ev.key === "Escape" && menu) { menu.open = false; menu.querySelector("summary").focus(); }
  });
})();
