/**
 * Theme-wise company splash for the initial ERP desk boot.
 * Frappe provides frappe.boot before app_include_js is evaluated and removes
 * .splash when it is ready. We never add delays, API calls or fake percentages.
 */
(function () {
    "use strict";

    const boot = window.frappe && window.frappe.boot;
    const splash = document.querySelector("body > .splash");

    if (!boot || !splash || splash.classList.contains("abenext-company-splash")) {
        return;
    }

    const info = boot.abenext_splash || {};
    const first = (value) => Array.isArray(value) ? value[0] : value;
    const defaults = (boot.user && boot.user.defaults) || {};
    const system = boot.sysdefaults || {};
    const company = first(
        info.company_name ||
        defaults.Company ||
        defaults.company ||
        system.company ||
        system.default_company
    );

    // Do not invent branding if ERPNext has no configured Company.
    if (typeof company !== "string" || !company.trim()) {
        return;
    }

    const logo = splash.querySelector("img");
    if (!logo) {
        return;
    }

    // Actual Company company_logo takes precedence; otherwise use the
    // Splash Image defined in Website Settings already on the page.
    if (typeof info.company_logo === "string" && info.company_logo.trim()) {
        const previous = logo.getAttribute("src");
        logo.addEventListener("error", function () {
            if (previous && logo.getAttribute("src") !== previous) {
                logo.src = previous;
            }
        });
        logo.src = info.company_logo;
    }

    const panel = document.createElement("div");
    panel.className = "ab-company-panel";

    const orbit = document.createElement("div");
    orbit.className = "ab-company-orbit";

    const mark = document.createElement("div");
    mark.className = "ab-company-mark";
    mark.appendChild(logo);
    orbit.appendChild(mark);

    const title = document.createElement("h1");
    title.className = "ab-company-name";
    title.textContent = company.trim();

    const subtitle = document.createElement("div");
    subtitle.className = "ab-company-subtitle";
    subtitle.textContent = "Enterprise Workspace";

    const progress = document.createElement("div");
    progress.className = "ab-company-progress";
    progress.setAttribute("role", "progressbar");
    progress.setAttribute("aria-label", "Loading your workspace");

    const message = document.createElement("div");
    message.className = "ab-company-loading-text";
    message.textContent = "Preparing your workspace…";

    panel.append(orbit, title, subtitle, progress, message);
    splash.appendChild(panel);
    splash.classList.add("abenext-company-splash");
})();
