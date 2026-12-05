(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const list = document.getElementById("facilityList");
    const status = document.getElementById("facilityStatus");
    const filter = document.getElementById("serviceFilter");
    const locationFilter = document.getElementById("facilityLocation");
    const typeFilter = document.getElementById("facilityType");
    const detail = document.getElementById("facilityDetails");
    const detailStatus = document.getElementById("facilityDetailStatus");

    if (list && status) loadFacilities(list, status, filter, locationFilter, typeFilter);
    if (detail && detailStatus) loadFacilityDetail(detail, detailStatus);
  });

  async function loadFacilities(list, status, filter, locationFilter, typeFilter) {
    try {
      const facilities = await window.MenCareApi.request("/facilities?limit=200");
      if (!Array.isArray(facilities)) throw new Error("The facilities response was not a list.");
      const requestedService = new URLSearchParams(window.location.search).get("service");
      if (requestedService && filter) {
        const matchingOption = [...filter.options].find(option =>
          option.value.toLowerCase().includes(requestedService.toLowerCase()));
        if (matchingOption) filter.value = matchingOption.value;
      }
      const render = () => renderFacilities(
        facilities,
        list,
        status,
        filter?.value || "",
        locationFilter?.value || "",
        typeFilter?.value || ""
      );
      filter?.addEventListener("change", render);
      locationFilter?.addEventListener("input", render);
      typeFilter?.addEventListener("change", render);
      render();
    } catch (error) {
      status.className = "content-error";
      status.textContent = `Could not load facility information: ${error.message}`;
    }
  }

  function renderFacilities(facilities, list, status, service, location, type) {
    const normalized = service.trim().toLowerCase();
    const normalizedLocation = location.trim().toLowerCase();
    const normalizedType = type.trim().toLowerCase();
    const filtered = facilities.filter(facility => {
      const services = (facility.services || []).join(" ").toLowerCase();
      const facilityLocation = `${facility.location || ""} ${facility.address || ""}`.toLowerCase();
      const facilityType = String(facility.type || facility.facility_type || "").toLowerCase();
      return (!normalized || services.includes(normalized)) &&
        (!normalizedLocation || facilityLocation.includes(normalizedLocation)) &&
        (!normalizedType || facilityType.includes(normalizedType));
    });
    const cards = filtered.map(facility => {
      const card = document.createElement("article");
      card.className = "content-card";
      const verification = document.createElement("span");
      verification.className = "content-tag";
      verification.textContent = facility.verified === true
        ? "Provider verification recorded"
        : "Information not independently verified";
      const heading = document.createElement("h3");
      heading.textContent = facility.name;
      const location = document.createElement("p");
      location.textContent = facility.location || facility.address || "Location not provided.";
      const services = document.createElement("p");
      services.textContent = (facility.services || []).join(", ") || "Services not listed.";
      const link = document.createElement("a");
      link.href = `facility-details.html?id=${encodeURIComponent(facility.id)}`;
      link.textContent = "View facility details";
      card.append(verification, heading, location, services, link);
      return card;
    });
    list.replaceChildren(...cards);
    status.className = "content-status";
    status.hidden = cards.length > 0;
    status.textContent = cards.length
      ? ""
      : "No facilities match these filters. Try a broader search or clear a filter.";
  }

  async function loadFacilityDetail(container, status) {
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) {
      status.className = "content-error";
      status.textContent = "A facility identifier is required.";
      return;
    }

    try {
      const facility = await window.MenCareApi.request(`/facilities/${encodeURIComponent(id)}`);
      container.replaceChildren();
      const heading = document.createElement("h1");
      heading.textContent = facility.name;
      container.append(heading);
      addDetail(container, "Location", facility.location || facility.address);
      addDetail(container, "Services", (facility.services || []).join(", "));
      addDetail(container, "Opening hours", facility.opening_hours);
      addDetail(container, "Phone", facility.phone, facility.phone ? `tel:${facility.phone}` : "");
      addDetail(container, "Email", facility.email, facility.email ? `mailto:${facility.email}` : "");
      addDetail(container, "About", facility.description);
      addDetail(container, "Information status",
        facility.verified === true ? "Provider verification recorded." : "Not independently verified by MenCare. Contact the provider to confirm details.");
      addDetail(container, "Website", facility.website, safeWebsite(facility.website));
      addDetail(container, "Appointment or enquiry", facility.appointment_url, safeWebsite(facility.appointment_url));
      container.hidden = false;
      status.hidden = true;
    } catch (error) {
      status.className = "content-error";
      status.textContent = `Could not load facility details: ${error.message}`;
    }
  }

  function addDetail(container, label, value, href = "") {
    if (!value) return;
    const paragraph = document.createElement("p");
    const strong = document.createElement("strong");
    strong.textContent = `${label}: `;
    paragraph.append(strong);
    if (href) {
      const link = document.createElement("a");
      link.href = href;
      link.textContent = value;
      paragraph.append(link);
    } else {
      paragraph.append(document.createTextNode(value));
    }
    container.append(paragraph);
  }

  function safeWebsite(value) {
    if (!value) return "";
    try {
      const url = new URL(value);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch {
      return "";
    }
  }
})();