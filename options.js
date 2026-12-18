// Deviant Pink Scrollbars options — Sensory Suite controls + error log.
// Keep defaults + palettes in sync with scroll.js.
"use strict";

var DEFAULTS = {
  enabled: true, vertical: true, horizontal: true, arrows: true,
  width: 50, speed: 0.5, palette: "pink", customColor: "#d6336c", tooltips: true,
  position: "right", hPosition: "bottom", autoHide: false,
  arrowStep: 120, minThumb: 56, pausedSites: [], scrollDirection: "auto"
};
var PALETTES = {
  pink: "#d6336c", cyan: "#00c2dc", white: "#f8f8ff", grayscale: "#e8e8e8",
  deuteranomaly: "#0072b2", protanomaly: "#0072b2",
  deuteranopia: "#56b4e9", protanopia: "#56b4e9",
  tritanomaly: "#d55e00", tritanopia: "#e69f00", achromatopsia: "#ffffff"
};
var settings = Object.assign({}, DEFAULTS);

function $(id) { return document.getElementById(id); }

// i18n: language follows the browser UI language automatically.
// browser.i18n in Firefox, chrome.i18n in Chrome/Brave/Edge.
var i18n = (typeof browser !== "undefined" && browser.i18n) ? browser.i18n : chrome.i18n;
function msg(key, subs) {
  try {
    var m = subs ? i18n.getMessage(key, subs) : i18n.getMessage(key);
    return m || "";
  } catch (e) { return ""; }
}
var RTL_LANGS = ["ar", "he", "iw", "ur", "fa"];
function applyI18n() {
  var t = msg("pageTitle");
  if (t) document.title = t;
  try {
    var ui = i18n.getUILanguage() || "";
    if (ui) document.documentElement.lang = ui;
    // RTL UI languages flip the whole settings layout, same as the
    // extension's RTL-aware scroll direction does on pages.
    var base = ui.toLowerCase().split("-")[0];
    document.documentElement.dir = RTL_LANGS.indexOf(base) !== -1 ? "rtl" : "ltr";
  } catch (e) { /* lang/dir are decorative */ }
  document.querySelectorAll("[data-i18n]").forEach(function (el) {
    var m = msg(el.getAttribute("data-i18n"));
    if (m) el.textContent = m;
  });
  document.querySelectorAll("[data-i18n-html]").forEach(function (el) {
    var m = msg(el.getAttribute("data-i18n-html"));
    if (m) el.innerHTML = m;
  });
  document.querySelectorAll("[data-i18n-tip]").forEach(function (el) {
    var m = msg(el.getAttribute("data-i18n-tip"));
    if (m) el.setAttribute("data-tip", m);
  });
  document.querySelectorAll("[data-i18n-aria-label]").forEach(function (el) {
    var m = msg(el.getAttribute("data-i18n-aria-label"));
    if (m) el.setAttribute("aria-label", m);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach(function (el) {
    var m = msg(el.getAttribute("data-i18n-placeholder"));
    if (m) el.setAttribute("placeholder", m);
  });
  document.querySelectorAll("[data-i18n-label]").forEach(function (el) {
    var m = msg(el.getAttribute("data-i18n-label"));
    if (m) el.label = m;
  });
}

function speedLabel(v) {
  if (v <= 0.3) return msg("speedVerySlow", [String(v)]);
  if (v < 0.45) return msg("speedSlow", [String(v)]);
  if (v <= 0.55) return msg("speedHalf");
  if (v < 0.9) return msg("speedFaster", [String(v)]);
  return msg("speedFull");
}


// Explain-it-like-I'm-5 text under every setting. Tooltips say the same
// thing a second way, starting with what turning it on will do.
var EXPLAIN = {
  enabled: "explainEnabled",
  vertical: "explainVertical",
  horizontal: "explainHorizontal",
  arrows: "explainArrows",
  tooltips: "explainTooltips",
  width: "explainWidth",
  speed: "explainSpeed",
  palette: "explainPalette",
  customColor: "explainCustomColor",
  autoHide: "explainAutoHide",
  position: "explainPosition",
  hPosition: "explainHPosition",
  scrollDirection: "explainScrollDirection",
  arrowStep: "explainArrowStep",
  minThumb: "explainMinThumb",
  pausedSites: "explainPausedSites"
};
function addExplanations() {
  Object.keys(EXPLAIN).forEach(function (id) {
    var el = $(id);
    if (!el) return;
    var row = el.closest(".row");
    if (!row || row.querySelector(".explain")) return;
    var p = document.createElement("p");
    p.className = "explain";
    p.textContent = msg(EXPLAIN[id]);
    row.appendChild(p);
  });
}

function render() {
  ["enabled", "vertical", "horizontal", "arrows", "tooltips", "autoHide"].forEach(function (key) {
    $(key).checked = !!settings[key];
  });
  $("width").value = settings.width;
  $("width-out").textContent = settings.width + "px";
  $("speed").value = settings.speed;
  $("speed-out").textContent = speedLabel(Number(settings.speed));
  $("palette").value = settings.palette;
  $("position").value = settings.position;
  $("hPosition").value = settings.hPosition;
  $("scrollDirection").value = settings.scrollDirection;
  $("arrowStep").value = String(settings.arrowStep);
  $("minThumb").value = settings.minThumb;
  $("minThumb-out").textContent = settings.minThumb + "px";
  if (document.activeElement !== $("pausedSites")) {
    $("pausedSites").value = (settings.pausedSites || []).join("\n");
  }
  $("customColor").value = settings.customColor;
  if (document.activeElement !== $("customColorHex")) {
    $("customColorHex").value = settings.customColor.toUpperCase();
  }
  $("custom-color-row").style.opacity = settings.palette === "custom" ? "1" : "0.45";
  renderTest();
}

// ---- Usable test area (minimal menu re-entries SOP) ----
// Actual-size vertical + horizontal bars at the chosen edges, draggable
// thumbs at the chosen drag speed, arrows at the chosen step. Every
// setting change re-renders it in place — try, tweak, try again, no
// leaving settings and coming back.
var testPos = { v: 0, h: 0 }; // 0..1 fraction scrolled
function thumbColor() {
  return settings.palette === "custom"
    ? settings.customColor
    : (PALETTES[settings.palette] || PALETTES.pink);
}
function renderTest() {
  var box = $("test-box"), content = $("test-content");
  if (!box) return;
  var W = Number(settings.width);
  var showV = settings.enabled && settings.vertical;
  var showH = settings.enabled && settings.horizontal;
  var vbar = $("test-vbar"), hbar = $("test-hbar");
  vbar.hidden = !showV; hbar.hidden = !showH;
  // Reserve gutters so bars never cover the test text (no-cover).
  content.style.paddingRight = (showV && settings.position === "right" ? W + 18 : 18) + "px";
  content.style.paddingLeft = (showV && settings.position === "left" ? W + 18 : 18) + "px";
  content.style.paddingBottom = (showH && settings.hPosition === "bottom" ? W + 14 : 14) + "px";
  content.style.paddingTop = (showH && settings.hPosition === "top" ? W + 14 : 14) + "px";
  if (showV) {
    vbar.style.width = W + "px";
    vbar.style.left = settings.position === "left" ? "0" : "auto";
    vbar.style.right = settings.position === "right" ? "0" : "auto";
    vbar.style.bottom = showH && settings.hPosition === "bottom" ? W + "px" : "0";
    vbar.style.top = showH && settings.hPosition === "top" ? W + "px" : "0";
  }
  if (showH) {
    hbar.style.height = W + "px";
    hbar.style.bottom = settings.hPosition === "bottom" ? "0" : "auto";
    hbar.style.top = settings.hPosition === "top" ? "0" : "auto";
    hbar.style.right = showV && settings.position === "right" ? W + "px" : "0";
    hbar.style.left = showV && settings.position === "left" ? W + "px" : "0";
  }
  ["test-v-up", "test-v-down", "test-h-left", "test-h-right"].forEach(function (id) {
    var a = $(id);
    a.style.display = settings.arrows ? "" : "none";
    a.style.width = W + "px"; a.style.height = W + "px";
  });
  layoutTestThumbs();
  // Scroll the fake page to match.
  var maxV = Math.max(0, content.scrollHeight - content.clientHeight);
  var maxH = Math.max(0, content.scrollWidth - content.clientWidth);
  content.scrollTop = testPos.v * maxV;
  content.scrollLeft = testPos.h * maxH;
  $("test-readout").textContent = msg("testReadout", [
    String(Math.round(testPos.v * 100)), String(Math.round(testPos.h * 100)),
    String(W), speedLabel(Number(settings.speed)).toLowerCase()
  ]);
}
function layoutTestThumbs() {
  var content = $("test-content");
  var vTrack = $("test-v-track"), hTrack = $("test-h-track");
  var vThumb = $("test-v-thumb"), hThumb = $("test-h-thumb");
  var W = Number(settings.width), minT = Number(settings.minThumb);
  if (!$("test-vbar").hidden && vTrack.clientHeight) {
    var vLen = Math.max(minT, vTrack.clientHeight *
      Math.min(1, content.clientHeight / Math.max(1, content.scrollHeight)));
    vThumb.style.width = (W - 8) + "px"; vThumb.style.left = "4px";
    vThumb.style.height = vLen + "px";
    vThumb.style.top = (testPos.v * (vTrack.clientHeight - vLen)) + "px";
    vThumb.style.background = thumbColor();
  }
  if (!$("test-hbar").hidden && hTrack.clientWidth) {
    var hLen = Math.max(minT, hTrack.clientWidth *
      Math.min(1, content.clientWidth / Math.max(1, content.scrollWidth)));
    hThumb.style.height = (W - 8) + "px"; hThumb.style.top = "4px";
    hThumb.style.width = hLen + "px";
    hThumb.style.left = (testPos.h * (hTrack.clientWidth - hLen)) + "px";
    hThumb.style.background = thumbColor();
  }
}
function bindTest() {
  var content = $("test-content");
  var lines = [];
  for (var i = 1; i <= 40; i++) {
    lines.push(msg("testLine", [String(i)]));
  }
  content.textContent = "";
  lines.forEach(function (t) {
    var d = document.createElement("div"); d.textContent = t; content.appendChild(d);
  });
  function drag(thumbId, trackId, axis) {
    var thumb = $(thumbId), track = $(trackId), start = null;
    thumb.addEventListener("pointerdown", function (e) {
      start = { x: e.clientX, y: e.clientY, v: testPos.v, h: testPos.h };
      thumb.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    thumb.addEventListener("pointermove", function (e) {
      if (!start) return;
      var range = axis === "v"
        ? track.clientHeight - thumb.offsetHeight
        : track.clientWidth - thumb.offsetWidth;
      if (range <= 0) return;
      var delta = (axis === "v" ? e.clientY - start.y : e.clientX - start.x);
      var frac = (axis === "v" ? start.v : start.h) +
        (delta * Number(settings.speed) * 2) / range;
      testPos[axis] = Math.max(0, Math.min(1, frac));
      renderTest();
    });
    ["pointerup", "pointercancel"].forEach(function (ev) {
      thumb.addEventListener(ev, function () { start = null; });
    });
  }
  drag("test-v-thumb", "test-v-track", "v");
  drag("test-h-thumb", "test-h-track", "h");
  function step(axis, dir) {
    var content2 = $("test-content");
    var max = axis === "v"
      ? content2.scrollHeight - content2.clientHeight
      : content2.scrollWidth - content2.clientWidth;
    if (max <= 0) return;
    testPos[axis] = Math.max(0, Math.min(1,
      testPos[axis] + dir * Number(settings.arrowStep) / max));
    renderTest();
  }
  $("test-v-up").addEventListener("click", function () { step("v", -1); });
  $("test-v-down").addEventListener("click", function () { step("v", 1); });
  $("test-h-left").addEventListener("click", function () { step("h", -1); });
  $("test-h-right").addEventListener("click", function () { step("h", 1); });
  content.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { step("v", 1); e.preventDefault(); }
    if (e.key === "ArrowUp") { step("v", -1); e.preventDefault(); }
    if (e.key === "ArrowRight") { step("h", 1); e.preventDefault(); }
    if (e.key === "ArrowLeft") { step("h", -1); e.preventDefault(); }
  });
  window.addEventListener("resize", renderTest);
}

function save() {
  chrome.storage.sync.set(settings, function () {
    var err = chrome.runtime && chrome.runtime.lastError;
    $("saved").textContent = err
      ? msg("saveFailed", [String(err.message)])
      : msg("savedOk");
  });
}

function bind() {
  ["enabled", "vertical", "horizontal", "arrows", "tooltips", "autoHide"].forEach(function (key) {
    $(key).addEventListener("change", function () {
      settings[key] = $(key).checked; render(); save();
    });
  });
  $("width").addEventListener("input", function () {
    settings.width = Number($("width").value); render();
  });
  $("width").addEventListener("change", save);
  $("speed").addEventListener("input", function () {
    settings.speed = Number($("speed").value); render();
  });
  $("speed").addEventListener("change", save);
  $("palette").addEventListener("change", function () {
    settings.palette = $("palette").value; render(); save();
  });
  $("customColor").addEventListener("input", function () {
    settings.customColor = $("customColor").value;
    settings.palette = "custom";
    render();
  });
  $("customColor").addEventListener("change", save);
  $("customColorHex").addEventListener("change", function () {
    var v = $("customColorHex").value.trim();
    if (v[0] !== "#") v = "#" + v;
    if (/^#[0-9a-fA-F]{6}$/.test(v)) {
      settings.customColor = v.toLowerCase();
      settings.palette = "custom";
      render(); save();
    } else {
      $("saved").textContent = msg("hexError");
      render();
    }
  });
  ["position", "hPosition", "scrollDirection"].forEach(function (key) {
    $(key).addEventListener("change", function () {
      settings[key] = $(key).value; render(); save();
    });
  });
  $("arrowStep").addEventListener("change", function () {
    settings.arrowStep = Number($("arrowStep").value); save();
  });
  $("minThumb").addEventListener("input", function () {
    settings.minThumb = Number($("minThumb").value); render();
  });
  $("minThumb").addEventListener("change", save);
  $("pausedSites").addEventListener("change", function () {
    settings.pausedSites = $("pausedSites").value.split("\n")
      .map(function (x) { return x.trim(); }).filter(Boolean);
    save();
  });
  $("reset").addEventListener("click", function () {
    settings = Object.assign({}, DEFAULTS); render(); save();
  });
  $("export").addEventListener("click", function () {
    var blob = new Blob([JSON.stringify(settings, null, 2)],
      { type: "application/json" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "deviant-pink-scrollbars-settings.json";
    a.click();
    URL.revokeObjectURL(a.href);
  });
  $("import").addEventListener("click", function () { $("import-file").click(); });
  $("import-file").addEventListener("change", function () {
    var file = $("import-file").files[0];
    if (!file) return;
    file.text().then(function (text) {
      var data = JSON.parse(text);
      var clean = {};
      Object.keys(DEFAULTS).forEach(function (key) {
        if (key in data) clean[key] = data[key];
      });
      settings = Object.assign({}, DEFAULTS, clean);
      render(); save();
    }).catch(function () {
      $("saved").textContent = msg("importFailed");
    });
  });
}

// Fast custom tooltips (~500ms), plain language, hover + keyboard focus,
// hidden on leave/blur/Escape, global off switch above.
function bindTooltips() {
  var tip = $("tip"), timer = null;
  function hide() { clearTimeout(timer); tip.hidden = true; }
  function show(el) {
    if (!settings.tooltips) return;
    timer = setTimeout(function () {
      tip.textContent = el.getAttribute("data-tip");
      tip.hidden = false;
      var r = el.getBoundingClientRect();
      // No-cover: park the tip beside the control when there is room, so it
      // never sits on the text or the next control below. Narrow windows
      // fall back to below, flipped above if it would leave the viewport.
      if (window.innerWidth - r.right >= 372) {
        tip.style.left = (r.right + 12) + "px";
        tip.style.top = Math.max(8, Math.min(r.top, window.innerHeight - tip.offsetHeight - 8)) + "px";
      } else {
        tip.style.left = Math.max(8, Math.min(r.left, window.innerWidth - 356)) + "px";
        var below = r.bottom + 10;
        tip.style.top = (below + tip.offsetHeight > window.innerHeight - 8
          ? Math.max(8, r.top - tip.offsetHeight - 10)
          : below) + "px";
      }
    }, 350);
  }
  document.querySelectorAll("[data-tip]").forEach(function (el) {
    el.addEventListener("mouseenter", function () { show(el); });
    el.addEventListener("mouseleave", hide);
    el.addEventListener("focus", function () { show(el); });
    el.addEventListener("blur", hide);
    // No-cover: the moment a control is used (dropdown opens, slider drags),
    // the tip gets out of the way — it must never cover the open options.
    el.addEventListener("pointerdown", hide);
    el.addEventListener("change", hide);
    el.addEventListener("input", hide);
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") hide();
  });
}

function renderErrors(log) {
  var list = $("error-list"), count = $("error-count");
  if (!log || !log.length) {
    count.textContent = msg("errorsNone");
    list.textContent = "";
    return;
  }
  count.textContent = msg(log.length === 1 ? "errorsCountOne" : "errorsCountMany",
    [String(log.length)]);
  list.textContent = log.map(function (e) {
    return e.t + "  " + e.msg +
      (e.src ? "\n  " + msg("errorAt") + " " + e.src + (e.line ? ":" + e.line : "") : "") +
      (e.page ? "\n  " + msg("errorPage") + ": " + e.page : "") +
      (e.count > 1 ? "\n  " + msg("errorSeenTimes", [String(e.count)]) : "");
  }).join("\n\n");
}

function loadErrors() {
  chrome.storage.local.get({ errorLog: [] }, function (data) {
    renderErrors(data.errorLog);
  });
}

function bindErrors() {
  $("copy-errors").addEventListener("click", function () {
    var text = $("error-list").textContent || msg("errorsNone");
    navigator.clipboard.writeText(
      msg("errorsCopyHeader") + "\n" + text
    ).then(function () {
      $("error-count").textContent = msg("copiedOk");
    }, function () {
      $("error-count").textContent = msg("copyFailed");
    });
  });
  // Support-the-dev, by choice only: open a pre-filled GitHub issue form.
  // Nothing is transmitted by the extension; the user reviews and submits.
  $("report-error").addEventListener("click", function () {
    var body = msg("bugWhatHappened") + "\n\n\n" + msg("bugWhatExpected") + "\n\n\n" +
      msg("bugSettings", [String(settings.width), settings.palette,
        String(settings.speed)]) + "\n\n" +
      msg("bugRecordedErrors") + "\n";
    window.open("https://github.com/musclehed03/deviant-pink-scrollbars/issues/new" +
      "?title=" + encodeURIComponent(msg("bugTitle")) +
      "&body=" + encodeURIComponent(body), "_blank");
  });
  $("suggest").addEventListener("click", function () {
    var body = msg("suggestWhatHelps") + "\n\n\n" + msg("suggestWhoHelps") + "\n\n";
    window.open("https://github.com/musclehed03/deviant-pink-scrollbars/issues/new" +
      "?title=" + encodeURIComponent(msg("suggestTitle")) +
      "&body=" + encodeURIComponent(body), "_blank");
  });
  $("clear-errors").addEventListener("click", function () {
    chrome.storage.local.set({ errorLog: [] }, loadErrors);
  });
  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area === "local" && changes.errorLog) renderErrors(changes.errorLog.newValue);
  });
}

document.addEventListener("DOMContentLoaded", function () {
  applyI18n();
  try {
    $("version").textContent = chrome.runtime.getManifest().version;
  } catch (e) { /* version label is decorative */ }
  chrome.storage.sync.get(DEFAULTS, function (data) {
    settings = Object.assign({}, DEFAULTS, data);
    addExplanations(); bindTest(); render(); bind(); bindTooltips(); bindErrors(); loadErrors();
  });
});
