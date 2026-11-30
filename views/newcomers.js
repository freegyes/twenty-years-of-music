window.MPq.push((MP) => {
  const el = document.getElementById("view-newcomers");
  if (!el) return;
  const { NQ, Q0 } = MP;
  let visible = false, EX = null, loaded = false;
  MP.addView({ id: "newcomers", label: "Newcomers", el, show: async () => {
    visible = true;
    if (!loaded) { EX = await MP.loadNext("newcomers.json"); loaded = true; }
    if (!EX) { MP.failed(chart); return; }
    build();
  }, hide: () => { visible = false; MP.hideTip(); } });
  const RECENT = 8;
  const LIST = 12;
  el.innerHTML = `<div class="tried"><h3 class="sh">What I tried, and who stayed</h3><div class="tnums"></div><div class="vkey"></div><div class="chart"></div><h3 class="vh" id="tl-h"></h3><ol class="arrived tl"></ol><div class="more"></div></div>`;
  const nums = el.querySelector(".tnums"), key = el.querySelector(".vkey"), chart = el.querySelector(".chart");
  const lh = el.querySelector("#tl-h"), lol = el.querySelector("ol.tl"), more = el.querySelector(".more");
  let listAll = false, shown = [];
  more.addEventListener("click", (e) => { if (e.target.closest("button")) { listAll = true; renderList(); } });
  lol.addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; const b = e.target.closest(".arow"); if (b) MP.magnify(e, MP.byKey.get(b.parentElement.dataset.k)); });
  lol.addEventListener("pointerout", (e) => { const b = e.target.closest && e.target.closest(".arow"); if (b && !b.contains(e.relatedTarget)) MP.hideTip(); });
  lol.addEventListener("click", (e) => { const b = e.target.closest(".arow"); if (b) { MP.hideTip(); MP.openPanel(MP.byKey.get(b.parentElement.dataset.k)); } });
  lol.addEventListener("pointerover", (e) => { if (e.target.closest("li[data-k]")) MP.loadDetail(); }, { once: true });
  function renderList() {
    if (!visible) return;
    const [i0, i1] = MP.range, got = [];
    for (const a of MP.artists) if (a.first >= i0 && a.first <= i1) got.push({ a, q: a.first, d: a.d });
    got.sort((p, q) => q.d - p.d || q.a.d - p.a.d);
    shown = listAll ? got : got.slice(0, LIST);
    lh.innerHTML = `Who stayed<small class="num">${MP.fmt(got.length)} ${got.length === 1 ? "artist" : "artists"} first heard in this range, with ${MP.NAME_MIN} or more days in all</small>`;
    lol.innerHTML = shown.length ? shown.map((t) => `<li data-k="${MP.esc(t.a.k)}"><button type="button" class="arow" aria-controls="panel"><i style="background:${MP.bucketVar(MP.bucketOf(t.a))}"></i><span class="n">${MP.esc(t.a.n)}</span><span class="m num">first heard ${MP.qLabel(t.q + Q0)}, ${MP.days(t.d)} in all</span></button><span class="yts">${MP.ytFall(t.a)}</span></li>`).join("") : `<li class="empty">Nobody first heard in this range reached ${MP.NAME_MIN} days.</li>`;
    more.innerHTML = got.length > shown.length ? `<button type="button" class="morebtn">Show all ${MP.fmt(got.length)}</button>` : "";
    const k = MP.stretchSrc === "newcomers" ? MP.stretchKey : null;
    lol.querySelectorAll("li[data-k]").forEach((li) => li.classList.toggle("stretching", li.dataset.k === k));
    MP.refreshStretch();
  }
  MP.addStretchSource("newcomers", {
    label: "Play who stayed", title: "Who stayed",
    items: () => shown.map((t) => { const c = MP.bestClip(t.a); return c && { ...c, a: t.a, key: t.a.k }; }).filter(Boolean),
    preview: (keys) => lol.querySelectorAll("li[data-k]").forEach((li) => li.classList.toggle("queued", !!keys && keys.has(li.dataset.k))),
    mark: (k) => lol.querySelectorAll("li[data-k]").forEach((li) => li.classList.toggle("stretching", li.dataset.k === k)),
  });
  const BINS = [["s0", "1 or 2 days in all"], ["s2", "3 to 9 days"], ["s4", `${MP.NAME_MIN} or more days, named on the page`]];
  let svg = null, band = null, x = null, H = 200;
  const { pct, barWidth } = MP;
  const qAt = (e) => { const [px] = d3.pointer(e, svg.node()); return Math.max(0, Math.min(NQ - 1, Math.floor(x.invert(px)))); };
  function build() {
    if (!visible || !MP.x || !EX) return;
    x = MP.x;
    const W = MP.ribbonWidth();
    H = innerWidth < 600 ? 160 : 220;
    chart.replaceChildren();
    svg = d3.select(chart).append("svg").attr("viewBox", `0 0 ${W} ${H + 18}`).attr("height", H + 18).attr("role", "img")
      .attr("aria-label", "Artists first heard per quarter, by how many days they were played in all");
    svg.append("defs").append("pattern").attr("id", "tried-hatch").attr("patternUnits", "userSpaceOnUse").attr("width", 4).attr("height", 4).attr("patternTransform", "rotate(45)")
      .append("line").attr("x1", 0).attr("y1", 0).attr("x2", 0).attr("y2", 4).attr("class", "hatch-ln");
    const rows = EX.first.map((b, i) => ({ i, s4: b[2], s2: b[1], s0: b[0] }));
    const series = d3.stack().keys(["s4", "s2", "s0"])(rows);
    const y = d3.scaleLinear().domain([0, d3.max(rows, (r) => r.s0 + r.s2 + r.s4)]).nice(4).range([H, 4]);
    band = svg.append("rect").attr("class", "cband").attr("y", 0).attr("height", H);
    const g = svg.append("g").attr("class", "grid");
    for (const t of y.ticks(4).slice(1)) {
      g.append("line").attr("x1", x.range()[0]).attr("x2", x.range()[1]).attr("y1", y(t)).attr("y2", y(t));
      g.append("text").attr("x", x.range()[1] - 2).attr("y", y(t) - 3).attr("text-anchor", "end").text(t);
    }
    const bw = barWidth(x);
    svg.append("g").selectAll("g").data(series).join("g").attr("class", (sr) => "c " + sr.key)
      .selectAll("rect").data((sr) => sr).join("rect")
      .attr("class", "tq")
      .attr("x", (d) => x(d.data.i)).attr("width", bw)
      .attr("y", (d) => y(d[1])).attr("height", (d) => Math.max(0, y(d[0]) - y(d[1]) - (d[1] - d[0] > 0 ? 1 : 0)));
    svg.append("g").attr("class", "settle").selectAll("rect").data(rows.slice(NQ - RECENT)).join("rect")
      .attr("x", (r) => x(r.i)).attr("width", bw).attr("y", (r) => y(r.s0 + r.s2 + r.s4)).attr("height", (r) => H - y(r.s0 + r.s2 + r.s4)).attr("fill", "url(#tried-hatch)");
    MP.yearAxis(svg, x, H, W);
    const tipFor = (i) => {
      const r = rows[i], n = r.s0 + r.s2 + r.s4;
      return `<b>${MP.qLabel(i + Q0)}</b><br>${MP.fmt(n)} artists first heard<br><span class="k">${MP.fmt(r.s4)} with ${MP.NAME_MIN}+ days (${pct(n ? r.s4 / n : 0)}), ${MP.fmt(r.s2)} with 3 to 9, ${MP.fmt(r.s0)} with 1 or 2</span>${i >= NQ - RECENT ? `<br><span class="k">Recent: less time to reach ${MP.NAME_MIN} days</span>` : ""}`;
    };
    svg.on("pointermove", (e) => { if (e.pointerType !== "touch") MP.showTip(e, tipFor(qAt(e))); })
      .on("pointerleave", (e) => { if (e.pointerType !== "touch") MP.hideTip(); })
      .on("click", (e) => { if (MP.touch) MP.tapTip(e, tipFor(qAt(e))); });
    key.innerHTML = `<span>Artists first heard in each quarter, by days in all:</span>${BINS.map(([c, l]) => `<span><i class="c ${c} sw"></i>${l}</span>`).join("")}<span><i class="sw hatchsw"></i>last two years, still settling</span>`;
    update();
  }
  function update() {
    if (!visible || !svg) return;
    const [i0, i1] = MP.range;
    band.attr("x", x(i0)).attr("width", x(i1 + 1) - x(i0));
    let a = 0, b = 0, c = 0;
    for (let i = i0; i <= i1; i++) { a += EX.first[i][0]; b += EX.first[i][1]; c += EX.first[i][2]; }
    const n = a + b + c;
    nums.innerHTML = `<div><b class="num">${MP.fmt(n)}</b><span>artists first heard</span></div>
      <div><b class="num">${MP.fmt(b + c)}</b><span>played on 3 or more days</span></div>
      <div><b class="num">${MP.fmt(c)}</b><span>on ${MP.NAME_MIN} or more</span></div>
      <div><b class="num">${pct(n ? c / n : 0)}</b><span>stayed to ${MP.NAME_MIN} days</span></div>`;
    renderList();
  }
  MP.on("range", () => { listAll = false; update(); });
  MP.on("detail", () => { if (visible) renderList(); });
  MP.on("draw", () => build());
});
