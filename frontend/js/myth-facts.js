(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", async () => {
    const grid = document.getElementById("mythFactList");
    const status = document.getElementById("mythStatus");
    const search = document.getElementById("mythSearch");
    if (!grid || !status) return;

    let cards = [];
    try {
      const entries = await window.MenCareApi.request("/myth-facts?limit=200");
      if (!Array.isArray(entries)) throw new Error("The myth and fact response was not a list.");
      cards = entries.map(entry => createCard(entry));
      grid.replaceChildren(...cards);
      status.hidden = cards.length > 0;
      status.textContent = cards.length ? "" : "No myth and fact entries are available yet.";
    } catch (error) {
      status.className = "content-error";
      status.textContent = `Could not load myth and fact entries: ${error.message}`;
    }

    search?.addEventListener("input", () => {
      const term = search.value.trim().toLowerCase();
      cards.forEach(card => {
        card.hidden = !card.dataset.search.includes(term);
      });
      const hasVisible = cards.some(card => !card.hidden);
      status.hidden = hasVisible;
      status.textContent = "No entries match your search.";
    });
  });

  function createCard(entry) {
    const card = document.createElement("article");
    card.className = "content-card";
    const content = `${entry.myth} ${entry.fact} ${entry.explanation || ""}`;
    card.id = anchorFor(content);
    card.dataset.search = content.toLowerCase();

    const mythHeading = document.createElement("h3");
    mythHeading.textContent = "Myth";
    const myth = document.createElement("p");
    myth.textContent = entry.myth;
    const factHeading = document.createElement("h3");
    factHeading.textContent = "Fact";
    const fact = document.createElement("p");
    fact.textContent = entry.fact;
    card.append(mythHeading, myth, factHeading, fact);

    if (entry.explanation) {
      const explanation = document.createElement("p");
      explanation.textContent = entry.explanation;
      card.append(explanation);
    }
    return card;
  }

  function anchorFor(text) {
    const value = text.toLowerCase();
    if (value.includes("bph") && value.includes("prostate cancer")) return "bph-cancer";
    if (value.includes("sti") && value.includes("symptom")) return "sti-symptoms";
    return "";
  }
})();