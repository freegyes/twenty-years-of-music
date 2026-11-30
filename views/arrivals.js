window.MPq.push((MP) => {
  const el = document.getElementById("view-arrivals");
  if (!el) return;
  let visible = false, AR = null, loaded = false;
  MP.addView({ id: "arrivals", label: "Lifelines", el, show: async () => {
    visible = true;
    if (!loaded) { AR = await MP.loadNext("arrivals.json"); loaded = true; }
    if (!AR) { key.replaceChildren(); MP.failed(chart); return; }
    prepare(); build();
  }, hide: () => { visible = false; MP.hideTip(); document.body.classList.remove("key-genre"); } });
  const { NQ, Q0 } = MP;
  const PLAY = MP.N;
  const MIN = 100;
  el.innerHTML = `<div class="arrivals"><h3 class="sh" id="arr-sh"></h3><div class="chart-key"></div><p class="arr-none" role="status" hidden></p><div class="chart"></div></div>`;
  const key = el.querySelector(".chart-key"), chart = el.querySelector(".chart"), sh = el.querySelector("#arr-sh"), none = el.querySelector(".arr-none");
  const OPTS = { light: ["slight", false], touch: ["stouch", true], mix: ["smix", false] };
  const EARLY = [0, Math.min(NQ - 1, 2008 * 4 + 3 - Q0)];
  const lightEarly = () => {
    opt.light = true; MP.hash.slight = "1";
    MP.setRange(EARLY, { user: true });
    colour(); markCohort(); markPicked();
  };
  none.addEventListener("click", (e) => { if (e.target.closest("button")) lightEarly(); });
  const opt = {};
  const readOpts = (p) => { for (const [k, [h, def]] of Object.entries(OPTS)) { const v = p.get(h); opt[k] = v == null ? def : v === "1"; MP.hash[h] = opt[k] === def ? null : opt[k] ? "1" : "0"; } };
  readOpts(MP.params);
  const setOpt = (k, on) => { opt[k] = !!on; const [h, def] = OPTS[k]; MP.hash[h] = opt[k] === def ? null : opt[k] ? "1" : "0"; MP.setHash(); colour(); markCohort(); markPicked(); };
  let arrColour = () => "";
  function ramp() {
    const dark = matchMedia("(prefers-color-scheme: dark)").matches;
    const f = d3.interpolateLab(...(dark ? ["#f0e6d4", "#6b5a45"] : ["#3b2f22", "#d9cbb2"]));
    const y0 = Math.floor(Q0 / 4), y1 = Math.floor(MP.QL / 4);
    arrColour = (q) => f(Math.max(0, Math.min(1, (Math.floor(q / 4) - y0) / (y1 - y0))));
  }
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { builtW = 0; if (visible) build(); });
  let arrIdx = null;
  function prepare() {
    if (arrIdx || !AR) return;
    arrIdx = new Map();
    for (const a of MP.artists) { const hit = AR.artists[a.k]; if (hit) arrIdx.set(a.k, { i: hit[0] - Q0, start: !!hit[1] }); }
  }
  let x = null, H = 300, svg = null, threads = null, count = 0, builtW = 0, picked = null, hovered = null, fixedOff = false;
  let bySeries = new Map(), byK = new Map(), areaOf = () => null, veil = null, cohortG = null, pickFill = null, hoverHalo = null, hoverFill = null;
  let yS = null, pickName = null, chartW = 0;
  const genreOf = (a) => (MP.bucketOf(a) == null ? "var(--nogenre-row)" : MP.bucketVar(MP.bucketOf(a)));
  const fillOf = (a) => (opt.mix ? genreOf(a) : arrColour(arrIdx.get(a.k).i + Q0));
  const touchOf = (a) => (opt.touch ? genreOf(a) : fillOf(a));
  function build() {
    if (!visible || !MP.x || !arrIdx) return;
    const W = MP.ribbonWidth();
    if (builtW === W && svg) { update(); return; }
    builtW = W;
    ramp();
    x = MP.x;
    H = innerWidth < 600 ? 280 : 400;
    chart.replaceChildren();
    const pick = MP.artists.filter((a) => arrIdx.has(a.k) && a.d >= MIN);
    const byOnset = pick.slice().sort((p, q) => arrIdx.get(p.k).i - arrIdx.get(q.k).i || q.d - p.d);
    const order = [];
    byOnset.forEach((a, j) => (j % 2 ? order.unshift(a) : order.push(a)));
    count = order.length;
    svg = d3.select(chart).append("svg").attr("viewBox", `0 0 ${W} ${H + 18}`).attr("height", H + 18).attr("role", "img")
      .attr("aria-label", `The ${count} most played artists who arrived, as a stream over twenty years, earliest arrivals in the middle`);
    const rows = [{ i: -0.5 }].concat(Array.from({ length: NQ }, (_, i) => ({ i })));
    for (const o of rows) for (const a of order) o[a.k] = o.i < 0 ? 0 : a.q[o.i];
    const series = d3.stack().keys(order.map((a) => a.k)).offset(d3.stackOffsetWiggle).order(d3.stackOrderNone)(rows);
    const lo = d3.min(series, (sr) => d3.min(sr, (d) => d[0])), hi = d3.max(series, (sr) => d3.max(sr, (d) => d[1]));
    const y = d3.scaleLinear().domain([lo, hi]).range([H - 2, 4]);
    yS = y; chartW = W;
    const span = new Map(series.map((sr) => { let f = -1, l = -1; sr.forEach((d, j) => { if (d[1] - d[0] > 0) { if (f < 0) f = j; l = j; } }); return [sr.key, [f - 2, l + 2]]; }));
    const GAP = 8;
    const runs = new Map(series.map((sr) => {
      const out = [];
      sr.forEach((d, j) => { if (d[1] - d[0] > 0) { const r = out[out.length - 1]; if (r && j - r[1] <= GAP + 1) r[1] = j; else out.push([j, j]); } });
      return [sr.key, out];
    }));
    const area = d3.area().defined((d, j, all) => { const s = span.get(all.key); return j >= s[0] && j <= s[1]; })
      .x((d) => x(d.data.i + 0.5)).y0((d) => y(d[0])).y1((d) => y(d[1])).curve(d3.curveBasis).digits(1);
    const mark = d3.area().defined((d, j, all) => runs.get(all.key).some((r) => j >= r[0] && j <= r[1]))
      .x((d) => x(d.data.i + 0.5)).y0((d) => y(d[0])).y1((d) => y(d[1])).curve(d3.curveBasis).digits(1);
    const g = svg.append("g").attr("class", "stream");
    byK = new Map(order.map((a) => [a.k, a]));
    bySeries = new Map(series.map((sr) => [sr.key, sr]));
    areaOf = (sr) => mark(sr);
    const tipHTML = (a, i) => { const ar = arrIdx.get(a.k); return `<b>${MP.esc(a.n)}</b><br>${MP.days(a.q[i])} <span class="k">in ${MP.qLabel(i + Q0)}</span><br><span class="k">${ar.start ? "there from the start" : "arrived " + MP.qLabel(ar.i + Q0)}</span>`; };
    const qAt = (e) => { const [px] = d3.pointer(e, svg.node()); return Math.max(0, Math.min(NQ - 1, Math.floor(x.invert(px)))); };
    threads = g.selectAll("path").data(series).join("path").attr("class", "thread").attr("d", area)
      .on("pointerenter", (e, sr) => { if (e.pointerType !== "touch") hover(sr); })
      .on("pointermove", (e, sr) => { if (e.pointerType !== "touch") MP.showTip(e, tipHTML(byK.get(sr.key), qAt(e))); })
      .on("pointerleave", () => { MP.hideTip(); hover(null); })
      .on("click", (e, sr) => { e.stopPropagation(); MP.hideTip(); fixedOff = false; MP.openPanel(byK.get(sr.key)); markPicked(); });
    svg.on("click", () => { if (picked) { fixedOff = true; markPicked(); } });
    veil = svg.append("rect").attr("class", "veil").attr("x", 0).attr("y", 0).attr("width", W).attr("height", H);
    cohortG = svg.append("g").attr("class", "cohort");
    pickFill = svg.append("path").attr("class", "pickfill").attr("display", "none");
    hoverHalo = svg.append("path").attr("class", "hoverhalo").attr("display", "none");
    hoverFill = svg.append("path").attr("class", "hoverfill").attr("display", "none");
    pickName = svg.append("text").attr("class", "pickname").attr("display", "none");
    colour();
    markPicked();
    MP.setRangeCount("arrivals", arrivedCount);
    MP.yearAxis(svg, x, H, W);
    update();
  }
  function hover(sr) {
    hovered = sr;
    for (const p of [hoverHalo, hoverFill]) p.attr("display", sr ? null : "none").attr("d", sr ? areaOf(sr) : null);
    if (sr) hoverFill.style("fill", touchOf(byK.get(sr.key)));
  }
  let cohortKeys = [];
  const lift = () => {
    if (svg) svg.classed("lift", !!picked || (cohortKeys.length > 0 && cohortKeys.length < count)).classed("fixed", !!picked);
    document.body.classList.toggle("key-genre", visible && (opt.mix || (opt.touch && !!picked)));
  };
  function colour() {
    if (!threads) return;
    svg.classed("genre", opt.mix).classed("touchgenre", opt.touch || opt.mix);
    threads.style("fill", (sr) => fillOf(byK.get(sr.key)));
    cohortG.selectAll("path").style("fill", (k) => fillOf(byK.get(k)));
    if (picked) pickFill.style("fill", touchOf(picked));
    if (hovered) hoverFill.style("fill", touchOf(byK.get(hovered.key)));
    const grad = [0, 0.25, 0.5, 0.75, 1].map((t) => arrColour(Q0 + t * (MP.QL - Q0))).join(",");
    const lead = `The ${MP.fmt(count)} artists with ${MP.fmt(MIN)} or more days who ${MP.term("arrived")}, each a thread as wide as its days in each quarter. Earliest arrivals in the middle, newer ones at the edges.${opt.light ? " The range lights the ones who arrived in it." : ""}`;
    const early = `${Math.floor((Q0 + EARLY[0]) / 4)} to ${Math.floor((Q0 + EARLY[1]) / 4)}`;
    const box = (k, label, spoken) => `<label class="mix mirror"><input type="checkbox" data-opt="${k}" aria-label="${spoken}"${opt[k] ? " checked" : ""}> ${label}</label>`;
    key.innerHTML = `<span class="lead">${lead}</span>` +
      `<span class="keyside">${opt.mix ? "" : `<span class="ramp"><span>${Math.floor(Q0 / 4)}</span><i style="background:linear-gradient(90deg,${grad})"></i><span>${Math.floor(MP.QL / 4)}</span></span>`}` +
      `<span class="opts">${box("light", `Light the range's arrivals (moves it to ${early})`, `Light the artists who arrived in the range; ticking it moves the range to ${early}`)}${box("touch", "Genre colour on hover and click", "Show the genre colour of a hovered or clicked thread")}${box("mix", "Colour by genre", "Colour the stream by genre")}</span></span>`;
    key.querySelectorAll("input[data-opt]").forEach((i) => (i.onchange = (e) => (i.dataset.opt === "light" && e.target.checked ? lightEarly() : setOpt(i.dataset.opt, e.target.checked))));
    sh.textContent = `My ${MP.fmt(count)} most played artists, each from the quarter they arrived`;
  }
  const markPicked = () => {
    if (!pickFill) return;
    if (!MP.picked) fixedOff = false;
    const sr = MP.picked && !fixedOff && bySeries.get(MP.picked.k);
    picked = sr ? MP.picked : null;
    pickFill.attr("display", sr ? null : "none").attr("d", sr ? areaOf(sr) : null);
    if (sr) pickFill.style("fill", touchOf(picked));
    placeName(sr);
    lift();
  };
  function placeName(sr) {
    if (!pickName) return;
    pickName.attr("display", sr ? null : "none");
    if (!sr || !yS) return;
    let best = null;
    for (const d of sr) if (d.data.i >= 0 && (!best || d[1] - d[0] > best[1] - best[0])) best = d;
    if (!best) return pickName.attr("display", "none");
    const px = x(best.data.i + 0.5), py = (yS(best[0]) + yS(best[1])) / 2;
    pickName.text(picked.n).attr("x", px).attr("y", py).attr("dy", "0.35em").attr("text-anchor", "middle");
    const half = pickName.node().getComputedTextLength() / 2, pad = 4;
    if (px - half < pad) pickName.attr("x", pad).attr("text-anchor", "start");
    else if (px + half > chartW - pad) pickName.attr("x", chartW - pad).attr("text-anchor", "end");
  }
  function markCohort() {
    if (!cohortG) return;
    const [i0, i1] = MP.range;
    cohortKeys = opt.light ? [...byK.keys()].filter((k) => { const ar = arrIdx.get(k); return ar.i >= i0 && ar.i <= i1; }) : [];
    if (cohortKeys.length === count) cohortKeys = [];
    cohortG.selectAll("path").data(cohortKeys, (k) => k).join("path").attr("d", (k) => areaOf(bySeries.get(k))).style("fill", (k) => fillOf(byK.get(k)));
    lift();
  }
  function update() {
    if (!visible || !arrIdx || !x) return;
    const [i0, i1] = MP.range;
    markCohort();
    queue = [...byK.values()].map((a) => ({ a, ar: arrIdx.get(a.k), d: MP.sum(a.q, i0, i1) })).filter((t) => t.ar && t.ar.i >= i0 && t.ar.i <= i1 && t.d)
      .sort((p, q) => q.d - p.d || q.a.d - p.a.d).slice(0, PLAY);
    const arrived = [...byK.keys()].some((k) => { const ar = arrIdx.get(k); return ar.i >= i0 && ar.i <= i1; });
    none.hidden = arrived || !threads;
    if (!arrived) none.innerHTML = `None of the ${MP.fmt(count)} arrived in this range. <button type="button" class="linkbtn">Light the ones who arrived from 2006 to 2008</button>`;
    MP.refreshStretch();
  }
  let queue = [];
  MP.addStretchSource("arrivals", {
    label: "Play who arrived", title: "Lifelines",
    items: () => queue.map((t) => { const c = MP.bestClip(t.a); return c && { ...c, a: t.a, key: t.a.k }; }).filter(Boolean),
    preview: () => {}, mark: () => {},
  });
  const arrivedCount = (i0, i1) => {
    if (!byK.size) return null;
    let n = 0;
    for (const k of byK.keys()) { const ar = arrIdx.get(k); if (ar.i >= i0 && ar.i <= i1) n++; }
    return `<b>${MP.fmt(n)}</b> of ${MP.fmt(count)} ${MP.term("arrived")}`;
  };
  MP.on("range", () => update());
  MP.on("detail", () => update());
  MP.on("panel", () => { fixedOff = false; if (visible) markPicked(); });
  MP.on("draw", () => build());
  MP.on("hash", (p) => { readOpts(p); if (threads) { colour(); markCohort(); markPicked(); } });
});
