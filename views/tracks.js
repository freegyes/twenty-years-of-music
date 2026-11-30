window.MPq.push((MP) => {
  const el = document.getElementById("view-tracks");
  if (!el) return;
  const { Q0, N } = MP;
  let visible = false, mode = MP.params.get("tk") === "peak" ? "peak" : "most", PK = null, pkLoaded = false;
  MP.addView({ id: "tracks", label: "Tracks", el, show: async () => {
    visible = true;
    MP.loadCovers();
    const [, pk] = await Promise.all([MP.loadDetail(), pkLoaded ? PK : MP.loadNext("peaks.json")]);
    if (!pkLoaded) { PK = pk; pkLoaded = true; }
    render();
  }, hide: () => { visible = false; MP.hideTip(); } });
  const tracksTab = document.querySelector('#tabs .tab[data-view="tracks"]');
  if (tracksTab) for (const t of ["pointerenter", "focus"]) tracksTab.addEventListener(t, () => MP.loadCovers());
  const PEAK = { perArtist: 1, onesFirst: true, minDays: 4, dropSets: true };
  const SET = /full (album|show|concert|set|ep|lp|performance)|live set|\bcercle\b|live (at|from|in|@) .*(festival|stage|20\d\d|\|)|live @|\bmixed\b|dj-kicks|boiler room|essential mix|\bconcert\b|\bdocumentary\b|\bchapter \d+ of\b|\b(dj|live|continuous) mix\b|\bmixtape\b|\blive stream\b|\bpodcast\b|\bvinyl lp\b|\[ep\]|\(piano set\)|\bon kexp\b|\bdj set\b/i;
  MP.defineTerm("peak", `A song's peak is the quarter in which it was played on the most days. It is listed when that quarter falls in the range, the song was among the 11 most played tracks of that quarter, and it was played on ${PEAK.minDays} or more days there. One song per artist. Each quarter's most played song comes first, then the rest by their days at the peak. Whole concerts, sets and mixes are left out.`);
  const NOTE = {
    most: "The tracks played on the most days in this range.",
    peak: `Songs whose ${MP.term("peak")} falls in this range: their best quarter, when they were among its most played.`,
  };
  el.innerHTML = `<div class="tracksv"><div class="tkbar"><span class="seg" role="group" aria-label="Which tracks"><button type="button" data-tk="most" aria-pressed="${mode === "most"}">Most played</button><button type="button" data-tk="peak" aria-pressed="${mode === "peak"}">Peaking here</button></span></div><p class="tknote"></p><ol class="tlist"></ol></div>`;
  const ol = el.querySelector("ol"), note = el.querySelector(".tknote");
  el.querySelector(".tkbar").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-tk]");
    if (!b || b.dataset.tk === mode) return;
    mode = b.dataset.tk;
    el.querySelectorAll("button[data-tk]").forEach((x) => x.setAttribute("aria-pressed", x === b));
    MP.hash.tk = mode === "peak" ? "peak" : null; MP.setHash();
    render();
    if (!MP.detailAll) MP.loadDetail().then(() => render());
  });
  if (mode === "peak") MP.hash.tk = "peak";
  MP.on("hash", (p) => { const m = p.get("tk") === "peak" ? "peak" : "most"; if (m === mode) return; mode = m; MP.hash.tk = m === "peak" ? "peak" : null; el.querySelectorAll("button[data-tk]").forEach((x) => x.setAttribute("aria-pressed", x.dataset.tk === mode)); if (visible) { render(); if (!MP.detailAll) MP.loadDetail().then(() => render()); } });
  ol.addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; const b = e.target.closest("button[data-k]"); if (b) MP.magnify(e, MP.byKey.get(b.dataset.k)); });
  ol.addEventListener("pointerout", (e) => { const b = e.target.closest && e.target.closest("button[data-k]"); if (b && !b.contains(e.relatedTarget)) MP.hideTip(); });
  ol.addEventListener("click", (e) => { const b = e.target.closest("button[data-k]"); if (b) { MP.hideTip(); MP.openPanel(MP.byKey.get(b.dataset.k)); } });
  const colourOf = (a) => (MP.bucketOf(a) == null ? "var(--nogenre-row)" : MP.bucketVar(MP.bucketOf(a)));
  const dot = (a) => `<i class="bdot" style="background:${MP.bucketOf(a) == null ? "var(--nogenre)" : MP.bucketVar(MP.bucketOf(a))}"></i>`;
  const total = (t) => MP.sumQ(t.q, 0, 1e9);
  let shown = [], byName = null;
  function mostPlayed() {
    const det = MP.detail || {}, [i0, i1] = MP.range, q0 = i0 + Q0, q1 = i1 + Q0, out = [];
    for (const [k, d] of Object.entries(det)) {
      const a = MP.byKey.get(k);
      if (!a) continue;
      for (const t of d.tracks || []) { const n = MP.sumQ(t.q, q0, q1); if (n) out.push({ a, t, d: n }); }
    }
    return out.sort((p, q) => q.d - p.d || total(q.t) - total(p.t)).slice(0, N);
  }
  function peaking() {
    if (!PK) return [];
    let look = byName;
    if (!look) {
      look = new Map();
      for (const [k, d] of Object.entries(MP.detail || {})) for (const t of (d && d.tracks) || []) look.set(k + "|" + t.n, t);
      if (MP.detailAll) byName = look;
    }
    const [i0, i1] = MP.range, q0 = i0 + Q0, q1 = i1 + Q0, out = [], per = new Map();
    const rows = PK.peaks.filter(([, , q, , d]) => q >= q0 && q <= q1 && d >= PEAK.minDays)
      .map(([k, n, q, rank, d]) => ({ a: MP.byKey.get(k), t: look.get(k + "|" + n), q, rank, d }))
      .filter((r) => r.a && r.t && !(PEAK.dropSets && (SET.test(r.t.n) || SET.test(r.t.al || ""))))
      .sort((p, q) => (PEAK.onesFirst ? (p.rank === 1 ? 0 : 1) - (q.rank === 1 ? 0 : 1) : 0) || q.d - p.d || p.rank - q.rank || total(q.t) - total(p.t));
    for (const r of rows) {
      if (PEAK.perArtist && (per.get(r.a.k) || 0) >= PEAK.perArtist) continue;
      per.set(r.a.k, (per.get(r.a.k) || 0) + 1);
      out.push(r);
      if (out.length === N) break;
    }
    return out;
  }
  function render() {
    if (!visible || !MP.detail) return;
    const glided = MP.glide(ol, (li) => li.dataset.key);
    shown = mode === "peak" ? peaking() : mostPlayed();
    const max = shown.length ? Math.max(...shown.map((s) => s.d)) : 1;
    note.innerHTML = NOTE[mode];
    ol.innerHTML = shown.length ? shown.map((s, j) => {
      const key = s.a.k + "|" + s.t.n;
      const peak = mode === "peak" ? `<span class="pk num">${s.rank === 1 ? "top" : "#" + s.rank} in ${MP.qLabel(s.q)}</span>` : "";
      return `<li data-key="${MP.esc(key)}"><span class="rank num">${j + 1}</span><span class="tcover">${MP.coverBox(s.a, s.t.al)}${s.t.pv != null ? MP.playBtn(s.t.pv, s.t.n, s.a) : ""}</span>
        <span class="mid"><span class="tl1"><span class="tn">${MP.esc(s.t.n)}</span> <span class="by"><span class="bw">by</span>${dot(s.a)}<button type="button" class="nm" data-k="${MP.esc(s.a.k)}">${MP.esc(s.a.n)}</button>${s.t.al ? `<span class="fr"><span class="bw">from</span> <span class="al">${MP.esc(s.t.al)}</span></span>` : ""}</span>${peak}</span>
        <span class="bar" style="--w:${(100 * s.d) / max}%;--c:${colourOf(s.a)}"><span class="num">${MP.days(s.d)}</span></span></span><span class="yts">${s.t.yt ? MP.ytLink(s.t.yt, s.t.n) : ""}</span></li>`;
    }).join("") : `<li class="empty">${mode === "peak" ? `No song peaked in this range among its quarter's 11 most played, with ${PEAK.minDays} or more days.` : "Nothing on the record in this range."}</li>`;
    glided();
    const k = MP.stretchSrc === "tracks" ? MP.stretchKey : null;
    ol.querySelectorAll("li[data-key]").forEach((li) => li.classList.toggle("stretching", li.dataset.key === k));
    MP.refreshStretch();
  }
  MP.addStretchSource("tracks", {
    label: "Play these tracks", title: "Tracks",
    items: () => shown.filter((s) => s.t.pv != null).map((s) => ({ pv: s.t.pv, a: s.a, n: s.t.n, key: s.a.k + "|" + s.t.n })),
    preview: (keys) => ol.querySelectorAll("li[data-key]").forEach((li) => li.classList.toggle("queued", !!keys && keys.has(li.dataset.key))),
    mark: (k) => ol.querySelectorAll("li[data-key]").forEach((li) => li.classList.toggle("stretching", li.dataset.key === k)),
  });
  let raf = 0;
  MP.on("range", () => { if (visible) { cancelAnimationFrame(raf); raf = requestAnimationFrame(render); } });
  MP.on("detail", () => { byName = null; if (visible) render(); });
});
