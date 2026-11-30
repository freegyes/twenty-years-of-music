window.MPq.push((MP) => {
  const host = document.getElementById("find");
  if (!host) return;
  const fold = (s) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/ø/g, "o").replace(/æ/g, "ae").replace(/ß/g, "ss").replace(/ł/g, "l");
  const index = MP.artists.map((a) => ({ a, f: fold(a.n), w: fold(a.n).split(/[^a-z0-9]+/).filter(Boolean) }));
  host.innerHTML = `<button type="button" class="findbtn" aria-label="Search my artists" aria-expanded="false" aria-controls="find-in"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5"/><path d="M11 11l3.5 3.5"/></svg></button><div class="box"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5"/><path d="M11 11l3.5 3.5"/></svg><input type="search" id="find-in" placeholder="Search my artists" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="find-list" aria-autocomplete="list" aria-label="Search my artists"><kbd>/</kbd></div><ul id="find-list" role="listbox" hidden></ul>`;
  const input = host.querySelector("input"), list = host.querySelector("ul"), btn = host.querySelector(".findbtn");
  let hits = [], sel = -1;
  const openFind = () => { host.classList.add("open"); btn.setAttribute("aria-expanded", "true"); input.focus(); };
  const foldFind = () => { if (input.value.trim()) return; host.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); };
  btn.addEventListener("click", openFind);
  input.addEventListener("blur", () => setTimeout(() => { if (document.activeElement !== input) foldFind(); }, 150));
  function search(q) {
    const f = fold(q.trim());
    if (!f) return [];
    const out = [];
    for (const x of index) {
      const i = x.f.indexOf(f);
      if (i < 0) continue;
      const rank = i === 0 ? 0 : x.w.some((w) => w.startsWith(f)) ? 1 : 2;
      out.push({ ...x, rank, at: i });
    }
    return out.sort((p, q2) => p.rank - q2.rank || q2.a.d - p.a.d).slice(0, 8);
  }
  const mark = (x, len) => {
    const n = x.a.n;
    if (fold(n).length !== n.length) return MP.esc(n);
    return MP.esc(n.slice(0, x.at)) + "<mark>" + MP.esc(n.slice(x.at, x.at + len)) + "</mark>" + MP.esc(n.slice(x.at + len));
  };
  function show() {
    const q = input.value;
    hits = search(q);
    sel = hits.length ? 0 : -1;
    if (!q.trim()) { close(); return; }
    list.innerHTML = hits.length
      ? hits.map((x, i) => `<li role="option" id="find-o${i}" data-i="${i}" aria-selected="${i === sel}"><span class="n">${mark(x, fold(q.trim()).length)}</span><span class="d num">${MP.days(x.a.d)}</span>${MP.tagsHTML(x.a)}</li>`).join("")
      : `<li class="empty" role="option" aria-disabled="true">No artist by that name on the page. It names artists with ${MP.NAME_MIN} days or more.</li>`;
    list.hidden = false;
    input.setAttribute("aria-expanded", "true");
    input.setAttribute("aria-activedescendant", sel >= 0 ? "find-o0" : "");
  }
  function close() { list.hidden = true; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); }
  function move(d) {
    if (!hits.length) return;
    sel = (sel + d + hits.length) % hits.length;
    list.querySelectorAll("li[data-i]").forEach((li) => li.setAttribute("aria-selected", +li.dataset.i === sel));
    input.setAttribute("aria-activedescendant", "find-o" + sel);
  }
  function choose(i) {
    const x = hits[i];
    if (!x) return;
    close();
    input.value = "";
    MP.openPanel(x.a);
  }
  input.addEventListener("input", show);
  input.addEventListener("focus", () => { if (input.value.trim()) show(); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
    else if (e.key === "Enter") { e.preventDefault(); choose(sel); }
    else if (e.key === "Escape") { e.stopPropagation(); if (input.value) { input.value = ""; close(); } else { input.blur(); foldFind(); if (getComputedStyle(btn).display !== "none") btn.focus(); } }
  });
  list.addEventListener("pointerdown", (e) => e.preventDefault());
  list.addEventListener("click", (e) => { const li = e.target.closest("li[data-i]"); if (li) choose(+li.dataset.i); });
  document.addEventListener("pointerdown", (e) => { if (!host.contains(e.target)) close(); });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target;
    if (t && (t.tagName === "INPUT" && t.type !== "checkbox" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    e.preventDefault();
    openFind();
  });
});
