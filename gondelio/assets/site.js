/* Launch day: put the store address between the quotes and every "coming soon" plate becomes a button. */
var PLAY_URL = "";
(function () {
  var d = document;
  if (PLAY_URL) {
    d.querySelectorAll(".soon").forEach(function (p) {
      var a = d.createElement("a");
      a.className = "plate"; a.href = PLAY_URL; a.textContent = p.getAttribute("data-live");
      p.replaceWith(a);
    });
    d.querySelectorAll("[data-before-launch]").forEach(function (e) { e.remove(); });
  }

  /* The gift stripe: a color puts another cloth on the balloon. */
  var balloon = d.querySelector("[data-balloon]"), box = d.querySelector(".cloths");
  if (balloon && box) {
    var path = balloon.getAttribute("data-balloon"), said = d.querySelector(".given"), kept = [];
    var give = function (r) {
      var next = path + r.value + ".webp";
      if (balloon.getAttribute("src") !== next) balloon.src = next;
      if (said.textContent !== r.getAttribute("data-say")) said.textContent = r.getAttribute("data-say");
    };
    var load = function () { if (!kept.length) for (var n = 1; n < 9; n++) (kept[n] = new Image()).src = path + n + ".webp"; };
    box.addEventListener("change", function (ev) { give(ev.target); });
    box.addEventListener("pointerenter", load);
    box.addEventListener("focusin", load);
    addEventListener("pageshow", function () { give(box.querySelector(":checked")); }); /* browsers keep the choice on reload and on Back */
  }

  d.addEventListener("click", function (ev) {
    var lang = ev.target.closest("[data-lang]");
    if (lang) try { localStorage.setItem("gondelio-lang", lang.getAttribute("data-lang")); } catch (e) {}
    var menu = d.querySelector("details.lang[open]");
    if (menu && !menu.contains(ev.target)) menu.open = false;
  });
  d.addEventListener("keydown", function (ev) {
    var menu = d.querySelector("details.lang[open]");
    if (ev.key === "Escape" && menu) { menu.open = false; menu.querySelector("summary").focus(); }
  });
})();
