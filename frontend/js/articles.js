(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", async () => {
    const list = document.getElementById("articleList");
    const status = document.getElementById("articleStatus");
    const search = document.getElementById("articleSearch");
    const category = document.getElementById("articleCategory");
    if (!list || !status) return;

    try {
      const records = await window.MenCareApi.request("/articles?limit=100");
      if (!Array.isArray(records)) throw new Error("The articles response was not a list.");
      const filter = () => render(records, list, status, search.value, category.value);
      search.addEventListener("input", filter);
      category.addEventListener("change", filter);
      filter();
    } catch (error) {
      status.className = "content-error";
      status.textContent = `Could not load articles: ${error.message}`;
    }
  });

  function render(records, list, status, term, category) {
    const normalizedTerm = term.trim().toLowerCase();
    const matching = records.filter(record => {
      const articleCategory = String(record.category || "").toLowerCase();
      const text = `${record.title || ""} ${record.summary || ""} ${articleCategory}`.toLowerCase();
      const aliases = {
        urological: ["urological", "urology", "prostate", "urinary"],
        reproductive: ["reproductive", "fertility", "sexual"],
        fertility: ["fertility", "reproductive"],
        prostate: ["prostate"],
        urinary: ["urinary"],
        sti: ["sti", "sexual", "infection"],
        preventive: ["preventive", "prevention"]
      };
      const categoryMatches = !category || (aliases[category] || [category]).some(alias => articleCategory.includes(alias));
      return text.includes(normalizedTerm) && categoryMatches;
    });

    list.replaceChildren(...matching.map(record => {
      const card = document.createElement("article");
      card.className = "content-card";
      const heading = document.createElement("h2");
      heading.textContent = record.title || "Untitled article";
      const categoryLabel = document.createElement("span");
      categoryLabel.className = "content-tag";
      categoryLabel.textContent = record.category || "Health education";
      const description = document.createElement("p");
      description.textContent = record.summary || "Read this health education article and discuss personal concerns with a qualified healthcare professional.";
      const link = document.createElement("a");
      link.className = "content-button";
      link.href = `article.html?slug=${encodeURIComponent(record.slug || record.id || "")}`;
      link.textContent = "Read article";
      card.append(categoryLabel, heading, description, link);
      return card;
    }));

    status.className = matching.length ? "content-status" : "content-empty";
    status.textContent = matching.length
      ? `${matching.length} article${matching.length === 1 ? "" : "s"} found.`
      : "No articles match those filters. Try another keyword or health area.";
  }
})();
