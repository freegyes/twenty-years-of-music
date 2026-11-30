window.MPq.push((MP) => {
  const el = document.getElementById("view-albums");
  if (!el) return;
  let visible = false;
  MP.addView({ id: "albums", label: "Albums", el, show: async () => { visible = true; syncRibbon(); await Promise.all([MP.loadDetail(), MP.coversReady]); render(); }, hide: () => { visible = false; syncRibbon(); MP.hideTip(); } });
  const how = { value: MP.params.get("cmpmode") === "drag" ? "drag" : "pinned" };
  const { Q0, NQ } = MP;
  const { qStr, parseQ } = MP;
  let pinned = (() => {
    const [a, b] = (MP.params.get("cmp") || "").split("-").map(parseQ);
    return a != null && b != null && a >= 0 && b >= a && b < NQ ? [a, b] : null;
  })();
  const save = () => { MP.hash.cmp = pinned ? `${qStr(pinned[0])}-${qStr(pinned[1])}` : null; MP.hash.cmpmode = pinned && how.value === "drag" ? "drag" : null; MP.setHash(); MP.emit("cmp", pinned); };
  function syncRibbon() {
    MP.setRange2(pinned, { show: visible && !!pinned, drag: how.value === "drag", onChange: (r) => { pinned = r; save(); render(); } });
  }
  save();
  el.innerHTML = `<div class="albums-bar"><button type="button" id="cmp-btn"></button><span class="seg cmp-mode" id="cmp-mode" role="group" aria-label="The second range" hidden><button type="button" data-v="pinned">Pinned</button><button type="button" data-v="drag">Movable</button></span><span class="key" id="cmp-key"></span></div><div class="walls" id="walls"></div>`;
  const walls = el.querySelector("#walls"), btn = el.querySelector("#cmp-btn"), key = el.querySelector("#cmp-key"), modeSeg = el.querySelector("#cmp-mode");
  modeSeg.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-v]");
    if (!b || b.dataset.v === how.value) return;
    how.value = b.dataset.v;
    save(); syncRibbon(); render();
  });
  btn.onclick = () => {
    if (pinned) { pinned = null; }
    else {
      const [a, b] = MP.range, len = b - a + 1;
      pinned = [a, b];
      const back = a - len >= 0 ? [a - len, b - len] : [Math.min(NQ - len, b + 1), Math.min(NQ - 1, b + len)];
      save(); syncRibbon();
      MP.setRange(back);
      return;
    }
    save(); syncRibbon(); render();
  };
  const albumKey = (a, n) => a.k + "|" + n.toLowerCase();
  function albumsIn(r, n) {
    const det = MP.detail;
    if (!det) return [];
    const q0 = r[0] + Q0, q1 = r[1] + Q0, out = [];
    for (const [k, d] of Object.entries(det)) {
      const a = MP.byKey.get(k);
      if (!a) continue;
      const ad = MP.sum(a.q, r[0], r[1]);
      if (ad < MP.MIN_DAYS) continue;
      for (const al of d.albums) {
        const dd = MP.sumQ(al.q, q0, q1);
        if (dd) out.push({ a, al: al.n, d: dd, ad, key: albumKey(a, al.n) });
      }
    }
    return out.sort((x, y) => y.d - x.d || y.ad - x.ad).slice(0, n);
  }
  const warmFirstRow = () => {
    if (visible) return;
    Promise.all([MP.loadDetail(), MP.loadCovers()]).then(() => {
      const perRow = innerWidth < 760 || pinned ? 3 : 6;
      for (const r of pinned ? [MP.range, pinned] : [MP.range]) for (const it of albumsIn(r, perRow)) MP.warm(MP.coverOf(it.a, it.al));
    });
  };
  const albumsTab = document.querySelector('#tabs .tab[data-view="albums"]');
  if (albumsTab) {
    let warmT = 0;
    albumsTab.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") { clearTimeout(warmT); warmT = setTimeout(warmFirstRow, 120); } });
    albumsTab.addEventListener("pointerleave", () => clearTimeout(warmT));
    albumsTab.addEventListener("focus", warmFirstRow);
  }
  const tileHTML = (it) => {
    const url = MP.coverOf(it.a, it.al);
    const y = MP.albumYear(it.a, it.al);
    const img = `<span class="ph-al">${MP.esc(it.al)}</span>` + (url ? MP.coverImg(url, "", { al: it.al, y }) : "");
    return `<div class="tile" data-k="${MP.esc(it.a.k)}" data-al="${MP.esc(it.al)}" data-key="${MP.esc(it.key)}" data-d="${it.d}" style="--bk:${MP.bucketVar(MP.bucketOf(it.a))}"><button type="button" class="topen" aria-label="${MP.esc(`${it.al} by ${it.a.n}, ${MP.days(it.d)}. Opens the artist.`)}"></button>
      <div class="sq">${img}</div><div class="cap"><div class="al">${MP.esc(it.al)}</div><div class="ar">${MP.esc(it.a.n)}</div><div class="dd num">${MP.days(it.d)}</div></div></div>`;
  };
  function tileFor(w, it) {
    let t = w.cache.get(it.key);
    if (!t) {
      const tmp = document.createElement("div");
      tmp.innerHTML = tileHTML(it);
      t = tmp.firstElementChild;
      MP.watchCovers(t);
      w.cache.set(it.key, t);
    }
    t.dataset.d = it.d;
    t.querySelector(".dd").textContent = MP.days(it.d);
    const cap = t.querySelector(".cap"), old = t.querySelector(".ytfall");
    if (old) old.remove();
    if (w === winWall) cap.insertAdjacentHTML("beforeend", MP.ytFall(it.a, it.al, "oncap"));
    t.querySelector(".topen").setAttribute("aria-label", `${it.al} by ${it.a.n}, ${MP.days(it.d)}. Opens the artist.`);
    return t;
  }
  const makeWall = (cls) => {
    const sec = document.createElement("section");
    sec.className = cls;
    sec.innerHTML = `<div class="wall-h"></div><div class="tiles"></div>`;
    return { sec, head: sec.querySelector(".wall-h"), box: sec.querySelector(".tiles"), r: null, n: 0, items: [], cache: new Map() };
  };
  const winWall = makeWall("win"), pinWall = makeWall("pin");
  MP.on("covers", () => {
    for (const w of [winWall, pinWall]) for (const t of w.cache.values()) {
      if (t.querySelector("img.cover")) continue;
      const a = MP.byKey.get(t.dataset.k), al = t.dataset.al, url = a && MP.coverOf(a, al);
      if (url) t.querySelector(".sq").insertAdjacentHTML("beforeend", MP.coverImg(url, "", { al, y: MP.albumYear(a, al) }));
    }
  });
  const detLevel = () => (MP.detailAll ? 2 : MP.detail ? 1 : 0);
  function syncWall(w, r, n) {
    if (w.r && w.r[0] === r[0] && w.r[1] === r[1] && w.n === n && w.det === detLevel()) return;
    w.r = [...r]; w.n = n; w.det = detLevel();
    w.items = albumsIn(r, n);
    if (!w.items.length) {
      w.box.replaceChildren();
      w.box.insertAdjacentHTML("beforeend", `<p class="empty">No album to show in this range. Albums show for artists with ${MP.NAME_MIN} or more days in all, and ${MP.MIN_DAYS} or more days in the range. A wider window finds more.</p>`);
      return;
    }
    const want = w.items.map((it) => tileFor(w, it));
    w.box.querySelectorAll("p.empty").forEach((x) => x.remove());
    want.forEach((t, i) => { if (w.box.children[i] !== t) w.box.insertBefore(t, w.box.children[i] || null); });
    while (w.box.children.length > want.length) w.box.lastElementChild.remove();
  }
  function headFor(w, isPin) {
    w.head.innerHTML = `${pinned && isPin ? `<span class="pin" aria-hidden="true"></span>` : ""}<span>${MP.esc(MP.rangeLabel(w.r))}</span>${pinned ? `<small>${isPin ? (how.value === "drag" ? "dashed window" : "pinned") : "the window"}</small>` : ""}`;
  }
  function markWall(w, other) {
    const sameAl = other ? new Set(other.items.map((x) => x.key)) : null, sameAr = other ? new Set(other.items.map((x) => x.a.k)) : null;
    w.box.querySelectorAll(".tile").forEach((t) => {
      const al = !!sameAl && sameAl.has(t.dataset.key);
      t.classList.toggle("same", al);
      t.classList.toggle("sameartist", !al && !!sameAr && sameAr.has(t.dataset.k));
      t.classList.toggle("on", !!MP.picked && MP.picked.k === t.dataset.k);
    });
  }
  function render() {
    if (!visible) return;
    const phone = innerWidth < 760;
    btn.textContent = pinned ? "Stop comparing" : "Compare with another range";
    btn.setAttribute("aria-pressed", !!pinned);
    modeSeg.hidden = !pinned;
    modeSeg.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.v === how.value));
    key.innerHTML = pinned
      ? `<span><i class="k3"></i>${how.value === "drag" ? "the dashed window: drag it or its edges" : "the pinned range, dashed on the ribbon"}</span><span><i class="k1"></i>same album in both</span><span><i class="k2"></i>same artist, another album</span>`
      : "";
    walls.classList.toggle("two", !!pinned);
    syncWall(winWall, MP.range, pinned ? (phone ? 9 : 12) : (phone ? 12 : 18));
    headFor(winWall, false);
    if (!pinned) {
      if (pinWall.sec.isConnected) pinWall.sec.remove();
      if (!winWall.sec.isConnected) walls.append(winWall.sec);
      markWall(winWall, null);
    } else {
      syncWall(pinWall, pinned, phone ? 9 : 12);
      headFor(pinWall, true);
      const [L, R] = [winWall, pinWall];
      if (walls.firstElementChild !== L.sec) walls.prepend(L.sec);
      if (L.sec.nextElementSibling !== R.sec) L.sec.after(R.sec);
      markWall(winWall, pinWall); markWall(pinWall, winWall);
    }
    shown = winWall.items;
    afterRender();
  }
  let shown = [];
  const winTiles = () => walls.querySelectorAll("section.win .tile");
  function afterRender() {
    const k = MP.stretchSrc === "albums" ? MP.stretchKey : null;
    winTiles().forEach((t) => t.classList.toggle("stretching", t.dataset.key === k));
    MP.refreshStretch();
  }
  MP.addStretchSource("albums", {
    label: "Play these albums", title: "Albums",
    items: () => shown.map((it) => { const c = MP.bestClip(it.a, it.al); return c && { ...c, a: it.a, key: it.key }; }).filter(Boolean),
    preview: (keys) => winTiles().forEach((t) => t.classList.toggle("queued", !!keys && keys.has(t.dataset.key))),
    mark: (key) => winTiles().forEach((t) => t.classList.toggle("stretching", t.dataset.key === key)),
  });
  const magHTML = (t) => `<canvas class="mag" width="440" height="440"></canvas><div class="nm">${MP.esc(t.dataset.al)}</div><div class="k">${MP.esc(MP.byKey.get(t.dataset.k).n)}${(() => { const im = t.querySelector("img.cover"); return im && im.dataset.y ? ", " + MP.esc(im.dataset.y) : ""; })()}</div><div class="k">${MP.days(+t.dataset.d)} in the range</div>`;
  const textHTML = (t) => `<div class="nm">${MP.esc(t.dataset.al)}</div><div class="k">${MP.esc(MP.byKey.get(t.dataset.k).n)}</div><div class="k">${MP.days(+t.dataset.d)} in the range</div>`;
  function tipFor(e, t, touch) {
    const im = t.querySelector("img.cover");
    const ok = im && im.complete && im.naturalWidth;
    const html = ok ? magHTML(t) : textHTML(t);
    touch ? MP.tapTip(e, html) : MP.showTip(e, html);
    const cv = ok && MP.tip.querySelector("canvas.mag");
    if (cv) MP.squareInto(cv, im);
  }
  let lastT = null;
  walls.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const t = e.target.closest(".tile");
    if (!t) { lastT = null; return MP.hideTip(); }
    if (t === lastT && MP.tip.style.display === "block") return MP.showTip(e, null);
    lastT = t;
    tipFor(e, t, false);
  });
  walls.addEventListener("pointerleave", () => { lastT = null; MP.hideTip(); });
  walls.addEventListener("click", (e) => {
    const t = e.target.closest(".tile");
    if (!t || e.target.closest(".ytfall")) return;
    MP.hideTip();
    MP.openPanel(MP.byKey.get(t.dataset.k));
  });
  walls.addEventListener("keydown", (e) => {
    const t = e.target.closest(".tile");
    if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); MP.openPanel(MP.byKey.get(t.dataset.k)); }
  });
  let raf = 0;
  MP.on("range", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(render); });
  MP.on("hash", (p) => {
    const [a, b] = (p.get("cmp") || "").split("-").map(parseQ);
    const r = a != null && b != null && a >= 0 && b >= a && b < NQ ? [a, b] : null;
    const mode = p.get("cmpmode") === "drag" ? "drag" : "pinned";
    if (mode === how.value && String(r) === String(pinned)) return;
    how.value = mode; pinned = r; save(); syncRibbon(); if (visible) render();
  });
  MP.on("panel", () => { if (visible) walls.querySelectorAll(".tile").forEach((t) => t.classList.toggle("on", !!MP.picked && MP.picked.k === t.dataset.k)); });
});
