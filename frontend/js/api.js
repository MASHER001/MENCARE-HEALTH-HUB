(function () {
  "use strict";

  const isLocalHost = ["localhost", "127.0.0.1", "::1", "[::1]"]
    .includes(window.location.hostname);
  const pageBase = document.querySelector('meta[name="mencare-api-base"]')?.content;
  const configuredBase = window.MENCARE_API_BASE_URL ||
    (isLocalHost ? pageBase : "");
  const defaultBase = isLocalHost
    ? "http://localhost:8000/api/v1"
    : `${window.location.origin}/api/v1`;
  const baseUrl = (configuredBase || defaultBase).replace(/\/+$/, "");

  async function request(path, options = {}) {
    const headers = new Headers(options.headers || {});
    const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;
    if (options.body && !isFormData && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    const response = await fetch(`${baseUrl}${path}`, {
      ...options,
      headers
    });
    const responseText = await response.text();
    let data = null;

    if (responseText) {
      try {
        data = JSON.parse(responseText);
      } catch {
        data = responseText;
      }
    }

    if (!response.ok) {
      const detail =
        data && typeof data === "object" ? data.detail : data;
      const message = typeof detail === "string"
        ? detail
        : detail && typeof detail.message === "string"
          ? detail.message
          : `API request failed (${response.status}).`;
      const error = new Error(message);
      error.status = response.status;
      error.detail = detail;
      throw error;
    }

    return data;
  }

  window.MenCareApi = { baseUrl, request };
})();
