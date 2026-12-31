/* Launch day: put the store address between the quotes and every "coming soon" plate on all pages becomes a button.
   https://play.google.com/store/apps/details?id=com.durusoft.brassloop.rotate.rings.puzzle */
var PLAY_URL = "";
(function () {
  "use strict";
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
    var lang = ev.target.closest("[data-lang]"), menu = d.querySelector("details.lang[open]");
    if (lang) try { localStorage.setItem("brassloop-lang", lang.getAttribute("data-lang")); } catch (e) {}
    if (menu && !menu.contains(ev.target)) menu.open = false;
  });
  d.addEventListener("focusin", function (ev) { var menu = d.querySelector("details.lang[open]"); if (menu && !menu.contains(ev.target)) menu.open = false; });
  d.addEventListener("keydown", function (ev) {
    var menu = d.querySelector("details.lang[open]");
    if (ev.key === "Escape" && menu) { menu.open = false; menu.querySelector("summary").focus(); }
  });

  /* The small puzzle. Rules, first levels and the way the rings lie over each other are those of the game (Board.kt, Game.kt, BoardPainter.kt):
     a ring turns in 12 clicks of 30 degrees, click 0 points right, numbers grow counter-clockwise; its opening is three clicks wide. */
  var box = d.getElementById("play");
  if (!box) return;
  var LEVELS = [[[0, 0, 8], [1, 0, 2]], [[0, 0, 8], [1, 0, 8], [2, -1, 7]], [[0, 0, 7], [1, 0, 2], [0, 1, 5]]];
  var DQ = [1, 0, -1, -1, 0, 1], DR = [0, 1, 1, 0, -1, -1], ROOT3 = Math.sqrt(3), END = 52, RAD = Math.PI / 180;
  var assets = box.getAttribute("data-assets"), text = JSON.parse(box.getAttribute("data-text"));
  var still = matchMedia("(prefers-reduced-motion: reduce)");
  var rings = new Image(), balls = new Image();
  function mod(x) { return (x % 12 + 12) % 12; }

  function Board(level) {
    var n = level.length, b = {
      n: n,
      gap: level.map(function (r) { return r[2]; }), turn: level.map(function () { return 0; }), here: level.map(function () { return true; }),
      x: level.map(function (r) { return ROOT3 * (r[0] + r[1] / 2); }), y: level.map(function (r) { return -1.5 * r[1]; }),
      near: level.map(function (r) { return DQ.map(function (q, k) { return level.findIndex(function (o) { return o[0] === r[0] + q && o[1] === r[1] + DR[k]; }); }); })
    };
    b.open = function (i, p) { var o = mod(p - b.gap[i] - b.turn[i]); return o < 2 || o === 11; };
    b.linked = function (i, k) { var j = b.near[i][k]; return j >= 0 && b.here[j] && [1, -1].some(function (c) { return !b.open(i, 2 * k + c) && !b.open(j, 2 * k + 6 - c); }); };
    /* Rings that come free, in order; a ring that leaves can free the next one. */
    b.freed = function () {
      var out = [], before;
      do { before = out.length; for (var i = 0; i < n; i++) if (b.here[i] && !DQ.some(function (_, k) { return b.linked(i, k); })) { b.here[i] = false; out.push(i); } } while (out.length !== before);
      return out;
    };
    /* The middle of every triangle that points down: there the rings lie the other way round. */
    b.turned = [];
    for (var i = 0; i < n; i++) [90, 210, 330].forEach(function (a) {
      var cx = b.x[i] + Math.cos(a * RAD), cy = b.y[i] - Math.sin(a * RAD);
      var t = b.turned.find(function (t) { return Math.hypot(t.x - cx, t.y - cy) < .1; });
      if (t) t.rings.unshift(i); else b.turned.push({ x: cx, y: cy, rings: [i] });
    });
    b.turned = b.turned.filter(function (t) { return t.rings.length > 1; });
    return b;
  }

  /* Paints a board in ring radii. pose[i] = {turn (degrees), lift 0..1, gone 0..1} */
  function paint(c, b, pose) {
    function wedge(i) {
      var from = -(b.gap[i] * 30 + pose[i].turn + END) * RAD, to = from - (360 - 2 * END) * RAD;
      c.moveTo(b.x[i] + 1.2 * Math.cos(from), b.y[i] + 1.2 * Math.sin(from)); c.arc(b.x[i], b.y[i], 1.2, from, to, true); c.arc(b.x[i], b.y[i], .8, to, from, false); c.closePath();
    }
    function shade(i, paint) {
      var from = -(b.gap[i] * 30 + pose[i].turn + END) * RAD, up = 1 + pose[i].lift * .6;
      c.lineCap = "round"; c.strokeStyle = paint || "rgba(0,8,12,.075)";
      for (var s = 0; s < 8; s++) { c.lineWidth = .26 + s * .033; c.beginPath(); c.arc(b.x[i] + .085 * up, b.y[i] + .1 * up, 1, from, from - (360 - 2 * END) * RAD, true); c.stroke(); }
    }
    function band(i, below) {
      var g = pose[i].gone, k = i % 4, open = b.gap[i] * 30 + pose[i].turn;
      if (g >= 1) return;
      /* Its shadow on the rings below, only around the two places where they cross. */
      if (!g) below.forEach(function (j) {
        var dx = b.x[j] - b.x[i], dy = b.y[j] - b.y[i];
        if (Math.hypot(dx, dy) > 1.8) return;
        c.save(); c.beginPath(); wedge(j); c.clip();
        [-1, 1].forEach(function (s) { var x = b.x[i] + dx / 2 - s * dy / ROOT3 / 2, y = b.y[i] + dy / 2 + s * dx / ROOT3 / 2, l = c.createRadialGradient(x, y, .2, x, y, .48); l.addColorStop(0, "rgba(0,8,12,.085)"); l.addColorStop(1, "rgba(0,8,12,0)"); shade(i, l); });
        c.restore();
      });
      c.save(); c.globalAlpha = 1 - g;
      if (g) { c.translate(b.x[i], b.y[i] - g * .7); c.scale(1 + g * .25, 1 + g * .25); c.translate(-b.x[i], -b.y[i]); }
      c.save(); c.beginPath(); wedge(i); c.clip(); c.drawImage(rings, k * rings.height, 0, rings.height, rings.height, b.x[i] - 1.25, b.y[i] - 1.25, 2.5, 2.5);
      if (k) { c.translate(b.x[i], b.y[i]); c.strokeStyle = ["", "rgba(140,98,10,.85)", "rgba(92,70,160,.8)", "rgba(40,104,160,.8)"][k]; c.lineCap = "round"; c.lineWidth = k === 1 ? .075 : .042;
        for (var a = open + 62, step = [0, 15, 10, 12][k]; a <= open + 298; a += step) { var p = a * RAD, w = k === 3 ? 3 * RAD : 0, h = k === 1 ? .001 : .058; c.beginPath(); c.moveTo((1 - h) * Math.cos(p - w), -(1 - h) * Math.sin(p - w)); c.lineTo((1 + h) * Math.cos(p + w), -(1 + h) * Math.sin(p + w)); c.stroke(); } }
      c.restore();
      [-END, END].forEach(function (s) { var p = (open + s) * RAD; c.drawImage(balls, b.x[i] + Math.cos(p) - .5, b.y[i] - Math.sin(p) - .5, 1, 1); });
      c.restore();
    }
    var on = pose.map(function (_, i) { return i; }).filter(function (i) { return pose[i].gone < 1; }), solid = on.filter(function (i) { return !pose[i].gone; });
    solid.forEach(shade);
    solid.forEach(function (i, at) { band(i, solid.slice(0, at)); });
    b.turned.forEach(function (t) {
      var up = t.rings.filter(function (i) { return solid.indexOf(i) >= 0; });
      if (up.length < 2) return;
      c.save(); c.beginPath(); c.moveTo(t.x, t.y + 1); c.lineTo(t.x - ROOT3 / 2, t.y - .5); c.lineTo(t.x + ROOT3 / 2, t.y - .5); c.closePath(); c.clip();
      up.slice(1).forEach(function (i, at) { band(i, up.slice(0, at + 1)); }); c.restore();
    });
    on.forEach(function (i) { if (pose[i].gone) band(i, []); });
  }

  /* A canvas as large as it is shown, with the board in its middle. Gives back how to get from a pointer to ring radii. */
  function stage(canvas, b, most) {
    var w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var x0 = Math.min.apply(0, b.x) - 1.3, x1 = Math.max.apply(0, b.x) + 1.3, y0 = Math.min.apply(0, b.y) - 1.3, y1 = Math.max.apply(0, b.y) + 1.3;
    var s = Math.min(w / (x1 - x0), h / (y1 - y0), most || 1e9), ox = w / 2 - s * (x0 + x1) / 2, oy = h / 2 - s * (y0 + y1) / 2;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) { canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); }
    var c = canvas.getContext("2d");
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); c.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    return { c: c, at: function (px, py) { return [(px - ox) / s, (py - oy) / s]; } };
  }
  function rest(b) { return b.gap.map(function (_, i) { return { turn: b.turn[i] * 30, lift: 0, gone: 0 }; }); }

  /* The pictures of the three steps are painted by the same hand. */
  function pictures() {
    d.querySelectorAll("canvas[data-pic]").forEach(function (canvas) {
      var n = +canvas.getAttribute("data-pic"), b = Board(n === 1 ? [[0, 0, 8]] : [[0, 0, 0], [1, 0, 2]]), pose = rest(b);
      if (n === 3) { b.x[0] -= .55; b.y[0] -= .3; pose[0].lift = 1.6; b.turned = []; }
      var c = stage(canvas, b, 74).c;
      paint(c, b, pose);
      if (n === 1) { c.strokeStyle = c.fillStyle = "#fff6e6"; c.lineCap = "round"; c.lineWidth = .09; c.beginPath(); c.arc(0, 0, .5, 2.6, 5.6); c.stroke(); c.translate(.5 * Math.cos(5.75), .5 * Math.sin(5.75)); c.rotate(5.75 + Math.PI / 2); c.beginPath(); c.moveTo(.2, 0); c.lineTo(-.1, -.17); c.lineTo(-.1, .17); c.fill(); }
    });
  }

  var canvas = box.querySelector("canvas"), say = box.querySelector("[role=status]"), chip = box.querySelector(".chip"), again = box.querySelector(".again"), bird = box.querySelectorAll(".bird img");
  var level = 0, b, pose, view, held = -1, who, last = 0, moved = 0, chosen = 0, busy = false, nudge = false, frame = 0;
  function draw() {
    frame = 0; view = stage(canvas, b, 130); paint(view.c, b, pose);
    /* The keyboard moves from ring to ring: a circle shows which one it holds. */
    if (held < 0 && b.here[chosen] && canvas.matches(":focus-visible")) { var c = view.c; c.strokeStyle = "#fff"; c.lineWidth = .05; c.beginPath(); c.arc(b.x[chosen], b.y[chosen], .6, 0, 7); c.stroke(); }
  }
  function calm() { if (nudge) { nudge = false; pose[0].turn = 0; } }
  function ask() { if (!frame) frame = requestAnimationFrame(draw); }
  function fill(t, v) { return t.replace(/\{(\w+)\}/g, function (_, k) { return v[k]; }); }
  function joy(on) { bird[0].hidden = on; bird[1].hidden = !on; box.classList.toggle("won", on); }
  function begin(n) { level = n; b = Board(LEVELS[n]); pose = rest(b); chosen = 0; held = -1; busy = false; joy(false); again.hidden = true; if (n) chip.hidden = true; ask(); }
  /* From 0 to 1 in ms; at once for people who asked for less motion. */
  function run(ms, step, done) {
    if (still.matches) ms = 0;
    var t0 = performance.now();
    (function tick(now) { var t = ms ? Math.min(1, Math.max(0, (now - t0) / ms)) : 1; step(t); draw(); if (t < 1) requestAnimationFrame(tick); else if (done) done(); })(t0);
  }
  function settle(i) {
    var from = pose[i].turn, clicks = Math.round(from / 30), lift = pose[i].lift; busy = true;
    run(110, function (t) { pose[i].turn = from + (clicks * 30 - from) * t; pose[i].lift = lift * (1 - t); }, function () {
      b.turn[i] = clicks; var out = b.freed(); chip.hidden = chip.hidden || clicks !== 0;
      if (!out.length) { busy = false; say.textContent = tell(i); return; }
      say.textContent = out.map(function (o) { return fill(text.free, { n: o + 1 }); }).join(". ");
      (function next() {
        var o = out.shift();
        if (o === undefined) return b.here.some(Boolean) ? (busy = false, chosen = b.here.indexOf(true)) : finish();
        run(430, function (t) { pose[o].gone = t * t; }, next);
      })();
    });
  }
  function finish() {
    joy(true); var more = level + 1 < LEVELS.length;
    say.textContent = chip.textContent = more ? fill(text.won, { n: level + 2 }) : text.end; chip.hidden = false;
    if (more) setTimeout(function () { begin(level + 1); }, 1700); else again.hidden = false;
  }
  function tell(i) { return fill(text.ring, { n: i + 1, h: (14 - mod(b.gap[i] + b.turn[i])) % 12 + 1 }); }
  /* The ring under a finger: the painted band, and next to it the closest one. */
  function pick(p) {
    var best = -1, near = .5;
    b.here.forEach(function (here, i) { var r = Math.abs(Math.hypot(p[0] - b.x[i], p[1] - b.y[i]) - 1), o = b.open(i, Math.round(angle(p, i) / 30)) ? .14 : 0; if (here && r + o < near) { near = r + o; best = i; } });
    return best;
  }
  function angle(p, i) { return Math.atan2(b.y[i] - p[1], p[0] - b.x[i]) / RAD; }
  function spot(ev) { var r = canvas.getBoundingClientRect(); return view.at(ev.clientX - r.left, ev.clientY - r.top); }

  function start() {
    begin(0); pictures(); chip.hidden = false; box.classList.add("ready");
    var wide = innerWidth;
    addEventListener("resize", function () { ask(); if (innerWidth !== wide) { wide = innerWidth; pictures(); } });
    /* A finger on a ring turns it; beside the rings the page scrolls as always. */
    canvas.addEventListener("touchstart", function (ev) { if (view && !busy && pick(spot(ev.changedTouches[0])) >= 0) ev.preventDefault(); }, { passive: false });
    canvas.addEventListener("pointerdown", function (ev) {
      if (busy || held >= 0 || ev.button) return;
      var p = spot(ev), i = pick(p);
      if (i < 0) return;
      calm();
      who = ev.pointerId; held = chosen = i; last = angle(p, i); moved = 0; pose[i].lift = 1; canvas.setPointerCapture(ev.pointerId); ask();
    });
    canvas.addEventListener("pointermove", function (ev) {
      if (held < 0) { canvas.style.cursor = !busy && view && pick(spot(ev)) >= 0 ? "grab" : ""; return; }
      if (ev.pointerId !== who) return;
      var a = angle(spot(ev), held), by = a - last; by -= 360 * Math.round(by / 360);
      last = a; moved += Math.abs(by); pose[held].turn += by; canvas.style.cursor = "grabbing"; ask();
    });
    ["pointerup", "pointercancel"].forEach(function (e) {
      canvas.addEventListener(e, function (ev) { if (held < 0 || ev.pointerId !== who) return; var i = held; held = -1; canvas.style.cursor = ""; if (moved < 3 && e === "pointerup") pose[i].turn += 30; settle(i); });
    });
    canvas.addEventListener("keydown", function (ev) {
      var turn = { ArrowLeft: 30, ArrowRight: -30 }[ev.key], go = { ArrowUp: -1, ArrowDown: 1 }[ev.key];
      if (!turn && !go || ev.altKey || ev.ctrlKey || ev.metaKey) return;
      ev.preventDefault();
      if (busy || held >= 0 || !b.here.some(Boolean)) return;
      calm();
      if (go) { do chosen = (chosen + go + b.n) % b.n; while (!b.here[chosen]); say.textContent = tell(chosen); pose.forEach(function (p, i) { p.lift = i === chosen ? 1 : 0; }); ask(); return; }
      pose[chosen].turn += turn; settle(chosen);
    });
    canvas.addEventListener("focus", ask);
    canvas.addEventListener("blur", function () { pose.forEach(function (p) { p.lift = 0; }); ask(); });
    again.addEventListener("click", function () { chip.textContent = text.drag; chip.hidden = false; begin(0); canvas.focus({ preventScroll: true }); });
    /* A small nudge shows what can be turned. */
    setTimeout(function () { if (still.matches || busy || held >= 0 || b.turn[0]) return; nudge = true; run(900, function (t) { if (nudge) pose[0].turn = 14 * Math.sin(t * Math.PI * 3) * (1 - t); }, function () { calm(); ask(); }); }, 900);
  }
  var wait = 2;
  rings.onload = balls.onload = function () { if (!--wait) start(); };
  rings.src = assets + "rings.webp"; balls.src = assets + "ball.webp";
})();
