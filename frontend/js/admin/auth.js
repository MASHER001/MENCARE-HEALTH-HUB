(function () {
  "use strict";

  const tokenKey = "mencareAdminToken";

  function getToken() {
    window.localStorage.removeItem(tokenKey);
    return window.sessionStorage.getItem(tokenKey);
  }

  function saveSession(token) {
    window.localStorage.removeItem(tokenKey);
    window.sessionStorage.removeItem(tokenKey);
    window.sessionStorage.setItem(tokenKey, token);
  }

  function clearSession() {
    window.localStorage.removeItem(tokenKey);
    window.sessionStorage.removeItem(tokenKey);
  }

  async function logout() {
    const token = getToken();
    try {
      if (token) {
        await window.MenCareApi.request("/auth/logout", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` }
        });
      }
    } finally {
      clearSession();
    }
  }

  async function logoutAndRedirect() {
    try {
      await logout();
    } catch {
      window.alert(
        "This browser session was cleared, but the server could not confirm token revocation. The token may remain valid until it expires."
      );
    }
    window.location.replace("login.html");
  }

  async function request(path, options = {}) {
    const token = getToken();
    if (!token) throw new Error("Your admin session is missing. Please sign in.");
    const headers = new Headers(options.headers || {});
    headers.set("Authorization", `Bearer ${token}`);

    try {
      return await window.MenCareApi.request(path, { ...options, headers });
    } catch (error) {
      if (error.status === 401) {
        clearSession();
        if (document.body.dataset.adminProtected === "true") {
          window.location.replace("login.html");
        }
      }
      throw error;
    }
  }

  async function requireAdmin() {
    if (!getToken()) {
      window.location.replace("login.html");
      return null;
    }

    try {
      const profile = await request("/admin/me");
      if (!profile || profile.is_admin !== true) {
        throw new Error("This account is not authorized to administer MenCare.");
      }
      window.MenCareAdminProfile = profile;
      if (!applyRoleAccess(profile)) return null;
      document.body.hidden = false;
      document.dispatchEvent(new CustomEvent("menCareAdminReady", { detail: profile }));
      return profile;
    } catch (error) {
      if (error.status === 401) {
        clearSession();
        window.location.replace("login.html");
        return null;
      }
      document.body.hidden = false;
      document.body.replaceChildren();
      const main = document.createElement("main");
      main.className = "content-page";
      const message = document.createElement("p");
      message.className = "content-error";
      message.setAttribute("role", "alert");
      message.textContent = `Administrator access could not be verified: ${error.message}`;
      const login = document.createElement("a");
      login.href = "login.html";
      login.textContent = "Return to admin sign in";
      main.append(message, login);
      document.body.append(main);
      return null;
    }
  }

  const roleDefaults = {
    admin: ["*"], administrator: ["*"], super_admin: ["*"],
    editor: ["content:read", "content:write", "campaigns:read", "campaigns:write", "facilities:read", "facilities:write", "enquiries:read", "knowledge:read", "knowledge:write"],
    reviewer: ["content:read", "content:review", "campaigns:read", "knowledge:read", "knowledge:review"]
  };
  const routePermissions = [
    [/categories\.html$/, "content:write"], [/conditions\.html$/, "content:write"],
    [/health-facts\.html$/, "content:write"], [/myth-facts\.html$/, "content:write"],
    [/symptoms\.html$/, "content:write"], [/facilities\.html$/, "facilities:read"],
    [/knowledge\.html$/, "knowledge:read"]
  ];
  const linkPermissions = [
    ["categories.html", "content:write"], ["conditions.html", "content:write"],
    ["health-facts.html", "content:write"], ["myth-facts.html", "content:write"],
    ["symptoms.html", "content:write"], ["view=articles", "content:read"],
    ["view=campaigns", "campaigns:read"], ["view=enquiries", "enquiries:read"],
    ["view=administrators", "admins:manage"], ["view=services", "facilities:read"],
    ["knowledge.html", "knowledge:read"]
  ];
  function applyRoleAccess(profile) {
    const permissions = Array.isArray(profile.permissions) ? profile.permissions : (roleDefaults[String(profile.role || "").toLowerCase()] || []);
    profile.permissions = permissions;
    window.MenCareAdminProfile = profile;
    const can = permission => permissions.includes("*") || permissions.includes(permission);
    window.MenCareAdminAuth.can = can;
    const page = location.pathname.split("/").pop();
    const required = routePermissions.find(([pattern]) => pattern.test(page));
    if (required && !can(required[1])) {
      renderDenied(`This page requires ${required[1].replace(":", " ")} access.`);
      return false;
    }
    document.querySelectorAll(".admin-nav a, .admin-nav-link, .admin-workspace-nav a, .quick-actions-grid a").forEach(link => {
      const match = linkPermissions.find(([fragment]) => link.href.includes(fragment));
      if (match && !can(match[1])) {
        const item = link.closest("li") || link;
        item.hidden = true;
      }
    });
    const roleNames = { administrator: "Administrator", admin: "Administrator", super_admin: "Administrator", editor: "Editor", reviewer: "Reviewer" };
    document.querySelectorAll(".admin-profile-info strong").forEach(node => { node.textContent = profile.email || roleNames[profile.role] || "Admin"; });
    document.querySelectorAll(".admin-profile-info span").forEach(node => { node.textContent = roleNames[profile.role] || profile.role || "Admin"; });
    if (!document.querySelector(".admin-app") && document.querySelector("main")) addWorkspaceChrome(profile, can);
    return true;
  }
  function renderDenied(reason) {
    document.body.hidden = false;
    document.body.replaceChildren();
    const main = document.createElement("main"); main.className = "content-page admin-access-denied";
    const card = document.createElement("section"); card.className = "content-card";
    const heading = document.createElement("h1"); heading.textContent = "You do not have access to this section";
    const message = document.createElement("p"); message.textContent = reason;
    const link = document.createElement("a"); link.href = "dashboard.html"; link.textContent = "Return to admin dashboard";
    card.append(heading, message, link); main.append(card); document.body.append(main);
  }
  function addWorkspaceChrome(profile, can) {
    document.querySelectorAll(".site-header, [data-component='navbar'], [data-component='footer']").forEach(node => node.remove());
    document.querySelectorAll("main > .admin-workspace-nav").forEach(node => node.remove());
    const header = document.createElement("header"); header.className = "admin-workspace-chrome";
    const brand = document.createElement("a"); brand.className = "admin-workspace-brand"; brand.href = "dashboard.html"; brand.textContent = "MenCare Admin";
    const names = { administrator: "Administrator", admin: "Administrator", super_admin: "Administrator", editor: "Editor", reviewer: "Reviewer" };
    const identity = document.createElement("span"); identity.className = "admin-workspace-identity"; identity.textContent = `${profile.email || "Admin"} · ${names[profile.role] || profile.role || "Admin"}`;
    const nav = document.createElement("nav"); nav.className = "admin-workspace-nav"; nav.setAttribute("aria-label", "Admin sections");
    const links = [["Overview", "dashboard.html", null], ["Articles", "workspace.html?view=articles", "content:read"], ["Campaigns", "workspace.html?view=campaigns", "campaigns:read"], ["Enquiries", "workspace.html?view=enquiries", "enquiries:read"], ["Facilities", "workspace.html?view=services", "facilities:read"], ["Knowledge", "knowledge.html", "knowledge:read"], ["Content data", "categories.html", "content:write"], ["Roles", "workspace.html?view=administrators", "admins:manage"]];
    links.forEach(([label, href, permission]) => { if (permission && !can(permission)) return; const a = document.createElement("a"); a.href = href; a.textContent = label; nav.append(a); });
    const logout = document.createElement("button"); logout.type = "button"; logout.className = "admin-chrome-logout"; logout.textContent = "Sign out";
    logout.addEventListener("click", async () => { if (window.confirm("Sign out of the admin workspace?")) await logoutAndRedirect(); });
    header.append(brand, identity, nav, logout); document.body.prepend(header);
    const welcome = document.querySelector(".admin-welcome h2");
    if (welcome) welcome.textContent = `Welcome back, ${names[profile.role] || "Admin"}.`;
  }

  window.MenCareAdminAuth = {
    clearSession,
    getToken,
    logoutAndRedirect,
    request,
    can: () => false,
    requireAdmin,
    saveSession
  };

  document.addEventListener("DOMContentLoaded", () => {
    if (document.body.dataset.adminProtected === "true") {
      document.body.hidden = true;
      requireAdmin();
    }
  });
})();
