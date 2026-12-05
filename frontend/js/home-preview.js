(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", async () => {
    const list = document.getElementById("featuredFacilities");
    const status = document.getElementById("featuredFacilityStatus");
    if (!list || !status) return;

    try {
      const facilities = await window.MenCareApi.request("/facilities?limit=3");
      if (!Array.isArray(facilities)) throw new Error("The facilities response was not a list.");
      const featured = facilities.slice(0, 3);
      list.replaceChildren(...featured.map(facility => {
        const card = document.createElement("article");
        card.className = "card";
        const label = document.createElement("span");
        label.className = "content-tag";
        label.textContent = "Not independently verified";
        const heading = document.createElement("h3");
        heading.textContent = facility.name;
        const location = document.createElement("p");
        location.textContent = facility.location || facility.address || "Location not provided.";
        const link = document.createElement("a");
        link.href = `pages/facility-details.html?id=${encodeURIComponent(facility.id)}`;
        link.className = "btn btn-ghost btn-sm";
        link.textContent = "View details";
        card.append(label, heading, location, link);
        return card;
      }));
      status.className = featured.length ? "content-status" : "content-empty";
      status.textContent = featured.length
        ? `${featured.length} facility listing${featured.length === 1 ? "" : "s"} available.`
        : "No facility listings are available yet.";
    } catch (error) {
      status.className = "content-error";
      status.textContent = `Could not load featured facilities: ${error.message}`;
    }
  });
})();
