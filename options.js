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

function speedLabel(v) {
  if (v <= 0.3) return "very slow (" + v + "×)";
  if (v < 0.45) return "slow (" + v + "×)";
  if (v <= 0.55) return "half speed";
  if (v < 0.9) return "faster (" + v + "×)";
  return "full speed";
}


// Explain-it-like-I'm-5 text under every setting. Tooltips say the same
// thing a second way, starting with what turning it on will do.
var EXPLAIN = {
  enabled: "The big switch. On means you get the big easy-to-grab bars. Off means the browser's own thin bars come back.",
  vertical: "The bar on the side that moves the page up and down. Turn it off if you only want the bottom bar.",
  horizontal: "The bar at the bottom that moves the page left and right. It only shows up when the page is too wide to fit.",
  arrows: "The big triangle buttons at the ends of each bar. Tap one and the page jumps a little. Turn them off for just the thumb.",
  tooltips: "The little pop-up notes that explain each setting when you hover or tab to it. Turn this off if the pop-ups bug you — the written explanations stay.",
  width: "How fat the bar is. Bigger is easier to grab with a finger. Smaller takes up less of the page.",
  speed: "How fast the page moves when you drag the thumb. Half speed means the page moves slower than your finger, so reading is easier.",
  palette: "The color family for the bars. There are special sets for every kind of color blindness, plus grayscale, plus your own color.",
  customColor: "Pick any color you like, or type its hex code — the secret name every color has, like #FF1E89 for hot pink.",
  autoHide: "The bars fade away after 3 quiet seconds so nothing distracts you while you read. Scroll or touch the edge and they come right back.",
  position: "Which side the up-and-down bar lives on. Right is normal. Left is nice for left hands, or when a page parks its buttons on the right.",
  hPosition: "Where the left-and-right bar lives. Bottom is normal. Top keeps it away from chat boxes and video controls at the bottom.",
  scrollDirection: "Auto means the bar follows the page: Arabic, Hebrew and Urdu pages read right-to-left, so the bar mirrors itself. Opposite flips dragging, like pushing the page itself.",
  arrowStep: "How far one tap on an arrow button jumps the page. Small jump, medium jump, or big jump.",
  minThumb: "On a super long page the thumb shrinks. This is the smallest it is allowed to get, so it always stays grabbable.",
  pausedSites: "Sites where you want the pink bars to leave you alone, one per line. On those sites the browser's own bars come back. Subdomains count too."
};
function addExplanations() {
  Object.keys(EXPLAIN).forEach(function (id) {
    var el = $(id);
    if (!el) return;
    var row = el.closest(".row");
    if (!row || row.querySelector(".explain")) return;
    var p = document.createElement("p");
    p.className = "explain";
    p.textContent = EXPLAIN[id];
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
  var track = $("preview-track"), thumbEl = $("preview-thumb");
  track.style.height = settings.width + "px";
  thumbEl.style.height = (settings.width - 8) + "px";
  thumbEl.style.background = settings.palette === "custom"
    ? settings.customColor
    : (PALETTES[settings.palette] || PALETTES.pink);
  $("customColor").value = settings.customColor;
  if (document.activeElement !== $("customColorHex")) {
    $("customColorHex").value = settings.customColor.toUpperCase();
  }
  $("custom-color-row").style.opacity = settings.palette === "custom" ? "1" : "0.45";
  track.style.opacity = settings.enabled ? "1" : "0.35";
}

function save() {
  chrome.storage.sync.set(settings, function () {
    var err = chrome.runtime && chrome.runtime.lastError;
    $("saved").textContent = err
      ? "Could not save: " + err.message
      : "Saved — open pages update right away.";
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
      $("saved").textContent = "Hex needs 6 digits, like #FF1E89.";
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
      $("saved").textContent = "Import failed — that file is not valid settings JSON.";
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
    count.textContent = "No errors recorded.";
    list.textContent = "";
    return;
  }
  count.textContent = log.length + (log.length === 1 ? " error" : " errors") +
    " recorded on this device.";
  list.textContent = log.map(function (e) {
    return e.t + "  " + e.msg +
      (e.src ? "\n  at " + e.src + (e.line ? ":" + e.line : "") : "") +
      (e.page ? "\n  page: " + e.page : "") +
      (e.count > 1 ? "\n  (seen " + e.count + " times)" : "");
  }).join("\n\n");
}

function loadErrors() {
  chrome.storage.local.get({ errorLog: [] }, function (data) {
    renderErrors(data.errorLog);
  });
}

function bindErrors() {
  $("copy-errors").addEventListener("click", function () {
    var text = $("error-list").textContent || "No errors recorded.";
    navigator.clipboard.writeText(
      "Deviant Pink Scrollbars errors:\n" + text
    ).then(function () {
      $("error-count").textContent = "Copied — paste it into a bug report.";
    }, function () {
      $("error-count").textContent = "Copy failed — select the list and copy it manually.";
    });
  });
  $("clear-errors").addEventListener("click", function () {
    chrome.storage.local.set({ errorLog: [] }, loadErrors);
  });
  chrome.storage.onChanged.addListener(function (changes, area) {
    if (area === "local" && changes.errorLog) renderErrors(changes.errorLog.newValue);
  });
}

document.addEventListener("DOMContentLoaded", function () {
  try {
    $("version").textContent = chrome.runtime.getManifest().version;
  } catch (e) { /* version label is decorative */ }
  chrome.storage.sync.get(DEFAULTS, function (data) {
    settings = Object.assign({}, DEFAULTS, data);
    addExplanations(); render(); bind(); bindTooltips(); bindErrors(); loadErrors();
  });
});
