/* ARCH project page - vanilla JS, no dependencies */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ---------- scroll reveal ---------- */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  $$(".rv").forEach(function (el) { io.observe(el); });

  /* ---------- scroll spy ---------- */
  var links = $$("nav.top a.l");
  var secs = links.map(function (a) { return $(a.getAttribute("href")); }).filter(Boolean);
  function spy() {
    var y = window.scrollY + 120, cur = null;
    secs.forEach(function (s) { if (s.offsetTop <= y) cur = s.id; });
    links.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + cur); });
  }
  window.addEventListener("scroll", spy, { passive: true }); spy();

  /* ---------- count-up ---------- */
  var cio = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      var el = e.target, to = parseFloat(el.dataset.to), dec = +(el.dataset.dec || 0), t0 = null;
      function step(t) {
        t0 = t0 || t; var p = Math.min(1, (t - t0) / 1100), v = to * (1 - Math.pow(1 - p, 3));
        el.textContent = v.toFixed(dec); if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step); cio.unobserve(el);
    });
  }, { threshold: 0.6 });
  $$("[data-to]").forEach(function (el) { cio.observe(el); });

  /* ---------- lightbox ---------- */
  var lb = document.createElement("div"); lb.className = "lb"; lb.innerHTML = "<img alt=''>";
  document.body.appendChild(lb);
  lb.addEventListener("click", function () { lb.classList.remove("on"); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") lb.classList.remove("on"); });
  $$("img.zoom").forEach(function (im) {
    im.addEventListener("click", function () { $("img", lb).src = im.src; lb.classList.add("on"); });
  });

  /* ---------- copy buttons ---------- */
  $$("[data-copy]").forEach(function (b) {
    b.addEventListener("click", function () {
      var t = $(b.dataset.copy).innerText;
      (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(done, function () {
        var ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select();
        try { document.execCommand("copy"); } catch (e) {} document.body.removeChild(ta); done();
      });
      function done() { var o = b.textContent; b.textContent = "Copied ✓"; setTimeout(function () { b.textContent = o; }, 1500); }
    });
  });

  /* ---------- pipeline stepper ---------- */
  var STEPS = [
    { t: "Tile & encode", tags: ["Level-0 grid", "Level-1 parent", "frozen QuiltNet", "512-d"],
      p: "Each whole-slide image is partitioned into a multi-resolution pyramid: a fine Level-0 tile grid and a coarse Level-1 grid, where every Level-1 parent tile covers a 2×2 block of Level-0 children. A frozen QuiltNet backbone embeds every tile into a 512-dimensional vector.",
      f: ["More than 100,000 tiles per section at native resolution (224×224 px tiles).",
          "Fetal slides (≈84,494×71,272 px) couple Level-0 with its Level-1 parent (z₀ ↔ z₁); adult slides (≈48,048×35,296 px) use Level-0 only – one adult tile matches the receptive field of a fetal Level-1 tile.",
          "No manual masks: the only external model is the pre-trained QuiltNet encoder."] },
    { t: "Spatial pairs", img: "assets/fig_pairs.png", tags: ["Chebyshev ≤ 3", "Manhattan ≥ 30", "5 negatives / anchor"],
      p: "Training relationships come purely from tile coordinates, so supervision is spatial and label-free. Positives are the tiles in the 7×7 neighbourhood of the anchor; negatives are sampled far away.",
      f: ["Positives: Chebyshev distance ≤ 3 tiles (a 7×7 grid minus the anchor).",
          "Negatives: Manhattan distance ≥ 30 tiles; five are kept per anchor.",
          "Tiles in the buffer zone (3 < d < 30) are never used as negatives, which avoids penalising anatomically identical tissue across a boundary."] },
    { t: "Hierarchical fusion MLP", img: "assets/fig_mlp.png", tags: ["weight-shared", "residual", "GELU"],
      p: "A lightweight, weight-shared MLP injects macro-scale context into each Level-0 embedding through a residual correction, producing a context-aware 512-d vector.",
      math: "<math display='block'><mrow><mi>Δv</mi><mo>=</mo><msub><mi>W</mi><mn>2</mn></msub><mi>GELU</mi><mo>(</mo><msub><mi>W</mi><mn>1</mn></msub><mi>x</mi><mo>+</mo><msub><mi>b</mi><mn>1</mn></msub><mo>)</mo><mo>+</mo><msub><mi>b</mi><mn>2</mn></msub><mo>,</mo><mspace width='1em'/><msub><mi>z</mi><mi>i</mi></msub><mo>=</mo><msubsup><mi>v</mi><mi>i</mi><mrow><mo>(</mo><mn>0</mn><mo>)</mo></mrow></msubsup><mo>+</mo><mi>Δv</mi></mrow></math>",
      f: ["Fetal input x = [v₀ ‖ v₁] ∈ ℝ¹⁰²⁴; adult input x = v₀ ∈ ℝ⁵¹² – cohort-dimensioned W₁ maps both into the same 512-d space.",
          "The same network is applied to anchor, positive and negative inputs."] },
    { t: "Triplet optimisation", tags: ["margin 0.2", "Adam 1e−4", "5 epochs", "batch 1024"],
      p: "The fusion MLP is trained end-to-end per section with a margin-based triplet loss on cosine similarity while the backbone stays frozen. Nothing is shared across sections – each is processed zero-shot, so there is no train/test leakage.",
      math: "<math display='block'><mrow><mi mathvariant='script'>L</mi><mo>=</mo><mfrac><mn>1</mn><mi>B</mi></mfrac><munderover><mo>∑</mo><mrow><mi>b</mi><mo>=</mo><mn>1</mn></mrow><mi>B</mi></munderover><mi>max</mi><mo>(</mo><mn>0</mn><mo>,</mo><mi>sim</mi><mo>(</mo><msub><mi>z</mi><mi>a</mi></msub><mo>,</mo><msub><mi>z</mi><mi>n</mi></msub><mo>)</mo><mo>−</mo><mi>sim</mi><mo>(</mo><msub><mi>z</mi><mi>a</mi></msub><mo>,</mo><msub><mi>z</mi><mi>p</mi></msub><mo>)</mo><mo>+</mo><mi>m</mi><mo>)</mo></mrow></math>",
      f: ["Margin m = 0.2, Adam optimiser (lr = 1×10⁻⁴), 5 epochs, mini-batches of 1024.",
          "≈ 5 minutes and < 4 GB of VRAM per section."] },
    { t: "UMAP + HDBSCAN", tags: ["d = 15 fetal", "d = 30 adult", "EOM / leaf"],
      p: "Context-aware embeddings are projected with UMAP to counter distance concentration and clustered with density-based HDBSCAN.",
      f: ["Fetal: UMAP d = 15; HDBSCAN is run four times (EOM, medium EOM, coarse EOM, leaf) and the best partition is chosen by an unsupervised cluster-quality score (see Supplementary).",
          "Adult: UMAP d = 30 with a fixed leaf selection that isolates compact subcortical structures such as the thalamus."] },
    { t: "Denoise & regions", tags: ["majority filter", "distance transform", "15–20 regions"],
      p: "A localised k×k majority filter removes speckle and unassigned noise tiles are re-assigned to the nearest valid region with a Euclidean distance transform, giving clean, contiguous region maps.",
      f: ["Adult post-processing uses stricter thresholds (m = 25, s = 15, k = 11) to preserve large-scale macro-structures.",
          "Output: 15–20 neuroanatomical regions per section, with no annotation used at any stage."] }
  ];
  var stepsEl = $("#steps"), panel = $("#panel");
  if (stepsEl) {
    STEPS.forEach(function (s, i) {
      var b = document.createElement("button"); b.type = "button";
      b.innerHTML = "<i>" + (i + 1) + "</i><span>" + s.t + "</span>"; b.addEventListener("click", function () { show(i); });
      stepsEl.appendChild(b);
    });
    var cur = 0, auto = null;
    var show = function (i, manual) {
      if (manual !== false) clearInterval(auto);
      cur = i; var s = STEPS[i];
      $$("button", stepsEl).forEach(function (b, k) { b.classList.toggle("on", k === i); });
      panel.innerHTML = "<h3>" + (i + 1) + " · " + s.t + "</h3><div>" +
        s.tags.map(function (t) { return "<span class='tag'>" + t + "</span>"; }).join("") + "</div><p>" + s.p + "</p>" +
        (s.math ? "<div class='math'>" + s.math + "</div>" : "") +
        "<ul class='facts'>" + s.f.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>" +
        (s.img ? "<img src='" + s.img + "' alt='" + s.t + "' class='zoom' style='max-width:100%;cursor:zoom-in'>" : "");
      var im = $("img.zoom", panel); if (im) im.addEventListener("click", function () { $("img", lb).src = im.src; lb.classList.add("on"); });
    };
    stepsEl.addEventListener("click", function () { clearInterval(auto); });
    show(0, false);
  }

  /* ---------- results explorer ---------- */
  var D = window.ARCH_DATA, cohort = null, metric = "Dice";
  var COLORS = ["#8a7cc2", "#1f9a93", "#e0a23a", "#e0707a", "#3b6fb6"];
  var tip = document.createElement("div"); tip.className = "tip"; document.body.appendChild(tip);
  function q(a, p) { var s = a.slice().sort(function (x, y) { return x - y; }), i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); }
  function mean(a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; }
  function rnd(seed) { return function () { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
  function draw() {
    var rows = D[cohort], W = 760, H = 400, L = 54, R = 16, T = 18, B = 70, pw = W - L - R, ph = H - T - B;
    var all = []; rows.forEach(function (r) { all = all.concat(r[metric]); });
    var lo = Math.max(0, Math.floor((Math.min.apply(null, all) - 0.02) * 10) / 10), hi = 1;
    var y = function (v) { return T + ph * (1 - (v - lo) / (hi - lo)); };
    var svg = "<svg id='xplot' viewBox='0 0 " + W + " " + H + "' role='img' aria-label='" + metric + " per region'>";
    for (var g = Math.ceil(lo * 10); g <= 10; g++) {
      var gv = g / 10; svg += "<line x1='" + L + "' x2='" + (W - R) + "' y1='" + y(gv) + "' y2='" + y(gv) + "' stroke='#e3e9f0'/><text x='" + (L - 8) + "' y='" + (y(gv) + 4) + "' font-size='12' fill='#556070' text-anchor='end'>" + gv.toFixed(1) + "</text>";
    }
    svg += "<text transform='translate(14," + (T + ph / 2) + ") rotate(-90)' font-size='13' font-weight='700' fill='#18305f' text-anchor='middle'>" + metric + (metric === "NMI" ? " (local, binary)" : "") + "</text>";
    var n = rows.length, cw = pw / n;
    rows.forEach(function (r, i) {
      var cx = L + cw * (i + 0.5), v = r[metric], col = COLORS[i % COLORS.length], rr = rnd(97 + i * 31);
      var q1 = q(v, .25), md = q(v, .5), q3 = q(v, .75), mn = Math.min.apply(null, v), mx = Math.max.apply(null, v);
      svg += "<g data-i='" + i + "'><rect x='" + (cx - 22) + "' y='" + y(q3) + "' width='44' height='" + Math.max(1, y(q1) - y(q3)) + "' rx='4' fill='" + col + "' opacity='.16'/>" +
        "<line x1='" + cx + "' x2='" + cx + "' y1='" + y(mx) + "' y2='" + y(mn) + "' stroke='" + col + "' opacity='.45'/>" +
        "<line x1='" + (cx - 24) + "' x2='" + (cx + 24) + "' y1='" + y(md) + "' y2='" + y(md) + "' stroke='" + col + "' stroke-width='3' stroke-linecap='round'/>";
      v.forEach(function (val, k) {
        svg += "<circle class='pt' cx='" + (cx + (rr() - .5) * 38) + "' cy='" + y(val) + "' r='4.6' fill='" + col + "' fill-opacity='.78' stroke='#fff' stroke-width='1' data-v='" + val.toFixed(3) + "' data-r='" + r.region + "'/>";
      });
      svg += "<path d='M" + cx + " " + (y(mean(v)) - 7) + " l6 7 l-6 7 l-6 -7z' fill='#0d1a3a'/>";
      svg += "<text x='" + cx + "' y='" + (H - B + 22) + "' font-size='12.5' font-weight='700' fill='#141a26' text-anchor='middle'>" + r.region.split(" ")[0] + "</text>" +
        "<text x='" + cx + "' y='" + (H - B + 38) + "' font-size='12.5' font-weight='700' fill='#141a26' text-anchor='middle'>" + (r.region.split(" ").slice(1).join(" ")) + "</text>" +
        "<text x='" + cx + "' y='" + (H - B + 56) + "' font-size='11.5' fill='#556070' text-anchor='middle'>n = " + v.length + "</text></g>";
    });
    svg += "</svg>";
    $("#xwrap").innerHTML = svg;
    var tb = "<table>"; rows.forEach(function (r, i) {
      var v = r[metric]; tb += "<tr data-i='" + i + "'><td><i style='display:inline-block;width:10px;height:10px;border-radius:50%;background:" + COLORS[i % COLORS.length] + ";margin-right:8px'></i>" + r.region + "</td><td>" + mean(v).toFixed(3) + "</td></tr>";
    });
    $("#xtable").innerHTML = tb + "</table>";
    var mx = 0, who = ""; rows.forEach(function (r) { var m = Math.max.apply(null, r[metric]); if (m > mx) { mx = m; who = r.region; } });
    $("#xbest").innerHTML = "Best single section: <b>" + mx.toFixed(3) + "</b> (" + who + ")";
    $$("circle.pt", $("#xwrap")).forEach(function (c) {
      c.addEventListener("mousemove", function (e) { tip.textContent = c.dataset.r + " · " + metric + " " + c.dataset.v; tip.style.left = e.clientX + 14 + "px"; tip.style.top = e.clientY + 14 + "px"; tip.style.opacity = 1; });
      c.addEventListener("mouseleave", function () { tip.style.opacity = 0; });
    });
  }
  if (D && $("#xwrap")) {
    var cb = $("#cohortTabs"), mb = $("#metricTabs");
    Object.keys(D).forEach(function (k, i) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = k; b.className = i ? "" : "on";
      b.addEventListener("click", function () { cohort = k; $$("button", cb).forEach(function (x) { x.classList.toggle("on", x === b); }); draw(); });
      cb.appendChild(b); if (!i) cohort = k;
    });
    ["Dice", "IoU", "NMI"].forEach(function (m, i) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = m; b.className = i ? "" : "on";
      b.addEventListener("click", function () { metric = m; $$("button", mb).forEach(function (x) { x.classList.toggle("on", x === b); }); draw(); });
      mb.appendChild(b);
    });
    draw();
  }

  /* ---------- ablation bars ---------- */
  var ABL = [
    { n: "CLIP", s: "single-scale", f: 0.54, a: 0.59 }, { n: "CLIP", s: "multi-scale", f: 0.79, a: null },
    { n: "CONCH", s: "single-scale", f: 0.69, a: 0.71 }, { n: "CONCH", s: "multi-scale", f: 0.74, a: null },
    { n: "QuiltNet", s: "single-scale", f: 0.48, a: 0.79, ours: 1 }, { n: "QuiltNet · full ARCH", s: "multi-scale", f: 0.82, a: null, ours: 1 }
  ];
  var bars = $("#bars");
  if (bars) {
    bars.innerHTML = ABL.map(function (r) {
      var fa = r.a === null ? "<div class='track' style='background:repeating-linear-gradient(45deg,#f4f6f9,#f4f6f9 6px,#eef1f5 6px,#eef1f5 12px)'><span style='position:absolute;left:10px;top:2px;font-size:12px;color:#8a93a3'>not evaluated (adult is single-scale only)</span></div>" :
        "<div class='track'><div class='fill a' data-w='" + r.a * 100 + "'>" + r.a.toFixed(2) + "</div></div>";
      return "<div class='bar'><div class='bn'>" + r.n + "<small>" + r.s + "</small></div><div style='display:grid;gap:6px'><div class='track'><div class='fill f" + (r.ours ? " ours" : "") + "' data-w='" + r.f * 100 + "'>" + r.f.toFixed(2) + "</div></div>" + fa + "</div></div>";
    }).join("");
    var bo = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { $$(".fill", bars).forEach(function (f) { f.style.width = f.dataset.w + "%"; }); bo.disconnect(); } });
    }, { threshold: 0.3 }); bo.observe(bars);
  }

  /* ---------- tiny python highlighter ---------- */
  $$("pre.py code").forEach(function (c) {
    var t = c.textContent.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    t = t.replace(/("""[\s\S]*?"""|"[^"\n]*"|'[^'\n]*'|#[^\n]*)|\b(class|def|return|for|in|if|else|while|import|from|not|and|or|None|True|False|self|super)\b|\b(\d+\.?\d*)\b/g,
      function (m, a, b, n) { if (a) return "<span class='" + (a[0] === "#" ? "c1" : "s") + "'>" + a + "</span>"; if (b) return "<span class='k'>" + b + "</span>"; return "<span class='nn'>" + n + "</span>"; });
    c.innerHTML = t;
  });
})();
