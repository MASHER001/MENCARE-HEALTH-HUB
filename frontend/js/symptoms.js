(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", async () => {
    const list = document.getElementById("symptomList");
    const status = document.getElementById("symptomStatus");
    const search = document.getElementById("symptomSearch");
    if (!list || !status) return;

    try {
      const symptoms = await window.MenCareApi.request("/symptoms?limit=200");
      if (!Array.isArray(symptoms)) throw new Error("The symptoms response was not a list.");
      status.hidden = symptoms.length > 0;
      status.textContent = symptoms.length ? "" : "No symptom information is available yet.";

      const cards = symptoms.map(symptom => {
        const card = document.createElement("article");
        card.className = "content-card";
        card.id = slugify(symptom.name);
        card.dataset.search = `${symptom.name} ${symptom.description}`.toLowerCase();
        const heading = document.createElement("h3");
        heading.textContent = symptom.name;
        const description = document.createElement("p");
        description.textContent = symptom.description;
        card.append(heading, description);
        return card;
      });
      list.replaceChildren(...cards);

      search?.addEventListener("input", () => {
        const term = search.value.trim().toLowerCase();
        cards.forEach(card => {
          card.hidden = !card.dataset.search.includes(term);
        });
        status.hidden = cards.some(card => !card.hidden);
        status.textContent = "No symptoms match your search.";
      });
    } catch (error) {
      status.className = "content-error";
      status.textContent = `Could not load symptom information: ${error.message}`;
    }
  });

  function slugify(value) {
    return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  }
})();