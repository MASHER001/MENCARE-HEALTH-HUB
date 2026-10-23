/* =========================================================
   MENCARE HEALTH HUB
   Components Loader
   Fetches navbar.html + footer.html partials, rewrites
   relative paths based on host page depth, injects them.
========================================================= */

(function () {
  "use strict";

  /**
   * Determine the relative prefix from the current page
   * to the frontend/ root folder.
   *
   * Examples:
   *   /index.html              → ""
   *   /pages/about.html        → "../"
   *   /pages/admin/login.html  → "../../"
   */
  function getRootPrefix() {
    const path = window.location.pathname;
    const segments = path.split("/").filter(Boolean);

    // Remove the filename — we only care about folder depth.
    segments.pop();

    // Depth inside frontend/ relative to its root.
    // If the path includes "/pages/", subtract 1 extra for the root itself.
    const depth = segments.length;
    return depth > 0 ? "../".repeat(depth) : "";
  }

  /**
   * Rewrite root-relative partial paths (../index.html,
   * ../assets/..., sibling *.html) so they resolve
   * correctly regardless of which page injected them.
   */
  function rewritePartialPaths(html, prefix) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    // 1. Rewrite all href/src starting with "../"
    doc.querySelectorAll("[href^='../'], [src^='../']").forEach(el => {
      ["href", "src"].forEach(attr => {
        const val = el.getAttribute(attr);
        if (!val || !val.startsWith("../")) return;
        el.setAttribute(attr, prefix + val.slice(3));
      });
    });

    // 2. Rewrite bare sibling *.html links (no "../", no "/")
    //    → they belong under pages/
    doc.querySelectorAll("a[href]").forEach(a => {
      const href = a.getAttribute("href");
      if (!href) return;
      if (/^(?:https?:|mailto:|tel:|#)/.test(href)) return;
      if (href.startsWith("../") || href.startsWith("/")) return;
      if (!/\.html(?:[?#].*)?$/.test(href)) return;
      a.setAttribute("href", prefix + "pages/" + href);
    });

    // 3. Fix known admin-login path (footer links to sibling
    //    admin-login.html; the real page is pages/admin/login.html)
    doc.querySelectorAll("a[href$='admin-login.html']").forEach(a => {
      a.setAttribute("href", prefix + "pages/admin/login.html");
    });

    return doc.body.innerHTML;
  }

  /**
   * Mark the active nav link matching the current page.
   */
  function setActiveNav() {
    const current = window.location.pathname
      .split("/")
      .pop()
      .toLowerCase();

    document.querySelectorAll("[data-nav]").forEach(link => {
      const href = link.getAttribute("href");
      if (!href) return;
      const target = href.split("/").pop().split("?")[0].toLowerCase();
      if (target && target === current) {
        link.classList.add("active");
      }
    });
  }

  /**
   * Fetch and inject a single partial.
   */
  async function injectPartial(name, target, prefix) {
    if (!target) return;

    try {
      const res = await fetch(`${prefix}components/${name}.html`, {
        cache: "no-cache"
      });

      if (!res.ok) {
        console.warn(`[MenCare] Could not load ${name}.html (${res.status})`);
        return;
      }

      const raw = await res.text();
      target.innerHTML = rewritePartialPaths(raw, prefix);
    } catch (err) {
      console.warn(`[MenCare] Error loading ${name}.html`, err);
    }
  }

  /**
   * Bootstrap
   */
  document.addEventListener("DOMContentLoaded", async () => {
    const prefix = getRootPrefix();

    const navTarget    = document.querySelector('[data-component="navbar"]');
    const footerTarget = document.querySelector('[data-component="footer"]');

    await Promise.all([
      injectPartial("navbar", navTarget, prefix),
      injectPartial("footer", footerTarget, prefix)
    ]);

    setActiveNav();

    // Dispatch a custom event so main.js / footer.js can react
    // to freshly-injected DOM if needed.
    document.dispatchEvent(new CustomEvent("menCareComponentsReady"));
  });
})();