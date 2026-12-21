/* Clearbid full-service move estimator. Pure client-side; nothing leaves the page until the visitor sends the quote form.
   Denver medians (full service, cost and billed hours): HireAHelper "The Cost of Moving in Denver", updated Dec 7 2026.
   Planning crew: HireAHelper Movers Academy "How To Predict Job Times". Truck space yardstick: U-Haul truck size guide.
   Charge ceiling: Colorado PUC rule 4 CCR 723-6-6608 (a mover cannot charge more than 110 percent of the written estimate). */
(function () {
  "use strict";
  var root = document.getElementById("estimator");
  if (!root) { return; }
  var form = root.querySelector("form.cb-scope");

  var HOMES = {
    a1: { label: "1-bedroom apartment", cost: 669.37, hrs: 3.7, crew: 2, truck: "10 ft", cu: 402, size: "Studio or 1 bedroom" },
    a2: { label: "2-bedroom apartment", cost: 804.86, hrs: 4.4, crew: 2, truck: "15 ft", cu: 764, size: "2 bedrooms" },
    a3: { label: "3-bedroom apartment", cost: 1013.36, hrs: 5.1, crew: 2, truck: "20 ft", cu: 1016, size: "3 bedrooms" },
    h2: { label: "2-bedroom house", cost: 722.36, hrs: 3.9, crew: 3, truck: "20 ft", cu: 1016, size: "2 bedrooms" },
    h3: { label: "3-bedroom house", cost: 1020.91, hrs: 4.9, crew: 3, truck: "26 ft", cu: 1682, size: "3 bedrooms" },
    h4: { label: "4-bedroom house", cost: 1216.08, hrs: 5.6, crew: 4, truck: "26 ft", cu: 1682, size: "4 or more bedrooms" },
    h5: { label: "5-bedroom house", cost: 1237.02, hrs: 5.7, crew: 4, truck: "more than one 26 ft", cu: 0, size: "4 or more bedrooms" }
  };
  var CEIL = 1.1;

  function v(name) {
    var f = form.elements[name];
    if (!f) { return ""; }
    if (f.length && !f.tagName) { for (var i = 0; i < f.length; i++) { if (f[i].checked) { return f[i].value; } } return ""; }
    if (f.type === "checkbox") { return f.checked ? f.value : ""; }
    return f.value;
  }
  function usd(n) { return "$" + Math.round(n).toLocaleString("en-US"); }
  function q(sel) { return root.querySelector(sel); }
  function clear(e) { while (e.firstChild) { e.removeChild(e.firstChild); } }

  function drivers() {
    var d = [];
    var pack = v("packing");
    if (pack === "full") { d.push(["up2", "Full packing", "Packing labor and materials sit on top of the moving labor. Ask for them as separate lines."]); }
    else if (pack === "part") { d.push(["up", "Partial packing", "Kitchen or fragile-only packing adds hours and boxes. Get it priced on its own line."]); }
    else { d.push(["down", "You pack", "Every box taped and stacked before the crew arrives is time you are not paying for."]); }
    var from = v("from_access"), to = v("to_access");
    [["Pickup", from], ["Drop-off", to]].forEach(function (p) {
      if (p[1] === "stairs") { d.push(["up", p[0] + " stairs", "Walk-ups slow every trip. Some companies add a per-flight charge; ask."]); }
      if (p[1] === "elevator") { d.push(["up", p[0] + " elevator", "Shared or reserved elevators set the pace. Tell each mover the time window."]); }
    });
    if (v("carry") === "long") { d.push(["up", "Long carry", "A truck parked down the block or across a lot adds walking time to every item."]); }
    var dist = v("distance");
    if (dist === "metro") { d.push(["up", "Across the metro", "Hourly movers usually bill drive time between addresses. Ask how it is counted."]); }
    if (dist === "out") { d.push(["ask", "Outside the metro", "Longer in-state drives are priced differently. Ask whether it is hourly, flat or mileage-based."]); }
    if (v("special")) { d.push(["up", "Piano, safe or pool table", "May carry a separate fee or need a specialist crew. Name the item and its path."]); }
    if (v("assembly")) { d.push(["up", "Take-apart furniture", "Beds, sectionals and desks that come apart add time at both ends."]); }
    if (v("storage")) { d.push(["ask", "Storage in between", "A second stop or storage-in-transit changes the whole quote. Get it written in."]); }
    return d;
  }

  function scopeLine(h) {
    var bits = [h.label];
    var pack = v("packing"); bits.push(pack === "full" ? "full packing" : pack === "part" ? "partial packing" : "self-packed");
    var a = { ground: "ground level", stairs: "stairs", elevator: "elevator" };
    bits.push("pickup " + a[v("from_access")] + ", drop-off " + a[v("to_access")]);
    if (v("carry") === "long") { bits.push("long carry"); }
    bits.push({ near: "same part of town", metro: "across the metro", out: "outside the metro" }[v("distance")]);
    if (v("special")) { bits.push("piano/safe/pool table"); }
    if (v("assembly")) { bits.push("furniture take-apart"); }
    if (v("storage")) { bits.push("storage needed"); }
    return bits.join(", ");
  }

  function quotes() {
    var out = [];
    root.querySelectorAll(".cb-q input").forEach(function (inp, i) {
      var n = parseFloat(String(inp.value).replace(/[^0-9.]/g, ""));
      if (n > 0 && n < 1000000) { out.push({ name: "Quote " + "ABC".charAt(i), total: n }); }
    });
    return out;
  }

  function render() {
    var h = HOMES[v("home")] || HOMES.h3;
    q(".cb-med").textContent = usd(h.cost);
    q(".cb-med-h").textContent = h.label;
    q(".cb-hrs").textContent = h.hrs.toFixed(1);
    q(".cb-crew").textContent = String(h.crew);
    q(".cb-truck").textContent = h.truck;
    q(".cb-truck-note").textContent = h.cu ? "U-Haul lists " + h.cu.toLocaleString("en-US") + " cu ft for this size. Movers bring their own trucks; use it as a space yardstick." :
      "U-Haul's largest truck is suggested for 3 to 4 bedroom homes, so expect a bigger truck or a second trip.";

    var list = q(".cb-drivers"); clear(list);
    var ups = 0;
    drivers().forEach(function (d) {
      var li = document.createElement("li"); li.className = "cb-d " + d[0];
      if (d[0] === "up" || d[0] === "up2") { ups++; }
      var t = document.createElement("span"); t.className = "cb-arrow"; t.setAttribute("aria-hidden", "true");
      t.textContent = d[0] === "up2" ? "▲▲" : d[0] === "up" ? "▲" : d[0] === "down" ? "▼" : "?";
      var sr = document.createElement("span"); sr.className = "cb-sr";
      sr.textContent = d[0] === "down" ? "Pushes cost down: " : d[0] === "ask" ? "Ask about: " : "Pushes cost up: ";
      var b = document.createElement("b"); b.textContent = d[1];
      var p = document.createElement("span"); p.textContent = " " + d[2];
      li.appendChild(t); li.appendChild(sr); li.appendChild(b); li.appendChild(p); list.appendChild(li);
    });
    q(".cb-read").textContent = ups === 0 ? "Nothing in your scope pushes above a typical job, so a written estimate near the median is plausible." :
      ups + " item" + (ups > 1 ? "s" : "") + " in your scope usually push a job above a typical one. A written estimate above the median is not a red flag by itself; check that each item appears as a line.";

    // quote check
    var qs = quotes(), chart = q(".cb-chart"); clear(chart);
    q(".cb-qempty").hidden = qs.length > 0;
    if (qs.length) {
      var max = Math.max(h.cost * 1.25, Math.max.apply(null, qs.map(function (x) { return x.total * CEIL; })));
      var lowest = Math.min.apply(null, qs.map(function (x) { return x.total; }));
      chart.style.setProperty("--med", (h.cost / max * 100).toFixed(2) + "%");
      qs.forEach(function (x) {
        var row = document.createElement("div"); row.className = "cb-row";
        var lab = document.createElement("span"); lab.className = "cb-rl"; lab.textContent = x.name;
        var track = document.createElement("span"); track.className = "cb-track";
        var bar = document.createElement("span"); bar.className = "cb-bar"; bar.style.setProperty("--w", (x.total / max * 100).toFixed(2) + "%");
        var cap = document.createElement("span"); cap.className = "cb-cap"; cap.style.setProperty("--w", (x.total * CEIL / max * 100).toFixed(2) + "%");
        track.appendChild(cap); track.appendChild(bar);
        var diff = (x.total - h.cost) / h.cost * 100;
        var txt = document.createElement("span"); txt.className = "cb-rt";
        txt.textContent = usd(x.total) + " · ceiling " + usd(x.total * CEIL) + " · " + (Math.abs(diff) < 0.5 ? "at" : Math.abs(Math.round(diff)) + "% " + (diff > 0 ? "above" : "below")) + " the median";
        row.appendChild(lab); row.appendChild(track); row.appendChild(txt);
        chart.appendChild(row);
      });
      var note = q(".cb-qnote");
      note.textContent = qs.length > 1 ? "Compare ceilings, not totals: the ceiling is the most a Colorado-permitted mover may charge on an in-state move without a signed amendment. If " +
        usd(lowest) + " is far below the others, find the line it left out before you celebrate." :
        "The ceiling is the most a Colorado-permitted mover may charge on an in-state move without a signed amendment. Add a second and third quote to compare.";
    } else { q(".cb-qnote").textContent = ""; }

    var qtxt = qs.length ? " Quotes so far: " + qs.map(function (x) { return usd(x.total); }).join(", ") + "." : "";
    root.setAttribute("data-summary", ("Estimator scope: " + scopeLine(h) + ". Denver median for this size " + usd(h.cost) + " (HireAHelper, Dec 2026)." + qtxt).slice(0, 600));
    root.setAttribute("data-size", h.size);
    q(".cb-scopeprint").textContent = "Scope: " + scopeLine(h) + ".";
    root.classList.add("live");
  }

  form.addEventListener("input", render);
  form.addEventListener("change", render);
  form.addEventListener("submit", function (e) { e.preventDefault(); render(); });
  var qform = root.querySelector("form.cb-quotes");
  qform.addEventListener("input", render);
  qform.addEventListener("submit", function (e) { e.preventDefault(); render(); });

  var send = root.querySelector(".cb-send");
  send.addEventListener("click", function () {
    var lf = document.querySelector("#quote form[data-lead]");
    if (!lf) { location.href = "#quote"; return; }
    if (lf.elements.notes) { lf.elements.notes.value = root.getAttribute("data-summary") || ""; }
    var sel = lf.elements.home_size, want = root.getAttribute("data-size");
    if (sel) { for (var i = 0; i < sel.options.length; i++) { if (sel.options[i].text === want) { sel.selectedIndex = i; } } }
    var card = document.getElementById("quote");
    var tip = card.querySelector(".cb-prefilled"); if (tip) { tip.hidden = false; }
    card.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    if (lf.elements.name) { setTimeout(function () { lf.elements.name.focus({ preventScroll: true }); }, 350); }
  });

  var pr = root.querySelector(".cb-print");
  if (pr) { pr.addEventListener("click", function () { window.print(); }); }
  render();
})();
