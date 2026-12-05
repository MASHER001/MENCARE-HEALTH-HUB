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
      if (error.status === 401 || error.status === 403) {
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
      document.body.hidden = false;
      document.dispatchEvent(new CustomEvent("menCareAdminReady", { detail: profile }));
      return profile;
    } catch (error) {
      if (error.status === 401 || error.status === 403) {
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

  window.MenCareAdminAuth = {
    clearSession,
    getToken,
    logoutAndRedirect,
    request,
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