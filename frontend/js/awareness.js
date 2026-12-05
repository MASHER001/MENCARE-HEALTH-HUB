(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", async () => {
    const list = document.getElementById("campaignList");
    const status = document.getElementById("campaignStatus");
    if (!list || !status) return;

    try {
      const campaigns = await window.MenCareApi.request("/campaigns?limit=100");
      if (!Array.isArray(campaigns)) throw new Error("The campaign response was not a list.");
      const published = campaigns.filter(item => item.status === "published");
      list.replaceChildren(...published.map(campaign => {
        const card = document.createElement("article");
        card.className = "content-card";
        const heading = document.createElement("h2");
        heading.textContent = campaign.title || "Untitled campaign";
        const summary = document.createElement("p");
        summary.textContent = campaign.summary || campaign.description || "Campaign details have not been provided.";
        card.append(heading, summary);
        if (campaign.starts_at) {
          const date = document.createElement("p");
          date.textContent = `Starts: ${new Date(campaign.starts_at).toLocaleDateString()}`;
          card.append(date);
        }
        if (campaign.location) {
          const location = document.createElement("p");
          location.textContent = `Location: ${campaign.location}`;
          card.append(location);
        }
        return card;
      }));
      status.className = published.length ? "content-status" : "content-empty";
      status.textContent = published.length
        ? `${published.length} published initiative${published.length === 1 ? "" : "s"}.`
        : "There are no published awareness campaigns at this time.";
    } catch (error) {
      status.className = "content-error";
      status.textContent = `Live campaign listings are unavailable: ${error.message}. The examples below are not current events.`;
    }
  });
})();
