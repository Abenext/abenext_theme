/* Optional Desk launcher; game service worker is limited to its own folder. */
(function () {
  "use strict";
  if (window.__abeGameLauncher || !/^\/app(?:\/|$)/.test(location.pathname)) return;
  window.__abeGameLauncher = true;

  const base = "/assets/abenext_theme/games/";
  const themes = new Set(["water", "abenext", "amna", "elastic", "royal", "emerald", "titanium", "channeltek", "test"]);
  const svgNS = "http://www.w3.org/2000/svg";
  let item, link, label, queued = false, preparing = false;

  function prewarm() {
    if (preparing || !navigator.onLine || !("serviceWorker" in navigator)) return;
    preparing = true;
    navigator.serviceWorker.register(base + "sw.js", { scope: base, updateViaCache: "none" })
      .catch(() => {})
      .finally(() => { preparing = false; });
  }

  // Inline SVG stays sharp at every size and needs no icon font or network request.
  function iconPart(tag, attributes) {
    const node = document.createElementNS(svgNS, tag);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
    return node;
  }

  function makeIcon() {
    const badge = document.createElement("span");
    badge.className = "abe-game-icon-badge";
    badge.setAttribute("aria-hidden", "true");
    const svg = iconPart("svg", {
      class: "abe-game-icon", viewBox: "0 0 32 32", width: "28", height: "28",
      fill: "none", "aria-hidden": "true", focusable: "false"
    });
    svg.append(
      iconPart("path", {
        class: "abe-game-pad",
        d: "M10 9h12c3.2 0 5.1 2.2 5.8 5.3l1.4 6.4c.8 3.7-3.2 5.8-5.7 3.1L20 20h-8l-3.5 3.8C6 26.5 2 24.4 2.8 20.7l1.4-6.4C4.9 11.2 6.8 9 10 9Z",
        fill: "#ffffff", stroke: "#ffffff", "stroke-width": "1.4", "stroke-linejoin": "round"
      }),
      iconPart("path", {
        class: "abe-game-dpad", d: "M10 12.5v6M7 15.5h6", fill: "none",
        stroke: "#4338ca", "stroke-width": "2.4", "stroke-linecap": "round"
      }),
      iconPart("circle", { class: "abe-game-button-a", cx: "21", cy: "13.5", r: "1.8", fill: "#4338ca" }),
      iconPart("circle", { class: "abe-game-button-b", cx: "24", cy: "17", r: "1.8", fill: "#0f766e" })
    );
    badge.append(svg);
    return badge;
  }

  function mount() {
    if (!document.body) return;
    if (!item) {
      item = document.createElement("li");
      item.className = "abe-game-nav-item nav-item";
      link = document.createElement("a");
      link.className = "abe-game-launcher";
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      label = document.createElement("span");
      label.className = "abe-game-label";
      link.append(makeIcon(), label);
      item.append(link);
    }

    // A collapsed mobile navbar must not hide the only way to open the games.
    const nav = Array.from(document.querySelectorAll(".navbar .navbar-nav"))
      .filter(element => element.isConnected && element.getClientRects().length &&
        getComputedStyle(element).visibility !== "hidden").at(-1);
    const parent = nav || document.body;
    if (item.parentNode !== parent) parent.append(item);
    item.classList.toggle("abe-game-floating", !nav);

    const t = document.documentElement.dataset.theme;
    const theme = themes.has(t) ? t : "abenext";
    const profile = window.frappe?.boot?.abenext_game_profile;
    const href = base + "play.html#theme=" + theme +
      (/^[a-f0-9]{64}$/.test(profile || "") ? "&profile=" + profile : "");
    if (link.getAttribute("href") !== href) link.setAttribute("href", href);

    const online = navigator.onLine;
    const text = online ? "Game Zone" : "Offline Games";
    if (label.textContent !== text) label.textContent = text;
    link.title = online ? "Open Abenext Game Zone in a new tab" : "Open offline games without leaving ERP";
    link.setAttribute("aria-label", online ? "Abenext Game Zone (opens in a new tab)" : "Abenext Offline Games (opens in a new tab)");
    item.classList.toggle("abe-game-offline", !online);
  }

  function queue() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; mount(); });
  }

  function init() {
    mount();
    new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
    new MutationObserver(queue).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.addEventListener("resize", queue, { passive: true });
    window.addEventListener("online", () => { mount(); prewarm(); });
    window.addEventListener("offline", mount);
    if ("requestIdleCallback" in window) window.requestIdleCallback(prewarm, { timeout: 2500 });
    else setTimeout(prewarm, 800);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init, { once: true });
  else init();
})();
