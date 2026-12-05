(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", async () => {
    const grid = document.getElementById("factGrid");
    const status = document.getElementById("factStatus");
    const search = document.getElementById("factSearch");
    if (!grid || !status) return;

    let cards = [];
    try {
      const facts = await window.MenCareApi.request("/health-facts?limit=200");
      if (!Array.isArray(facts)) throw new Error("The health facts response was not a list.");
      cards = facts.map(fact => createFactCard(fact));
      grid.replaceChildren(...cards);
      status.hidden = cards.length > 0;
      status.textContent = cards.length ? "" : "No health facts are available yet.";
    } catch (error) {
      status.className = "content-error";
      status.textContent = `Could not load health facts: ${error.message}`;
    }

    search?.addEventListener("input", () => {
      const term = search.value.trim().toLowerCase();
      cards.forEach(card => {
        card.hidden = !card.dataset.search.includes(term);
      });
      const hasVisible = cards.some(card => !card.hidden);
      status.hidden = hasVisible;
      status.textContent = "No health facts match your search.";
    });
  });

  function createFactCard(fact) {
    const card = document.createElement("article");
    card.className = "content-card";
    card.id = anchorFor(fact);
    card.dataset.search = `${fact.title} ${fact.content}`.toLowerCase();
    const tag = document.createElement("span");
    tag.className = "content-tag";
    tag.textContent = "Health fact";
    const heading = document.createElement("h3");
    heading.textContent = fact.title;
    const body = document.createElement("p");
    body.textContent = fact.content;
    card.append(tag, heading, body);
    return card;
  }

  function anchorFor(fact) {
    const text = `${fact.title} ${fact.content}`.toLowerCase();
    if (text.includes("bph") && text.includes("prostate cancer")) return "bph-not-cancer";
    if (text.includes("sti") && text.includes("symptom")) return "sti-symptoms";
    return `fact-${fact.id}`;
  }
})();