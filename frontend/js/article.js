(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", loadArticle);

  async function loadArticle() {
    const status = document.getElementById("articleStatus");
    const slug = new URLSearchParams(window.location.search).get("slug");
    if (!slug) {
      status.className = "content-error";
      status.textContent = "An article identifier is required.";
      return;
    }

    try {
      const article = await window.MenCareApi.request(`/articles/${encodeURIComponent(slug)}`);
      document.title = `${article.title} | MenCare Health Hub`;
      document.getElementById("articleCategory").textContent = article.category || "Health education";
      document.getElementById("articleTitle").textContent = article.title;
      document.getElementById("articleSummary").textContent = article.summary;
      const reviewDate = article.reviewed_at
        ? new Date(article.reviewed_at).toLocaleDateString()
        : "Review date not provided";
      document.getElementById("articleReview").textContent =
        `Clinical review: ${reviewDate}${article.published_at ? ` · Published ${new Date(article.published_at).toLocaleDateString()}` : ""}`;
      const body = document.getElementById("articleBody");
      body.textContent = article.content;
      renderSources(article.sources || []);
      document.getElementById("articleContent").hidden = false;
      status.hidden = true;
      loadRelated(slug);
    } catch (error) {
      status.className = "content-error";
      status.textContent = `Could not load this article: ${error.message}`;
    }
  }

  async function loadRelated(slug) {
    try {
      const records = await window.MenCareApi.request(
        `/articles/${encodeURIComponent(slug)}/related?limit=4`
      );
      if (!Array.isArray(records) || !records.length) return;
      const section = document.getElementById("relatedSection");
      const list = document.getElementById("relatedArticles");
      list.replaceChildren(...records.map(record => {
        const card = document.createElement("article");
        card.className = "content-card";
        const heading = document.createElement("h3");
        heading.textContent = record.title;
        const summary = document.createElement("p");
        summary.textContent = record.summary;
        const link = document.createElement("a");
        link.className = "content-button";
        link.href = `article.html?slug=${encodeURIComponent(record.slug)}`;
        link.textContent = "Read article";
        card.append(heading, summary, link);
        return card;
      }));
      section.hidden = false;
    } catch (error) {
      const section = document.getElementById("relatedSection");
      const list = document.getElementById("relatedArticles");
      const message = document.createElement("p");
      message.className = "content-error";
      message.textContent = `Related articles could not be loaded: ${error.message}`;
      list.replaceChildren(message);
      section.hidden = false;
    }
  }

  function renderSources(sources) {
    const list = document.getElementById("articleSources");
    const items = sources.map(value => {
      const item = document.createElement("li");
      let url;
      try {
        url = new URL(value);
      } catch {
        item.textContent = value;
        return item;
      }
      if (url.protocol === "https:" || url.protocol === "http:") {
        const link = document.createElement("a");
        link.href = url.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = value;
        item.append(link);
      } else {
        item.textContent = value;
      }
      return item;
    });
    if (items.length) list.replaceChildren(...items);
    else {
      const item = document.createElement("li");
      item.textContent = "No source links are available.";
      list.replaceChildren(item);
    }
  }
})();
