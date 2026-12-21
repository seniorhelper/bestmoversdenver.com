/* Clearbid moving budget worksheet. Pure client-side: your numbers stay in this browser tab.
   Optional "Denver median" fill: HireAHelper, "The Cost of Moving in Denver", full-service local move medians, updated Dec 7 2026.
   Colorado ceiling: 4 CCR 723-6-6608 (a permitted mover may not collect more than 110% of the written estimate without a signed amendment). */
(function () {
  "use strict";
  var root = document.getElementById("budget-worksheet");
  if (!root) { return; }
  var form = root.querySelector("form");
  var MEDIAN = { a1: 669.37, a2: 804.86, a3: 1013.36, h2: 722.36, h3: 1020.91, h4: 1216.08, h5: 1237.02 };
  var SIZE = { a1: "Studio or 1 bedroom", a2: "2 bedrooms", a3: "3 bedrooms", h2: "2 bedrooms", h3: "3 bedrooms", h4: "4 or more bedrooms", h5: "4 or more bedrooms" };

  function num(el) { var x = parseFloat(String(el.value).replace(/[$,\s]/g, "")); return isNaN(x) || x < 0 ? 0 : x; }
  function money(x) { return "$" + Math.round(x).toLocaleString("en-US"); }
  function set(sel, t) { var e = root.querySelector(sel); if (e) { e.textContent = t; } }

  function render() {
    var lines = form.querySelectorAll("input.bw-amt");
    var secs = {}, items = [], spend = 0, back = 0;
    var ceil = form.elements.ceiling.checked;
    Array.prototype.forEach.call(lines, function (inp) {
      var v = num(inp);
      if (inp.name === "movers" && ceil) { v = v * 1.1; }
      var label = inp.getAttribute("data-label"), sec = inp.getAttribute("data-sec");
      if (sec === "back") { back += v; return; }
      spend += v; secs[sec] = (secs[sec] || 0) + v;
      if (v > 0) { items.push([label, v]); }
    });
    var pct = Math.min(Math.max(num(form.elements.buffer), 0), 100);
    var buf = spend * pct / 100, total = spend + buf, net = total - back;
    set(".bw-spend", money(spend)); set(".bw-buf", money(buf)); set(".bw-buf-l", "Buffer (" + pct + "%)");
    set(".bw-total", money(total)); set(".bw-back", "−" + money(back)); set(".bw-net", money(net));
    Array.prototype.forEach.call(root.querySelectorAll("[data-sectot]"), function (e) { e.textContent = money(secs[e.getAttribute("data-sectot")] || 0); });

    var ul = root.querySelector(".bw-bars"); ul.textContent = "";
    items.sort(function (a, b) { return b[1] - a[1]; });
    var top = items.slice(0, 5), max = top.length ? top[0][1] : 0;
    top.forEach(function (it) {
      var li = document.createElement("li");
      var nm = document.createElement("span"); nm.className = "nm"; nm.textContent = it[0];
      var tr = document.createElement("span"); tr.className = "tr";
      var fl = document.createElement("span"); fl.className = "fl"; fl.style.setProperty("--w", (max ? Math.round(it[1] / max * 100) : 0) + "%");
      tr.appendChild(fl);
      var pc = document.createElement("span"); pc.className = "pc"; pc.textContent = spend ? Math.round(it[1] / spend * 100) + "%" : "";
      li.appendChild(nm); li.appendChild(tr); li.appendChild(pc); ul.appendChild(li);
    });
    root.querySelector(".bw-empty").hidden = top.length > 0;
    var words = top.length ? "Your biggest line is " + top[0][0].toLowerCase() + " at " + money(top[0][1]) + ", " + Math.round(top[0][1] / spend * 100) + "% of what you will spend." +
      (ceil ? " The movers line includes the 10% Colorado ceiling." : "") : "Type your own numbers into any line. Leave a line empty if it does not apply.";
    set(".bw-words", words);

    var mv = num(form.elements.movers);
    var sum = "Move budget: " + money(total) + " total (" + money(spend) + " + " + pct + "% buffer)" + (back ? ", " + money(net) + " after " + money(back) + " expected back" : "") +
      ". Budget for movers: " + (mv ? money(mv) + (ceil ? " (" + money(mv * 1.1) + " at the 110% ceiling)" : "") : "not set") + ".";
    var hs = form.elements.homesize.value;
    root.setAttribute("data-summary", sum);
    root.setAttribute("data-size", SIZE[hs] || "");
  }

  root.querySelector(".bw-median").addEventListener("click", function () {
    var k = form.elements.homesize.value;
    if (!MEDIAN[k]) { form.elements.homesize.focus(); return; }
    form.elements.movers.value = Math.round(MEDIAN[k]);
    set(".bw-median-note", "Filled with HireAHelper's Denver full-service median for that home size (" + money(MEDIAN[k]) + ", December 2026). Replace it with your written quote when you have one.");
    render();
  });
  form.addEventListener("input", render);
  form.addEventListener("change", render);
  form.addEventListener("submit", function (e) { e.preventDefault(); render(); });
  root.querySelector(".bw-clear").addEventListener("click", function () {
    Array.prototype.forEach.call(form.querySelectorAll("input.bw-amt"), function (i) { i.value = i.getAttribute("data-default") || ""; });
    set(".bw-median-note", ""); render();
  });
  render();
})();
