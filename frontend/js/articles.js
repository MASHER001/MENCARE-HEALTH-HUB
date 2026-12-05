(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", async () => {
    const list = document.getElementById("articleList");
    const status = document.getElementById("articleStatus");
    const search = document.getElementById("articleSearch");
    const category = document.getElementById("articleCategory");
    if (!list || !status) return;

    try {
      const [records, categories] = await Promise.all([
        window.MenCareApi.request("/conditions?limit=200"),
        window.MenCareApi.request("/categories?limit=200")
      ]);
      if (!Array.isArray(records)) throw new Error("The health topics response was not a list.");
      if (!Array.isArray(categories)) throw new Error("The categories response was not a list.");
      const categoryNames = new Map(categories.map(item => [String(item.id), item.name || ""]));
      const filter = () => render(records, categoryNames, list, status, search.value, category.value);
      search.addEventListener("input", filter);
      category.addEventListener("change", filter);
      filter();
    } catch (error) {
      status.className = "content-error";
      status.textContent = `Could not load health education topics: ${error.message}`;
    }
  });

  function render(records, categoryNames, list, status, term, category) {
    const normalizedTerm = term.trim().toLowerCase();
    const matching = records.filter(record => {
      const topicCategory = String(
        record.category_name || record.category || categoryNames.get(String(record.category_id)) || ""
      ).toLowerCase();
      const text = `${record.name || ""} ${record.definition || ""} ${topicCategory}`.toLowerCase();
      const aliases = {
        urological: ["urological", "prostate", "urinary"],
        reproductive: ["reproductive", "fertility", "sexual"],
        fertility: ["fertility", "reproductive"],
        prostate: ["prostate"],
        urinary: ["urinary"],
        sti: ["sti", "sexual"],
        preventive: ["preventive", "prevention"]
      };
      const categoryMatches = !category || (aliases[category] || [category]).some(alias => topicCategory.includes(alias));
      return text.includes(normalizedTerm) && categoryMatches;
    });

    list.replaceChildren(...matching.map(record => {
      const card = document.createElement("article");
      card.className = "content-card";
      const heading = document.createElement("h2");
      heading.textContent = record.name || "Untitled health topic";
      const categoryLabel = document.createElement("span");
      categoryLabel.className = "content-tag";
      categoryLabel.textContent = record.category_name || record.category ||
        categoryNames.get(String(record.category_id)) || "Health education";
      const description = document.createElement("p");
      description.textContent = record.definition || "Read the topic overview and discuss personal concerns with a qualified healthcare professional.";
      const link = document.createElement("a");
      link.className = "content-button";
      link.href = `condition-details.html?condition=${encodeURIComponent(record.slug || record.id || record.name || "")}`;
      link.textContent = "Read topic";
      card.append(categoryLabel, heading, description, link);
      return card;
    }));

    status.className = matching.length ? "content-status" : "content-empty";
    status.textContent = matching.length
      ? `${matching.length} topic${matching.length === 1 ? "" : "s"} found.`
      : "No topics match those filters. Try another keyword or health area.";
  }
})();
