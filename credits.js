(async () => {
  const box = document.getElementById("photo-credits");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const link = (href, text) => (href ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${text}</a>` : text);
  const get = (u) => fetch(u).then((r) => (r.ok ? r.json() : Promise.reject(new Error(u + " " + r.status))));
  try {
    const [photos, core] = await Promise.all([get("photos/photos.json"), get("data/core.json").catch(() => null)]);
    const names = new Map(((core && core.artists) || []).map((a) => [a.k, a.n]));
    const where = (s) => (/flickr\.com/.test(s) ? "Flickr" : /wikimedia\.org|wikipedia\.org/.test(s) ? "Wikimedia Commons" : (String(s).match(/^https?:\/\/(?:www\.)?([^/]+)/) || [])[1] || "source");
    const title = (s) => { try { return decodeURIComponent(String(s).split("/").pop().replace(/^File:/, "")).replace(/_/g, " "); } catch (e) { return ""; } };
    const rows = Object.entries(photos)
      .map(([k, p]) => ({ n: names.get(k) || k, p }))
      .sort((a, b) => a.n.localeCompare(b.n, "en", { sensitivity: "base" }));
    box.innerHTML = `<table class="ctable"><thead><tr><th scope="col">Artist</th><th scope="col">Photo</th><th scope="col">Author</th><th scope="col">Licence</th></tr></thead><tbody>${rows.map(({ n, p }) =>
      `<tr><th scope="row">${esc(n)}</th><td>${link(p.source, esc(title(p.source) || where(p.source)))}<span class="src"> on ${esc(where(p.source))}</span></td><td>${esc(p.credit || "not named")}</td><td>${link(p.licenceUrl, esc(p.licence || "see source"))}</td></tr>`).join("")}</tbody></table>`;
  } catch (e) {
    box.innerHTML = `<p class="note">This part didn't load. Reload the page to try again.</p>`;
  }
})();
