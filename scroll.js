// Deviant Pink Scrollbars v2.13 — custom overlay scrollbars.
// Native scrollbar touch-drag in Brave/Linux flickers and snaps back.
// We hide the native bars and draw our own finger-sized pink track/thumb/
// arrows, driven by pointer events at HALF native drag speed by default
// (Sonja: readable). Settings live in the extension options page
// (Deviant Accessibility Suite controls) and apply live.
// v2.6: reserve a gutter on the scroller so the strip never covers text
// (resized-window chat words were cut off under the overlay).
// v2.7: horizontal twin along the bottom, shown only when content actually
// overflows sideways; options page with accessibility controls; local-only
// error gathering (never sent anywhere, skipped in incognito).
// v2.12: the strip YIELDS. It is fixed at z-index max, so a site menu,
// popover or dialog that opens over the strip's edge was painted UNDER
// the thumb and could not be clicked (Sonja, 2026-12-18: AWS account
// menu, "Covered.. I literally can't hit shit with my mouse"). Now a
// popup-like element that appears over a strip hides that strip until
// it closes. Elements already there when the strip was built are the
// baseline and never trigger this.
// v2.13: MULTI-STRIP. v2.12 drew ONE strip for the widest/largest
// scroller and skipped everything <=40% of the viewport wide, so
// narrow nested scrollers — flyout panels (the muse.ai chat picker,
// Sonja, 2026-12-19), drawers, dropdown lists, modal bodies — got no
// strip at all. Now every qualifying nested scroller gets its OWN
// strip at its own edge, with its own reserved gutter (no-cover) and
// the same yield rule as the main strip.
(function () {
  "use strict";
  if (window.__deviantScrollbar) return;
  window.__deviantScrollbar = true;

  // Keep defaults + palettes in sync with options.js.
  var DEFAULTS = {
    enabled: true, vertical: true, horizontal: true, arrows: true,
    width: 50, speed: 0.5, palette: "pink", customColor: "#d6336c", tooltips: true,
    position: "right", hPosition: "bottom", autoHide: false,
    arrowStep: 120, minThumb: 56, pausedSites: [], scrollDirection: "auto"
  };
  var PALETTES = {
    pink:           { thumb: "#d6336c", track: "#1a1a1a", arrowBg: "#2a2a2a", arrowFg: "#ffffff" },
    cyan:           { thumb: "#00c2dc", track: "#10222a", arrowBg: "#1a3038", arrowFg: "#ffffff" },
    white:          { thumb: "#f8f8ff", track: "#222222", arrowBg: "#333333", arrowFg: "#ffffff" },
    grayscale:      { thumb: "#e8e8e8", track: "#111111", arrowBg: "#2a2a2a", arrowFg: "#ffffff" },
    deuteranomaly:  { thumb: "#0072b2", track: "#10181f", arrowBg: "#1c2833", arrowFg: "#ffffff" },
    protanomaly:    { thumb: "#0072b2", track: "#10181f", arrowBg: "#1c2833", arrowFg: "#ffffff" },
    deuteranopia:   { thumb: "#56b4e9", track: "#0d141b", arrowBg: "#1c2833", arrowFg: "#ffffff" },
    protanopia:     { thumb: "#56b4e9", track: "#0d141b", arrowBg: "#1c2833", arrowFg: "#ffffff" },
    tritanomaly:    { thumb: "#d55e00", track: "#1f140d", arrowBg: "#33241a", arrowFg: "#ffffff" },
    tritanopia:     { thumb: "#e69f00", track: "#1f180d", arrowBg: "#332a1a", arrowFg: "#ffffff" },
    achromatopsia:  { thumb: "#ffffff", track: "#000000", arrowBg: "#222222", arrowFg: "#ffffff" }
  };
  var settings = Object.assign({}, DEFAULTS);
  var W = settings.width, ARROW = settings.width, SPEED = settings.speed;

  // ---- local-only error gathering (options page shows/copies/clears) ----
  var inIncognito = !!(window.chrome && chrome.extension && chrome.extension.inIncognitoContext);
  function recordError(msg, src, line) {
    if (inIncognito) return; // incognito stays incognito
    try {
      if (!window.chrome || !chrome.storage || !chrome.storage.local) return;
      chrome.storage.local.get({ errorLog: [] }, function (data) {
        if (chrome.runtime && chrome.runtime.lastError) return;
        var log = Array.isArray(data.errorLog) ? data.errorLog : [];
        var entry = {
          t: new Date().toISOString(),
          msg: String(msg || "unknown error").slice(0, 300),
          src: String(src || "").slice(0, 200),
          line: line || null,
          page: location.hostname || location.protocol
        };
        var last = log[log.length - 1];
        if (last && last.msg === entry.msg && last.src === entry.src) {
          last.count = (last.count || 1) + 1; last.t = entry.t;
        } else {
          log.push(entry);
        }
        chrome.storage.local.set({ errorLog: log.slice(-50) });
      });
    } catch (e) { /* error gathering must never break the page */ }
  }
  window.addEventListener("error", function (e) {
    // Only our own script's errors, not the page's.
    if (e.filename && e.filename.indexOf("scroll.js") !== -1) {
      recordError(e.message, e.filename, e.lineno);
    }
  });
  window.addEventListener("unhandledrejection", function (e) {
    var r = e.reason;
    var stack = r && r.stack ? String(r.stack) : "";
    if (stack.indexOf("scroll.js") !== -1) recordError(r && r.message, "scroll.js", null);
  });

  var scroller = null, drag = null;       // vertical
  var hScroller = null, hDrag = null;     // horizontal
  var auxStrips = [];                     // v2.13: one strip per nested/flyout scroller
  var relatedTagged = new Set();          // scrolling ancestors of aux panels, native bar hidden
  var currentPal = PALETTES.pink;         // palette snapshot, kept by applyLayout()
  var reserved = {}; // padding property -> {el, pad, boxSizing}

  function releaseGutter(prop) {
    var r = reserved[prop];
    if (!r) return;
    r.el.style[prop] = r.pad;
    r.el.style.boxSizing = r.boxSizing;
    reserved[prop] = null;
  }
  function releaseAllGutters() {
    Object.keys(reserved).forEach(releaseGutter);
  }
  function reserveGutter(prop, el) {
    var cur = reserved[prop];
    if (!el || (cur && cur.el === el)) return;
    releaseGutter(prop);
    var origPad = parseFloat(getComputedStyle(el)[prop]) || 0;
    reserved[prop] = { el: el, pad: el.style[prop], boxSizing: el.style.boxSizing };
    el.style.boxSizing = "border-box";
    el.style[prop] = Math.max(origPad, W + 4) + "px";
  }
  function vGutterProp() { return settings.position === "left" ? "paddingLeft" : "paddingRight"; }
  function hGutterProp() { return settings.hPosition === "top" ? "paddingTop" : "paddingBottom"; }

  function sitePaused() {
    var host = (location.hostname || "").toLowerCase();
    if (!host || !Array.isArray(settings.pausedSites)) return false;
    return settings.pausedSites.some(function (entry) {
      var site = String(entry || "").trim().toLowerCase()
        .replace(/^https?:\/\//, "").split("/")[0];
      return site && (host === site || host.endsWith("." + site));
    });
  }
  function effectiveEnabled() { return settings.enabled && !sitePaused(); }

  // Auto-hide (Focus/Safe Motion): fade out when idle, back on scroll/hover.
  var hideTimer = null, hovering = false;
  function activity() {
    root.style.opacity = "1"; hRoot.style.opacity = "1";
    auxStrips.forEach(function (a) { a.strip.style.opacity = "1"; });
    clearTimeout(hideTimer);
    if (!settings.autoHide) return;
    hideTimer = setTimeout(function () {
      if (drag || hDrag || hovering) { activity(); return; }
      root.style.opacity = "0"; hRoot.style.opacity = "0";
      auxStrips.forEach(function (a) { a.strip.style.opacity = "0"; });
    }, 3000);
  }

  function makeStrip(id) {
    var el = document.createElement("div");
    el.id = id;
    el.style.cssText = [
      "position:fixed", "z-index:2147483647", "touch-action:none",
      // Track area passes mouse wheel / middle-button autoscroll through
      // to the page; only thumb + arrows capture pointer (2026-12-15:
      // wheel-down over the strip did nothing, Sonja).
      "pointer-events:none",
      "user-select:none", "-webkit-user-select:none", "display:none"
    ].join(";");
    return el;
  }
  function makeThumb() {
    var el = document.createElement("div");
    el.style.cssText = "position:absolute;border-radius:10px;pointer-events:auto";
    return el;
  }
  function makeArrow(glyph) {
    var a = document.createElement("div");
    a.textContent = glyph;
    a.style.cssText = "position:absolute;text-align:center;pointer-events:auto";
    return a;
  }
  function blockTouch(el) {
    // Keep page touch gestures (swipe/pinch) off the strip entirely.
    ["touchstart", "touchmove"].forEach(function (type) {
      el.addEventListener(type, function (e) { e.preventDefault(); e.stopPropagation(); },
        { passive: false });
    });
  }

  var root = makeStrip("deviant-pink-scrollbar");
  var thumb = makeThumb();
  var up = makeArrow("\u25B2"), down = makeArrow("\u25BC");
  root.appendChild(thumb); root.appendChild(up); root.appendChild(down);

  var hRoot = makeStrip("deviant-pink-scrollbar-h");
  var hThumb = makeThumb();
  var left = makeArrow("\u25C0"), right = makeArrow("\u25B6");
  hRoot.appendChild(hThumb); hRoot.appendChild(left); hRoot.appendChild(right);

  // When a strip is turned off, give that axis its native bar back —
  // scroll.css hides native bars in both axes unconditionally.
  var restoreStyle = null;
  function applyNativeRestore() {
    var vOff = !effectiveEnabled() || !settings.vertical;
    var hOff = !effectiveEnabled() || !settings.horizontal;
    if (!vOff && !hOff) {
      if (restoreStyle) { restoreStyle.remove(); restoreStyle = null; }
      return;
    }
    var css = "";
    if (vOff) css += "html::-webkit-scrollbar:vertical,body::-webkit-scrollbar:vertical," +
      "*::-webkit-scrollbar:vertical{width:auto !important;display:block !important}";
    if (hOff) css += "html::-webkit-scrollbar:horizontal,body::-webkit-scrollbar:horizontal," +
      "*::-webkit-scrollbar:horizontal{height:auto !important;display:block !important}";
    if (vOff && hOff) css += "html,body,*{scrollbar-width:auto !important}";
    if (!restoreStyle) {
      restoreStyle = document.createElement("style");
      restoreStyle.id = "deviant-pink-scrollbar-restore";
      (document.head || document.documentElement).appendChild(restoreStyle);
    }
    restoreStyle.textContent = css;
  }

  // Some apps style their own thin scrollbar with !important rules
  // that outrank scroll.css's universal selector — muse.ai's chat
  // picker, Sonja, 2026-12-19: our pink strip drew OVER the native
  // bar, which peeked out from behind the strip's transparent track.
  // Both bars at once. For every scroller we serve, tag the element
  // and hide ITS native bar with a high-specificity rule in a style
  // element we own and keep last in <head>, plus an inline !important
  // scrollbar-width. Untagging restores the native bar, so the off
  // switch still works. Round 3 (Sonja, 2026-12-19 23:05: the gray
  // bar was STILL there after round 2, fading in on hover/scroll):
  // the visible bar can belong to a scrolling ANCESTOR of the panel
  // we serve (nested sidebar stacks), so ancestors get tagged too.
  var hideStyle = null;
  // Attribute repeated 6x on purpose: specificity (0,6,x) beats the
  // class/hover rules apps use to style their own thin bars.
  var SERVED6 = "[data-deviant-served][data-deviant-served][data-deviant-served]" +
                "[data-deviant-served][data-deviant-served][data-deviant-served]";
  function ensureHideStyle() {
    if (hideStyle && hideStyle.isConnected) {
      // Page styles injected after ours (SPAs do this at runtime) win
      // specificity ties by cascade order — stay LAST in <head>.
      var head = document.head || document.documentElement;
      if (hideStyle.parentNode === head && head.lastElementChild !== hideStyle) {
        head.appendChild(hideStyle);
      }
      return;
    }
    hideStyle = document.createElement("style");
    hideStyle.id = "deviant-pink-scrollbar-hide-native";
    hideStyle.textContent =
      SERVED6 + "::-webkit-scrollbar" +
      "{width:0 !important;height:0 !important;display:none !important}" +
      SERVED6 +
      "{scrollbar-width:none !important}";
    (document.head || document.documentElement).appendChild(hideStyle);
  }
  function hideNative(el) {
    if (!el || !el.setAttribute) return;
    ensureHideStyle();
    if (!el.hasAttribute("data-deviant-served")) el.setAttribute("data-deviant-served", "");
    el.style.setProperty("scrollbar-width", "none", "important");
  }
  function unhideNative(el) {
    if (!el || !el.removeAttribute) return;
    if (el.hasAttribute && el.hasAttribute("data-deviant-served")) {
      el.removeAttribute("data-deviant-served");
    }
    el.style.removeProperty("scrollbar-width");
  }

  function validHex(c) { return /^#[0-9a-fA-F]{6}$/.test(c || ""); }
  function luminance(hex) {
    var n = parseInt(hex.slice(1), 16);
    return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  }
  function applyLayout() {
    var pal = PALETTES[settings.palette] || PALETTES.pink;
    if (settings.palette === "custom" && validHex(settings.customColor)) {
      var c = settings.customColor;
      pal = { thumb: c, track: "#1a1a1a", arrowBg: c,
              arrowFg: luminance(c) > 0.6 ? "#111111" : "#ffffff" };
    }
    W = Math.min(64, Math.max(24, settings.width || 50));
    ARROW = settings.arrows ? 56 : 0; // tap zone, glyph stays small
    SPEED = Math.min(1, Math.max(0.1, settings.speed || 0.5));
    currentPal = pal;

    root.style.top = "0";
    root.style.right = settings.position === "left" ? "auto" : "0";
    root.style.left = settings.position === "left" ? "0" : "auto";
    root.style.width = W + "px";
    root.style.height = "calc(100% - 110px)"; // refined by fitStripHeight()
    root.style.background = "transparent";
    root.style.boxShadow = "none";
    thumb.style.left = "4px";
    thumb.style.width = (W - 8) + "px";
    thumb.style.minHeight = "56px";
    thumb.style.background = pal.thumb;

    hRoot.style.left = settings.position === "left" ? W + "px" : "0";
    hRoot.style.bottom = settings.hPosition === "top" ? "auto" : "0";
    hRoot.style.top = settings.hPosition === "top" ? "0" : "auto";
    hRoot.style.height = W + "px";
    hRoot.style.width = "calc(100% - " + W + "px)";
    hRoot.style.background = "transparent";
    hRoot.style.boxShadow = "none";
    hThumb.style.top = "4px";
    hThumb.style.height = (W - 8) + "px";
    hThumb.style.minWidth = "56px";
    hThumb.style.background = pal.thumb;

    [[up, "left:0;top:0"], [down, "left:0;bottom:0"],
     [left, "left:0;top:0"], [right, "right:0;top:0"]].forEach(function (pair) {
      var a = pair[0];
      var horiz = (a === left || a === right);
      a.style.cssText = "position:absolute;text-align:center;pointer-events:auto;" + pair[1] +
        ";width:" + (horiz ? ARROW : W) + "px;height:" + (horiz ? W : ARROW) + "px" +
        ";line-height:" + (horiz ? W : ARROW) + "px" +
        ";font-size:26px" +
        ";text-shadow:0 1px 2px rgba(0,0,0,.65)" +
        ";background:transparent;color:" + pal.thumb +
        ";display:" + (settings.arrows ? "block" : "none");
    });

    var fade = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "none" : "opacity 0.3s ease";
    root.style.transition = fade; hRoot.style.transition = fade;
    // Gutter size/place follows settings: re-reserve at the new size.
    releaseAllGutters();
    applyNativeRestore();
    sync();
    auxStrips.forEach(function (a) { styleAux(a); syncAux(a); });
    reconcileAux();
    activity();
  }

  function findScrollers() {
    var doc = document.scrollingElement || document.documentElement;
    var bestV = doc, bestVRange = doc ? doc.scrollHeight - doc.clientHeight : 0;
    // Horizontal bar only for MEANINGFUL sideways overflow. A few px of
    // phantom overflow (our own gutter padding, fixed composers, rounding)
    // must not summon a full-width bar that covers the text box — Sonja,
    // 2026-12-15, full-size chat window, thumb filling the whole track.
    var bestH = doc, bestHRange = doc ? doc.scrollWidth - doc.clientWidth : 0;
    if (bestHRange <= 64) bestHRange = 0;
    var els = document.querySelectorAll("div, main, section, article");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.clientWidth <= window.innerWidth * 0.4) continue;
      var s = null;
      if (el.scrollHeight > el.clientHeight + 4 && el.clientHeight > 200) {
        s = getComputedStyle(el);
        if (s.overflowY === "auto" || s.overflowY === "scroll") {
          var rangeY = el.scrollHeight - el.clientHeight;
          if (rangeY > bestVRange) { bestVRange = rangeY; bestV = el; }
        }
      }
      if (el.scrollWidth > el.clientWidth + 64 && el.clientHeight > 80) {
        s = s || getComputedStyle(el);
        if (s.overflowX === "auto" || s.overflowX === "scroll") {
          var rangeX = el.scrollWidth - el.clientWidth;
          if (rangeX > bestHRange) { bestHRange = rangeX; bestH = el; }
        }
      }
    }
    return { v: bestV, h: bestH };
  }

  function inverted() {
    // Chat UIs use column-reverse: scrollTop 0 = bottom, negative = older.
    if (!scroller || scroller === document.scrollingElement) return false;
    var cs = getComputedStyle(scroller);
    if (cs.flexDirection === "column-reverse") return true;
    var child = scroller.firstElementChild;
    return !!(child && getComputedStyle(child).flexDirection === "column-reverse");
  }

  function metrics() {
    var trackH = (root.clientHeight || window.innerHeight) - 2 * ARROW;
    var max = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
    var thumbH = Math.max(settings.minThumb || 56, trackH * scroller.clientHeight / Math.max(1, scroller.scrollHeight));
    // Cap at 1/3 of track (2026-12-15 chat screenshot): virtualized chats
    // report scrollHeight barely over clientHeight, so the proportional
    // thumb filled the track as a giant block with almost no drag range.
    thumbH = Math.min(thumbH, Math.max(settings.minThumb || 56, trackH / 3));
    return { trackH: trackH, max: max, thumbH: Math.min(thumbH, trackH) };
  }
  function hMetrics() {
    var trackW = (hRoot.clientWidth || window.innerWidth - W) - 2 * ARROW;
    var max = Math.max(0, hScroller.scrollWidth - hScroller.clientWidth);
    var thumbW = Math.max(settings.minThumb || 56, trackW * hScroller.clientWidth / Math.max(1, hScroller.scrollWidth));
    thumbW = Math.min(thumbW, Math.max(settings.minThumb || 56, trackW / 3));
    return { trackW: trackW, max: max, thumbW: Math.min(thumbW, trackW) };
  }

  function pageIsRTL() {
    if (!hScroller) return false;
    var dir = getComputedStyle(hScroller).direction ||
      getComputedStyle(document.documentElement).direction;
    return dir === "rtl";
  }
  // Chrome RTL: scrollLeft is 0 at the right edge, negative toward the left.
  function hFracOf(max) {
    if (max <= 0) return 0;
    var sl = hScroller.scrollLeft;
    var frac = (settings.scrollDirection === "auto" && pageIsRTL())
      ? 1 + sl / max
      : Math.abs(sl) / max;
    return Math.min(1, Math.max(0, frac));
  }
  function dragSign(axis) {
    var sign = settings.scrollDirection === "opposite" ? -1 : 1;
    if (axis === "h" && settings.scrollDirection === "auto" && pageIsRTL()) sign = -sign;
    return sign;
  }

  // The strip must end ABOVE fixed bottom bars (chat composer + nav),
  // not at a guessed 110px: on muse.ai the composer+nav stack is taller,
  // so the down arrow sat on the text/mic box (Sonja, 2026-12-15).
  // Measure the topmost fixed/sticky/absolute bar pinned to the viewport
  // bottom and end the strip there. Throttled; called from sync().
  var lastFit = 0, fitBottomEl = null, fitTopEl = null;
  function applyFit(bottomTop, topBottom) {
    var vh = window.innerHeight;
    topBottom = Math.min(topBottom, 48);
    root.style.top = topBottom + "px";
    if (bottomTop < vh) bottomTop = Math.min(vh, bottomTop + 16);
    root.style.height = Math.max(120, bottomTop - topBottom) + "px";
  }
  // Resize path: measure ONLY the cached bar elements (cheap, instant).
  // Full scan on every resize event caused layout thrash and made the
  // hang worse (Sonja, 2026-12-15).
  function quickFit() {
    var vh = window.innerHeight, bottomTop = vh, topBottom = 0;
    if (fitBottomEl && fitBottomEl.isConnected) bottomTop = fitBottomEl.getBoundingClientRect().top;
    if (fitTopEl && fitTopEl.isConnected) topBottom = fitTopEl.getBoundingClientRect().bottom;
    applyFit(bottomTop, topBottom);
  }
  function fitStripHeight() {
    var now = Date.now();
    if (now - lastFit < 2000) return;
    lastFit = now;
    var vh = window.innerHeight, bottomTop = vh, topBottom = 0;
    var els = document.querySelectorAll("div, nav, footer, form, header");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el === root || el === hRoot) continue;
      if (el.offsetWidth < window.innerWidth * 0.4 || el.offsetHeight < 30) continue;
      var pos = getComputedStyle(el).position;
      if (pos !== "fixed" && pos !== "sticky" && pos !== "absolute") continue;
      var r = el.getBoundingClientRect();
      if (r.height < 30 || r.width < window.innerWidth * 0.4) continue;
      // Bottom bar (composer/nav): strip ends above it.
      if (r.bottom >= vh - 8 && r.top >= vh * 0.5 && r.top < bottomTop) { bottomTop = r.top; fitBottomEl = el; }
      // Top bar (chat header/call button row): strip starts below it, so
      // the up arrow never sits on the call button (Sonja, 2026-12-15).
      if (r.top <= 8 && r.bottom <= vh * 0.5 && r.bottom > topBottom) { topBottom = r.bottom; fitTopEl = el; }
    }
    applyFit(bottomTop, topBottom);
  }

  // ---- v2.12 yield: never cover a site menu/popover/dialog ----
  // Baseline = popup-like elements already overlapping a strip when it
  // was (re)built (fixed headers, sidebars). They were there first and
  // fitStripHeight already routes around the wide ones. Anything popup-
  // like that APPEARS over a strip later is a menu the user just opened:
  // hide that strip until it goes away.
  var yieldV = false, yieldH = false;
  var baselineV = new WeakSet(), baselineH = new WeakSet();
  function isOurs(el) {
    if (el === root || el === hRoot || root.contains(el) || hRoot.contains(el)) return true;
    return auxStrips.some(function (a) {
      return el === a.strip || a.strip.contains(el);
    });
  }
  function popupLike(el) {
    if (!el || el.nodeType !== 1) return false;
    if (el.tagName === "DIALOG") return true;
    var cs;
    try { cs = getComputedStyle(el); } catch (e) { return false; }
    if (cs.display === "none" || cs.visibility === "hidden") return false;
    if (cs.position !== "fixed" && cs.position !== "absolute") return false;
    var z = parseInt(cs.zIndex, 10);
    if (!isNaN(z) && z >= 1) return true;
    var role = el.getAttribute ? el.getAttribute("role") : null;
    if (role === "menu" || role === "menubar" || role === "dialog" ||
        role === "listbox" || role === "tooltip") return true;
    if (el.hasAttribute && el.hasAttribute("popover")) return true;
    var cls = (typeof el.className === "string" ? el.className : "") +
      " " + (el.id || "");
    return /(menu|dropdown|popover|popup|modal|context)/i.test(cls);
  }
  // Popup-like elements currently painted under a strip, sampled along
  // its length. Stops digging at the scroller / root: content below
  // that is the page itself, not a popup.
  function underlays(strip, horiz, stopEl) {
    var found = [];
    if (strip.style.display === "none") return found;
    var r = strip.getBoundingClientRect();
    if (r.width < 8 || r.height < 8) return found;
    var doc = document.scrollingElement || document.documentElement;
    var stop = stopEl || (horiz ? hScroller : scroller);
    var limit = horiz ? r.right - 8 : r.bottom - 8;
    for (var p = (horiz ? r.left + 8 : r.top + 8); p <= limit; p += 48) {
      var x = horiz ? p : r.left + r.width / 2;
      var y = horiz ? r.top + r.height / 2 : p;
      var stack = document.elementsFromPoint(x, y) || [];
      for (var i = 0; i < stack.length; i++) {
        var el = stack[i];
        if (isOurs(el)) continue;
        if (el === doc || el === document.documentElement || el === document.body) break;
        if (popupLike(el) && found.indexOf(el) === -1) found.push(el);
        if (el === stop) break;
      }
    }
    return found;
  }
  function blockers(strip, horiz, baseline) {
    return underlays(strip, horiz).filter(function (el) {
      return !baseline.has(el);
    });
  }
  function captureBaseline() {
    baselineV = new WeakSet(); baselineH = new WeakSet();
    underlays(root, false).forEach(function (el) { baselineV.add(el); });
    underlays(hRoot, true).forEach(function (el) { baselineH.add(el); });
  }
  function setYield(axis, on) {
    if (axis === "v") {
      if (yieldV === on) return;
      yieldV = on;
      root.style.visibility = on ? "hidden" : "";
    } else {
      if (yieldH === on) return;
      yieldH = on;
      hRoot.style.visibility = on ? "hidden" : "";
    }
  }
  function checkYield() {
    if (drag) setYield("v", false);
    else setYield("v", blockers(root, false, baselineV).length > 0);
    if (hDrag) setYield("h", false);
    else setYield("h", blockers(hRoot, true, baselineH).length > 0);
    // v2.13: aux strips obey the same yield rule, each against its own
    // baseline (what was already under it when the strip was built).
    auxStrips.forEach(function (a) {
      if (a.drag) { a.strip.style.visibility = ""; return; }
      var blocked = underlays(a.strip, false, a.el).some(function (el) {
        return !a.baseline.has(el);
      });
      a.strip.style.visibility = blocked ? "hidden" : "";
      if (!blocked) captureAuxBaselineSoon(a);
    });
    // A yield that just ended: whatever is under the strip now has
    // settled there — make it the new baseline so it cannot re-trigger.
    if (!yieldV && !yieldH) captureBaselineSoon();
  }
  var baselineTimer = null;
  function captureBaselineSoon() {
    if (baselineTimer) return;
    baselineTimer = setTimeout(function () {
      baselineTimer = null;
      if (!yieldV && !yieldH) captureBaseline();
    }, 600);
  }
  var yieldObserver = null, yieldThrottle = 0;
  function startYieldWatch() {
    captureBaseline();
    try {
      yieldObserver = new MutationObserver(function () {
        var now = Date.now();
        if (now - yieldThrottle < 150) return;
        yieldThrottle = now;
        checkYield();
      });
      yieldObserver.observe(document.documentElement, {
        childList: true, subtree: true,
        attributes: true, attributeFilter: ["class", "style", "hidden", "open"]
      });
    } catch (e) { /* observer is an enhancement; polling below still runs */ }
    document.addEventListener("pointerdown", function () {
      setTimeout(checkYield, 0);
      setTimeout(checkYield, 200);
    }, { capture: true, passive: true });
    document.addEventListener("keydown", function () {
      setTimeout(checkYield, 50);
    }, { capture: true, passive: true });
    setInterval(function () { if (yieldV || yieldH) checkYield(); }, 400);
  }

  // ---- v2.13 multi-strip: one strip per nested / flyout scroller ----
  // Discovery ignores the <=40%-viewport rule the main finder uses:
  // a flyout is narrow by definition. It must be a real, on-screen,
  // vertically scrolling element, at least 120x120, and the INNERMOST
  // such scroller (a wrapper that contains another scroller is not a
  // flyout). Cap 4 aux strips, largest scroll range first.
  // Exposure test: a real scroller can be painted UNDER other
  // content — muse.ai keeps its nav drawer mounted beneath the chat
  // feed (Sonja, 2026-12-21: our strip floated mid-chat over her
  // messages, serving a panel she couldn't see). Sample points
  // inside the candidate, clear of our own strip zone at its edge;
  // it is exposed only if a hit test lands on it or a descendant.
  function isExposed(el) {
    var r = el.getBoundingClientRect();
    var xs = [r.left + r.width / 2, r.left + 10, r.right - W - 6];
    var ys = [r.top + Math.min(40, r.height / 3),
              r.top + r.height / 2,
              r.bottom - Math.min(40, r.height / 3)];
    for (var i = 0; i < ys.length; i++) {
      for (var j = 0; j < xs.length; j++) {
        var x = xs[j], y = ys[i];
        if (x < 0 || y < 0 || x >= window.innerWidth || y >= window.innerHeight) continue;
        var hit = document.elementFromPoint(x, y);
        if (hit && (hit === el || el.contains(hit))) return true;
      }
    }
    return false;
  }
  function findAuxScrollers() {
    var doc = document.scrollingElement || document.documentElement;
    var out = [];
    var els = document.querySelectorAll("div, main, section, article, aside, nav, ul");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el === scroller || el === hScroller || el === doc) continue;
      if (el.scrollHeight <= el.clientHeight + 4) continue;
      var rect = el.getBoundingClientRect();
      if (rect.width < 120 || rect.height < 120) continue;
      if (rect.bottom < 0 || rect.top > window.innerHeight ||
          rect.right < 0 || rect.left > window.innerWidth) continue;
      if (scroller && el.contains(scroller)) continue; // wrapper, not a flyout
      var s = getComputedStyle(el);
      if (s.overflowY !== "auto" && s.overflowY !== "scroll") continue;
      if (s.display === "none" || s.visibility === "hidden") continue;
      out.push({ el: el, range: el.scrollHeight - el.clientHeight });
    }
    out.sort(function (a, b) { return b.range - a.range; });
    var kept = out.filter(function (c) {
      return !out.some(function (o) { return o !== c && c.el.contains(o.el); });
    });
    kept = kept.filter(function (c) { return isExposed(c.el); });
    return kept.slice(0, 4).map(function (c) { return c.el; });
  }
  function auxInverted(el) {
    var cs = getComputedStyle(el);
    if (cs.flexDirection === "column-reverse") return true;
    var child = el.firstElementChild;
    return !!(child && getComputedStyle(child).flexDirection === "column-reverse");
  }
  function auxGutter(a) {
    var prop = settings.position === "left" ? "paddingLeft" : "paddingRight";
    if (a.padProp === prop) return;
    if (a.padProp) { // position flipped: give the old edge back first
      a.el.style[a.padProp] = a.padOrig;
      a.el.style.boxSizing = a.boxOrig;
      a.padProp = null;
    }
    a.padProp = prop;
    a.padOrig = a.el.style[prop];
    a.boxOrig = a.el.style.boxSizing;
    var orig = parseFloat(getComputedStyle(a.el)[prop]) || 0;
    a.el.style.boxSizing = "border-box";
    a.el.style[prop] = Math.max(orig, W + 4) + "px";
  }
  function styleAux(a) {
    var pal = currentPal;
    a.strip.style.width = W + "px";
    a.strip.style.background = "transparent";
    a.strip.style.boxShadow = "none";
    a.thumb.style.left = "4px";
    a.thumb.style.width = (W - 8) + "px";
    a.thumb.style.minHeight = "56px";
    a.thumb.style.background = pal.thumb;
    [[a.up, "top"], [a.down, "bottom"]].forEach(function (pair) {
      var ar = pair[0];
      ar.style.cssText = "position:absolute;text-align:center;pointer-events:auto;left:0;" +
        pair[1] + ":0;width:" + W + "px;height:" + ARROW + "px" +
        ";line-height:" + ARROW + "px;font-size:26px" +
        ";text-shadow:0 1px 2px rgba(0,0,0,.65)" +
        ";background:transparent;color:" + pal.thumb +
        ";display:" + (settings.arrows ? "block" : "none");
    });
    var fade = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "none" : "opacity 0.3s ease";
    a.strip.style.transition = fade;
    auxGutter(a);
  }
  function syncAux(a) {
    var el = a.el;
    if (!el.isConnected) { destroyAux(a); return; }
    var max = el.scrollHeight - el.clientHeight;
    var rect = el.getBoundingClientRect();
    if (!effectiveEnabled() || !settings.vertical || max <= 0 ||
        rect.height < 120 || rect.width < 120) {
      a.strip.style.display = "none";
      return;
    }
    a.strip.style.display = "block";
    a.strip.style.left = (settings.position === "left" ? rect.left : rect.right - W) + "px";
    a.strip.style.right = "auto";
    a.strip.style.top = rect.top + "px";
    a.strip.style.height = rect.height + "px";
    var trackH = rect.height - 2 * ARROW;
    if (trackH <= 0) { a.strip.style.display = "none"; return; }
    var thumbH = Math.max(settings.minThumb || 56,
      trackH * el.clientHeight / Math.max(1, el.scrollHeight));
    thumbH = Math.min(thumbH, Math.max(settings.minThumb || 56, trackH / 3));
    thumbH = Math.min(thumbH, trackH);
    var frac = auxInverted(el) ? 1 - Math.abs(el.scrollTop) / max
                               : el.scrollTop / max;
    frac = Math.min(1, Math.max(0, frac));
    a.thumb.style.height = thumbH + "px";
    a.thumb.style.top = (ARROW + frac * (trackH - thumbH)) + "px";
  }
  function captureAuxBaselineSoon(a) {
    if (a.baseTimer) return;
    a.baseTimer = setTimeout(function () {
      a.baseTimer = null;
      a.baseline = new WeakSet();
      underlays(a.strip, false, a.el).forEach(function (el) { a.baseline.add(el); });
    }, 600);
  }
  function createAux(el) {
    var a = {
      el: el, drag: null, baseline: new WeakSet(), baseTimer: null,
      padProp: null, padOrig: "", boxOrig: ""
    };
    a.strip = makeStrip("deviant-pink-scrollbar-aux");
    a.thumb = makeThumb();
    a.up = makeArrow("\u25B2");
    a.down = makeArrow("\u25BC");
    a.strip.appendChild(a.thumb); a.strip.appendChild(a.up); a.strip.appendChild(a.down);
    a.onScroll = function () { syncAux(a); };
    el.addEventListener("scroll", a.onScroll, { passive: true });
    a.strip.addEventListener("pointerdown", function (e) {
      e.preventDefault(); e.stopPropagation();
      a.strip.setPointerCapture(e.pointerId);
      var r = a.strip.getBoundingClientRect();
      if (settings.arrows && e.clientY < r.top + ARROW) {
        el.scrollTop -= (settings.arrowStep || 120) * dragSign("v");
        a.drag = { arrow: true }; return;
      }
      if (settings.arrows && e.clientY > r.bottom - ARROW) {
        el.scrollTop += (settings.arrowStep || 120) * dragSign("v");
        a.drag = { arrow: true }; return;
      }
      var trackH = r.height - 2 * ARROW;
      var max = Math.max(0, el.scrollHeight - el.clientHeight);
      var thumbH = Math.max(settings.minThumb || 56,
        trackH * el.clientHeight / Math.max(1, el.scrollHeight));
      thumbH = Math.min(thumbH, Math.max(settings.minThumb || 56, trackH / 3));
      a.drag = {
        startY: e.clientY, startTop: el.scrollTop,
        ratio: dragSign("v") * SPEED * max / Math.max(1, trackH - thumbH)
      };
    });
    a.strip.addEventListener("pointermove", function (e) {
      if (!a.drag || a.drag.arrow) return;
      e.preventDefault();
      var y = Math.min(window.innerHeight, Math.max(0, e.clientY));
      el.scrollTop = a.drag.startTop + (y - a.drag.startY) * a.drag.ratio;
      syncAux(a);
    });
    function endAuxDrag() { a.drag = null; syncAux(a); checkYield(); }
    a.strip.addEventListener("pointerup", endAuxDrag);
    a.strip.addEventListener("pointercancel", endAuxDrag);
    blockTouch(a.strip);
    a.strip.addEventListener("pointerenter", function () { hovering = true; activity(); });
    a.strip.addEventListener("pointerleave", function () { hovering = false; activity(); });
    document.documentElement.appendChild(a.strip);
    auxStrips.push(a);
    hideNative(el);
    styleAux(a);
    syncAux(a);
    captureAuxBaselineSoon(a);
    return a;
  }
  function destroyAux(a) {
    var i = auxStrips.indexOf(a);
    if (i === -1) return;
    auxStrips.splice(i, 1);
    if (a.baseTimer) { clearTimeout(a.baseTimer); a.baseTimer = null; }
    a.el.removeEventListener("scroll", a.onScroll);
    unhideNative(a.el);
    if (a.padProp) {
      a.el.style[a.padProp] = a.padOrig;
      a.el.style.boxSizing = a.boxOrig;
      a.padProp = null;
    }
    if (a.strip.isConnected) a.strip.remove();
  }
  function reconcileAux() {
    if (!effectiveEnabled() || !settings.vertical) {
      auxStrips.slice().forEach(destroyAux);
      retagRelated();
      return;
    }
    var found = findAuxScrollers();
    auxStrips.slice().forEach(function (a) {
      if (found.indexOf(a.el) === -1) destroyAux(a);
    });
    found.forEach(function (el) {
      if (!auxStrips.some(function (a) { return a.el === el; })) createAux(el);
    });
    auxStrips.forEach(function (a) { syncAux(a); });
    retagRelated();
  }
  // Tag scrolling ANCESTORS of every aux panel: in a nested sidebar
  // stack, the ancestor's native bar sits at nearly the same edge as
  // ours and is the one that peeks out on hover/scroll. Also re-assert
  // tags the page may have stripped (SPA re-renders) and keep our
  // hide style last in <head>. Runs on the 1s attach tick.
  function retagRelated() {
    var want = new Set();
    auxStrips.forEach(function (a) {
      var p = a.el.parentElement;
      while (p && p !== document.documentElement && p !== document.body) {
        if (p.scrollHeight > p.clientHeight + 4) {
          var s = getComputedStyle(p);
          if (s.overflowY === "auto" || s.overflowY === "scroll") want.add(p);
        }
        p = p.parentElement;
      }
    });
    Array.from(relatedTagged).forEach(function (el) {
      if (!want.has(el)) { unhideNative(el); relatedTagged.delete(el); }
    });
    want.forEach(function (el) {
      if (!el.hasAttribute("data-deviant-served")) hideNative(el);
      relatedTagged.add(el);
    });
    auxStrips.forEach(function (a) {
      if (a.el.isConnected && !a.el.hasAttribute("data-deviant-served")) {
        hideNative(a.el);
      }
    });
    ensureHideStyle();
  }

  function sync() {
    fitStripHeight();
    if (scroller) {
      // If the chosen inner scroller collapsed/detached after load (GitHub
      // repo pages settle into a different layout), fall back to the doc.
      var docEl = document.scrollingElement || document.documentElement;
      if (scroller !== docEl && (!scroller.isConnected ||
          scroller.scrollHeight - scroller.clientHeight <= 0) &&
          docEl && docEl.scrollHeight - docEl.clientHeight > 0) {
        scroller = docEl;
      }
      var m = metrics();
      if (!effectiveEnabled() || !settings.vertical || m.max <= 0) {
        root.style.display = "none"; releaseGutter(vGutterProp());
        if (scroller !== hScroller) unhideNative(scroller);
      } else {
        reserveGutter(vGutterProp(), scroller);
        hideNative(scroller);
        root.style.display = "block";
        var frac = inverted() ? 1 - Math.abs(scroller.scrollTop) / m.max
                              : scroller.scrollTop / m.max;
        frac = Math.min(1, Math.max(0, frac));
        thumb.style.height = m.thumbH + "px";
        thumb.style.top = (ARROW + frac * (m.trackH - m.thumbH)) + "px";
      }
    }
    if (hScroller) {
      var hm = hMetrics();
      if (!effectiveEnabled() || !settings.horizontal || hm.max <= 64) {
        hRoot.style.display = "none"; releaseGutter(hGutterProp());
        if (hScroller !== scroller) unhideNative(hScroller);
      } else {
        reserveGutter(hGutterProp(), hScroller);
        hideNative(hScroller);
        hRoot.style.display = "block";
        var hFrac = hFracOf(hm.max);
        hThumb.style.width = hm.thumbW + "px";
        hThumb.style.left = (ARROW + hFrac * (hm.trackW - hm.thumbW)) + "px";
      }
    }
    // Both strips off (e.g. the extension's off switch): give the
    // native bar back — the tag must never outlive the strip.
    if (root.style.display !== "block" && hRoot.style.display !== "block") {
      unhideNative(scroller);
      if (hScroller !== scroller) unhideNative(hScroller);
    }
  }

  function attach() {
    // SPA/Turbo navigation (e.g. GitHub) swaps <body>, detaching our strips.
    // Append to <html>, not <body>: GitHub's React/Turbo settle removes
    // unknown body children, which killed the strips on repo pages.
    if (!root.isConnected) document.documentElement.appendChild(root);
    if (!hRoot.isConnected) document.documentElement.appendChild(hRoot);
    var found = findScrollers();
    var scrollerChanged = false;
    if (found.v !== scroller) {
      if (scroller) { scroller.removeEventListener("scroll", sync); unhideNative(scroller); }
      scroller = found.v;
      if (scroller) scroller.addEventListener("scroll", sync, { passive: true });
      scrollerChanged = true;
    }
    if (found.h !== hScroller) {
      if (hScroller && hScroller !== scroller) {
        hScroller.removeEventListener("scroll", sync);
        unhideNative(hScroller);
      }
      hScroller = found.h;
      if (hScroller && hScroller !== scroller) {
        hScroller.addEventListener("scroll", sync, { passive: true });
      }
      scrollerChanged = true;
    }
    sync();
    reconcileAux();
    // v2.12: a new scroller means a new page layout — re-baseline the
    // yield watcher; otherwise this 1s tick doubles as the slow poll
    // that catches CSS-only hover menus (no DOM mutation to observe).
    if (scrollerChanged) captureBaselineSoon();
    else checkYield();
  }

  root.addEventListener("pointerdown", function (e) {
    e.preventDefault(); e.stopPropagation();
    root.setPointerCapture(e.pointerId);
    if (settings.arrows && e.clientY < root.getBoundingClientRect().top + ARROW) { scroller.scrollTop -= (settings.arrowStep || 120) * dragSign('v'); drag = { arrow: true }; return; }
    if (settings.arrows && e.clientY > root.getBoundingClientRect().bottom - ARROW) { scroller.scrollTop += (settings.arrowStep || 120) * dragSign('v'); drag = { arrow: true }; return; }
    var m = metrics();
    drag = {
      startY: e.clientY, startTop: scroller.scrollTop,
      ratio: dragSign('v') * SPEED * m.max / Math.max(1, m.trackH - m.thumbH)
    };
  });
  root.addEventListener("pointermove", function (e) {
    if (!drag || drag.arrow) return;
    e.preventDefault();
    var y = Math.min(window.innerHeight, Math.max(0, e.clientY));
    scroller.scrollTop = drag.startTop + (y - drag.startY) * drag.ratio;
    sync();
  });
  function endDrag() { drag = null; sync(); checkYield(); }
  root.addEventListener("pointerup", endDrag);
  root.addEventListener("pointercancel", endDrag);
  blockTouch(root);

  hRoot.addEventListener("pointerdown", function (e) {
    e.preventDefault(); e.stopPropagation();
    hRoot.setPointerCapture(e.pointerId);
    var relX = e.clientX - hRoot.getBoundingClientRect().left;
    if (settings.arrows && relX < ARROW) { hScroller.scrollLeft -= (settings.arrowStep || 120) * dragSign('h'); hDrag = { arrow: true }; return; }
    if (settings.arrows && relX > hRoot.clientWidth - ARROW) { hScroller.scrollLeft += (settings.arrowStep || 120) * dragSign('h'); hDrag = { arrow: true }; return; }
    var m = hMetrics();
    hDrag = {
      startX: e.clientX, startLeft: hScroller.scrollLeft,
      ratio: dragSign('h') * SPEED * m.max / Math.max(1, m.trackW - m.thumbW)
    };
  });
  hRoot.addEventListener("pointermove", function (e) {
    if (!hDrag || hDrag.arrow) return;
    e.preventDefault();
    var x = Math.min(window.innerWidth, Math.max(0, e.clientX));
    hScroller.scrollLeft = hDrag.startLeft + (x - hDrag.startX) * hDrag.ratio;
    sync();
  });
  function endHDrag() { hDrag = null; sync(); checkYield(); }
  hRoot.addEventListener("pointerup", endHDrag);
  hRoot.addEventListener("pointercancel", endHDrag);
  blockTouch(hRoot);
  [root, hRoot].forEach(function (strip) {
    strip.addEventListener("pointerenter", function () { hovering = true; activity(); });
    strip.addEventListener("pointerleave", function () { hovering = false; activity(); });
    strip.addEventListener("pointerdown", activity);
  });
  window.addEventListener("scroll", activity, { passive: true, capture: true });

  function loadSettings() {
    try {
      if (!window.chrome || !chrome.storage || !chrome.storage.sync) return;
      chrome.storage.sync.get(DEFAULTS, function (data) {
        if (chrome.runtime && chrome.runtime.lastError) {
          recordError("settings load: " + chrome.runtime.lastError.message, "scroll.js", null);
          return;
        }
        settings = Object.assign({}, DEFAULTS, data);
        applyLayout();
      });
      chrome.storage.onChanged.addListener(function (changes, area) {
        if (area !== "sync") return;
        var changed = false;
        Object.keys(DEFAULTS).forEach(function (key) {
          if (changes[key]) { settings[key] = changes[key].newValue; changed = true; }
        });
        if (changed) applyLayout();
      });
    } catch (e) {
      recordError("settings load failed: " + (e && e.message), "scroll.js", null);
    }
  }

  // Chat composers eat wheel/arrow-down: click into the text field and
  // you can scroll the conversation up but never back down (Sonja,
  // 2026-12-15, muse.ai). Forward wheel + ArrowUp/Down from a text
  // field to the conversation scroller when the field itself has
  // nothing to scroll in that direction.
  function fieldOf(e) {
    var t = e.target;
    if (!t || !t.closest) return null;
    return t.closest("textarea, input, [contenteditable='true']");
  }
  function fieldCanScroll(field, dir) {
    if (!field || field.scrollHeight <= field.clientHeight + 2) return false;
    if (dir > 0) return field.scrollTop + field.clientHeight < field.scrollHeight - 2;
    return field.scrollTop > 2;
  }
  document.addEventListener("wheel", function (e) {
    if (!scroller || !effectiveEnabled()) return;
    var field = fieldOf(e);
    if (!field || fieldCanScroll(field, e.deltaY)) return;
    e.preventDefault();
    scroller.scrollTop += e.deltaY;
    sync();
  }, { passive: false, capture: true });
  document.addEventListener("keydown", function (e) {
    if (!scroller || !effectiveEnabled()) return;
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    var field = fieldOf(e);
    if (!field) return;
    var dir = e.key === "ArrowDown" ? 1 : -1;
    // Only hijack when caret is at the field boundary in that direction
    // (or field empty), so text editing still works normally.
    var val = field.value != null ? field.value : field.textContent || "";
    var caret = field.selectionStart != null ? field.selectionStart : (dir > 0 ? val.length : 0);
    if (dir > 0 && caret < val.length) return;
    if (dir < 0 && caret > 0) return;
    e.preventDefault();
    scroller.scrollTop += dir * 120;
    sync();
  }, { capture: true });

  function init() {
    if (!document.body) { setTimeout(init, 100); return; }
    try {
      document.documentElement.appendChild(root);
      document.documentElement.appendChild(hRoot);
      applyLayout();
      loadSettings();
      attach();
      startYieldWatch();
      setInterval(attach, 1000);
      // Resize: refit immediately, no throttle — otherwise thumb/arrow
      // hang over the composer for up to 2s after restore-down (Sonja).
      var resizeTimer = null;
      window.addEventListener("resize", function () {
        // Hide during resize, refit once it settles: shrinking reflows
        // slower than growing and the strip visibly hung over the
        // composer (Sonja, 2026-12-15). No strip, no hang to see.
        root.style.transition = "none"; hRoot.style.transition = "none";
        root.style.opacity = "0"; hRoot.style.opacity = "0";
        auxStrips.forEach(function (a) {
          a.strip.style.transition = "none"; a.strip.style.opacity = "0";
        });
        quickFit();
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
          lastFit = 0; fitStripHeight(); sync();
          auxStrips.forEach(function (a) {
            a.strip.style.transition = ""; syncAux(a);
          });
          root.style.transition = ""; hRoot.style.transition = "";
          activity();
        }, 120);
      });
    } catch (e) {
      recordError("init failed: " + (e && e.message), "scroll.js", null);
    }
  }
  init();
})();
