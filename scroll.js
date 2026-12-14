// Deviant Pink Scrollbars v2.6 — custom overlay scrollbar.
// Native scrollbar touch-drag in Brave/Linux flickers and snaps back.
// We hide the native bar and draw our own 50px pink track/thumb/arrows,
// driven by pointer events at HALF native drag speed (Sonja: readable).
// v2.6: reserve a gutter on the scroller so the strip never covers text
// (resized-window chat words were cut off under the overlay).
(function () {
  "use strict";
  if (window.__deviantScrollbar) return;
  window.__deviantScrollbar = true;

  var W = 50, ARROW = 50, SPEED = 0.5;
  var scroller = null, drag = null;
  var reservedEl = null, reservedOrig = null;

  function releaseGutter() {
    if (!reservedEl) return;
    reservedEl.style.paddingRight = reservedOrig.paddingRight;
    reservedEl.style.boxSizing = reservedOrig.boxSizing;
    reservedEl = null; reservedOrig = null;
  }
  function reserveGutter(el) {
    if (!el || el === reservedEl) return;
    releaseGutter();
    var cs = getComputedStyle(el);
    var origPad = parseFloat(cs.paddingRight) || 0;
    reservedOrig = {
      paddingRight: el.style.paddingRight,
      boxSizing: el.style.boxSizing
    };
    reservedEl = el;
    el.style.boxSizing = "border-box";
    el.style.paddingRight = Math.max(origPad, W + 4) + "px";
  }

  var root = document.createElement("div");
  root.id = "deviant-pink-scrollbar";
  root.style.cssText = [
    "position:fixed", "top:0", "right:0", "width:" + W + "px", "height:calc(100% - 110px)",
    "z-index:2147483647", "background:#1a1a1a", "touch-action:none",
    "user-select:none", "-webkit-user-select:none", "display:none"
  ].join(";");
  var thumb = document.createElement("div");
  thumb.style.cssText = [
    "position:absolute", "left:4px", "width:" + (W - 8) + "px",
    "background:#d6336c", "border-radius:10px", "min-height:56px"
  ].join(";");
  function arrow(top, glyph) {
    var a = document.createElement("div");
    a.textContent = glyph;
    a.style.cssText = [
      "position:absolute", "left:0", "width:" + W + "px", "height:" + ARROW + "px",
      (top ? "top:0" : "bottom:0"), "background:#2a2a2a", "color:#fff",
      "font-size:24px", "line-height:" + ARROW + "px", "text-align:center"
    ].join(";");
    return a;
  }
  var up = arrow(true, "\u25B2"), down = arrow(false, "\u25BC");
  root.appendChild(thumb); root.appendChild(up); root.appendChild(down);

  function findScroller() {
    var doc = document.scrollingElement || document.documentElement;
    // Pick the scroller with the most scrollable range (chat apps scroll an
    // inner div, not the document).
    var best = doc, bestRange = doc ? doc.scrollHeight - doc.clientHeight : 0;
    var els = document.querySelectorAll("div, main, section, article");
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.scrollHeight > el.clientHeight + 4 && el.clientHeight > 200 &&
          el.clientWidth > window.innerWidth * 0.4) {
        var s = getComputedStyle(el);
        if (s.overflowY === "auto" || s.overflowY === "scroll") {
          var range = el.scrollHeight - el.clientHeight;
          if (range > bestRange) { bestRange = range; best = el; }
        }
      }
    }
    return best;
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
    var thumbH = Math.max(56, trackH * scroller.clientHeight / Math.max(1, scroller.scrollHeight));
    return { trackH: trackH, max: max, thumbH: Math.min(thumbH, trackH) };
  }

  function sync() {
    if (!scroller) return;
    var m = metrics();
    if (m.max <= 0) { root.style.display = "none"; releaseGutter(); return; }
    reserveGutter(scroller);
    root.style.display = "block";
    var frac = inverted() ? 1 - Math.abs(scroller.scrollTop) / m.max
                          : scroller.scrollTop / m.max;
    frac = Math.min(1, Math.max(0, frac));
    thumb.style.height = m.thumbH + "px";
    thumb.style.top = (ARROW + frac * (m.trackH - m.thumbH)) + "px";
  }

  function attach() {
    var next = findScroller();
    if (next !== scroller) {
      if (scroller) scroller.removeEventListener("scroll", sync);
      scroller = next;
      if (scroller) scroller.addEventListener("scroll", sync, { passive: true });
    }
    sync();
  }

  root.addEventListener("pointerdown", function (e) {
    e.preventDefault(); e.stopPropagation();
    root.setPointerCapture(e.pointerId);
    if (e.clientY < ARROW) { scroller.scrollTop -= 120; drag = { arrow: true }; return; }
    if (e.clientY > root.clientHeight - ARROW) { scroller.scrollTop += 120; drag = { arrow: true }; return; }
    var m = metrics();
    drag = {
      startY: e.clientY,
      startTop: scroller.scrollTop,
      ratio: SPEED * m.max / Math.max(1, m.trackH - m.thumbH)
    };
  });
  root.addEventListener("pointermove", function (e) {
    if (!drag || drag.arrow) return;
    e.preventDefault();
    var y = Math.min(window.innerHeight, Math.max(0, e.clientY));
    scroller.scrollTop = drag.startTop + (y - drag.startY) * drag.ratio;
    sync();
  });
  function end() { drag = null; sync(); }
  root.addEventListener("pointerup", end);
  root.addEventListener("pointercancel", end);
  // Keep page touch gestures (swipe/pinch) off the strip entirely.
  ["touchstart", "touchmove"].forEach(function (type) {
    root.addEventListener(type, function (e) { e.preventDefault(); e.stopPropagation(); },
      { passive: false });
  });

  function init() {
    if (!document.body) { setTimeout(init, 100); return; }
    document.body.appendChild(root);
    attach();
    setInterval(attach, 1000);
    window.addEventListener("resize", sync);
  }
  init();
})();
