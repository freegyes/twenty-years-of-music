window.MPq.push((MP) => {
  const el = document.getElementById("view-genres");
  if (!el) return;
  if (!MP.BK || !MP.qB) { MP.addView({ id: "genres", label: "Genres", el, show: () => MP.failed(el) }); return; }
  let visible = false;
  MP.addView({ id: "genres", label: "Genres", el, show: () => { visible = true; build(); }, hide: () => { visible = false; MP.hideTip(); } });
  const { NQ, NB, qB, qArtistDays } = MP;
  const NOG = NB;
  const known = Float64Array.from({ length: NQ }, (_, i) => qB[i].reduce((s, v) => s + v, 0));
  const daysOf = (m, i) => (m === NOG ? Math.max(0, qArtistDays[i] - known[i]) : qB[i][m]);
  const val = daysOf;
  const { pct } = MP;
  const nameOf = (m) => (m === NOG ? "no genre" : MP.BK.buckets[m]);
  const colourOf = (m) => (m === NOG ? "var(--nogenre-row)" : `var(--b${m})`);
  el.innerHTML = `<ol class="genres" id="genres"></ol>`;
  const ol = el.querySelector("ol");
  MP.defineTerm("no genre", "Mostly the exploring: music I tried and didn't keep. Most are artists played on fewer than 3 days over the 20 years. The rest have no tag I trust, or carry no colour for me, like hip hop or pop.");
  const rows = new Map();
  for (let m = 0; m <= NOG; m++) {
    const li = document.createElement("li");
    if (m === NOG) li.className = "nog";
    li.innerHTML = `<div class="gh"><span class="gname"><i style="background:${colourOf(m)}"></i>${m === NOG ? MP.term(nameOf(m)) : MP.esc(nameOf(m))}</span><span class="gshare num"></span><span class="gtops"></span></div><svg aria-hidden="true"></svg>`;
    li.dataset.m = m;
    rows.set(m, li);
    ol.append(li);
  }
  ol.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const b = e.target.closest("button[data-k]");
    if (b) MP.magnify(e, MP.byKey.get(b.dataset.k));
  });
  ol.addEventListener("pointerout", (e) => { const b = e.target.closest && e.target.closest("button[data-k]"); if (b && !b.contains(e.relatedTarget)) MP.hideTip(); });
  ol.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-k]");
    if (b) { MP.hideTip(); MP.openPanel(MP.byKey.get(b.dataset.k)); }
  });
  let W = 0, x = null, RH = 34;
  function topsIn(i0, i1, n) {
    const best = Array.from({ length: NOG + 1 }, () => []);
    for (const a of MP.artists) {
      const d = MP.sum(a.q, i0, i1);
      if (!d) continue;
      const m = MP.bucketOf(a), arr = best[m == null ? NOG : m];
      if (arr.length < n || d > arr[arr.length - 1].d) {
        arr.push({ a, d });
        arr.sort((p, q) => q.d - p.d || q.a.p - p.a.p);
        if (arr.length > n) arr.pop();
      }
    }
    return best;
  }
  function build() {
    if (!visible || !MP.x) return;
    W = MP.ribbonWidth();
    x = MP.x;
    RH = innerWidth < 600 ? 26 : 34;
    const all = [...Array(NOG + 1).keys()];
    const peak = (m) => Math.max(...Array.from({ length: NQ }, (_, i) => val(m, i)));
    const shared = Math.max(...all.map(peak));
    const bw = MP.barWidth(x);
    for (const m of all) {
      const y = d3.scaleLinear().domain([0, shared || 1]).range([RH, 1]);
      const s = d3.select(rows.get(m).querySelector("svg")).attr("viewBox", `0 0 ${W} ${RH}`).attr("height", RH);
      s.selectAll("*").remove();
      s.append("line").attr("x1", x.range()[0]).attr("x2", x.range()[1]).attr("y1", RH - 0.5).attr("y2", RH - 0.5).style("stroke", "var(--hair)");
      s.append("g").attr("class", "bars").selectAll("rect").data(Array.from({ length: NQ }, (_, i) => val(m, i))).join("rect")
        .attr("class", "gq").attr("x", (d, i) => x(i)).attr("width", bw)
        .attr("y", (d) => (d ? Math.min(RH - 1, y(d)) : RH)).attr("height", (d) => (d ? Math.max(1, RH - y(d)) : 0))
        .style("fill", colourOf(m));
      s.append("g").attr("class", "pick");
      s.node().__y = y;
      const readout = (e, touch) => {
        const [px] = d3.pointer(e, s.node());
        const i = Math.max(0, Math.min(NQ - 1, Math.floor(x.invert(px))));
        const tops = topsIn(i, i, 3)[m];
        const html = `<b>${MP.qLabel(i + MP.Q0)}</b><br><i class="sw" style="background:${colourOf(m)}"></i>${MP.esc(nameOf(m))} <span class="k">${pct(qArtistDays[i] ? daysOf(m, i) / qArtistDays[i] : 0)} of the quarter, ${MP.fmt(daysOf(m, i))} artist-days</span>${tops.length ? `<br><span class="k">${tops.map((t) => MP.esc(t.a.n)).join(", ")}</span>` : ""}`;
        touch ? MP.tapTip(e, html) : MP.showTip(e, html);
      };
      s.on("pointermove", (e) => { if (e.pointerType !== "touch") readout(e, false); })
        .on("pointerleave", (e) => { if (e.pointerType !== "touch") MP.hideTip(); })
        .on("click", (e) => { if (MP.touch) readout(e, true); });
    }
    drawPick();
    update(false);
  }
  function drawPick() {
    const a = MP.picked, mine = a ? (MP.bucketOf(a) == null ? NOG : MP.bucketOf(a)) : -1;
    const bw = x ? MP.barWidth(x) : 1;
    for (const [m, li] of rows) {
      li.classList.toggle("picked", m === mine);
      const s = li.querySelector("svg"), y = s.__y;
      if (!y) continue;
      const data = m === mine ? Array.from(a.q) : [];
      d3.select(s).select("g.pick").selectAll("rect").data(data).join("rect").attr("class", "gp")
        .attr("x", (d, i) => x(i)).attr("width", bw)
        .attr("y", (d) => (d ? Math.min(RH - 1, y(d)) : RH)).attr("height", (d) => (d ? Math.max(1, RH - y(d)) : 0));
    }
  }
  function update(animate = true) {
    if (!visible || !x) return;
    const [i0, i1] = MP.range;
    const tot = MP.sum(qArtistDays, i0, i1) || 1;
    const share = (m) => { let d = 0; for (let i = i0; i <= i1; i++) d += daysOf(m, i); return d / tot; };
    const order = [...Array(NB).keys()].sort((p, q) => share(q) - share(p)).concat(NOG);
    const tops = topsIn(i0, i1, 3);
    const glided = animate ? MP.glide(ol) : null;
    for (const m of order) {
      const li = rows.get(m), sh = share(m);
      li.querySelector(".gshare").textContent = `${pct(sh)} of the range`;
      li.querySelector(".gtops").innerHTML = tops[m].length ? tops[m].map((t) => `<button type="button" data-k="${MP.esc(t.a.k)}">${MP.esc(t.a.n)}</button>${MP.ytFall(t.a)}`).join("") : (sh > 0 ? `<span class="none">no artists with ${MP.NAME_MIN} or more days</span>` : `<span class="none">nothing in this range</span>`);
      li.querySelectorAll("rect.gq").forEach((r, i) => r.classList.toggle("in", i >= i0 && i <= i1));
      ol.append(li);
    }
    shownTops = order.map((m) => tops[m]);
    const k = MP.stretchSrc === "genres" ? MP.stretchKey : null;
    ol.querySelectorAll(".gtops button").forEach((b) => b.classList.toggle("stretching", b.dataset.k === k));
    MP.refreshStretch();
    if (glided) glided();
  }
  let shownTops = [];
  const queue = () => {
    const out = [], rounds = Math.max(0, ...shownTops.map((r) => r.length));
    for (let j = 0; j < rounds; j++) for (const row of shownTops) {
      const t = row[j];
      if (!t) continue;
      const c = MP.bestClip(t.a);
      if (c) out.push({ ...c, a: t.a, key: t.a.k });
    }
    return out;
  };
  const names = () => ol.querySelectorAll(".gtops button[data-k]");
  MP.addStretchSource("genres", {
    label: "Play these genres", title: "Genres", items: queue,
    preview: (keys) => names().forEach((b) => b.classList.toggle("queued", !!keys && keys.has(b.dataset.k))),
    mark: (key) => names().forEach((b) => b.classList.toggle("stretching", b.dataset.k === key)),
  });
  MP.on("range", () => update(true));
  MP.on("detail", () => update(false));
  MP.on("draw", () => build());
  MP.on("panel", () => { if (visible) drawPick(); });
});
