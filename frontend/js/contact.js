(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("contactForm");
    const status = document.getElementById("contactStatus");
    if (!form || !status) return;

    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      submit.textContent = "Sending…";
      status.className = "content-status";
      status.textContent = "Sending your enquiry…";

      const payload = Object.fromEntries(new FormData(form).entries());
      try {
        await window.MenCareApi.request("/contact", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        form.reset();
        status.className = "content-status";
        status.textContent = "Your enquiry was sent.";
      } catch (error) {
        status.className = "content-error";
        status.textContent = `Your enquiry could not be sent: ${error.message}`;
      } finally {
        submit.disabled = false;
        submit.textContent = "Send enquiry";
      }
    });
  });
})();
