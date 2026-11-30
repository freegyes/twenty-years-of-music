window.MPq.push((MP) => {
  MP.on("panelfill", async (a, panel) => {
    const ar = await MP.loadNext("arrivals.json");
    if (!ar || MP.picked !== a) return;
    const hit = ar.artists[a.k];
    const box = panel.querySelector(".stats > div:nth-child(2)");
    if (!hit || !box || box.querySelector(".arr")) return;
    if (hit[0] <= a.first + MP.Q0) return;
    box.insertAdjacentHTML("beforeend", `<span class="arr">${MP.term("arrived")} ${MP.esc(MP.qLabel(hit[0]))}</span>`);
  });
});
