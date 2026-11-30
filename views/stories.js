window.MPq.push((MP) => {
  if (!MP.applyHash) return;
  const ID = (s) => document.getElementById(s);
  const KEYS = ["from", "to", "v", "a", "rib", "cmp", "tk", "slight", "stouch", "smix"];
  const canon = (p) => KEYS.map((k) => k + "=" + (k === "v" && p.get(k) === "most" ? "" : p.get(k) || "")).join("&");
  const here = () => new URLSearchParams(location.hash.slice(1));
  const asStory = (p) => {
    const k = p.get("a");
    if (!cur || !k || !(cur.names || []).includes(k)) return p;
    const q = new URLSearchParams(p), a = new URLSearchParams(cur.state).get("a");
    if (a) q.set("a", a); else q.delete("a");
    return q;
  };
  const { parseQ } = MP;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const frame = () => new Promise(requestAnimationFrame);
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
  const reduced = () => !!(MP.still && MP.still.matches);
  let list = [], cycle = [], bySlug = new Map();
  let cur = null, paused = false, last = -1, applying = false, ready = false, run = 0;
  const wanted = MP.params.get("s");
  MP.hash.s = wanted || null;
  const invite = document.createElement("p");
  invite.className = "story-invite"; invite.hidden = true;
  invite.innerHTML = `<button type="button" class="storybtn" aria-controls="story"></button>`;
  const inviteBtn = invite.querySelector("button");
  const intro = document.querySelector(".head .intro");
  if (intro) intro.after(invite);
  const inner = `<button type="button" class="story-x" aria-label="Close the stories"><span aria-hidden="true">×</span></button>
    <div class="story-body"><h2 class="story-h" tabindex="-1"></h2><p class="story-t"></p></div>
    <p class="story-paused"></p>
    <div class="story-act"><button type="button" class="story-play" hidden></button><span class="story-n"></span><button type="button" class="story-prev"><i class="gl gl-prev" aria-hidden="true"></i>Previous</button><button type="button" class="story-again">Show it again</button><button type="button" class="story-next"></button></div>
    <p class="story-note" hidden></p>`;
  const card = document.createElement("aside");
  card.className = "story"; card.id = "story"; card.hidden = true;
  card.setAttribute("aria-label", "Story");
  card.innerHTML = inner;
  card.querySelector(".story-body").setAttribute("aria-live", "polite");
  const views = document.querySelector("section.views");
  if (views) views.before(card); else document.body.append(card);
  const dock = document.createElement("div");
  dock.className = "story story-dock"; dock.hidden = true;
  dock.setAttribute("aria-label", "Story");
  dock.innerHTML = inner;
  invite.append(dock);
  const pdock = document.createElement("div");
  pdock.className = "story story-panel"; pdock.hidden = true;
  pdock.setAttribute("aria-label", "Story");
  pdock.innerHTML = inner;
  const both = [card, dock, pdock];
  const Q = (sel) => ({ set textContent(v) { both.forEach((c) => (c.querySelector(sel).textContent = v)); }, set disabled(v) { both.forEach((c) => (c.querySelector(sel).disabled = v)); }, set hidden(v) { both.forEach((c) => (c.querySelector(sel).hidden = v)); } });
  let dockSeen = true;
  const wide = matchMedia("(min-width: 1180px)");
  const phone = matchMedia("(max-width: 600px)");
  const calm = () => phone.matches && !reduced();
  if (MP.setPanelHold) MP.setPanelHold(() => phone.matches && !!MP.hash.s);
  let moving = null, told = false;
  const mark = () => {
    document.body.classList.toggle("stories-on", !!moving || !!(cur && (cur.end || !paused)));
    document.body.classList.toggle("stories-moving", !!moving);
    if (told && MP.storyPage) MP.storyPage(cur && !cur.end ? cur.slug : null, !!moving);
  };
  const release = () => setTimeout(() => { if (!moving && MP.panelHeld && !MP.hash.s) MP.closePanel({ replace: true }); }, 0);
  for (const t of ["range", "view", "panel", "home"]) MP.on(t, release);
  const overPanel = () => !!MP.picked && !wide.matches;
  const shownCopy = () => (!card.hidden ? card : !pdock.hidden ? pdock : !dock.hidden && !dock.classList.contains("away") ? dock : null);
  const ROLES = ["story-next", "story-prev", "story-play", "story-again", "story-x", "story-a", "story-h"];
  function focusKey() {
    const ae = document.activeElement;
    if (!ae || !both.some((c) => c.contains(ae))) return null;
    return { role: ROLES.find((r) => ae.classList.contains(r)) || "story-h", k: ae.dataset ? ae.dataset.k : null };
  }
  const usable = (el) => el && !el.disabled && !el.hidden && el.getClientRects().length && getComputedStyle(el).visibility !== "hidden";
  function refocus(key) {
    if (!key) return;
    const c = shownCopy(), ae = document.activeElement;
    if (!c || (c.contains(ae) && usable(ae))) return;
    const pick = (sel) => { const el = c.querySelector(sel); return usable(el) ? el : null; };
    const el = pick("." + key.role + (key.k ? `[data-k="${CSS.escape(key.k)}"]` : "")) || pick(".story-h") || pick(".story-next");
    if (el) el.focus({ preventScroll: true });
  }
  const place = () => {
    const key = focusKey();
    placeCopies();
    refocus(key);
  };
  const placeCopies = () => {
    const on = !!cur, over = on && overPanel(), docked = on && !phone.matches;
    const panel = ID("panel");
    if (over && panel && pdock.parentNode !== panel) panel.insertBefore(pdock, panel.querySelector(".ptop") || null);
    pdock.hidden = !over;
    watchDock();
    dock.hidden = !docked;
    card.hidden = !on || over || (docked && dockSeen);
    dock.classList.toggle("away", docked && (!dockSeen || over));
  };
  let seenRaf = 0;
  const watchDock = () => {
    if (seenRaf) return;
    seenRaf = requestAnimationFrame(() => {
      seenRaf = 0;
      const r = (dock.hidden ? invite : dock).getBoundingClientRect(), seen = r.top >= 0 && r.top < innerHeight;
      if (seen !== dockSeen) { dockSeen = seen; place(); }
    });
  };
  addEventListener("scroll", watchDock, { passive: true });
  addEventListener("resize", watchDock);
  MP.on("panelfill", () => { pdock.remove(); place(); });
  MP.on("panel", () => place());
  wide.addEventListener ? wide.addEventListener("change", place) : null;
  phone.addEventListener ? phone.addEventListener("change", place) : null;
  const transport = ID("transport");
  const lift = () => card.style.setProperty("--story-lift", (transport && transport.offsetHeight ? transport.offsetHeight : 0) + "px");
  if (transport) new ResizeObserver(() => requestAnimationFrame(lift)).observe(transport);
  const posOf = (s) => (s ? cycle.indexOf(s) : -1);
  const at = () => (cur && cur.end ? cycle.length : cur && posOf(cur) >= 0 ? posOf(cur) : last);
  const endCard = () => ({ end: true, slug: null, names: [], headline: "Still no short answer",
    text: "Someone will ask me again what music I listen to. This time I can send a link. This quarter looks ordinary, but so did 2017 Q4, and it brought Hidden Orchestra. The next Antiphon might be playing somewhere in this one." });
  function sync() {
    const key = focusKey(), i = at();
    inviteBtn.textContent = !cycle.length ? "" : i < 0 ? "Show me a story" : i >= cycle.length - 1 ? "Start the stories again" : "Show me the next story";
    mark();
    release();
    invite.hidden = !cycle.length;
    inviteBtn.hidden = !!cur;
    both.forEach((c) => c.classList.toggle("paused", paused));
    place();
    if (!cur) return;
    for (const c of both) { const used = new Set(); fill(c.querySelector(".story-h"), cur.headline, used); fill(c.querySelector(".story-t"), cur.text, used); }
    syncPlay();
    Q(".story-paused").textContent = paused ? `You wandered off from “${cur.headline}”.` : "";
    Q(".story-prev").disabled = i <= 0;
    Q(".story-again").hidden = !paused;
    Q(".story-n").hidden = !!cur.end;
    Q(".story-n").textContent = cur.end ? "" : `${i + 1} of ${cycle.length}`;
    for (const c of both) c.classList.toggle("story-end", !!cur.end);
    for (const c of both) c.querySelector(".story-next").innerHTML = cur.end ? "Start again" : `Next<span class="story-wd"> story</span><i class="gl gl-next" aria-hidden="true"></i>`;
    lift();
    refocus(key);
  }
  function apply(s) {
    const h = `#${s.state}&s=${s.slug}`;
    history.replaceState(history.state, "", h);
    const was = applying; applying = true;
    try {
      if (location.hash === h) { MP.applyHash(); return; }
      const p = new URLSearchParams(s.state);
      MP.setGenreColours(p.get("rib") === "mix");
      MP.emit("hash", p);
      const a = parseQ(p.get("from")), b = parseQ(p.get("to"));
      if (a != null && b != null && (a !== MP.range[0] || b !== MP.range[1])) MP.setRange([a, b]);
      const v = p.get("v") || "most";
      if (MP.view !== v) MP.showView(v);
      const art = p.get("a") && MP.byKey.get(p.get("a"));
      if (art) { if (MP.picked !== art) MP.openPanel(art, { quiet: true }); } else if (MP.picked) MP.closePanel({ replace: true });
    } finally { applying = was; }
  }
  function setStory(s) {
    cur = s; paused = false;
    if (posOf(s) >= 0) last = posOf(s);
    if (MP.hash.s !== s.slug) { MP.hash.s = s.slug; MP.setHash(); }
    sync();
  }
  function pause() {
    if (!cur || paused) return;
    paused = true;
    if (MP.hash.s) { MP.hash.s = null; MP.setHash(); }
    sync();
  }
  function showEnd() {
    run++; moving = null; applying = false;
    history.pushState({ story: "end" }, "", location.href);
    cur = endCard(); paused = false; last = cycle.length;
    if (MP.hash.s) { MP.hash.s = null; MP.setHash(); }
    if (MP.panelHeld) MP.closePanel({ replace: true });
    cur.canon = canon(here());
    sync();
  }
  function end() {
    run++; cur = null; paused = false; moving = null;
    if (MP.hash.s) { MP.hash.s = null; MP.setHash(); }
    sync();
  }
  function restTop() {
    const fig = ID("ribbon-fig"), head = document.querySelector(".view-head");
    if (!fig) return scrollY;
    const t = fig.getBoundingClientRect().top;
    if (t > 0) return scrollY + t;
    const g = head ? head.getBoundingClientRect().top - fig.getBoundingClientRect().bottom : 0;
    return g < 0 ? scrollY + g - 4 : scrollY;
  }
  async function scrollTo(top, ms, token) {
    const y0 = scrollY, d = top - y0;
    if (Math.abs(d) < 2) return;
    const t0 = performance.now();
    for (;;) {
      await frame();
      if (token !== run) return;
      const k = Math.min(1, (performance.now() - t0) / ms);
      window.scrollTo(0, y0 + d * ease(k));
      if (k >= 1) return;
    }
  }
  const scrollMs = (top) => Math.round(Math.min(800, 450 + Math.abs(top - scrollY) / 4));
  function brushParts() {
    const svg = document.querySelector("#ribbon svg"), x = MP.x;
    if (!svg || !x) return null;
    const px0 = x(MP.range[0]), px1 = x(MP.range[1] + 1);
    for (const g of svg.querySelectorAll("g")) {
      const sel = g.querySelector(":scope > rect.selection");
      if (!sel || sel.style.display === "none") continue;
      if (Math.abs(+sel.getAttribute("x") - px0) < 1.5 && Math.abs(+sel.getAttribute("width") - (px1 - px0)) < 1.5) {
        const hw = g.querySelector(":scope > .handle--w"), he = g.querySelector(":scope > .handle--e");
        return { sel, hw, he, hs: hw ? +hw.getAttribute("width") || 0 : 0, grips: g.querySelectorAll(":scope > .grip") };
      }
    }
    return null;
  }
  function drawWindow(b, p0, p1) {
    b.sel.setAttribute("x", p0); b.sel.setAttribute("width", Math.max(1, p1 - p0));
    if (b.hw) b.hw.setAttribute("x", p0 - b.hs / 2);
    if (b.he) b.he.setAttribute("x", p1 - b.hs / 2);
    b.grips.forEach((gr) => gr.setAttribute("x", (gr.__data__ === "w" ? p0 : p1) - 4));
  }
  async function glide(to, ms, token) {
    const from = MP.range.slice();
    if (from[0] === to[0] && from[1] === to[1]) return;
    const b = brushParts(), x = MP.x, t0 = performance.now();
    let lastSet = 0;
    for (;;) {
      await frame();
      if (token !== run) return;
      const k = Math.min(1, (performance.now() - t0) / ms), e = ease(k);
      const f0 = from[0] + (to[0] - from[0]) * e, f1 = from[1] + 1 + (to[1] + 1 - from[1] - 1) * e;
      const r = [Math.round(f0), Math.max(Math.round(f0), Math.round(f1) - 1)];
      if (k >= 1) { MP.setRange(to); return; }
      if ((r[0] !== MP.range[0] || r[1] !== MP.range[1]) && performance.now() - lastSet > 90) { MP.setRange(r); lastSet = performance.now(); }
      if (b && b.sel.isConnected) drawWindow(b, x(f0), x(f1));
    }
  }
  function panelSettled() {
    const p = ID("panel");
    const anims = p && p.getAnimations ? p.getAnimations() : [];
    if (!anims.length) return Promise.resolve();
    return Promise.race([Promise.all(anims.map((an) => an.finished.catch(() => {}))), wait(600)]);
  }
  async function walk(s, token) {
    const p = new URLSearchParams(s.state);
    applying = true;
    try {
      const top = restTop(), sms = scrollMs(top);
      const scrolling = scrollTo(top, sms, token);
      if (MP.picked && MP.picked.k !== p.get("a")) { await wait(80); if (token !== run) return; MP.closePanel({ replace: true }); }
      const mix = p.get("rib") === "mix";
      if (MP.genreColours !== mix) { await wait(120); if (token !== run) return; MP.setGenreColours(mix); }
      await wait(Math.max(0, sms * 0.6 - 200));
      if (token !== run) return;
      const a = parseQ(p.get("from")), b = parseQ(p.get("to")), v = p.get("v") || "most";
      if (s.prelude && a != null && b != null) {
        const q = new URLSearchParams(s.prelude), a0 = parseQ(q.get("from")), b0 = parseQ(q.get("to"));
        if (a0 != null && b0 != null) {
          await glide([a0, b0], 900, token);
          if (token !== run) return;
          if (MP.view !== v) MP.showView(v);
          await wait(1100);
          if (token !== run) return;
          await glide([a, b], 1600, token);
        }
      } else if (a != null && b != null) {
        const d = Math.max(Math.abs(a - MP.range[0]), Math.abs(b - MP.range[1])), gms = Math.round(Math.min(1300, 900 + d * 6));
        const gliding = glide([a, b], gms, token);
        if (MP.view !== v) { await wait(gms * 0.8); if (token !== run) return; MP.showView(v); }
        await gliding;
      } else if (MP.view !== v) MP.showView(v);
      await scrolling;
      if (token !== run) return;
      const art = p.get("a") && MP.byKey.get(p.get("a"));
      if (art && MP.picked !== art) { MP.openPanel(art, { quiet: true }); await panelSettled(); }
      if (token !== run) return;
      if (v === "tracks") { await Promise.all([MP.loadDetail(), p.get("tk") === "peak" ? MP.loadNext("peaks.json") : null]); if (token !== run) return; }
      apply(s);
      await scrollOnce(s, token);
    } finally { if (token === run) applying = false; }
  }
  const vis = (el) => el && el.getClientRects().length && !el.closest("[hidden]");
  function subjectEl(s) {
    const views = document.querySelector("section.views");
    if (!views) return null;
    const keys = [...(s.names || []), new URLSearchParams(s.state).get("a")].filter(Boolean);
    for (const k of keys) {
      const a = MP.byKey.get(k);
      if (!a) continue;
      const own = [...views.querySelectorAll(`[data-k="${CSS.escape(k)}"]`)].find(vis);
      if (own) return own.closest("li, .tile, tr") || own;
      const w = document.createTreeWalker(views, NodeFilter.SHOW_TEXT), n = a.n.toLowerCase();
      for (let t = w.nextNode(); t; t = w.nextNode()) {
        const el = t.parentElement;
        if (t.textContent.toLowerCase().includes(n) && vis(el)) return el.closest("li, .tile, tr") || el;
      }
    }
    return null;
  }
  function bandBottom() {
    let b = phone.matches ? Math.round(innerHeight * 0.7) : innerHeight - 8;
    for (const id of ["story", "transport"]) {
      const el = ID(id);
      if (el && !el.hidden && el.offsetHeight && getComputedStyle(el).position === "fixed") b = Math.min(b, el.getBoundingClientRect().top - 8);
    }
    return b;
  }
  function targetTop(s) {
    const base = restTop(), el = subjectEl(s), fig = ID("ribbon-fig");
    if (!el || !fig) return base;
    const top0 = fig.offsetHeight + 8, bottom = bandBottom(), r = el.getBoundingClientRect();
    const y = r.top - (base - scrollY), h = Math.min(r.height, bottom - top0);
    if (y >= top0 - (phone.matches ? 0 : 8) && y + h <= bottom) return base;
    const max = document.documentElement.scrollHeight - innerHeight;
    const slack = Math.max(0, Math.min(64, (bottom - top0 - h) / 2));
    return Math.max(0, Math.min(max, scrollY + r.top - top0 - slack));
  }
  async function scrollOnce(s, token) {
    const named = [...(s.names || []), new URLSearchParams(s.state).get("a")].some(Boolean);
    let want = targetTop(s);
    for (let i = 0; i < 10; i++) {
      await wait(120);
      if (token !== run) return;
      const again = targetTop(s);
      if (Math.abs(again - want) < 2 && (!named || subjectEl(s))) break;
      want = again;
    }
    await scrollTo(want, Math.round(Math.min(900, 350 + Math.abs(want - scrollY) * 0.6)), token);
  }
  const out = (t) => 1 - (1 - t) ** 3;
  async function step1(to, ms, token) {
    const from = MP.range.slice();
    if (from[0] === to[0] && from[1] === to[1]) return;
    const t0 = performance.now();
    let lastSet = 0;
    for (;;) {
      await frame();
      if (token !== run) return;
      const k = Math.min(1, (performance.now() - t0) / ms), e = out(k);
      if (k >= 1) { MP.setRange(to); return; }
      const f0 = from[0] + (to[0] - from[0]) * e, f1 = from[1] + (to[1] - from[1]) * e;
      const r = [Math.round(f0), Math.max(Math.round(f0), Math.round(f1))];
      if ((r[0] !== MP.range[0] || r[1] !== MP.range[1]) && performance.now() - lastSet > 90) { MP.setRange(r); lastSet = performance.now(); }
    }
  }
  async function calmWalk(s, token) {
    const p = new URLSearchParams(s.state), v = p.get("v") || "most";
    const tab = MP.view !== v;
    if (tab) MP.showView(v);
    MP.emit("hash", p);
    const detail = Promise.race([Promise.all([MP.loadDetail(), v === "tracks" && p.get("tk") === "peak" ? MP.loadNext("peaks.json") : null]), wait(1500)]);
    if (tab) { await wait(240); if (token !== run) return false; }
    const mix = p.get("rib") === "mix";
    if (MP.genreColours !== mix) MP.setGenreColours(mix);
    const a = parseQ(p.get("from")), b = parseQ(p.get("to"));
    if (a != null && b != null) {
      if (s.prelude) {
        const q = new URLSearchParams(s.prelude), a0 = parseQ(q.get("from")), b0 = parseQ(q.get("to"));
        if (a0 != null && b0 != null) { await step1([a0, b0], 500, token); if (token !== run) return false; await wait(700); if (token !== run) return false; }
      }
      await step1([a, b], 560, token);
      if (token !== run) return false;
    }
    await detail;
    MP.emit("hash", p);
    await wait(120);
    if (token !== run) return false;
    await scrollOnce(s, token);
    await wait(80);
    return token === run;
  }
  async function go(s) {
    const token = ++run;
    history.pushState({ story: s.slug }, "", location.href);
    if (calm()) {
      moving = s; applying = true; mark();
      try {
        if (MP.picked) MP.closePanel();
        if (!(await calmWalk(s, token))) return;
        setStory(s);
        apply(s);
      } finally { if (token === run) { applying = false; moving = null; mark(); } }
      return;
    }
    setStory(s);
    if (reduced()) { applying = true; apply(s); applying = false; window.scrollTo(0, restTop()); return; }
    await walk(s, token);
    if (token === run) setStory(s);
  }
  const step = (d) => {
    if (!cycle.length) return;
    const i = at() + d;
    if (i < 0) return;
    if (i === cycle.length && cur && !cur.end) { showEnd(); return; }
    const s = cycle[i >= cycle.length ? 0 : i];
    if (moving && moving === s) return;
    go(s);
  };
  inviteBtn.onclick = () => { step(1); const c = shownCopy(); if (c) c.querySelector(".story-h").focus({ preventScroll: true }); };
  for (const c of both) {
    c.querySelector(".story-next").onclick = () => step(1);
    c.querySelector(".story-prev").onclick = () => step(-1);
    c.querySelector(".story-again").onclick = () => { if (cur) go(cur); };
    c.querySelector(".story-x").onclick = () => {
      const own = cur && cur.state && new URLSearchParams(cur.state).get("a");
      end();
      if (own && MP.picked && MP.picked.k === own) MP.closePanel({ replace: true });
      inviteBtn.focus({ preventScroll: true });
    };
  }
  let pending = 0;
  function fill(el, str, used) {
    el.textContent = "";
    let rest = str;
    for (;;) {
      let best = null;
      for (const k of cur.names || []) {
        const a = MP.byKey.get(k);
        if (!a || used.has(k)) continue;
        const i = rest.indexOf(a.n);
        if (i >= 0 && (!best || i < best.i)) best = { i, a, k };
      }
      if (!best) break;
      el.append(rest.slice(0, best.i));
      const b = document.createElement("button");
      b.type = "button"; b.className = "story-a"; b.dataset.k = best.k; b.textContent = best.a.n;
      el.append(b);
      used.add(best.k);
      rest = rest.slice(best.i + best.a.n.length);
    }
    el.append(rest);
  }
  for (const c of both) c.addEventListener("click", (e) => { const b = e.target.closest(".story-a"); const a = b && MP.byKey.get(b.dataset.k); if (a) MP.openPanel(a); });
  const stretchBtn = () => document.querySelector(".rangebar .stretchbtn") || document.querySelector(".stretchbtn");
  const lead = (s) => s && (s.lead || new URLSearchParams(s.state).get("a"));
  function syncPlay() {
    const sb = stretchBtn(), lbl = sb && sb.querySelector(".lbl"), on = !!(cur && !cur.end && !paused && sb && !sb.disabled && lbl && lbl.textContent.trim());
    const silent = on && MP.detail && !cur.quiet ? (cur.names || []).map((k) => MP.byKey.get(k)).filter((a) => a && !MP.bestClip(a)) : [];
    const note = silent.length ? `No preview of ${silent.map((a) => a.n).join(" or ")} to play here; the queue plays what has one.` : "";
    for (const c of both) {
      const b = c.querySelector(".story-play"), n = c.querySelector(".story-note");
      b.hidden = !on; if (on && b.innerHTML !== lbl.innerHTML) b.innerHTML = lbl.innerHTML;
      n.hidden = !note; if (n.textContent !== note) n.textContent = note;
    }
  }
  for (const c of both) c.querySelector(".story-play").onclick = () => {
    const sb = stretchBtn(), lbl = sb && sb.querySelector(".lbl"), k = lead(cur);
    if (!sb || sb.disabled) return;
    if (k && MP.playStretch && /^\s*Play/.test(lbl.textContent)) MP.playStretch(MP.view, k); else sb.click();
  };
  { const sb = stretchBtn(); if (sb) new MutationObserver(syncPlay).observe(sb, { subtree: true, childList: true, characterData: true, attributes: true }); }
  const check = () => {
    if (!cur || paused || applying || pending) return;
    pending = setTimeout(() => {
      pending = 0;
      if (cur && !paused && !applying && canon(asStory(here())) !== cur.canon) { if (cur.end) end(); else pause(); }
    }, 0);
  };
  for (const t of ["range", "view", "panel", "mix", "cmp"]) MP.on(t, check);
  MP.on("home", () => end());
  function fromHash() {
    const p = here(), k = p.get("s"), s = k && bySlug.get(k);
    if (!s) {
      if (k) { MP.hash.s = null; MP.setHash(); }
      if (history.state && history.state.story === "end" && cycle.length) { cur = endCard(); paused = false; last = cycle.length; cur.canon = canon(here()); sync(); }
      else if (cur && cur.end) end();
      else if (cur) { paused = true; sync(); }
      return;
    }
    if (canon(p) !== s.canon) { applying = true; apply(s); applying = false; }
    setStory(s);
  }
  window.addEventListener("popstate", () => { if (!ready) return; run++; applying = false; moving = null; mark(); fromHash(); });
  MP.loadNext("stories.json").then((d) => {
    list = (d && d.stories) || [];
    for (const s of list) { s.canon = canon(new URLSearchParams(s.state)); bySlug.set(s.slug, s); }
    cycle = ((d && d.order) || list.map((s) => s.slug)).map((k) => bySlug.get(k)).filter(Boolean);
    ready = true;
    sync();
    if (list.length) { fromHash(); if (cur) window.scrollTo(0, restTop()); }
    told = true;
    mark();
  });
});
