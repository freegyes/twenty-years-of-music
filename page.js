(async function () {
  const BASE = window.MP_BASE || "";
  const DATA = BASE + "data/";
  const DAY = 864e5, N = 11, ID = (s) => document.getElementById(s);
  const fmt = d3.format(",");
  const days = (n) => `${fmt(n)} ${n === 1 ? "day" : "days"}`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const LOCAL = /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname);
  let errCount = 0;
  const err = (m) => {
    console.error(m);
    if (!LOCAL || ++errCount > 5) return;
    const p = document.createElement("pre"); p.style.color = "#d03b3b"; p.textContent = m; document.body.append(p);
  };
  window.addEventListener("error", (e) => err("error: " + e.message + " @" + e.lineno));
  window.addEventListener("unhandledrejection", (e) => err("promise: " + ((e.reason && e.reason.stack) || e.reason)));
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let lastInput = "key";
  document.addEventListener("pointerdown", () => (lastInput = "pointer"), true);
  document.addEventListener("keydown", () => (lastInput = "key"), true);
  document.addEventListener("focusin", (e) => {
    const t = e.target;
    if (t && t.dataset) { if (lastInput === "pointer") t.dataset.pf = ""; else delete t.dataset.pf; }
  }, true);
  document.addEventListener("focusout", (e) => { if (e.target && e.target.dataset) delete e.target.dataset.pf; }, true);
  const FAILED = "This part didn't load. Reload the page to try again.";
  const failed = (el) => { if (el) el.innerHTML = `<p class="failed" role="alert">${FAILED}</p>`; };
  const getJSON = (url) => fetch(url, LOCAL ? { cache: "no-store" } : {}).then((r) => { if (!r.ok) throw new Error(url + " " + r.status); return r.json(); });
  const metaB = document.querySelector('meta[name="data-build"]');
  let BUILD = metaB ? metaB.content : null;
  const at = (name) => DATA + name + (BUILD ? "?b=" + encodeURIComponent(BUILD) : "");
  function otherBuild(b) {
    const k = "mp-build-reload-" + b;
    let done = false;
    try { done = sessionStorage.getItem(k) === "1"; sessionStorage.setItem(k, "1"); } catch (e) { done = true; }
    if (!done) location.reload();
    throw new Error(`data from build ${b}, the page holds build ${BUILD}`);
  }
  const sameBuild = async (name, d) => {
    if (!BUILD || !d || !d.build || d.build === BUILD) return d;
    const again = await fetch(at(name), { cache: "reload" }).then((r) => r.json());
    return again.build === BUILD ? again : otherBuild(again.build);
  };
  const getBuilt = (name) => getJSON(at(name)).then((d) => sameBuild(name, d));
  const coreP = getJSON(at("core.json")), bucketsP = getJSON(at("buckets.json")).catch(() => null);
  let c;
  try { c = await coreP; } catch (e) {
    console.error(e);
    document.querySelectorAll("#list .skel").forEach((n) => n.remove());
    failed(ID("ribbon"));
    return;
  }
  BUILD = c.build || BUILD;
  let photos = {}, detail = null, previews = null, covers = null, links = {}, detailFailed = false;
  let detailP = null, restP = null, detailAll = false, firstKeys = null;
  const getDetail = (name) => getBuilt(name).then((d) => (d && d.artists && d.build ? d.artists : d)).catch((e) => { console.error(e); detailFailed = true; return {}; }).then((d) => { if (name === "detail.json") firstKeys = new Set(Object.keys(d)); detail = Object.assign(detail || {}, d); emit("detail"); return detail; });
  const loadDetailFirst = () => (detailP ||= getDetail("detail.json"));
  const loadDetail = () => (restP ||= Promise.all([loadDetailFirst(), getDetail("detail-rest.json")]).then(() => { detailAll = true; emit("detail"); return detail; }));
  const loadDetailOf = (a) => loadDetailFirst().then((d) => (a && !d[a.k] && !detailAll ? loadDetail() : d));
  const loadDetailFor = (id) => (id === "most" ? loadDetailFirst() : loadDetail());
  let linksP = null;
  const loadLinks = () => (linksP ||= getJSON(DATA + "links.json").then((l) => (links = l || {})).catch(() => {}));
  let coversP = null, coversAll = false;
  const addCovers = (v, all) => {
    covers = { albums: (all ? v.albums : covers && covers.albums) || null, artists: Object.assign({}, covers && covers.artists, v.artists) };
    if (all) coversAll = true;
  };
  const standInP = getBuilt("covers-artists.json").then((v) => v && addCovers(v, false)).catch(() => null);
  const loadCovers = () => (coversP ||= getBuilt("covers.json").then((v) => { addCovers(v || {}, true); emit("covers"); return covers; }).catch((e) => { console.error(e); coversP = null; return covers; }));
  const loadPhotos = () => getJSON(BASE + "photos/photos.json").catch(() => ({})).then((p) => (photos = p || {}));
  const photosP = loadPhotos();
  const BK = await bucketsP.then((b) => sameBuild("buckets.json", b)).catch(() => null);
  const Q0 = c.q0, NQ = c.nq, QL = Q0 + NQ - 1;
  const qLabel = (q) => Math.floor(q / 4) + " Q" + ((q % 4) + 1);
  const qi = (q) => q - Q0;
  const yearOf = (i) => Math.floor((i + Q0) / 4);
  const rangeLabel = (r) => (r[0] === r[1] ? qLabel(r[0] + Q0) : `${qLabel(r[0] + Q0)} to ${qLabel(r[1] + Q0)}`);
  const qListen = Float64Array.from(c.listenDays), qArtistDays = Float64Array.from(c.artistDays), qPlays = Float64Array.from(c.plays);
  const artists = c.artists;
  for (const a of artists) {
    const pairs = a.q;
    a.q = new Float64Array(NQ);
    for (let j = 0; j < pairs.length; j += 2) a.q[pairs[j]] = pairs[j + 1];
    a.first = pairs.length ? pairs[0] : 0;
  }
  const byKey = new Map(artists.map((a) => [a.k, a]));
  const sum = (arr, i0, i1) => { let s = 0; for (let i = i0; i <= i1; i++) s += arr[i]; return s; };
  const NAME_MIN = 10;
  const top = (i0, i1) => artists.map((a) => ({ a, d: sum(a.q, i0, i1) })).filter((x) => x.d).sort((x, y) => y.d - x.d || y.a.p - x.a.p).slice(0, N);
  const T = (t, label = t) => `<span class="term" tabindex="0" data-term="${t}">${label}</span>`;
  ID("facts").innerHTML = `<div class="span">${Math.floor(Q0 / 4)} to ${Math.floor(QL / 4)}</div><hr><div><b class="num">${fmt(sum(qPlays, 0, NQ - 1))}</b> ${T("plays")}</div><div><b class="num">${fmt(c.heardCount ?? c.artistCount ?? artists.length)}</b> ${T("artists")}</div><div><b class="num">${fmt(sum(qListen, 0, NQ - 1))}</b> ${T("days with music", "days")}</div>`;
  const parseQ = (s) => { const m = /^(\d{4})Q([1-4])$/.exec(s || ""); return m ? qi(+m[1] * 4 + +m[2] - 1) : null; };
  const presets = [["Last 2 years", 8], ["Last 5 years", 20], ["All 20 years", NQ]];
  const h0 = new URLSearchParams(location.hash.slice(1));
  const OG = new URLSearchParams(location.search).has("og");
  if (OG) document.body.classList.add("og");
  let range = (() => {
    const a = parseQ(h0.get("from")), b = parseQ(h0.get("to"));
    return a != null && b != null && a >= 0 && b >= a && b < NQ ? [a, b] : [NQ - 8, NQ - 1];
  })();
  let picked = null;
  const qStr = (i) => `${yearOf(i)}Q${((i + Q0) % 4) + 1}`;
  const hashExtra = {};
  const extraStr = () => Object.entries(hashExtra).filter(([, v]) => v != null && v !== "").map(([k, v]) => `&${k}=${encodeURIComponent(v)}`).join("");
  const hashNow = (withArtist = true) => `#from=${qStr(range[0])}&to=${qStr(range[1])}${picked && withArtist ? "&a=" + encodeURIComponent(picked.k) : ""}${ribMode === "mix" ? "&rib=mix" : ""}${extraStr()}`;
  const setHash = (push) => {
    const h = hashNow();
    if (push && typeof push === "object") { if (h !== location.hash) history.pushState(push, "", h); }
    else if (h !== location.hash) history.replaceState(history.state, "", h);
  };
  const subs = {};
  const on = (t, f) => (subs[t] ||= []).push(f);
  const emit = (t, ...args) => (subs[t] || []).forEach((f) => { try { f(...args); } catch (e) { err(t + " handler: " + (e.stack || e)); } });
  const tip = ID("tip");
  const showTip = (e, html) => {
    if (html != null) tip.innerHTML = html;
    tip.style.display = "block";
    const r = tip.getBoundingClientRect();
    let x = e.clientX + 16, y = e.clientY + 16;
    if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 16;
    let floor = innerHeight - 8;
    for (const el of document.querySelectorAll("#transport.show, #story:not([hidden])")) { const b = el.getBoundingClientRect(); if (b.height && b.bottom >= innerHeight - 2) floor = Math.min(floor, b.top - 8); }
    if (y + r.height > floor) y = e.clientY - r.height - 12 >= 8 ? e.clientY - r.height - 12 : floor - r.height;
    tip.style.left = Math.max(8, x) + "px"; tip.style.top = Math.max(8, y) + "px";
  };
  let M_touch = "mouse";
  window.addEventListener("pointerdown", (e) => (M_touch = e.pointerType || "mouse"), true);
  let tipTimer = 0;
  let tipAnchor = null, tipAt = null;
  const hideTip = () => { clearTimeout(tipTimer); tip.style.display = "none"; tip.style.visibility = ""; tipAnchor = null; };
  const tapTip = (e, html) => {
    showTip(e, html); clearTimeout(tipTimer); tip.style.visibility = "";
    const el = e.target && e.target.nodeType === 1 ? e.target : null;
    tipAnchor = el;
    if (el) { const r = el.getBoundingClientRect(); tipAt = [e.clientX - r.left, e.clientY - r.top]; }
  };
  addEventListener("scroll", () => {
    if (!tipAnchor || tip.style.display !== "block") return;
    if (!tipAnchor.isConnected) return hideTip();
    const r = tipAnchor.getBoundingClientRect(), off = r.bottom < 0 || r.top > innerHeight;
    tip.style.visibility = off ? "hidden" : "";
    if (!off) showTip({ clientX: r.left + tipAt[0], clientY: r.top + tipAt[1] }, null);
  }, { passive: true });
  document.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch" && !e.target.closest("svg, img.cover, .ph, .term")) hideTip(); }, true);
  const TERMS = {
    "days with music": "Days with at least one play, from any source. Days the logs caught, not every day I listened.",
    "artist-days": "One artist on one day. Three artists played on the same day make three artist-days.",
    "first heard": "The quarter of the first play, however brief.",
    "arrived": "The first of 3 days played within 30 days of listening.",
    "plays": "One listen to one track, from four sources: Last.fm scrobbles, July 2006 to September 2026; YouTube music videos, September 2011 to September 2026; Spotify, December 2013 to July 2026; YouTube Music, May 2020 to September 2026. They were merged into one list and cleaned during the analysis: a play two sources logged counts once, double scrobbles and unattended runs were dropped, Spotify plays under 30 seconds and YouTube Music tracks skipped within 30 seconds were left out, and spellings of one artist or song were folded together. Not in it: records, CDs, concerts, radio, or anything before 2006.",
    "artists": c.heardCount != null
      ? `Every artist I played at least once. The page names the ${fmt(artists.length)} played on 10 days or more; the rest are only counted.`
      : "Every artist played on 3 days or more. The page names those with 10 days or more.",
    "strongest year": "The calendar year with the most days with this artist.",
  };
  const defsBox = document.createElement("div");
  defsBox.hidden = true; document.body.append(defsBox);
  const defId = (t) => "def-" + t.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const defEl = (t) => { let d = document.getElementById(defId(t)); if (!d) { d = document.createElement("span"); d.id = defId(t); defsBox.append(d); } d.textContent = TERMS[t] || ""; return d.id; };
  const term = (t) => `<span class="term" tabindex="0" data-term="${esc(t)}" aria-describedby="${defEl(t)}">${esc(t)}</span>`;
  const defineTerm = (t, text) => { TERMS[t] = text; defEl(t); };
  document.querySelectorAll(".term:not([aria-describedby])").forEach((el) => el.setAttribute("aria-describedby", defEl(el.dataset.term)));
  const termTip = (el) => `<b>${esc(el.dataset.term)}</b><br><span class="k">${esc(TERMS[el.dataset.term] || "")}</span>`;
  document.addEventListener("pointermove", (e) => { const t = e.target.closest && e.target.closest(".term"); if (t && e.pointerType !== "touch") showTip(e, termTip(t)); });
  document.addEventListener("pointerout", (e) => { const t = e.target.closest && e.target.closest(".term"); if (t && e.pointerType !== "touch" && !t.contains(e.relatedTarget)) hideTip(); });
  document.addEventListener("click", (e) => { const t = e.target.closest && e.target.closest(".term"); if (!t || M_touch !== "touch") return; if (tip.style.display === "block" && tipAnchor && t.contains(tipAnchor)) hideTip(); else tapTip(e, termTip(t)); });
  document.addEventListener("focusin", (e) => { const t = e.target.closest && e.target.closest(".term"); if (t && t.matches(":focus-visible")) { const r = t.getBoundingClientRect(); showTip({ clientX: r.left, clientY: r.bottom }, termTip(t)); } });
  document.addEventListener("focusout", (e) => { if (e.target.closest && e.target.closest(".term")) hideTip(); });
  const HINTS = {
    lfm: ["Last.fm", "A service that logs what you listen to. Click to open in a new tab."],
    needle: ["Drop the needle", "Lands on a random stretch of my listening, a quarter to three years long."],
  };
  const ABOUT = { label: "What's this?", text: "I signed up to Last.fm in 2006 and kept logging. Twenty years on, I wanted to read the trail on my own terms.", href: null };
  if (ABOUT.href) { HINTS.about = [ABOUT.label, ABOUT.text]; ID("about").innerHTML = `<a href="${esc(ABOUT.href)}" data-hint="about">${esc(ABOUT.label)}</a>`; }
  else { TERMS[ABOUT.label] = ABOUT.text; ID("about").innerHTML = term(ABOUT.label); }
  const hintTip = (el) => { const h = HINTS[el.dataset.hint]; return h ? `<b>${esc(h[0])}</b><br><span class="k">${esc(h[1])}</span>` : null; };
  document.addEventListener("pointermove", (e) => { const t = e.target.closest && e.target.closest("[data-hint]"); if (t && e.pointerType !== "touch" && hintTip(t)) showTip(e, hintTip(t)); });
  document.addEventListener("pointerout", (e) => { const t = e.target.closest && e.target.closest("[data-hint]"); if (t && !t.contains(e.relatedTarget)) hideTip(); });
  document.addEventListener("focusin", (e) => { const t = e.target.closest && e.target.closest("[data-hint]"); if (t && t.matches(":focus-visible") && hintTip(t)) { const r = t.getBoundingClientRect(); showTip({ clientX: r.left, clientY: r.bottom }, hintTip(t)); } });
  document.addEventListener("focusout", (e) => { if (e.target.closest && e.target.closest("[data-hint]")) hideTip(); });
  const barWidth = (xs) => Math.max(0.8, xs(1) - xs(0) - (xs(1) - xs(0) > 4 ? 1 : 0.3));
  const pct = (v) => (v >= 0.995 ? "100%" : v > 0 && v < 0.005 ? "under 1%" : Math.round(v * 100) + "%");
  function yearAxis(s, xs, y0, W) {
    const ax = s.append("g").attr("class", "axis").attr("transform", `translate(0,${y0})`);
    const step = W < 500 ? 4 : W < 800 ? 2 : 1;
    let last = -1e9;
    for (let yr = Math.floor(Q0 / 4); yr <= Math.floor(QL / 4); yr++) {
      const wx = xs(Math.max(0, qi(yr * 4)));
      ax.append("line").attr("x1", wx).attr("x2", wx).attr("y2", 4);
      if (yr * 4 >= Q0 && yr % step === 0 && wx + 30 < W && wx - last > 36) { ax.append("text").attr("x", wx + 2).attr("y", 14).text(yr); last = wx; }
    }
    return ax;
  }
  function glide(box, key = (el) => el, fadeIn = false) {
    const before = new Map();
    if (!still.matches) for (const el of box.children) before.set(key(el), el.getBoundingClientRect().top);
    return () => {
      for (const el of box.children) {
        const old = before.get(key(el)), now = el.getBoundingClientRect().top;
        if (old == null) { if (fadeIn && before.size) el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 }); }
        else if (Math.abs(old - now) > 1) el.animate([{ transform: `translateY(${old - now}px)` }, { transform: "none" }], { duration: 260, easing: "cubic-bezier(.2,.7,.2,1)" });
      }
    };
  }
  const squareInto = (cv, im) => { const s = Math.min(im.naturalWidth, im.naturalHeight); cv.getContext("2d").drawImage(im, (im.naturalWidth - s) / 2, (im.naturalHeight - s) / 2, s, s, 0, 0, cv.width, cv.height); };
  function quarterBars(g, series, xs, y, H, cls = "") {
    const bw = barWidth(xs);
    g.selectAll("rect").data(Array.from(series)).join("rect")
      .attr("class", (d, i) => "q " + cls + (i >= range[0] && i <= range[1] ? " in" : ""))
      .attr("x", (d, i) => xs(i)).attr("width", bw)
      .attr("y", (d) => (d ? Math.min(H - 1, y(d)) : H)).attr("height", (d) => (d ? Math.max(1, H - y(d)) : 0));
  }
  const markRange = (g) => g.selectAll("rect.q").classed("in", function (d, i) { const q = this.__qi != null ? this.__qi : i; return q >= range[0] && q <= range[1]; });
  const host = ID("ribbon");
  const RISE_IN = 8, RISE_STEP = 8, RISE = (NQ - RISE_IN) * RISE_STEP + 300;
  const riseOrder = (q) => (q >= NQ - RISE_IN ? -40 : NQ - 1 - RISE_IN - q);
  let riseAt = null;
  {
    const st = [...host.querySelectorAll(".rib-static")].find((n) => n.getBoundingClientRect().width);
    const r0 = st && st.querySelector("rect");
    const an = r0 && r0.getAnimations ? r0.getAnimations()[0] : null;
    if (an && an.currentTime != null && an.currentTime < RISE) riseAt = performance.now() - an.currentTime;
    host.querySelectorAll(".rib-static").forEach((n) => n.remove());
  }
  const svg = d3.select(host).append("svg").attr("role", "img").attr("aria-label", "Listening per quarter over twenty years, with the selected range");
  const H = innerWidth < 600 ? 56 : 80, ML = 2, MR = 2;
  let x, brush, gB, gBars, yRib, gPick;
  function drawBars() {
    if (!gBars) return;
    gBars.selectAll("*").remove();
    if (ribMode === "mix" && qB) drawMix(gBars, x, yRib);
    else quarterBars(gBars, qArtistDays, x, yRib, H);
    const gone = riseAt == null ? RISE : performance.now() - riseAt;
    svg.classed("rib-rise", gone < RISE);
    if (gone < RISE) {
      svg.style("--ro", Math.round(gone) + "ms");
      gBars.selectAll("rect.q").each(function (d, i) { this.style.setProperty("--i", String(riseOrder(this.__qi != null ? this.__qi : i))); });
      setTimeout(() => svg.classed("rib-rise", false), RISE - gone + 50);
    }
  }
  function draw() {
    const width = host.clientWidth || 600;
    svg.attr("viewBox", `0 0 ${width} ${H + 18}`).attr("height", H + 18);
    svg.selectAll("*").remove();
    x = d3.scaleLinear().domain([0, NQ]).range([ML, width - MR]);
    const y = d3.scaleLinear().domain([0, d3.max(qArtistDays)]).range([H, 2]);
    yRib = y;
    gBars = svg.append("g");
    drawBars();
    yearAxis(svg, x, H, width);
    brush = d3.brushX().extent([[ML, 0], [width - MR, H]]).handleSize(innerWidth < 600 ? 28 : 12).filter(brushFilter).on("brush end", onBrush);
    gB = svg.append("g").call(brush).style("touch-action", "pan-y");
    gB.selectAll(".grip").data(["w", "e"]).join("rect").attr("class", "grip").attr("width", 8).attr("height", 24).attr("rx", 4);
    gB.call(brush.move, [x(range[0]), x(range[1] + 1)]);
    gPick = svg.insert("g", () => gB.node()).attr("class", "pick");
    drawPick();
    drawRange2();
    svg.on("pointermove", (e) => {
      if (e.pointerType === "touch" || e.buttons) return hideTip();
      const [px] = d3.pointer(e, svg.node());
      const i = Math.max(0, Math.min(NQ - 1, Math.floor(x.invert(px))));
      showTip(e, quarterTip(i) + RIB_HINT);
    }).on("pointerleave", (e) => { if (e.pointerType !== "touch") hideTip(); });
    emit("draw", { width, x });
  }
  const TOPQ = Math.max(1, ...artists.map((a) => Math.max(0, ...a.q)));
  function drawPick() {
    if (!gPick) return;
    gPick.selectAll("*").remove();
    const cap = ID("pickcap");
    cap.hidden = !picked;
    if (!picked) return;
    const a = picked;
    const topV = TOPQ, ticks = [25, 50].filter((t) => t <= topV);
    const yy = d3.scaleLinear().domain([0, topV]).range([H, 16]);
    const col = bucketOf(a) == null ? "var(--ink)" : bucketVar(bucketOf(a));
    gPick.style("--pk", col);
    const pts = [];
    a.q.forEach((d, i) => { pts.push([x(i), yy(d)], [x(i + 1), yy(d)]); });
    gPick.append("path").attr("class", "contour").attr("d", d3.line()(pts));
    const xr = x.range()[1] - 0.5;
    gPick.append("line").attr("class", "yax").attr("x1", xr).attr("x2", xr).attr("y1", yy(0)).attr("y2", yy(topV));
    for (const t of ticks) {
      gPick.append("line").attr("class", "yax").attr("x1", xr - 4).attr("x2", xr).attr("y1", yy(t)).attr("y2", yy(t));
      gPick.append("text").attr("class", "ylab").attr("x", xr - 6).attr("y", yy(t) + 3.5).attr("text-anchor", "end").text(t);
    }
    {
      let pk = 0;
      a.q.forEach((d, i) => { if (d > a.q[pk]) pk = i; });
      gPick.append("text").attr("class", "ylab nm").datum(x(pk + 0.5)).attr("y", Math.max(11, yy(a.q[pk]) - 4)).text(a.n);
      placeName();
    }
    cap.style.setProperty("--pk", col);
    cap.innerHTML = `<i aria-hidden="true"></i>${esc(a.n)}<span class="pc-long">: days per quarter, on the scale at the right</span>`;
  }
  function placeName() {
    const t = gPick && gPick.select("text.nm");
    if (!t || t.empty()) return;
    const px = t.datum(), w = t.node().getComputedTextLength(), lo = x.range()[0] + 2, hi = x.range()[1] - 34;
    const edges = [x(range[0]), x(range[1] + 1)], CLEAR = 7;
    const span = (at, anchor) => (anchor === "start" ? [at, at + w] : [at - w, at]);
    const clear = ([s, e]) => s >= lo && e <= hi && edges.every((h) => e < h - CLEAR || s > h + CLEAR);
    const near = px > x.range()[1] * 0.7 ? [[px - 4, "end"], [px + 4, "start"]] : [[px + 4, "start"], [px - 4, "end"]];
    const outside = px > (edges[0] + edges[1]) / 2 ? [[edges[1] + CLEAR + 2, "start"], [edges[0] - CLEAR - 2, "end"]] : [[edges[0] - CLEAR - 2, "end"], [edges[1] + CLEAR + 2, "start"]];
    const spots = near.concat(outside, [[lo, "start"], [hi, "end"]]);
    const [at, anchor] = spots.find(([s, an]) => clear(span(s, an))) || near[0];
    t.attr("x", at).attr("text-anchor", anchor);
  }
  let range2 = null, r2 = { show: false, drag: false, onChange: null }, br2 = null, gB2 = null;
  function drawRange2() {
    svg.selectAll(".r2").remove();
    gB2 = null;
    if (!range2 || !r2.show || !gB) return;
    if (!r2.drag) {
      svg.insert("rect", () => gB.node()).attr("class", "r2 fixed").attr("x", x(range2[0])).attr("width", x(range2[1] + 1) - x(range2[0])).attr("y", 0.75).attr("height", H - 1.5);
      return;
    }
    br2 = d3.brushX().extent([[ML, 0], [x.range()[1], H]]).handleSize(innerWidth < 600 ? 28 : 12).on("brush end", (e) => {
      if (!e.selection || !e.sourceEvent) return;
      const r = snap(e.selection);
      if (e.type === "end") gB2.call(br2.move, [x(r[0]), x(r[1] + 1)]);
      if (r[0] === range2[0] && r[1] === range2[1]) return;
      range2 = r;
      if (r2.onChange) r2.onChange(range2);
    });
    gB2 = svg.append("g").attr("class", "r2 drag").call(br2).style("touch-action", "pan-y");
    gB2.select(".overlay").attr("pointer-events", "none");
    gB2.selectAll(".grip").data(["w", "e"]).join("rect").attr("class", "grip").attr("width", 8).attr("height", 24).attr("rx", 4);
    br2.on("brush.grips", (e) => { if (e.selection) { gB2.selectAll(".grip").attr("x", (d) => (d === "w" ? e.selection[0] : e.selection[1]) - 4).attr("y", H / 2 - 12); fitHandles(gB2, e.selection); } });
    gB2.call(br2.move, [x(range2[0]), x(range2[1] + 1)]);
  }
  const RIB_HINT = `<div class="tiphint">Drag the window or its edges · <kbd>←</kbd> <kbd>→</kbd> move it, with <kbd>shift</kbd> resize it</div>`;
  const RIB_HINT_TOUCH = `<div class="tiphint">Drag the window or its edges</div>`;
  host.addEventListener("focus", () => { if (host.matches(":focus-visible")) { const r = host.getBoundingClientRect(); showTip({ clientX: r.left, clientY: r.bottom - 8 }, `<b>${rangeLabel(range)}</b>${RIB_HINT}`); } });
  host.addEventListener("blur", hideTip);
  host.addEventListener("keydown", (e) => { if (e.key.startsWith("Arrow")) hideTip(); });
  const quarterTip = (i) => `<b>${qLabel(i + Q0)}</b><br>${fmt(qListen[i])} <span class="k">days with music</span><br>${fmt(qArtistDays[i])} <span class="k">artist-days</span>${genreLine(i)}${picked ? `<br>${days(picked.q[i])} <span class="k">with ${esc(picked.n)}</span>` : ""}`;
  const snap = (s) => {
    let a = Math.round(x.invert(s[0])), b = Math.round(x.invert(s[1])) - 1;
    a = Math.max(0, Math.min(NQ - 1, a)); b = Math.max(a, Math.min(NQ - 1, b));
    return [a, b];
  };
  const placeGrips = (s) => { gB.selectAll(".grip").attr("x", (d) => (d === "w" ? s[0] : s[1]) - 4).attr("y", H / 2 - 12); fitHandles(gB, s); };
  const coarseMQ = matchMedia("(pointer: coarse)");
  function fitHandles(g, s) {
    if (!g || !s || !coarseMQ.matches) return;
    const inside = Math.max(0, Math.min(6, (s[1] - s[0]) / 4)), out = 14;
    g.select(".handle--w").attr("x", s[0] - out).attr("width", out + inside);
    g.select(".handle--e").attr("x", s[1] - inside).attr("width", out + inside);
  }
  let touchUpAt = -1e9;
  for (const t of ["touchstart", "touchmove", "touchend", "touchcancel"])
    svg.node().addEventListener(t, (e) => { if (e.target.classList && e.target.classList.contains("overlay")) e.stopPropagation(); }, { capture: true, passive: true });
  function brushFilter(e) {
    if (e.type === "mousedown" && performance.now() - touchUpAt < 800) return false;
    return !e.ctrlKey && !e.button;
  }
  function tapQuarter(px, pt, touch) {
    const i = Math.max(0, Math.min(NQ - 1, Math.floor(x.invert(px))));
    if (touch) {
      const len = range[1] - range[0], a = Math.max(0, Math.min(NQ - 1 - len, i - Math.floor(len / 2)));
      setRange([a, a + len], { user: true });
    } else setRange([i, i], { user: true });
    if (touch) tapTip(pt, quarterTip(i) + RIB_HINT_TOUCH);
  }
  host.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch" || !e.target.classList.contains("overlay")) return;
    const [px0] = d3.pointer(e, svg.node()), x0 = e.clientX, y0 = e.clientY;
    let drawing = false, gone = false;
    const move = (m) => {
      if (m.pointerId !== e.pointerId || gone) return;
      const dx = m.clientX - x0, dy = m.clientY - y0;
      if (!drawing && Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) drawing = true;
      if (!drawing) return;
      const [px] = d3.pointer(m, svg.node()), lo = x.range()[0], hi = x.range()[1];
      const s = [Math.max(lo, Math.min(px0, px)), Math.min(hi, Math.max(px0, px))];
      gB.call(brush.move, s);
      const r = snap(s);
      if (r[0] !== range[0] || r[1] !== range[1]) { range = r; userRange = true; hideTip(); cancelAnimationFrame(raf); raf = requestAnimationFrame(render); }
    };
    const end = (u) => {
      if (u.pointerId !== e.pointerId) return;
      removeEventListener("pointermove", move); removeEventListener("pointerup", end); removeEventListener("pointercancel", end);
      touchUpAt = performance.now();
      if (u.type === "pointercancel") gone = true;
      if (drawing) { gB.call(brush.move, [x(range[0]), x(range[1] + 1)]); settleSoon(); }
      else if (!gone && Math.abs(u.clientX - x0) < 10 && Math.abs(u.clientY - y0) < 10) tapQuarter(px0, u, true);
    };
    addEventListener("pointermove", move); addEventListener("pointerup", end); addEventListener("pointercancel", end);
  });
  if (coarseMQ.matches) {
    let seen = false;
    try { seen = sessionStorage.getItem("ribhint") === "1"; } catch (e) {}
    const io = !seen && "IntersectionObserver" in window && new IntersectionObserver(([en]) => {
      if (!en.isIntersecting || !x || document.body.classList.contains("sheet-open")) return;
      io.disconnect();
      try { sessionStorage.setItem("ribhint", "1"); } catch (e) {}
      const hint = document.createElement("div");
      hint.className = "rhint"; hint.setAttribute("aria-hidden", "true"); hint.textContent = "Drag the window or its edges";
      host.append(hint);
      const a = x(range[0]), b = x(range[1] + 1), w = hint.offsetWidth, hw = host.clientWidth, GAP = 8;
      const left = a - GAP - w >= 0 ? a - GAP - w : b + GAP + w <= hw ? b + GAP : Math.max(0, Math.min(hw - w, (a + b) / 2 - w / 2));
      hint.style.left = left + "px";
      hint.style.top = H - hint.offsetHeight / 2 + 6 + "px";
      const go = () => { hint.classList.add("out"); setTimeout(() => hint.remove(), 400); host.removeEventListener("pointerdown", go); rhintGo = null; };
      rhintGo = go;
      host.addEventListener("pointerdown", go);
      setTimeout(go, 4500);
    }, { threshold: 1 });
    if (io) io.observe(host);
  }
  let rhintGo = null;
  on("panel", (a) => { if (a && rhintGo) rhintGo(); });
  let raf = 0;
  function onBrush(e) {
    if (!e.selection) {
      if (e.sourceEvent && e.sourceEvent.type !== "keydown") {
        const se = e.sourceEvent, pt = se.changedTouches && se.changedTouches.length ? se.changedTouches[0] : se;
        const [px] = d3.pointer(pt, svg.node());
        if (!isFinite(px)) { gB.call(brush.move, [x(range[0]), x(range[1] + 1)]); return; }
        tapQuarter(px, pt, pt !== se || se.pointerType === "touch");
      } else gB.call(brush.move, [x(range[0]), x(range[1] + 1)]);
      return;
    }
    placeGrips(e.selection);
    if (!e.sourceEvent) return;
    hideTip();
    const r = snap(e.selection);
    if (e.type === "end") { gB.call(brush.move, [x(r[0]), x(r[1] + 1)]); settleSoon(); }
    if (r[0] === range[0] && r[1] === range[1]) return;
    range = r;
    userRange = true;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(render);
  }
  function setRange(r, opts = {}) { range = r; if (opts.user) userRange = true; gB.call(brush.move, [x(r[0]), x(r[1] + 1)]); render(); }
  let userRange = false, inBurst = false, burstT = 0;
  const rangeHash = () => {
    if (!userRange) return setHash();
    userRange = false;
    setHash(inBurst ? undefined : { range: 1 });
    inBurst = true;
    clearTimeout(burstT); burstT = setTimeout(() => (inBurst = false), 700);
  };
  const settleSoon = () => requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(burstT); inBurst = false; }));
  function nudge(d, resize) {
    let [a, b] = range;
    if (resize) b = Math.max(a, Math.min(NQ - 1, b + d));
    else { const len = b - a; a = Math.max(0, Math.min(NQ - 1 - len, a + d)); b = a + len; }
    if (a !== range[0] || b !== range[1]) setRange([a, b], { user: true });
  }
  const typing = (t) => t && (t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable ||
    (t.tagName === "INPUT" && !/^(checkbox|radio|button|submit|reset|range|color)$/i.test(t.type)));
  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || typing(e.target)) return;
    const k = e.key.toLowerCase();
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); nudge(e.key === "ArrowLeft" ? -1 : 1, e.shiftKey); }
  });
  let lastW = 0;
  new ResizeObserver(() => requestAnimationFrame(() => { if (Math.abs(host.clientWidth - lastW) > 2) { lastW = host.clientWidth; draw(); } })).observe(host);
  const fig = ID("ribbon-fig");
  new ResizeObserver(() => requestAnimationFrame(() => {
    fig.style.setProperty("--fig-hide", fig.querySelector(".tabline").offsetTop + "px");
    padTop();
  })).observe(fig);
  function padTop() { document.documentElement.style.scrollPaddingTop = (getComputedStyle(fig).position === "sticky" ? fig.offsetHeight : 0) + 8 + "px"; }
  addEventListener("resize", padTop);
  const tuckMQ = matchMedia("(max-width: 600px), (max-height: 500px)");
  let lastY = scrollY;
  const tuck = (on) => fig.classList.toggle("tucked", on && tuckMQ.matches && !document.body.classList.contains("sheet-open"));
  addEventListener("scroll", () => {
    const y = scrollY, dy = y - lastY;
    if (Math.abs(dy) < 6) return;
    lastY = y;
    const stuck = fig.previousElementSibling.getBoundingClientRect().bottom < 0;
    tuck(dy > 0 && stuck);
  }, { passive: true });
  fig.addEventListener("focusin", () => tuck(false));
  tuckMQ.addEventListener("change", () => tuck(false));
  const pre = ID("presets");
  for (const [label, len] of presets) {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = label; b.dataset.len = len;
    b.onclick = () => { setRange([NQ - len, NQ - 1], { user: true }); settleSoon(); };
    pre.append(b);
  }
  const needle = document.createElement("button");
  needle.type = "button"; needle.className = "needle"; needle.textContent = "Drop the needle"; needle.dataset.hint = "needle";
  needle.onclick = () => {
    const len = 1 + Math.floor(Math.random() * 12);
    const a = Math.floor(Math.random() * (NQ - len + 1));
    setRange([a, a + len - 1], { user: true });
    settleSoon();
  };
  pre.append(needle);
  const stretchBtn = document.createElement("button");
  stretchBtn.type = "button"; stretchBtn.className = "stretchbtn"; stretchBtn.innerHTML = `<span class="lbl"></span><span class="cnt num" hidden></span>`;
  const setLbl = (mark, text) => { stretchBtn.querySelector(".lbl").innerHTML = `<i class="gl gl-${mark}" aria-hidden="true"></i>${esc(text)}`; };
  const stretchStop = document.createElement("button");
  stretchStop.type = "button"; stretchStop.className = "stretchstop"; stretchStop.hidden = true;
  stretchStop.innerHTML = `<span aria-hidden="true"></span>`;
  stretchStop.onclick = () => { hideTip(); stop(); };
  stretchStop.addEventListener("pointermove", (e) => { if (e.pointerType !== "touch" && stretch) showTip(e, `<span class="k">Stop the stretch from ${esc(stretch.label)}</span>`); });
  stretchStop.addEventListener("pointerleave", hideTip);
  const stretchCtl = document.createElement("span");
  stretchCtl.className = "stretchctl";
  stretchCtl.append(stretchStop, stretchBtn);
  const sources = {};
  const curSourceId = () => (sources[current] ? current : "most");
  const curSource = () => sources[curSourceId()];
  const buttonLabel = () => curSource().label;
  const sameStretch = () => !!stretch && stretch.r[0] === range[0] && stretch.r[1] === range[1] && stretch.src === curSourceId();
  const stopsHere = () => !!stretch && sameStretch();
  const stretchMode = () => {
    if (!stretch || playing == null) return "play";
    if (!stopsHere()) return "play";
    return paused ? "resume" : "stop";
  };
  function syncStretchBtn() {
    const mode = stretchMode(), audible = !!stretch && playing != null && !paused;
    stretchBtn.classList.toggle("stopping", mode === "stop");
    setLbl(mode === "stop" ? "stop" : "play", mode === "stop" ? "Stop" : mode === "resume" ? "Resume" : buttonLabel());
    stretchBtn.querySelector(".cnt").hidden = mode !== "play";
    stretchStop.hidden = !(audible && mode === "play");
    if (stretch) stretchStop.setAttribute("aria-label", `Stop the stretch playing from ${stretch.label}`);
    if (mode !== "play") { stretchBtn.disabled = false; stretchBtn.setAttribute("aria-label", mode === "stop" ? `Stop the stretch playing from ${stretch.label}` : `Resume the stretch from ${stretch.label}`); previewStretch(false); }
    else countStretch(true);
  }
  stretchBtn.onclick = () => {
    hideTip(); previewStretch(false);
    const mode = stretchMode();
    if (mode === "stop") stop(); else if (mode === "resume") toggle(); else { waitOn(stretchBtn); playStretch(); }
  };
  let previewOn = false;
  async function previewStretch(onOff, fromKey, srcId) {
    previewOn = onOff;
    if (onOff) await loadDetailFor(srcId || curSourceId());
    const src = srcId ? sources[srcId] : curSource();
    let items = onOff && previewOn ? src.items() : null;
    if (items && fromKey) { const j = items.findIndex((it) => it.key === fromKey); if (j > 0) items = items.slice(j); }
    const keys = items ? new Set(items.map((it) => it.key)) : null;
    document.body.classList.toggle("stretch-preview", !!keys && !fromKey);
    for (const s of Object.values(sources)) s.preview(s === src ? keys : null);
  }
  stretchBtn.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch" && stretchMode() === "play") previewStretch(true); });
  stretchBtn.addEventListener("pointerleave", () => previewStretch(false));
  stretchBtn.addEventListener("focus", () => { if (stretchBtn.matches(":focus-visible") && stretchMode() === "play") previewStretch(true); });
  stretchBtn.addEventListener("blur", () => previewStretch(false));
  const countStretch = (fromSync) => { if (!fromSync && stretch) return syncStretchBtn();
    if (!detail || (!detailAll && curSourceId() !== "most")) { if (stretchMode() === "play") setLbl("play", buttonLabel()); stretchBtn.querySelector(".cnt").hidden = true; stretchBtn.setAttribute("aria-label", buttonLabel()); return; }
    const n = curSource().items().length; if (stretchMode() === "play") setLbl("play", buttonLabel()); stretchBtn.querySelector(".cnt").textContent = n ? String(n) : ""; stretchBtn.querySelector(".cnt").hidden = !n; stretchBtn.disabled = !n; stretchBtn.setAttribute("aria-label", n ? `${buttonLabel()}: ${n} clips` : `${buttonLabel()}: no clips in this range`); if (previewOn) previewStretch(true); };
  ID("range").after(stretchCtl);
  let ribMode = h0.get("rib") === "mix" && BK ? "mix" : "plain";
  const NB = BK ? BK.buckets.length : 0;
  const qB = BK ? Array.from({ length: NQ }, () => new Float64Array(NB)) : null;
  if (BK) for (const a of artists) { const e = BK.artists[a.k]; if (!e || e.m == null) continue; a.q.forEach((v, i) => { if (v) qB[i][e.m] += v; }); }
  if (BK && BK.others) BK.others.forEach((row, i) => row.forEach((v, m) => { qB[i][m] += v; }));
  function drawMix(g, xs, y) {
    const bw = barWidth(xs);
    for (let i = 0; i < NQ; i++) {
      const tot = qArtistDays[i]; if (!tot) continue;
      let top = H; const full = H - y(tot);
      const seg = (h, fill, cls) => { if (h <= 0) return; const r = g.append("rect").attr("class", "q g " + cls).attr("x", xs(i)).attr("width", bw).attr("y", top - h).attr("height", h).style("fill", fill).node(); r.__qi = i; top -= h; };
      let known = 0;
      for (let m = 0; m < NB; m++) { const h = full * (qB[i][m] / tot); known += qB[i][m]; seg(h, `var(--b${m})`, ""); }
      seg(full * Math.max(0, 1 - known / tot), "var(--nogenre)", "unk");
    }
    markRange(g);
  }
  const genreLine = (i) => {
    if (!BK || ribMode === "plain") return "";
    const tot = qArtistDays[i] || 1;
    const parts = Array.from(qB[i], (v, m) => [v, m]).filter((p) => p[0]).sort((p, q) => q[0] - p[0]).slice(0, 3);
    const known = qB[i].reduce((s, v) => s + v, 0);
    return parts.map(([v, m]) => `<br><i class="sw" style="background:var(--b${m})"></i>${esc(BK.buckets[m])} <span class="k">${Math.round((100 * v) / tot)}%</span>`).join("") +
      `<br><i class="sw" style="background:var(--nogenre)"></i><span class="k">no genre ${Math.round(100 * (1 - known / tot))}%</span>`;
  };
  const mixBox = ID("mix");
  mixBox.checked = ribMode === "mix";
  mixBox.onchange = () => { ribMode = mixBox.checked ? "mix" : "plain"; syncSeg(); drawBars(); setHash(); emit("mix", ribMode === "mix"); };
  const syncSeg = () => { document.body.classList.toggle("rib-mix", ribMode === "mix"); };
  if (BK) ID("mixwrap").hidden = false;
  const initials = (n) => n.replace(/^the\s+/i, "").split(/\s+/).slice(0, 2).map((s) => s[0]).join("").toUpperCase();
  const artistCover = (a, big) => { const c = covers && covers.artists && covers.artists[a.k]; return c && c.rg ? `https://coverartarchive.org/release-group/${c.rg}/front-${big ? 500 : 250}` : null; };
  const photoHTML = (a, cls) => {
    const p = photos[a.k], cv = !p && artistCover(a, cls === "big" || cls === "mag");
    const pf = p && (cls === "big" || cls === "mag" || !p.small ? p.file : p.small);
    const img = p ? `<img src="${esc(/^(https?:|\/)/.test(pf) ? pf : BASE + pf)}" alt="" decoding="async">` : cv ? `<img src="${esc(cv)}" alt="" referrerpolicy="no-referrer">` : esc(initials(a.n));
    return `<div class="ph ${cls || ""}${cv ? " cv" : ""}">${img}</div>`;
  };
  const where = (p) => { const s = String(p.source || ""); return /flickr\.com/.test(s) ? "Flickr" : /wikimedia\.org|wikipedia\.org/.test(s) ? "Wikimedia Commons" : (s.match(/^https?:\/\/(?:www\.)?([^/]+)/) || [])[1] || ""; };
  const creditHTML = (a) => { const p = photos[a.k]; const c = !p && covers && covers.artists && covers.artists[a.k];
    if (c && c.rg) return `Album cover: ${esc(c.album || "")}, from the Cover Art Archive`;
    const ln = (href, text) => (href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${text}</a>` : text);
    return p ? `Photo: ${where(p) ? esc(p.credit || "uncredited") : ln(p.source, esc(p.credit || "uncredited"))}, ${ln(p.licenceUrl, esc(p.licence || ""))}${where(p) ? ", " + ln(p.source, esc(where(p))) : ""}` : ""; };
  const bucketOf = (a) => (BK && BK.artists[a.k] ? BK.artists[a.k].m : null);
  const bucketVar = (m) => (m == null ? "var(--axis)" : `var(--b${m})`);
  const shadeCache = new Map();
  function tagColour(t) {
    const info = BK && BK.tags[t];
    if (!info) return "var(--axis)";
    if (info[0] == null) return "var(--muted)";
    const dark = matchMedia("(prefers-color-scheme: dark)").matches, key = t + dark;
    if (shadeCache.has(key)) return shadeCache.get(key);
    const base = d3.lab(getComputedStyle(document.documentElement).getPropertyValue(`--b${info[0]}`).trim());
    const i = info[1], step = i === 0 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 7;
    base.l = Math.max(25, Math.min(85, base.l + Math.max(-21, Math.min(21, step))));
    const c = base.formatHex();
    shadeCache.set(key, c);
    return c;
  }
  const tagsHTML = (a, cls = "tags") => {
    const e = BK && BK.artists[a.k];
    if (!e) return `<span class="${cls} none">no genre tags yet</span>`;
    return `<span class="${cls}">${e.t.map((t) => `<span class="tag"><i style="background:${tagColour(t)}"></i>${esc(t)}</span>`).join("")}</span>`;
  };
  const magnify = (e, a) => showTip(e,
    `${photoHTML(a, "mag")}<div class="nm">${esc(a.n)}</div><div class="k">${tagsHTML(a)}</div>${creditHTML(a) ? `<div class="credit">${creditHTML(a)}</div>` : ""}`);
  const list = ID("list"), rows = new Map();
  function row(a) {
    if (rows.has(a.k)) return rows.get(a.k);
    const li = document.createElement("li");
    li.innerHTML = `<button type="button" class="mid" aria-controls="panel" aria-expanded="false"><span class="nm"><span class="n"></span>${tagsHTML(a, "tags inrow")}</span><span class="track"><span class="bar"><span class="num"></span></span></span></button><button type="button" class="rank num" tabindex="-1"></button><span class="phw"></span><span class="yts"></span>`;
    li.querySelector(".nm .n").textContent = a.n;
    li.querySelector(".mid").addEventListener("focus", () => warmArtist(a));
    li.style.setProperty("--bk", bucketVar(bucketOf(a)));
    const rk = li.querySelector(".rank");
    rk.addEventListener("click", (e) => {
      if (M_touch === "touch" || !li.classList.contains("clip")) return;
      e.stopPropagation(); hideTip(); previewStretch(false); waitOn(rk); playStretch(a.k, "most");
    });
    rk.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch" && li.classList.contains("clip")) previewStretch(true, a.k, "most"); });
    rk.addEventListener("pointerleave", () => previewStretch(false));
    rk.addEventListener("focus", () => { if (rk.matches(":focus-visible")) previewStretch(true, a.k, "most"); });
    rk.addEventListener("blur", () => previewStretch(false));
    li.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      if (e.target.closest(".rank") && li.classList.contains("clip")) return showTip(e, `<span class="k">Play 30-second previews here, from ${esc(a.n)} down</span>`);
      magnify(e, a);
    });
    let hoverT = 0;
    li.addEventListener("pointerenter", () => { clearTimeout(hoverT); hoverT = setTimeout(() => warmArtist(a), 150); });
    li.addEventListener("pointerleave", () => clearTimeout(hoverT));
    li.addEventListener("pointerleave", hideTip);
    li.addEventListener("click", () => { hideTip(); openPanel(a); });
    rows.set(a.k, li);
    return li;
  }
  function fillPhoto(li, a) {
    const box = li.querySelector(".phw"), state = photos[a.k] ? "1" : artistCover(a) ? "c" : "0";
    if (box.dataset.s === state) return;
    box.dataset.s = state;
    box.innerHTML = photoHTML(a);
  }
  if (BK) { for (const id of ["legend"]) ID(id).innerHTML = BK.buckets.map((b, m) => `<span><i style="background:var(--b${m})"></i>${esc(b)}</span>`).join(""); syncSeg(); }
  {
    const key = ID("legend");
    const fitKey = () => {
      key.querySelectorAll(".kbr").forEach((e) => e.remove());
      const items = [...key.children].filter((e) => !e.hidden && e.offsetParent !== null), n = items.length;
      const lines = () => new Set(items.map((e) => e.offsetTop)).size;
      if (n < 4 || lines() < 2) return;
      const br = document.createElement("span");
      br.className = "kbr"; br.setAttribute("aria-hidden", "true");
      for (let k = Math.ceil(n / 2); k <= n - 2; k++) { items[k].before(br); if (lines() === 2) return; }
      br.remove();
      const tops = items.map((e) => e.offsetTop);
      if (tops[n - 1] !== tops[n - 2]) items[n - 2].before(br);
    };
    let keyW = -1, keyRaf = 0;
    const refit = () => { cancelAnimationFrame(keyRaf); keyRaf = requestAnimationFrame(() => { const w = key.clientWidth; if (w === keyW) return; keyW = w; fitKey(); }); };
    new ResizeObserver(refit).observe(key);
    if (document.fonts) document.fonts.ready.then(() => { keyW = -1; refit(); });
  }
  const rangeCounts = {
    most: (i0, i1) => `<b>${fmt(sum(qArtistDays, i0, i1))}</b> ${term("artist-days")}`,
    genres: (i0, i1) => `<b>${fmt(sum(qArtistDays, i0, i1))}</b> ${term("artist-days")}`,
    tracks: (i0, i1) => `<b>${fmt(sum(qPlays, i0, i1))}</b> ${term("plays")}`,
  };
  function rangeNums() {
    const [i0, i1] = range, f = rangeCounts[document.body.dataset.view || "most"], more = f ? f(i0, i1) : null;
    ID("range-nums").innerHTML = `<span><b>${fmt(sum(qListen, i0, i1))}</b> ${term("days with music")}</span>${more ? `<span>${more}</span>` : ""}`;
  }
  let liveT = 0, rendered = false;
  function render() {
    const [i0, i1] = range;
    const tp = top(i0, i1), max = tp.length ? tp[0].d : 1;
    ID("range").textContent = rangeLabel(range);
    rangeNums();
    clearTimeout(liveT);
    if (rendered) liveT = setTimeout(() => { ID("range-live").textContent = `${rangeLabel(range)}, ${fmt(sum(qListen, i0, i1))} days with music`; }, 600);
    rendered = true;
    rangeHash();
    pre.querySelectorAll("button[data-len]").forEach((btn) => btn.setAttribute("aria-pressed", i1 === NQ - 1 && i0 === NQ - +btn.dataset.len));
    if (gBars) markRange(gBars);
    placeName();
    list.querySelectorAll(".skel").forEach((n) => n.remove());
    const glided = glide(list, (li) => li, true);
    const keep = new Set();
    tp.forEach((t, i) => {
      const li = row(t.a); keep.add(li);
      li.querySelector(".rank").textContent = i + 1;
      const bar = li.querySelector(".bar"), pct = (100 * t.d) / max;
      bar.style.width = pct + "%";
      bar.classList.toggle("short", pct < 18);
      bar.querySelector("span").textContent = `${days(t.d)}`;
      li.querySelector(".mid").setAttribute("aria-label", `${t.a.n}, ${days(t.d)}`);
      li.classList.toggle("on", picked === t.a);
      li.querySelector(".mid").setAttribute("aria-expanded", picked === t.a);
      fillPhoto(li, t.a);
      list.append(li);
    });
    for (const li of [...list.children]) if (!keep.has(li)) li.remove();
    let empty = list.querySelector("li.empty");
    if (!tp.length) {
      if (!empty) { empty = document.createElement("li"); empty.className = "empty"; list.append(empty); }
      empty.textContent = sum(qArtistDays, i0, i1) ? `No artists with ${NAME_MIN} or more days in this range.` : "Nothing on the record in this range.";
    } else if (empty) empty.remove();
    glided();
    if (picked) fillRangePart();
    countStretch();
    markClips();
    emit("range", range);
  }
  let audio = null, playing = null, previewsP = null, previewsRestP = null, previewsAll = false;
  const CLIP_AU = "https://audio-ssl.itunes.apple.com/itunes-assets/";
  const unpackU = (s) => { if (s.startsWith("https://")) return s; const [f, h, n] = s.split("/"); return `${CLIP_AU}${/^[0-9]+$/.test(f) ? "AudioPreview" + f : f}/v4/${h.slice(0, 2)}/${h.slice(2, 4)}/${h.slice(4, 6)}/${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}/mzaf_${n}.plus.aac.p.m4a`; };
  const unpackV = (s) => { if (s.startsWith("https://")) return s; const [g, a, i] = s.split("/"); return `https://music.apple.com/hu/album/${g}/${a}?i=${i}&uo=4`; };
  const amHref = (v) => {
    try {
      const u = new URL(v);
      if (u.hostname !== "music.apple.com") return v;
      u.hostname = "geo.music.apple.com";
      u.searchParams.delete("uo");
      u.searchParams.set("app", "music");
      return u.href;
    } catch (e) { return v; }
  };
  const getClips = (name) => getBuilt(name).then((p) => {
    const cl = (p && p.clips) || {};
    for (const x of Object.values(cl)) { x.u = unpackU(x.u); x.v = unpackV(x.v); }
    return (previews = Object.assign(previews || {}, cl));
  });
  const loadPreviews = () => (previewsP ||= getClips("previews.json").catch((e) => { console.error(e); previewsP = null; return null; }));
  const loadPreviewsRest = () => (previewsRestP ||= Promise.all([loadPreviews(), getClips("previews-rest.json")]).then(([p]) => { if (!p) throw new Error("previews.json did not load"); previewsAll = true; return previews; }).catch((e) => { console.error(e); previewsRestP = null; return null; }));
  const loadPreviewsOf = (pv) => loadPreviews().then((p) => (p && (pv in p || previewsAll) ? p : loadPreviewsRest()));
  const loadPreviewsFor = (id) => (id === "most" ? loadPreviews() : loadPreviewsRest());
  const SILENCE = (() => {
    const n = 400, b = new Uint8Array(44 + n), v = new DataView(b.buffer);
    const put = (o, t) => { for (let i = 0; i < t.length; i++) b[o + i] = t.charCodeAt(i); };
    put(0, "RIFF"); v.setUint32(4, 36 + n, true); put(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true);
    v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true);
    v.setUint16(34, 8, true); put(36, "data"); v.setUint32(40, n, true); b.fill(128, 44);
    return "data:audio/wav;base64," + btoa(String.fromCharCode(...b));
  })();
  function primeAudio() {
    if (audio) return;
    audio = new Audio();
    audio.src = SILENCE;
    const p = audio.play();
    if (p && p.catch) p.catch(() => {});
  }
  let waitEl = null, waitT = 0;
  const waitOff = () => { clearTimeout(waitT); if (waitEl) { waitEl.classList.remove("waiting"); waitEl.removeAttribute("aria-busy"); } waitEl = null; };
  const waitOn = (el) => { waitOff(); if (!el) return; waitT = setTimeout(() => { waitEl = el; el.classList.add("waiting"); el.setAttribute("aria-busy", "true"); }, 300); };
  const playBtn = (pv, label, a) => (pv != null && a && pvArtist.set(pv, a), pv == null ? `<span class="play none" title=""><span class="sr">No preview</span></span>` : `<button class="play${playing === pv ? " on" : ""}" type="button" data-pv="${esc(pv)}" data-tip="${esc(`Play a 30-second preview of ${label} here`)}" aria-label="${esc(`Play a 30-second preview of ${label} here`)}"></button>`);
  document.addEventListener("pointermove", (e) => {
    const b = e.target.closest && e.target.closest(".play[data-pv][data-tip]");
    if (b && e.pointerType !== "touch") showTip(e, `<span class="k">${esc(b.dataset.pv === String(playing) && !paused ? "Pause the preview" : b.dataset.tip)}</span>`);
  });
  document.addEventListener("pointerout", (e) => { const b = e.target.closest && e.target.closest(".play[data-pv][data-tip]"); if (b && !b.contains(e.relatedTarget)) hideTip(); });
  let fadeId = 0;
  function fade(a, to, ms) {
    const id = ++fadeId;
    return new Promise((res) => {
      const from = a.volume, s0 = performance.now();
      const step = (t) => {
        if (id !== fadeId) return res();
        const k = Math.min(1, Math.max(0, (t - s0) / ms));
        a.volume = Math.min(1, Math.max(0, from + (to - from) * k));
        k < 1 ? requestAnimationFrame(step) : res();
      };
      requestAnimationFrame(step);
    });
  }
  let paused = false;
  let ticket = 0;
  let stretch = null;
  const pvArtist = new Map();
  const byName = (pv, p) => (pvArtist.has(pv) ? pvArtist.get(pv).n : p.artist);
  const nowCover = (pv) => {
    const a = pvArtist.get(pv) || pvArtist.get(Number(pv)) || pvArtist.get(String(pv));
    if (!a) return "";
    const t = detail && detail[a.k] && detail[a.k].tracks.find((x) => x.pv != null && String(x.pv) === String(pv));
    if (t && t.al) loadCovers();
    return `<span class="tpc" aria-hidden="true">${coverBox(a, t && t.al)}</span>`;
  };
  async function play(pv, fromStretch) {
    if (!fromStretch && stretch) { stretch = null; markStretch(null); syncStretchBtn(); }
    const my = ++ticket;
    const have = previews && (pv in previews || previewsAll) ? previews : await loadPreviewsOf(pv);
    if (!have) { if (my === ticket) { waitOff(); stretch = null; markStretch(null); previewsFailed(); } return; }
    const p = previews[pv];
    if (!p || my !== ticket) return;
    if (audio && playing != null && !paused) { await fade(audio, 0, 150); if (my !== ticket) return; audio.pause(); }
    audio ||= new Audio();
    audio.onended = () => (stretch ? stepStretch(1) : stop());
    audio.onerror = () => { if (my === ticket) unavailable(p, pv); };
    audio.onplaying = () => { failRun = 0; waitOff(); };
    audio.src = p.u;
    audio.volume = 0;
    playing = pv; paused = false;
    syncPlay(p);
    audio.play().then(() => { if (my === ticket) fade(audio, 1, 400); }).catch(() => { if (my === ticket) unavailable(p, pv); });
  }
  async function stop() {
    waitOff();
    stretch = null;
    markStretch(null);
    syncStretchBtn();
    const my = ++ticket;
    playing = null; paused = false;
    syncPlay(null);
    if (audio) { await fade(audio, 0, 200); if (my !== ticket) return; audio.pause(); audio.removeAttribute("src"); }
  }
  function previewsFailed() {
    playing = null; paused = false;
    transport.innerHTML = `<div class="what"><div class="legal" role="alert">Previews didn't load. Reload the page to try again.</div></div>`;
    transport.classList.add("show");
    syncButtons();
    const my = ticket;
    setTimeout(() => { if (my === ticket && playing == null) syncPlay(null); }, 3500);
  }
  let failRun = 0;
  function clipsUnreachable() {
    ++ticket;
    failRun = 0; stretch = null; markStretch(null); playing = null; paused = false;
    transport.innerHTML = `<div class="what"><div><b>Previews aren't loading right now.</b></div><div class="legal" role="alert">Apple's 30-second clips can't be reached from here. The YouTube marks still open their videos.</div></div><button class="x" type="button" data-close aria-label="Close">×</button>`;
    transport.querySelector("[data-close]").onclick = () => syncPlay(null);
    transport.classList.add("show");
    syncButtons();
  }
  function unavailable(p, pv) {
    waitOff();
    if (stretch) { if (++failRun >= 2) clipsUnreachable(); else stepStretch(1); return; }
    playing = null; paused = false;
    syncButtons();
    const what = transport.querySelector(".what");
    if (what) what.innerHTML = `<div><b>${esc(p.title)}</b> <span class="by">by ${esc(byName(pv, p))}</span></div><div class="legal">Preview unavailable right now.</div>`;
    const my = ticket;
    setTimeout(() => { if (my === ticket && playing == null) syncPlay(null); }, 2500);
  }
  async function toggle() {
    if (playing == null || !audio) return;
    const my = ++ticket;
    if (paused) { paused = false; syncButtons(); audio.play().then(() => { if (my === ticket) fade(audio, 1, 250); }).catch(() => {}); }
    else { paused = true; syncButtons(); await fade(audio, 0, 150); if (my === ticket && paused) audio.pause(); }
  }
  const transport = ID("transport");
  function syncButtons() {
    document.querySelectorAll(".play[data-pv]").forEach((b) => b.classList.toggle("on", b.dataset.pv === String(playing) && !paused));
    const t = transport.querySelector("[data-toggle]");
    if (t) { t.classList.toggle("on", !paused); t.setAttribute("aria-label", paused ? "Resume" : "Pause"); }
    syncStretchBtn();
  }
  function syncPlay(p) {
    document.body.classList.toggle("playing", !!p);
    if (!p) { transport.classList.remove("show"); syncButtons(); return; }
    const st = stretch, nx = st && st.items[st.i + 1];
    transport.innerHTML = `${st ? `<button class="step" type="button" data-prev aria-label="Previous in the stretch"${st.i ? "" : " disabled"}>⏮</button>` : ""}<button class="play on pause" type="button" data-toggle aria-label="Pause"></button>${st ? `<button class="step" type="button" data-next aria-label="Next in the stretch"${nx ? "" : " disabled"}>⏭</button>` : ""}${nowCover(playing)}
      <div class="what">${st ? `<div class="queue" aria-hidden="true">${st.items.map((it, j) => `<i class="${j < st.i ? "done" : j === st.i ? "now" : ""}"></i>`).join("")}</div>` : ""}${st ? `<div class="stretch">${st.line ? st.line(st.items[st.i], nx, st) : `${esc(st.title)}, ${esc(st.label)} · ${st.i + 1} of ${st.items.length}${nx ? ` · next: ${esc(nx.a.n)}, <i>${esc(nx.n)}</i>` : ""}`}</div>` : ""}<div><b>${esc(p.title)}</b> <span class="by">by ${esc(byName(playing, p))}</span></div>
      <div class="legal">30-second preview provided courtesy of iTunes. <a class="am" href="${esc(amHref(p.v))}" target="_blank" rel="noopener noreferrer"><img class="am-l" src="${BASE}apple/Apple_Music_Icon_blk_sm_073120.svg" alt=""><img class="am-d" src="${BASE}apple/Apple_Music_Icon_wht_sm_073120.svg" alt="">Open in Apple Music</a> <span class="keys">${st ? `<kbd>J</kbd> <kbd>L</kbd> previous, next · ` : ""}<kbd>K</kbd> pauses</span></div></div>
      <button class="x" type="button" data-close aria-label="Stop and close">×</button>
      <div class="prog"><span></span></div>`;
    transport.querySelector("[data-toggle]").onclick = toggle;
    transport.querySelector("[data-close]").onclick = stop;
    const pb = transport.querySelector("[data-prev]"), nb = transport.querySelector("[data-next]");
    if (pb) pb.onclick = () => stepStretch(-1);
    if (nb) nb.onclick = () => stepStretch(1);
    transport.classList.add("show");
    syncButtons();
  }
  function stepStretch(d) {
    if (!stretch) return;
    const j = stretch.i + d;
    if (j < 0) return;
    if (j >= stretch.items.length) { stop(); return; }
    stretch.i = j;
    markStretch(stretch.items[j]);
    play(stretch.items[j].pv, true);
  }
  function markStretch(it) {
    for (const [id, s] of Object.entries(sources)) s.mark(it && stretch && stretch.src === id ? it.key : null);
  }
  function markClips() {
    if (!detail) return;
    const keys = new Set(artistItems().map((it) => it.key));
    for (const [k, li] of rows) {
      const on = keys.has(k), rk = li.querySelector(".rank");
      li.classList.toggle("clip", on);
      rk.tabIndex = on ? 0 : -1;
      if (on) rk.setAttribute("aria-label", `Play the stretch from ${li.querySelector(".nm .n").textContent}`); else rk.removeAttribute("aria-label");
      const yt = ytFall(byKey.get(k));
      li.querySelector(".yts").innerHTML = yt;
      li.classList.toggle("hasyt", !!yt);
    }
  }
  function clipIn(a, album, q0, q1) {
    const det = detail && detail[a.k];
    if (!det) return null;
    const best = det.tracks.filter((x) => x.pv != null && (!album || x.al === album)).map((x) => ({ x, d: sumQ(x.q, q0, q1) })).filter((y) => y.d).sort((u, v) => v.d - u.d)[0];
    return best ? { pv: best.x.pv, n: best.x.n } : null;
  }
  const WIDEN = 4;
  function bestClip(a, album) {
    const q0 = range[0] + Q0, q1 = range[1] + Q0;
    const own = clipIn(a, album, q0, q1);
    if (own || album) return own;
    return clipIn(a, null, Math.max(Q0, q0 - WIDEN), Math.min(QL, q1 + WIDEN)) || clipIn(a, null, Q0, QL);
  }
  function bestVideo(a, album, fallbackOnly) {
    const det = detail && detail[a.k];
    if (!det) return null;
    const clip = clipIn(a, album, range[0] + Q0, range[1] + Q0);
    if (clip && fallbackOnly) return null;
    const own = clip && !album && det.tracks.find((x) => x.pv === clip.pv && x.yt);
    if (own) return { yt: own.yt, n: own.n };
    const q0 = range[0] + Q0, q1 = range[1] + Q0;
    const best = det.tracks.filter((x) => x.yt && (!album || x.al === album)).map((x) => ({ x, d: sumQ(x.q, q0, q1) })).filter((y) => y.d).sort((u, v) => v.d - u.d)[0];
    return best ? { yt: best.x.yt, n: best.x.n } : null;
  }
  const ytLink = (id, n, cls = "") => `<a class="ytfall ${cls}" href="https://www.youtube.com/watch?v=${encodeURIComponent(id)}" target="_blank" rel="noopener noreferrer" data-tip="${esc(`Play ${n} in full on YouTube, opens in a new tab`)}" aria-label="${esc(`Play ${n} in full on YouTube, opens in a new tab`)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${YT}"/></svg></a>`;
  const ytFall = (a, album, cls = "", fallbackOnly = false) => {
    const v = a && bestVideo(a, album, fallbackOnly);
    return v ? ytLink(v.yt, v.n, cls) : "";
  };
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest(".ytfall")) e.stopPropagation(); }, true);
  document.addEventListener("pointermove", (e) => { const l = e.target.closest && e.target.closest(".ytfall"); if (l && e.pointerType !== "touch") { e.stopPropagation(); showTip(e, `<span class="k">${esc(l.dataset.tip)}</span>`); } }, true);
  function artistItems() {
    const [i0, i1] = range, items = [];
    if (!detail) return items;
    for (const t of top(i0, i1)) {
      const c = detail[t.a.k] && bestClip(t.a);
      if (c) items.push({ pv: c.pv, a: t.a, n: c.n, key: t.a.k });
      if (items.length === N) break;
    }
    return items;
  }
  sources.most = {
    label: "Play these artists", title: "Artists", items: artistItems,
    preview: (keys) => { for (const [k, li] of rows) li.classList.toggle("queued", !!keys && keys.has(k)); },
    mark: (key) => { for (const [k, li] of rows) li.classList.toggle("stretching", k === key); },
  };
  async function playStretch(fromKey, srcId) {
    primeAudio();
    loadPreviewsFor(srcId || curSourceId());
    await Promise.all([loadDetailFor(srcId || curSourceId()), loadPreviews()]);
    const id = srcId || curSourceId(), items = [...sources[id].items()];
    const lead = fromKey && byKey.get(fromKey);
    if (lead && !items.some((it) => it.key === fromKey || (it.a && it.a.k === fromKey))) {
      await loadDetailOf(lead);
      const c = bestClip(lead);
      if (c) items.unshift({ ...c, a: lead, key: lead.k });
    }
    if (!items.length) return;
    const at = fromKey ? items.findIndex((it) => it.key === fromKey) : 0;
    const i = Math.max(0, at >= 0 ? at : items.findIndex((it) => it.a && it.a.k === fromKey));
    failRun = 0;
    stretch = { label: sources[id].named || rangeLabel(range), r: [...range], src: id, title: sources[id].title, line: sources[id].line, items, i };
    for (const it of items) if (it.a) pvArtist.set(it.pv, it.a);
    markStretch(items[i]);
    syncStretchBtn();
    play(items[i].pv, true);
  }
  setInterval(() => { const bar = transport.querySelector(".prog span"); if (bar && audio && audio.duration) bar.style.width = (100 * audio.currentTime) / audio.duration + "%"; }, 250);
  document.addEventListener("click", (e) => {
    const b = e.target.closest(".play[data-pv]");
    if (!b) return;
    e.stopPropagation();
    const pv = b.dataset.pv;
    if (playing === pv) { toggle(); return; }
    primeAudio(); waitOn(b);
    play(pv);
  }, true);
  const PLAY_CONTROLS = ".play[data-pv], .stretchbtn, .story-play, li.clip .rank";
  const warmPlay = (e) => {
    const t = e.target.closest && e.target.closest(PLAY_CONTROLS);
    if (!t) return;
    if (t.matches(".play[data-pv]")) {
      const a = pvArtist.get(t.dataset.pv);
      loadPreviews();
      if (!(a && firstKeys && firstKeys.has(a.k))) loadPreviewsRest();
      return;
    }
    const id = t.matches(".rank") ? "most" : curSourceId();
    loadDetailFor(id); loadPreviewsFor(id);
  };
  for (const t of ["pointerdown", "touchstart"]) document.addEventListener(t, warmPlay, { capture: true, passive: true });
  document.addEventListener("keydown", (e) => {
    if (playing == null || e.metaKey || e.ctrlKey || e.altKey) return;
    if (typing(e.target)) return;
    if (e.key.toLowerCase() === "k") { e.preventDefault(); toggle(); }
    else if (stretch && (e.key.toLowerCase() === "j" || e.key.toLowerCase() === "l")) { e.preventDefault(); stepStretch(e.key.toLowerCase() === "j" ? -1 : 1); }
  });
  const panel = ID("panel");
  const wideMQ = matchMedia("(min-width: 1180px)"), fullMQ = matchMedia("(max-width: 600px)");
  let opener = null;
  const sheetOn = () => fullMQ.matches;
  const underSheet = () => [".head", ".ribbon-fig .controls", ".tabline", ".row2", "section.views", ".foot"].map((s) => document.querySelector(s)).filter(Boolean);
  function placeSheet() {
    const head = fig.previousElementSibling.getBoundingClientRect();
    if (head.bottom > 0) scrollTo({ top: scrollY + head.bottom, behavior: "auto" });
    tuck(false);
    document.body.style.setProperty("--sheet-top", Math.round(host.getBoundingClientRect().bottom - fig.getBoundingClientRect().top + 2) + "px");
  }
  addEventListener("resize", () => { if (picked && panel.classList.contains("sheet")) placeSheet(); });
  new ResizeObserver(() => requestAnimationFrame(() => { if (picked && panel.classList.contains("sheet")) placeSheet(); })).observe(fig.previousElementSibling);
  function panelRole() {
    const open = !!picked && !held, sheet = open && sheetOn(), modal = open && fullMQ.matches && !sheet;
    panel.setAttribute("role", wideMQ.matches ? "complementary" : "dialog");
    if (wideMQ.matches) panel.removeAttribute("aria-modal"); else panel.setAttribute("aria-modal", modal ? "true" : "false");
    ID("main").inert = modal;
    for (const el of underSheet()) el.inert = sheet;
    document.body.classList.toggle("sheet-open", sheet);
  }
  wideMQ.addEventListener("change", panelRole); fullMQ.addEventListener("change", panelRole);
  let slideAnim = null, pullFrom = 0, held = false, holdFn = null;
  function slidePanel(open, wasOpen) {
    if (slideAnim) { slideAnim.cancel(); slideAnim = null; }
    const sheet = panel.classList.contains("sheet"), off = sheet ? "translateY(40px)" : "translateX(28px)";
    if (open) {
      const wasHidden = panel.hidden;
      panel.hidden = false;
      if (wasHidden && !wasOpen && !still.matches && panel.animate)
        slideAnim = panel.animate([{ transform: off, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 220, easing: "cubic-bezier(.2,.7,.2,1)" });
      return;
    }
    const done = () => { if (!picked || held) { panel.hidden = true; panel.classList.remove("sheet"); } };
    if (still.matches || !panel.animate || panel.hidden) { panel.style.transform = ""; pullFrom = 0; done(); return; }
    const from = pullFrom ? `translateY(${pullFrom}px)` : "none", to = pullFrom ? `translateY(${pullFrom + 160}px)` : off;
    panel.style.transform = ""; pullFrom = 0;
    const an = (slideAnim = panel.animate([{ transform: from, opacity: 1 }, { transform: to, opacity: 0 }], { duration: 180, easing: "cubic-bezier(.4,0,.8,.4)", fill: "forwards" }));
    an.onfinish = () => { if (slideAnim === an) { slideAnim = null; done(); an.cancel(); } };
  }
  function markRows(k) { for (const [rk, li] of rows) { li.classList.toggle("on", rk === k); li.querySelector(".mid").setAttribute("aria-expanded", rk === k); } }
  function holdPanel(a) {
    held = true; picked = a;
    if (slideAnim) { slideAnim.cancel(); slideAnim = null; }
    panel.hidden = true; panel.classList.remove("sheet"); panel.style.transform = ""; pullFrom = 0;
    document.body.classList.remove("panel-open"); document.body.classList.add("panel-held");
    markRows(a.k);
    fillPanel();
    setHash();
    panelRole();
    drawPick();
    emit("panel", null);
  }
  function unhold() { held = false; document.body.classList.remove("panel-held"); }
  function openPanel(a, opts = {}) {
    if (!a) return;
    hideTip();
    if (opts.quiet && holdFn && holdFn(a)) { holdPanel(a); return; }
    const ae = document.activeElement;
    if (!opts.quiet && ae && ae !== document.body && !panel.contains(ae)) opener = ae;
    const wasOpen = !!picked && !held;
    unhold();
    picked = a;
    if (!wasOpen) { panel.classList.toggle("sheet", sheetOn()); if (sheetOn()) placeSheet(); }
    slidePanel(true, wasOpen);
    document.body.classList.add("panel-open");
    for (const [k, li] of rows) { li.classList.toggle("on", k === a.k); li.querySelector(".mid").setAttribute("aria-expanded", k === a.k); }
    fillPanel();
    setHash(opts.replace || opts.quiet ? undefined : { open: a.k, base: hashNow(false) });
    panel.scrollTop = 0;
    panelRole();
    if (!opts.quiet) ID("panel-h").focus({ preventScroll: true });
    drawPick();
    emit("panel", a);
  }
  function closePanel(opts = {}) {
    if (!picked) return;
    if (held && !opts.replace) return;
    if (held) {
      unhold(); picked = null;
      markRows(null);
      setHash();
      panelRole();
      drawPick();
      emit("panel", null);
      return;
    }
    if (!opts.replace && holdFn && holdFn(picked)) {
      const hadFocus = panel.contains(document.activeElement);
      held = true; slidePanel(false);
      document.body.classList.remove("panel-open"); document.body.classList.add("panel-held");
      setHash();
      panelRole();
      if (hadFocus && opener && opener.isConnected) opener.focus({ preventScroll: true });
      emit("panel", null);
      return;
    }
    const st = history.state, back = !opts.replace && st && st.open === picked.k && st.base === hashNow(false);
    const hadFocus = panel.contains(document.activeElement) || document.activeElement === document.body;
    picked = null; slidePanel(false);
    document.body.classList.remove("panel-open");
    for (const li of rows.values()) { li.classList.remove("on"); li.querySelector(".mid").setAttribute("aria-expanded", "false"); }
    if (back) history.back(); else setHash();
    panelRole();
    if (hadFocus && opener && opener.isConnected && !(typing(opener) && lastInput === "pointer")) opener.focus({ preventScroll: lastInput === "pointer" });
    drawPick();
    emit("panel", null);
  }
  let backTab = false;
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Tab") return;
    backTab = e.shiftKey;
    if (!overlaid()) return;
    const own = tabbable().filter((el) => panel.contains(el));
    if (!own.length) return;
    if (!e.shiftKey && document.activeElement === own[own.length - 1]) { e.preventDefault(); own[0].focus(); }
    else if (e.shiftKey && document.activeElement === own[0]) { e.preventDefault(); own[own.length - 1].focus(); }
  }, true);
  const overlaid = () => !!picked && !panel.hidden && !wideMQ.matches && !fullMQ.matches;
  const tabbable = () => [...document.querySelectorAll('a[href], button:not([disabled]), input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])')]
    .filter((el) => !el.closest("[hidden], [inert]") && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden");
  const underPanel = (el) => { if (panel.contains(el)) return false; const r = el.getBoundingClientRect(), p = panel.getBoundingClientRect(); return r.width > 0 && r.left >= p.left - 1 && r.right <= p.right + 1 && r.top >= p.top - 1 && r.bottom <= p.bottom + 1; };
  document.addEventListener("focusin", (e) => {
    if (!overlaid() || lastInput !== "key") return;
    const t = e.target, from = e.relatedTarget;
    if (from && panel.contains(from) && !panel.contains(t) && ID("main").contains(t)) {
      const own = tabbable().filter((el) => panel.contains(el));
      if (own.length) { (backTab ? own[own.length - 1] : own[0]).focus(); return; }
    }
    if (!underPanel(t)) return;
    const all = tabbable(); let i = all.indexOf(t);
    for (let n = 0; n < all.length; n++) { i = (i + (backTab ? -1 : 1) + all.length) % all.length; if (!underPanel(all[i])) { all[i].focus(); return; } }
  });
  document.addEventListener("keydown", (e) => { if (e.key !== "Escape") return; if (tip.style.display === "block") { hideTip(); return; } if (picked) closePanel(); });
  function coverTip(e, im, touch) {
    const html = `<canvas class="mag" width="440" height="440"></canvas><div class="nm">${esc(im.dataset.al)}</div>${im.dataset.y ? `<div class="k">${esc(im.dataset.y)}</div>` : ""}`;
    touch ? tapTip(e, html) : showTip(e, html);
    const cv = tip.querySelector("canvas.mag");
    if (cv) squareInto(cv, im);
  }
  let lastCover = null;
  panel.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const out = e.target.closest("a.out[data-tip]");
    if (out) { lastCover = null; showTip(e, `<span class="k">${esc(out.dataset.tip)}</span>`); return; }
    const im = e.target.closest("img.cover[data-al]");
    if (!im || !im.complete || !im.naturalWidth) { lastCover = null; return hideTip(); }
    if (im === lastCover && tip.style.display === "block") { showTip(e, null); return; }
    lastCover = im;
    coverTip(e, im, false);
  });
  panel.addEventListener("click", (e) => {
    if (M_touch !== "touch") return;
    const im = e.target.closest("img.cover[data-al]");
    if (im && im.complete && im.naturalWidth) coverTip(e, im, true);
  });
  panel.addEventListener("pointerleave", hideTip);
  panel.addEventListener("focusin", (e) => { const out = e.target.closest("a.out[data-tip]"); if (out && out.matches(":focus-visible")) { const r = out.getBoundingClientRect(); showTip({ clientX: r.left, clientY: r.bottom }, `<span class="k">${esc(out.dataset.tip)}</span>`); } });
  panel.addEventListener("focusout", (e) => { if (e.target.closest("a.out")) hideTip(); });
  let sx = null, sy = null, pulling = false, pull = 0;
  panel.addEventListener("touchstart", (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; pulling = false; pull = 0; }, { passive: true });
  panel.addEventListener("touchmove", (e) => {
    if (sx == null || !panel.classList.contains("sheet") || e.touches.length > 1) return;
    const t = e.touches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    if (!pulling && panel.scrollTop <= 0 && dy > 8 && dy > Math.abs(dx)) pulling = true;
    if (!pulling) return;
    e.preventDefault();
    pull = Math.max(0, dy);
    panel.style.transform = `translateY(${pull}px)`;
  }, { passive: false });
  panel.addEventListener("touchend", (e) => {
    if (sx == null) return;
    const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
    sx = null;
    if (pulling) {
      pulling = false;
      if (pull > 90) { pullFrom = pull; closePanel(); }
      else { if (panel.animate && !still.matches) panel.animate([{ transform: `translateY(${pull}px)` }, { transform: "none" }], { duration: 160, easing: "cubic-bezier(.2,.7,.2,1)" }); panel.style.transform = ""; }
      return;
    }
    if (dx > 70 && Math.abs(dy) < dx * 0.6) closePanel();
  }, { passive: true });
  panel.addEventListener("touchcancel", () => { if (pulling) { pulling = false; panel.style.transform = ""; } sx = null; }, { passive: true });
  on("panelfill", () => panel.insertAdjacentHTML("afterbegin", `<div class="grab" aria-hidden="true"></div>`));
  const ICON = { Bandcamp: "M0 18.75l7.437-13.5H24l-7.438 13.5H0z", MusicBrainz: "M11.582 0L1.418 5.832v12.336L11.582 24V10.01L7.1 12.668v3.664c.01.111.01.225 0 .336-.103.435-.54.804-1 1.111-.802.537-1.752.509-2.166-.111-.413-.62-.141-1.631.666-2.168.384-.28.863-.399 1.334-.332V6.619c0-.154.134-.252.226-.308L11.582 3zm.836 0v6.162c.574.03 1.14.16 1.668.387a2.225 2.225 0 0 0 1.656-.717 1.02 1.02 0 1 1 1.832-.803l.004.006a1.022 1.022 0 0 1-1.295 1.197c-.34.403-.792.698-1.297.85.34.263.641.576.891.928a1.04 1.04 0 0 1 .777.125c.768.486.568 1.657-.318 1.857-.886.2-1.574-.77-1.09-1.539.02-.03.042-.06.065-.09a3.598 3.598 0 0 0-1.436-1.166 4.142 4.142 0 0 0-1.457-.369v4.01c.855.06 1.256.493 1.555.834.227.256.356.39.578.402.323.018.568.008.806 0a5.44 5.44 0 0 1 .895.022c.94-.017 1.272-.226 1.605-.446a2.533 2.533 0 0 1 1.131-.463 1.027 1.027 0 0 1 .12-.263 1.04 1.04 0 0 1 .105-.137c.023-.025.047-.044.07-.066a4.775 4.775 0 0 1 0-2.405l-.012-.01a1.02 1.02 0 1 1 .692.272h-.057a4.288 4.288 0 0 0 0 1.877h.063a1.02 1.02 0 1 1-.545 1.883l-.047-.033a1 1 0 0 1-.352-.442 1.885 1.885 0 0 0-.814.354 3.03 3.03 0 0 1-.703.365c.757.555 1.772 1.6 2.199 2.299a1.03 1.03 0 0 1 .256-.033 1.02 1.02 0 1 1-.545 1.88l-.047-.03a1.017 1.017 0 0 1-.27-1.376.72.72 0 0 1 .051-.072c-.445-.775-2.026-2.28-2.46-2.387a4.037 4.037 0 0 0-1.31-.117c-.24.008-.513.018-.866 0-.515-.027-.783-.333-1.043-.629-.26-.296-.51-.56-1.055-.611V18.5a1.877 1.877 0 0 0 .426-.135.333.333 0 0 1 .058-.027c.56-.267 1.421-.91 2.096-2.447a1.02 1.02 0 0 1-.27-1.344 1.02 1.02 0 1 1 .915 1.54 6.273 6.273 0 0 1-1.432 2.136 1.785 1.785 0 0 1 .691.306.667.667 0 0 0 .37.168 3.31 3.31 0 0 0 .888-.222 1.02 1.02 0 0 1 1.787-.79v-.005a1.02 1.02 0 0 1-.773 1.683 1.022 1.022 0 0 1-.719-.287 3.935 3.935 0 0 1-1.168.287h-.05a1.313 1.313 0 0 1-.71-.275c-.262-.177-.51-.345-1.402-.12a2.098 2.098 0 0 1-.707.2V24l10.164-5.832V5.832zm4.154 4.904a.352.352 0 0 0-.197.639l.018.01c.163.1.378.053.484-.108v-.002a.352.352 0 0 0-.303-.539zm-4.99 1.928L7.082 9.5v2l4.5-2.668zm8.385.38a.352.352 0 0 0-.295.165v.002a.35.35 0 0 0 .096.473l.013.01a.357.357 0 0 0 .487-.108.352.352 0 0 0-.301-.541zM16.09 8.647a.352.352 0 0 0-.277.163.355.355 0 0 0 .296.54c.482 0 .463-.73-.02-.703zm3.877 2.477a.352.352 0 0 0-.295.164.35.35 0 0 0 .094.475l.015.01a.357.357 0 0 0 .485-.11.352.352 0 0 0-.3-.539zm-4.375 3.594a.352.352 0 0 0-.291.172.35.35 0 0 0-.04.265.352.352 0 1 0 .33-.437zm4.375.789a.352.352 0 0 0-.295.164v.002a.352.352 0 0 0 .094.473l.015.01a.357.357 0 0 0 .485-.108.352.352 0 0 0-.3-.54zm-2.803 2.488v.002a.347.347 0 0 0-.223.084.352.352 0 0 0 .23.62.347.347 0 0 0 .23-.085.348.348 0 0 0 .12-.24.353.353 0 0 0-.35-.38.347.347 0 0 0-.007 0Z" };
  const OUT_TIP = { Bandcamp: "Open on Bandcamp", MusicBrainz: "Open on MusicBrainz" };
  const outLinks = (a) => {
    const l = links[a.k];
    if (!l) return "";
    const one = (href, name) => `<a class="out" data-tip="${esc(OUT_TIP[name])}" href="${esc(href)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(a.n)} on ${name}, opens in a new tab"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[name]}"/></svg></a>`;
    return `<span class="outs">${l.bandcamp ? one(l.bandcamp, "Bandcamp") : ""}${l.mb ? one(l.mb, "MusicBrainz") : ""}</span>`;
  };
  const yearsOf = (a) => { const ys = {}; a.q.forEach((v, i) => { ys[yearOf(i)] = (ys[yearOf(i)] || 0) + v; }); return ys; };
  const coverOf = (a, album, size = "t250") => { const c = covers && covers.albums && covers.albums[a.k] && covers.albums[a.k][album]; return c ? (c.rg ? `https://coverartarchive.org/release-group/${c.rg}/front-${size === "t500" ? 500 : 250}` : c[size] || c.t250) : null; };
  const albumYear = (a, album) => { const c = covers && covers.albums && covers.albums[a.k] && covers.albums[a.k][album]; return c && c.y ? c.y : null; };
  const metaAttrs = (m) => (m ? Object.entries(m).filter(([, v]) => v != null && v !== "").map(([k, v]) => ` data-${k}="${esc(v)}"`).join("") : "");
  const coverLoaded = (e) => { const t = e.target; if (t.matches && t.matches("img.cover")) t.classList.add("ok"); };
  document.addEventListener("load", coverLoaded, true);
  const watchCovers = (root) => root.addEventListener("load", coverLoaded, true);
  const coverImg = (url, cls, meta) => (url ? `<img class="cover ${cls || ""}${warmed.has(url) ? " ok" : ""}" src="${esc(url)}" alt="" referrerpolicy="no-referrer"${metaAttrs(meta)}>` : `<span class="cover none ${cls || ""}"></span>`);
  const coverBox = (a, al, cls = "", size, meta) => {
    const url = al ? coverOf(a, al, size) : null, wait = !!al && !url && !coversAll;
    const data = wait ? ` data-ck="${esc(a.k)}" data-cal="${esc(al)}"${size ? ` data-csize="${size}"` : ""}${meta ? ` data-cmeta=""` : ""}` : "";
    return `<span class="cvb ${cls}" style="--bk:${bucketVar(bucketOf(a))}"${data}>${cls.includes("big") && al ? `<span class="ph-al">${esc(al)}</span>` : ""}${url ? coverImg(url, "", meta ? { al, y: albumYear(a, al) } : null) : ""}</span>`;
  };
  function fillCoverBoxes() {
    if (!coversAll) return;
    document.querySelectorAll(".cvb[data-cal]").forEach((b) => {
      const a = byKey.get(b.dataset.ck), al = b.dataset.cal, url = a && coverOf(a, al, b.dataset.csize);
      if (url) b.insertAdjacentHTML("beforeend", coverImg(url, "", "cmeta" in b.dataset ? { al, y: albumYear(a, al) } : null));
      for (const k of ["ck", "cal", "csize", "cmeta"]) delete b.dataset[k];
    });
  }
  const warmed = new Map();
  const warm = (url) => { if (!url || warmed.has(url)) return; const im = new Image(); im.referrerPolicy = "no-referrer"; im.src = url; warmed.set(url, im); };
  function warmArtist(a) {
    loadDetailOf(a);
    loadCovers();
    if (!photos[a.k]) { warm(artistCover(a, false)); warm(artistCover(a, true)); }
    const det = detail && detail[a.k];
    if (!det) return;
    const [i0, i1] = range, q0 = i0 + Q0, q1 = i1 + Q0;
    const pick = (q0_, q1_, n) => det.tracks.map((t) => ({ al: t.al, d: sumQ(t.q, q0_, q1_) })).filter((t) => t.d).sort((x, y) => y.d - x.d).slice(0, n);
    for (const t of [...pick(Q0, QL, 3), ...pick(q0, q1, 5)]) if (t.al) warm(coverOf(a, t.al));
    const al = det.albums.map((t) => ({ n: t.n, d: sumQ(t.q, q0, q1) })).filter((t) => t.d).sort((x, y) => y.d - x.d).slice(0, 3);
    const top = det.albums.map((t) => ({ n: t.n, d: sumQ(t.q, Q0, QL) })).sort((x, y) => y.d - x.d)[0];
    for (const x of [...al, top]) if (x) warm(coverOf(a, x.n, "t250"));
  }
  const YT = "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z";
  const trackList = (xs) => (xs.forEach((t) => { if (t.pv != null && picked) pvArtist.set(t.pv, picked); }), `<ul class="tracks">${xs.map((t) => `<li><span class="tcover">${coverBox(picked, t.al)}${t.pv != null ? playBtn(t.pv, t.n) : ""}</span><span class="t">${esc(t.n)}${t.al ? `<span class="al">${esc(t.al)}</span>` : ""}</span><span class="n num">${days(t.d)}</span><span class="yts">${t.yt ? ytLink(t.yt, t.n) : ""}</span></li>`).join("")}</ul>`);
  const sumQ = (qq, q0, q1) => { let d = 0; for (let j = 0; j < qq.length; j += 2) if (qq[j] >= q0 && qq[j] <= q1) d += qq[j + 1]; return d; };
  const panelPhoto = (a) => `${photoHTML(a, "big")}${creditHTML(a) ? `<div class="credit">${creditHTML(a)}</div>` : ""}`;
  const refreshPanelPhoto = () => { const box = picked && panel.querySelector(".pphoto"); if (box) box.innerHTML = panelPhoto(picked); };
  const noDetailWhy = (a) => {
    const nDet = Object.keys(detail).length, minD = Math.min(...Object.keys(detail).map((k) => (byKey.get(k) ? byKey.get(k).d : Infinity)));
    return a.d < minD
      ? `Tracks and albums are kept for the ${fmt(nDet)} most played artists, from ${fmt(minD)} days up. ${esc(a.n)} has ${days(a.d)}.`
      : `Tracks and albums are kept for the ${fmt(nDet)} most played artists, and ${esc(a.n)} falls just outside them.`;
  };
  let headObs = null;
  async function fillPanel() {
    const a = picked;
    const all = sum(a.q, 0, NQ - 1), ys = yearsOf(a);
    const strongest = Object.keys(ys).reduce((p, y) => (ys[y] > ys[p] ? y : p));
    panel.innerHTML = `<div class="phead"><div class="bar">${photoHTML(a, "")}<div class="pn"><b>${esc(a.n)}</b>${tagsHTML(a)}</div><button class="close2" type="button" aria-label="Close">×</button></div></div>
      <button class="close" type="button" aria-label="Close">×</button>
      <div class="ptop"><div class="pphoto">${panelPhoto(a)}</div>
      <h2 id="panel-h" tabindex="-1"><span id="panel-name">${esc(a.n)}</span> <span class="outslot">${outLinks(a)}</span></h2>
      <div class="kind">${bucketOf(a) != null ? `<b class="bk"><i style="background:${bucketVar(bucketOf(a))}"></i>${esc(BK.buckets[bucketOf(a)])}</b>` : ""}${tagsHTML(a)}</div></div>
      <div class="stats">
        <div><b class="num">${fmt(all)}</b><span>days in twenty years</span></div>
        <div><b class="num">${qLabel(a.first + Q0)}</b><span>${term("first heard")}</span></div>
        <div><b class="num">${strongest}</b><span>${term("strongest year")}</span></div>
      </div>
      <div id="alltime"></div>
      <section class="inrange">
        <h3 class="rh" id="rh"></h3>
        <div class="strip" id="strip"></div>
        <div id="inrange"></div>
      </section>`;
    panel.querySelector(".close").onclick = closePanel;
    panel.querySelector(".close2").onclick = closePanel;
    const ph = panel.querySelector(".phead"), h2 = panel.querySelector("h2");
    if (headObs) headObs.disconnect();
    headObs = new IntersectionObserver(([en]) => ph.classList.toggle("on", !en.isIntersecting && en.boundingClientRect.top < en.rootBounds.top + 10), { root: panel, threshold: 0 });
    headObs.observe(h2);
    drawStrip(a);
    emit("panelfill", a, panel);
    fillRangePart(true);
    loadCovers();
    if (!linksP) loadLinks().then(() => { if (picked === a) { const sl = panel.querySelector(".outslot"); if (sl) sl.innerHTML = outLinks(a); } });
    await loadDetailOf(a);
    if (picked !== a) return;
    const det = detail[a.k];
    if (!det) { ID("alltime").innerHTML = detailFailed ? `<p class="note failed" role="alert">${FAILED}</p>` : `<p class="note">${noDetailWhy(a)}</p>`; return; }
    const tr = det.tracks.map((t) => ({ n: t.n, pv: t.pv, yt: t.yt, al: t.al, d: sumQ(t.q, Q0, QL) })).filter((t) => t.d).sort((x, y) => y.d - x.d).slice(0, 3);
    const al = det.albums.map((t) => ({ n: t.n, d: sumQ(t.q, Q0, QL) })).filter((t) => t.d).sort((x, y) => y.d - x.d)[0];
    ID("alltime").innerHTML = `<h3>Most played tracks, all time</h3>${trackList(tr)}${al ? `<h3>Most played album, all time</h3><div class="album">${coverBox(a, al.n, "big", "t250", true)}<span><b>${esc(al.n)}</b><br><span class="n num">${days(al.d)}</span></span></div>` : ""}`;
    fillRangePart();
  }
  const MIN_DAYS = 5;
  function fillRangePart(skeleton) {
    const a = picked, box = ID("inrange");
    if (!a || !box) return;
    const [i0, i1] = range, d = sum(a.q, i0, i1);
    if (stripG) markRange(stripG);
    ID("rh").textContent = rangeLabel(range);
    if (d < MIN_DAYS) { box.innerHTML = `<p class="note">${d ? "Only a few days" : "No days"} with ${esc(a.n)} in this range. Details show from ${MIN_DAYS} days.</p>`; return; }
    let html = `<div class="stats one"><div><b class="num">${fmt(d)}</b><span>days in the range</span></div></div>`;
    const det = detail && detail[a.k];
    if (!skeleton && det) {
      const q0 = i0 + Q0, q1 = i1 + Q0;
      const tr = det.tracks.map((t) => ({ n: t.n, pv: t.pv, yt: t.yt, al: t.al, d: sumQ(t.q, q0, q1) })).filter((t) => t.d).sort((x, y) => y.d - x.d).slice(0, 5);
      const al = det.albums.map((t) => ({ n: t.n, d: sumQ(t.q, q0, q1) })).filter((t) => t.d).sort((x, y) => y.d - x.d).slice(0, 3);
      html += tr.length ? `<h3>Most played tracks</h3>${trackList(tr)}` : `<p class="note">Nothing on the record in this range.</p>`;
      if (al.length) html += `<h3>Most played albums</h3><ul class="tracks">${al.map((t) => `<li>${coverBox(a, t.n, "", null, true)}<span class="t">${esc(t.n)}</span><span class="n num">${days(t.d)}</span></li>`).join("")}</ul>`;
    }
    box.innerHTML = html;
  }
  let stripG = null;
  function drawStrip(a) {
    const w = 340, h = 56, hostEl = ID("strip");
    const s = d3.select(hostEl).append("svg").attr("viewBox", `0 0 ${w} ${h + 14}`).attr("role", "img").attr("aria-label", `${a.n}, days per quarter`);
    const xs = d3.scaleLinear().domain([0, NQ]).range([0, w]);
    const y = d3.scaleLinear().domain([0, d3.max(a.q) || 1]).range([h, 2]);
    stripG = s.append("g");
    quarterBars(stripG, a.q, xs, y, h);
    const ax = s.append("g").attr("class", "axis");
    for (let yr = Math.ceil(Q0 / 4 / 5) * 5; yr <= QL / 4; yr += 5) ax.append("text").attr("x", xs(qi(yr * 4))).attr("y", h + 12).text(yr);
    const stripTip = (e) => { const [px] = d3.pointer(e, s.node()); const i = Math.max(0, Math.min(NQ - 1, Math.floor(xs.invert(px)))); return `<b>${qLabel(i + Q0)}</b><br>${days(a.q[i])} <span class="k">with ${esc(a.n)}</span>`; };
    s.on("pointermove", (e) => { if (e.pointerType !== "touch") showTip(e, stripTip(e)); })
      .on("click", (e) => { if (M_touch === "touch") tapTip(e, stripTip(e)); })
      .on("pointerleave", (e) => { if (e.pointerType !== "touch") hideTip(); });
  }
  const views = new Map();
  let deepMin = "";
  const tabsEl = ID("tabs");
  let current = "most";
  function addView(v) {
    views.set(v.id, v);
    if (v.builtin) return;
    const b = document.createElement("button");
    b.type = "button"; b.className = "tab"; b.dataset.view = v.id; b.textContent = v.label; b.setAttribute("aria-controls", v.el.id);
    tabsEl.append(b);
  }
  addView({ id: "most", label: "Artists", el: ID("view-most"), builtin: true });
  tabsEl.addEventListener("click", (e) => { const b = e.target.closest(".tab"); if (b) showView(b.dataset.view, { push: true }); });
  tabsEl.addEventListener("click", (e) => {
    if (!e.target.closest(".tab")) return;
    const head = document.querySelector(".view-head"), fig = ID("ribbon-fig");
    const gap = head.getBoundingClientRect().top - fig.getBoundingClientRect().bottom;
    deepMin = gap < 0 ? `calc(${CSS.supports("height", "100svh") ? "100svh" : "100vh"} - ${fig.offsetHeight}px)` : "";
    if (gap < 0) window.scrollTo({ top: scrollY + gap - 4 });
  });
  const VIEW_ALIAS = { tried: "newcomers" };
  function showView(id, opts = {}) {
    id = VIEW_ALIAS[id] || id;
    if (!views.has(id)) id = "most";
    const prev = current;
    if (prev === id && opts.push) return;
    current = id;
    ID("view-h").textContent = views.get(id).label;
    for (const [k, v] of views) v.el.hidden = k !== id;
    tabsEl.querySelectorAll(".tab").forEach((b) => b.setAttribute("aria-pressed", b.dataset.view === id));
    document.body.dataset.view = id;
    countStretch();
    hashExtra.v = id === "most" ? null : id;
    setHash(opts.push ? { tab: id } : undefined);
    if (prev !== id && views.get(prev) && views.get(prev).hide) views.get(prev).hide();
    const sec = views.get(id).el.parentElement;
    if (prev !== id) sec.style.minHeight = sec.offsetHeight + "px";
    Promise.resolve(views.get(id).show && views.get(id).show()).finally(() => requestAnimationFrame(() => { sec.style.minHeight = deepMin; }));
    rangeNums();
    emit("view", id);
  }
  const PV_BASE = "https://20years.adamfreisinger.me/";
  let pvStory = null, pvHeld = !!h0.get("s"), pvLast = null, pvT = 0;
  const PV_TAB = { arrivals: "lifelines" };
  const pvUrl = () => PV_BASE + window.location.search + (pvStory ? "#story/" + encodeURIComponent(pvStory) : current !== "most" ? "#" + (PV_TAB[current] || current) : "");
  const pageview = () => {
    if (pvT) return;
    pvT = setTimeout(() => {
      pvT = 0;
      if (pvHeld) return;
      const u = pvUrl();
      if (u === pvLast) return;
      pvLast = window.MPpv = u;
      if (window.plausible) window.plausible("pageview", { url: u });
    }, 0);
  };
  const storyPage = (slug, moving) => { pvStory = slug || null; pvHeld = !!moving; pageview(); };
  on("view", pageview);
  function applyHash() {
    const p = new URLSearchParams(location.hash.slice(1));
    for (const k of Object.keys(hashExtra)) hashExtra[k] = p.get(k);
    const rib = p.get("rib") === "mix" && !!BK;
    if (rib !== (ribMode === "mix")) { mixBox.checked = rib; ribMode = rib ? "mix" : "plain"; syncSeg(); drawBars(); emit("mix", rib); }
    emit("hash", p);
    const a = parseQ(p.get("from")), b = parseQ(p.get("to"));
    if (a != null && b != null && a >= 0 && b >= a && b < NQ && (a !== range[0] || b !== range[1])) setRange([a, b]);
    const v = p.get("v") || "most";
    if (v !== current) showView(v);
    const k = p.get("a"), art = k && byKey.get(k);
    if (art) { if (picked !== art) openPanel(art, { quiet: true }); }
    else if (picked) closePanel({ replace: true });
    setHash();
  }
  window.addEventListener("popstate", applyHash);
  window.addEventListener("hashchange", applyHash);
  const homeLink = document.querySelector("h1 a.home");
  if (homeLink) homeLink.addEventListener("click", (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    history.pushState({ home: 1 }, "", location.pathname + location.search);
    applyHash();
    emit("home");
    setRange([NQ - 8, NQ - 1]);
    window.scrollTo(0, 0);
  });
  const nextCache = {};
  const loadNext = (name) => (nextCache[name] ||= getJSON(DATA + name).catch(() => null));
  window.MP = {
    DATA, BASE, Q0, NQ, QL, N, H, ML, MR, MIN_DAYS, artists, byKey, BK, qB, NB, qListen, qArtistDays, qPlays,
    get range() { return range; }, setRange, get picked() { return held ? null : picked; }, get panelHeld() { return held ? picked : null; }, setPanelHold: (f) => { holdFn = f; }, openPanel, closePanel,
    get x() { return x; }, ribbonWidth: () => host.clientWidth, NAME_MIN, term, get genreColours() { return ribMode === "mix"; }, setGenreColours: (on) => { if (!BK || mixBox.checked === !!on) return; mixBox.checked = !!on; mixBox.onchange(); }, bestClip, bestVideo, ytFall, ytLink, addStretchSource: (id, s) => { sources[id] = s; }, playStretch: (id, fromKey) => playStretch(fromKey, id), get paused() { return paused; }, refreshStretch: () => countStretch(), get stretchSrc() { return stretch ? stretch.src : null; }, get stretchKey() { return stretch ? stretch.items[stretch.i].key : null; }, defineTerm, magnify: (e, a) => magnify(e, a),
    fmt, days, esc, qLabel, rangeLabel, yearOf, sum, sumQ, top, quarterBars, markRange, barWidth, yearAxis, glide, squareInto, pct, parseQ, qStr,
    showTip, hideTip, tapTip, get touch() { return M_touch === "touch"; }, coverTip, tip,
    photoHTML, creditHTML, tagsHTML, tagColour, bucketOf, bucketVar, artistCover, coverOf, albumYear, coverImg, watchCovers, warm, warmed,
    loadDetail, loadDetailOf, get detail() { return detail; }, get detailAll() { return detailAll; }, get covers() { return covers; }, get coversReady() { return loadCovers(); }, loadCovers, coverBox, loadNext, getJSON, failed, still, applyHash,
    play: (pv) => (playing === pv ? toggle() : play(pv)), get playing() { return playing; }, playBtn, get ribMode() { return ribMode; },
    on, emit, hash: hashExtra, setHash, params: h0, addView, showView, get view() { return current; }, views, storyPage,
    get range2() { return range2; }, setRange2(r, opts) { range2 = r; Object.assign(r2, opts || {}); drawRange2(); },
    setRangeCount: (id, f) => { rangeCounts[id] = f; if ((document.body.dataset.view || "most") === id) rangeNums(); },
  };
  for (const f of window.MPq || []) { try { f(window.MP); } catch (e) { err("view: " + (e.stack || e)); } }
  window.MPq = { push: (f) => f(window.MP) };
  let pressed = null, pressedAt = 0, insetH = 0;
  document.addEventListener("click", (e) => { const c = e.target.closest && e.target.closest("button, a, [tabindex]"); if (c && ID("main").contains(c)) { pressed = c; pressedAt = performance.now(); } }, true);
  const insetBottom = () => {
    let top = innerHeight, topT = innerHeight;
    for (const el of [ID("transport"), ID("story")]) if (el && !el.hidden && getComputedStyle(el).display !== "none" && (el.id !== "transport" || el.classList.contains("show"))) {
      const t = el.getBoundingClientRect().top;
      top = Math.min(top, t);
      if (el.id === "transport") topT = t;
    }
    const h = Math.max(0, Math.round(innerHeight - top));
    document.body.style.setProperty("--inset-t", Math.max(0, Math.round(innerHeight - topT)) + 16 + "px");
    document.documentElement.style.scrollPaddingBottom = h + 8 + "px";
    document.body.style.setProperty("--inset-b", h + 16 + "px");
    if (h > insetH && pressed && pressed.isConnected && !pressed.closest(".story, #transport") && performance.now() - pressedAt < 3000 && !picked) {
      const r = pressed.getBoundingClientRect(), over = r.bottom + 8 - (innerHeight - h);
      if (over > 0 && r.top - over > 0) requestAnimationFrame(() => scrollBy({ top: over, behavior: still.matches ? "auto" : "smooth" }));
    }
    insetH = h;
  };
  for (const el of [ID("transport"), ID("story")]) if (el) {
    new ResizeObserver(() => requestAnimationFrame(insetBottom)).observe(el);
    new MutationObserver(() => setTimeout(insetBottom, 300)).observe(el, { attributes: true, attributeFilter: ["class", "hidden", "style"] });
  }
  addEventListener("resize", insetBottom);
  draw();
  render();
  showView(h0.get("v") || "most");
  on("detail", () => { countStretch(); markClips(); });
  const ha = h0.get("a");
  if (ha && byKey.get(ha)) openPanel(byKey.get(ha), { quiet: true });
  const fillPhotos = () => { for (const [k, li] of rows) fillPhoto(li, byKey.get(k)); if (picked) refreshPanelPhoto(); };
  photosP.then(fillPhotos);
  on("covers", () => { fillPhotos(); fillCoverBoxes(); });
  Promise.all([photosP, standInP]).then(() => emit("covers"));
  {
    const kinds = ["pointerdown", "touchstart", "keydown", "wheel", "scroll"], how = { capture: true, passive: true };
    const first = (e) => {
      for (const t of kinds) removeEventListener(t, first, how);
      const play = e.target && e.target.closest && e.target.closest(PLAY_CONTROLS);
      if (play) Promise.allSettled([loadPreviews(), loadDetailFirst()]).then(() => loadCovers()); else loadCovers();
    };
    requestAnimationFrame(() => setTimeout(() => { if (!coversP) for (const t of kinds) addEventListener(t, first, how); }, 0));
  }
})();
