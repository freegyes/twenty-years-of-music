window.MPq = [];
window.plausible = window.plausible || function () { (plausible.q = plausible.q || []).push(arguments); };
plausible.init = plausible.init || function (i) { plausible.o = i || {}; };
plausible.init({
  autoCapturePageviews: false,
  hashBasedRouting: true,
  transformRequest: function (p) {
    if (p.n !== "pageview") p.u = window.MPpv || "https://20years.adamfreisinger.me/";
    return p;
  },
});
