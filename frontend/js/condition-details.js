(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", async () => {
    const status = document.getElementById("conditionStatus");
    const container = document.getElementById("conditionDetails");
    if (!status || !container) return;

    const condition = new URLSearchParams(window.location.search).get("condition");
    if (!condition) {
      status.className = "content-error";
      status.textContent = "A condition identifier is required.";
      return;
    }

    try {
      const record = await window.MenCareApi.request(`/conditions/${encodeURIComponent(condition)}`);
      const heading = document.createElement("h1");
      heading.textContent = record.name;
      container.append(heading);
      addSection(container, "About this condition", record.definition);
      addSection(container, "Quick fact", record.quick_fact);
      addSection(container, "Possible causes", record.causes);
      addSection(container, "Symptoms", Array.isArray(record.symptoms) ? record.symptoms.join(", ") : "");
      addSection(container, "Risk factors", record.risk_factors);
      addSection(container, "Diagnosis", record.diagnosis);
      addSection(container, "Treatment overview", record.treatment);
      addSection(container, "Prevention", record.prevention);
      addSection(container, "When to seek help", record.when_to_seek_help);
      addReferences(container, record);
      container.hidden = false;
      status.hidden = true;
      document.title = `${record.name} | MenCare Health Hub`;
    } catch (error) {
      status.className = "content-error";
      status.textContent = `Could not load condition information: ${error.message}`;
    }
  });

  function addSection(container, title, value) {
    if (!value) return;
    const section = document.createElement("section");
    section.className = "content-card content-section";
    const heading = document.createElement("h2");
    heading.textContent = title;
    const paragraph = document.createElement("p");
    paragraph.textContent = value;
    section.append(heading, paragraph);
    container.append(section);
  }

  function addReferences(container, record) {
    const references = record.references || record.sources;
    const section = document.createElement("section");
    section.className = "content-card content-section";
    const heading = document.createElement("h2");
    heading.textContent = "Sources and review";
    section.append(heading);

    if (Array.isArray(references) && references.length) {
      const list = document.createElement("ul");
      references.forEach(reference => {
        const item = document.createElement("li");
        const label = typeof reference === "string"
          ? reference
          : reference && typeof reference === "object"
            ? reference.title || reference.name || reference.url
            : "";
        item.textContent = String(label || "Reference details unavailable");
        list.append(item);
      });
      section.append(list);
    } else {
      const note = document.createElement("p");
      note.textContent = "No source references are available for this entry. Treat it as unverified and confirm information with a qualified healthcare professional.";
      section.append(note);
    }

    const reviewDate = record.reviewed_at || record.last_reviewed_at;
    const review = document.createElement("p");
    const parsedReviewDate = reviewDate ? new Date(reviewDate) : null;
    review.textContent = parsedReviewDate && !Number.isNaN(parsedReviewDate.getTime())
      ? `Last reviewed: ${parsedReviewDate.toLocaleDateString()}`
      : "A review date has not been provided.";
    section.append(review);
    container.append(section);
  }
})();
