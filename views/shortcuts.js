window.MPq.push((MP) => {
  const { Q0, NQ, N, esc, qLabel } = MP;
  const transport = document.getElementById("transport");
  if (!transport) return;
  const SET = /full (album|show|concert|set|ep|lp|performance)|live set|\bcercle\b|live (at|from|in|@) .*(festival|stage|20\d\d|\|)|live @|\bmixed\b|dj-kicks|boiler room|essential mix|\bconcert\b|\bdocumentary\b|\bchapter \d+ of\b|\b(dj|live|continuous) mix\b|\bmixtape\b|\blive stream\b|\bpodcast\b|\bvinyl lp\b|\[ep\]|\(piano set\)|\bon kexp\b|\bdj set\b/i;
  const playable = (t) => t && t.pv != null && !SET.test(t.n) && !SET.test(t.al || "");
  const same = (r, s) => !!r && !!s && r[0] === s[0] && r[1] === s[1];
  const live = document.createElement("span");
  live.className = "sr"; live.setAttribute("aria-live", "polite");
  document.body.append(live);
  async function data() {
    const [, pk] = await Promise.all([MP.loadDetail(), MP.loadNext("peaks.json")]);
    const look = new Map();
    for (const [k, d] of Object.entries(MP.detail || {})) for (const t of (d && d.tracks) || []) look.set(k + "|" + t.n, t);
    return { peaks: (pk && pk.peaks) || [], look };
  }
  function bestItems({ peaks, look }) {
    const out = [], seen = new Set(), pvs = new Set();
    for (const [k, n, q, , d] of peaks.filter((p) => p[3] === 1 && p[4] >= 4).sort((p, q) => q[4] - p[4] || p[2] - q[2])) {
      const a = MP.byKey.get(k), t = look.get(k + "|" + n);
      if (!a || !playable(t) || seen.has(k) || pvs.has(t.pv)) continue;
      seen.add(k); pvs.add(t.pv);
      out.push({ key: "best|" + t.pv, pv: t.pv, a, n: t.n, note: `${d} days in ${qLabel(q)}` });
      if (out.length === N) break;
    }
    return out;
  }
  function topItems({ peaks, look }) {
    const byQ = new Map();
    for (const [k, n, q, rank] of peaks) {
      if (rank !== 1 || byQ.has(q)) continue;
      const a = MP.byKey.get(k), t = look.get(k + "|" + n);
      if (a && playable(t)) byQ.set(q, { key: "q" + (q - Q0), qi: q - Q0, pv: t.pv, a, n: t.n, note: `top in ${qLabel(q)}` });
    }
    return [...byQ.entries()].sort((p, q) => p[0] - q[0]).map((e) => e[1]);
  }
  const QUEUES = {
    best: { label: "God mode", hello: "Degreelessness Mode On" },
    tops: { label: "Every key", hello: "Very Happy Ammo Added" },
  };
  let helloUntil = 0;
  const lineOf = (label, hello) => (it, nx, st) => performance.now() < helloUntil && st.i === 0 ? esc(hello)
    : `${esc(label)} · ${esc(it.note)} · ${st.i + 1} of ${st.items.length}${nx ? ` · next: ${esc(nx.a.n)}, <i>${esc(nx.n)}</i>` : ""}`;
  let walk = null, closing = false;
  document.addEventListener("click", (e) => { if (walk && e.target.closest && e.target.closest("#transport [data-close], .stretchstop")) closing = true; }, true);
  const Q = { best: [], tops: [] };
  const noop = () => {};
  const { best, tops } = QUEUES;
  MP.addStretchSource("best", { label: best.label, title: best.label, named: best.label, items: () => Q.best, preview: noop, mark: noop,
    line: lineOf(best.label, best.hello) });
  MP.addStretchSource("tops", { label: tops.label, title: tops.label, named: tops.label, items: () => Q.tops, preview: noop,
    line: lineOf(tops.label, tops.hello),
    mark: (key) => {
      if (!walk) return;
      if (key == null) {
        if (walk.on && same(MP.range, walk.set) && (closing || walk.last)) MP.setRange(walk.orig);
        walk = null; closing = false;
        return;
      }
      const it = Q.tops.find((x) => x.key === key);
      if (!it) return;
      walk.last = it === Q.tops[Q.tops.length - 1];
      if (!walk.on) return;
      if (walk.set && !same(MP.range, walk.set)) { walk.on = false; return; }
      walk.set = [it.qi, it.qi];
      MP.setRange(walk.set);
    } });
  async function start(id) {
    const hello = QUEUES[id].label;
    const d = await data();
    Q.best = bestItems(d); Q.tops = topItems(d);
    if (!Q[id].length) return;
    helloUntil = performance.now() + 3500;
    walk = id === "tops" ? { orig: [...MP.range], set: null, on: true, last: false } : null;
    closing = false;
    live.textContent = "";
    setTimeout(() => (live.textContent = `${hello}. ${Q[id].length} songs.`), 50);
    await MP.playStretch(id);
    setTimeout(() => {
      const el = transport.querySelector(".stretch");
      if (el && MP.stretchSrc === id && MP.stretchKey === Q[id][0].key) el.innerHTML = lineOf(hello, "")(Q[id][0], Q[id][1], { i: 0, items: Q[id] });
    }, 3600);
  }
  const typing = (t) => t && (t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable ||
    (t.tagName === "INPUT" && !/^(checkbox|radio|button|submit|reset|range|color)$/i.test(t.type)));
  const hash = (s) => {
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
    return h;
  };
  const SHORTCUTS = [
    { size: 5, hash: 0x6c74e559, run: () => start("best") },
    { size: 5, hash: 0x85a88e9c, run: () => start("tops") },
  ];
  const HOLD = 0x78cfb8d1;
  let buf = "";
  addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || typing(e.target)) return;
    const k = e.key.length === 1 && /[a-z]/i.test(e.key) ? e.key.toLowerCase() : "";
    if (!k) { if (!/^(Shift|CapsLock)$/.test(e.key)) buf = ""; return; }
    if (hash(buf.slice(-2) + k) === HOLD) e.stopImmediatePropagation();
    buf = (buf + k).slice(-8);
    const hit = SHORTCUTS.find((s) => hash(buf.slice(-s.size)) === s.hash);
    if (hit) { buf = ""; hit.run(); }
  }, true);
  const icon = document.querySelector('link[rel~="icon"][type="image/svg+xml"]');
  if (icon) {
    const plain = icon.href;
    let svg = null, timer = 0, deg = 0, loading = null;
    const frame = () => {
      const [head, body] = svg;
      icon.href = "data:image/svg+xml," + encodeURIComponent(`${head}<g transform="rotate(${deg} 32 32)">${body}</g></svg>`);
      deg = (deg + (MP.stretchSrc === "best" || MP.stretchSrc === "tops" ? 335 : 25)) % 360;
    };
    const sync = async () => {
      const on = transport.classList.contains("show") && MP.playing != null && !MP.paused && !MP.still.matches;
      if (on && !svg) {
        loading ||= fetch(plain).then((r) => r.text()).then((t) => { const m = /^([\s\S]*?<\/style>)([\s\S]*)<\/svg>\s*$/.exec(t); svg = m ? [m[1], m[2]] : null; }).catch(() => {});
        await loading;
        if (!svg) return;
      }
      if (on && !timer) { frame(); timer = setInterval(frame, 125); }
      else if (!on && timer) { clearInterval(timer); timer = 0; }
      if (!transport.classList.contains("show") && icon.href !== plain) { deg = 0; icon.href = plain; }
    };
    new MutationObserver(sync).observe(transport, { attributes: true, childList: true, subtree: true, attributeFilter: ["class", "aria-label"] });
    MP.still.addEventListener("change", sync);
  }
  const banner = [
    "   █                       ▂",
    "  ██             ▃     ▆▅▂▆██▁  ▁",
    "  ██▂▆▂▄▁   ▂  ▁ █▄▅▃▅▇███████  █▄▃",
    "  ███████▇▄▃█▆▇█▆█████████████▆████",
    "  ▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔▔",
    "",
    "> Oh, so you are a tinkerer yourself.",
  ].join("\n");
  console.log(`%c${banner}`, "font: 12px/1 ui-monospace, Menlo, Consolas, monospace");
});
