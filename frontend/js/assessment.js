(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("assessmentForm");
    const resultRegion = document.getElementById("assessmentResult");
    if (form) initializeAssessment(form);
    if (resultRegion) renderEmptyResult(resultRegion);
  });

  function initializeAssessment(form) {
    const errorRegion = document.getElementById("assessmentError");
    const submit = form.querySelector('[type="submit"]');

    form.addEventListener("submit", async event => {
      event.preventDefault();
      const checked = [...form.querySelectorAll('input[name="symptom"]:checked')];
      if (!checked.length) {
        showError(errorRegion, "Select at least one symptom or return to the information pages.");
        return;
      }

      const durationInput = document.getElementById("durationDays");
      const payload = { symptoms: checked.map(input => input.value) };
      if (durationInput?.value !== "") payload.duration_days = Number(durationInput.value);

      showError(errorRegion, "");
      submit.disabled = true;
      submit.textContent = "Preparing guidance…";
      try {
        const guidance = await window.MenCareApi.request("/assessments/guidance", {
          method: "POST",
          body: JSON.stringify(payload)
        });
        const resultRegion = document.getElementById("assessmentResult");
        if (resultRegion) {
          renderGuidance(resultRegion, guidance);
          resultRegion.hidden = false;
          resultRegion.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        form.hidden = true;
      } catch (error) {
        showError(errorRegion, `Could not prepare guidance: ${error.message}`);
        submit.disabled = false;
        submit.textContent = "View general guidance";
      }
    });
  }

  function renderGuidance(container, result) {
    const article = document.createElement("article");
    article.className = "content-card";
    const heading = document.createElement("h2");
    heading.textContent = result.urgency === "urgent" ? "Please seek prompt care" : "Consider professional advice";
    const message = document.createElement("p");
    message.textContent = result.message;
    const next = document.createElement("p");
    next.textContent = result.next_step;
    const disclaimer = document.createElement("p");
    disclaimer.textContent = "This guidance is general and does not determine what condition you may have.";
    article.append(heading, message, next, disclaimer);
    container.replaceChildren(article);
  }

  function renderEmptyResult(container) {
    container.className = "content-empty";
    container.textContent = "Check-in results are shown only on the page where you complete them. No responses are stored in this browser.";
  }

  function showError(region, message) {
    if (!region) return;
    region.hidden = !message;
    region.textContent = message;
  }
})();