(function () {
  "use strict";

  const views = {
    articles: {
      title: "Manage educational articles",
      description: "Draft, edit, publish, and archive educational articles. Add sources and review dates before publication.",
      endpoint: "/articles",
      fields: [
        ["title", "Title", true],
        ["category", "Health category", true],
        ["summary", "Summary", true],
        ["content", "Article content", true],
        ["sources", "Source references", false],
        ["reviewed_at", "Reviewed date", false],
        ["status", "Status (draft, published, archived)", true]
      ]
    },
    campaigns: {
      title: "Manage awareness campaigns",
      description: "Maintain campaign and event details. Confirm dates, organizers, and resources before publication.",
      endpoint: "/campaigns",
      fields: [
        ["title", "Campaign or event title", true],
        ["summary", "Description", true],
        ["organizer", "Organizer", false],
        ["location", "Location", false],
        ["starts_at", "Starts at", false],
        ["ends_at", "Ends at", false],
        ["status", "Status (draft, published, archived)", true]
      ]
    },
    services: {
      title: "Facilities and listed services",
      description: "Maintain facility contact details and service listings. The current API has no verification-status field, so listings remain unverified.",
      endpoint: "/facilities",
      fields: [
        ["name", "Facility name", true],
        ["location", "Town or area", false],
        ["address", "Address", false],
        ["phone", "Telephone", false],
        ["email", "Email", false],
        ["services", "Services (comma-separated)", false],
        ["opening_hours", "Opening hours", false],
        ["description", "Facility information", false]
      ],
      allowDelete: true
    },
    enquiries: {
      title: "General enquiries",
      description: "Review platform enquiries. Handle contact information carefully and do not add health details to notes.",
      endpoint: "/contact/submissions",
      fields: [
        ["name", "Name", false, true],
        ["email", "Email", false, true],
        ["subject", "Subject", false, true],
        ["message", "Message", false, true],
        ["status", "Status", true],
        ["admin_note", "Administrative note", false]
      ],
      allowCreate: false,
      allowDelete: true
    },
    administrators: {
      title: "Administrator accounts and roles",
      description: "Account creation and role changes must be enforced by the authenticated backend. Never store administrator passwords in this frontend.",
      endpoint: "/admin/users",
      fields: [
        ["email", "Administrator email", true],
        ["role", "Role", true],
        ["is_active", "Active (true or false)", true]
      ]
    },
    profile: {
      title: "Profile and system settings",
      description: "Authenticated administrator profile. System-level settings are managed by the deployment operator.",
      endpoint: "/admin/me",
      profile: true
    }
  };

  document.addEventListener("DOMContentLoaded", () => {
    const config = views[new URLSearchParams(location.search).get("view")] || views.articles;
    const title = document.getElementById("workspaceTitle");
    const description = document.getElementById("workspaceDescription");
    const status = document.getElementById("workspaceStatus");
    const search = document.getElementById("workspaceSearch");
    const statusFilter = document.getElementById("workspaceStatusFilter");
    const statusFilterLabel = document.getElementById("workspaceStatusFilterLabel");
    const addButton = document.getElementById("workspaceAdd");
    const head = document.getElementById("workspaceTableHead");
    const body = document.getElementById("workspaceTableBody");
    const tableWrap = document.getElementById("workspaceTableWrap");
    const profile = document.getElementById("workspaceProfile");
    const dialog = document.getElementById("workspaceDialog");
    const form = document.getElementById("workspaceForm");
    const fields = document.getElementById("workspaceFields");
    const pageLabel = document.getElementById("workspacePage");
    const previous = document.getElementById("workspacePrevious");
    const next = document.getElementById("workspaceNext");
    let records = [];
    let page = 0;
    let editingId = null;
    const pageSize = 10;

    title.textContent = config.title;
    description.textContent = config.description;
    document.title = `${config.title} | MenCare Admin`;
    if (config.profile) {
      tableWrap.hidden = true;
      statusFilterLabel.hidden = true;
      addButton.hidden = true;
      previous.hidden = true;
      next.hidden = true;
    }
    if (config.allowCreate === false) addButton.hidden = true;
    document.getElementById("adminLogout").addEventListener("click", async () => {
      if (!window.confirm("Sign out of the admin workspace?")) return;
      await window.MenCareAdminAuth.logoutAndRedirect();
    });

    if (config.fields) {
      config.fields.forEach(([key, label, required, readOnly]) => {
        const labelElement = document.createElement("label");
        labelElement.htmlFor = `field-${key}`;
        labelElement.textContent = label;
        let input = key === "content" || key === "summary" || key === "sources" || key === "admin_note" || key === "message"
          ? document.createElement("textarea")
          : document.createElement("input");
        input.id = `field-${key}`;
        input.name = key;
        input.required = required;
        input.readOnly = Boolean(readOnly);
        input.maxLength = key === "content" ? 20000 : 4000;
        if (key === "status") {
          input = document.createElement("select");
          input.id = `field-${key}`;
          input.name = key;
          input.required = required;
          ["draft", "published", "archived", "new", "in_review", "resolved"].forEach(value => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = value.replace(/_/g, " ");
            input.append(option);
          });
        } else if (key === "role") {
          input.type = "text";
          input.setAttribute("list", "adminRoleOptions");
          if (!document.getElementById("adminRoleOptions")) {
            const options = document.createElement("datalist");
            options.id = "adminRoleOptions";
            ["administrator", "editor", "reviewer"].forEach(value => {
              const option = document.createElement("option");
              option.value = value;
              options.append(option);
            });
            fields.append(options);
          }
        } else if (key === "is_active") {
          input = document.createElement("select");
          input.id = `field-${key}`;
          input.name = key;
          input.required = required;
          [["true", "Active"], ["false", "Inactive"]].forEach(([value, label]) => {
            const option = document.createElement("option");
            option.value = value;
            option.textContent = label;
            input.append(option);
          });
        } else if (key === "email") {
          input.type = "email";
        } else if (key === "reviewed_at" || key.endsWith("_at")) {
          input.type = "datetime-local";
        }
        labelElement.append(input);
        fields.append(labelElement);
      });
    }

    addButton.addEventListener("click", () => openEditor());
    document.getElementById("workspaceCancel").addEventListener("click", () => dialog.close());
    search.addEventListener("input", () => { page = 0; render(); });
    statusFilter.addEventListener("change", () => { page = 0; render(); });
    previous.addEventListener("click", () => { page = Math.max(0, page - 1); render(); });
    next.addEventListener("click", () => { page++; render(); });

    form.addEventListener("submit", async event => {
      event.preventDefault();
      const payload = Object.fromEntries(new FormData(form).entries());
      if (typeof payload.services === "string") {
        payload.services = payload.services.split(",").map(value => value.trim()).filter(Boolean);
      }
      if (typeof payload.is_active === "string") payload.is_active = payload.is_active === "true";
      config.fields.forEach(([key, , required]) => {
        if (!required && payload[key] === "") delete payload[key];
      });
      for (const key of ["reviewed_at", "starts_at", "ends_at"]) {
        if (payload[key]) payload[key] = new Date(payload[key]).toISOString();
      }
      const save = document.getElementById("workspaceSave");
      save.disabled = true;
      try {
        const path = editingId ? `${config.endpoint}/${encodeURIComponent(editingId)}` : config.endpoint;
        await window.MenCareAdminAuth.request(path, {
          method: editingId ? "PUT" : "POST",
          body: JSON.stringify(payload)
        });
        dialog.close();
        await load("Record saved.");
      } catch (error) {
        setError(`Could not save this record: ${error.message}`);
      } finally {
        save.disabled = false;
      }
    });

    document.addEventListener("menCareAdminReady", load);

    async function load() {
      status.className = "content-status";
      status.textContent = "Loading records…";
      try {
        const data = await window.MenCareAdminAuth.request(config.endpoint);
        if (config.profile) {
          renderProfile(data);
          status.textContent = "Profile loaded.";
        } else {
          if (!Array.isArray(data)) throw new Error("The API response was not a list.");
          records = data;
          render();
          status.textContent = `${records.length} record${records.length === 1 ? "" : "s"} loaded.`;
        }
      } catch (error) {
        setError(`Could not load this workspace: ${error.message}`);
      }
    }

    function render() {
      const term = search.value.trim().toLowerCase();
      const selectedStatus = statusFilter.value.toLowerCase();
      const filtered = records.filter(record => {
        const searchable = Object.values(record).map(value =>
          Array.isArray(value) ? value.join(" ") : String(value ?? "")).join(" ").toLowerCase();
        return searchable.includes(term) && (!selectedStatus || String(record.status || "").toLowerCase() === selectedStatus);
      });
      const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
      page = Math.min(page, pages - 1);
      const current = filtered.slice(page * pageSize, (page + 1) * pageSize);
      const columns = config.fields.map(([key]) => key);
      head.replaceChildren(makeRow(columns, true, true));
      body.replaceChildren(...current.map(record => makeRecordRow(record, columns)));
      pageLabel.textContent = `Page ${page + 1} of ${pages}`;
      previous.disabled = page === 0;
      next.disabled = page >= pages - 1;
      status.className = filtered.length ? "content-status" : "content-empty";
      status.textContent = filtered.length ? `${filtered.length} matching records.` : "No records match these filters.";
    }

    function makeRecordRow(record, columns) {
      const row = document.createElement("tr");
      columns.forEach(key => {
        const cell = document.createElement("td");
        const value = record[key];
        cell.textContent = Array.isArray(value) ? value.join(", ") : String(value ?? "—");
        row.append(cell);
      });
      const actions = document.createElement("td");
      actions.className = "admin-row-actions";
      actions.append(button("Edit", () => openEditor(record)));
      if (record.status && record.status !== "archived") {
        actions.append(button("Archive", () => archive(record)));
      }
      if (config.allowDelete) actions.append(button("Delete", () => remove(record)));
      row.append(actions);
      return row;
    }

    function makeRow(columns, heading, includeActions) {
      const row = document.createElement("tr");
      columns.forEach(key => {
        const cell = document.createElement(heading ? "th" : "td");
        if (heading) cell.scope = "col";
        cell.textContent = key.replace(/_/g, " ").replace(/\b\w/g, char => char.toUpperCase());
        row.append(cell);
      });
      if (includeActions) {
        const cell = document.createElement(heading ? "th" : "td");
        if (heading) cell.scope = "col";
        cell.textContent = "Actions";
        row.append(cell);
      }
      return row;
    }

    function openEditor(record) {
      editingId = record ? record.id : null;
      form.reset();
      config.fields.forEach(([key]) => {
        const input = form.elements.namedItem(key);
        if (!input || !record || record[key] == null) return;
        const value = record[key];
        if (input.type === "datetime-local" && value) {
          const date = new Date(value);
          if (!Number.isNaN(date.getTime())) input.value = date.toISOString().slice(0, 16);
        } else {
          input.value = Array.isArray(value) ? value.join(", ") : value;
        }
      });
      document.getElementById("workspaceDialogTitle").textContent = record ? "Edit record" : "Add record";
      dialog.showModal();
    }

    async function archive(record) {
      if (!window.confirm(`Archive "${record.title || record.name || record.email || "this record"}"?`)) return;
      try {
        await window.MenCareAdminAuth.request(`${config.endpoint}/${encodeURIComponent(record.id)}`, {
          method: "PUT",
          body: JSON.stringify({ ...record, status: "archived" })
        });
        await load();
      } catch (error) {
        setError(`Could not archive this record: ${error.message}`);
      }
    }

    async function remove(record) {
      if (!window.confirm("Delete this enquiry? This action cannot be undone.")) return;
      try {
        await window.MenCareAdminAuth.request(`${config.endpoint}/${encodeURIComponent(record.id)}`, { method: "DELETE" });
        await load();
      } catch (error) {
        setError(`Could not delete this record: ${error.message}`);
      }
    }

    function renderProfile(data) {
      profile.hidden = false;
      profile.replaceChildren(...Object.entries(data || {}).map(([key, value]) => {
        const card = document.createElement("article");
        card.className = "content-card";
        const heading = document.createElement("h2");
        heading.textContent = key.replace(/_/g, " ");
        const text = document.createElement("p");
        text.textContent = String(value ?? "Not configured");
        card.append(heading, text);
        return card;
      }));
    }

    function setError(message) {
      status.className = "content-error";
      status.textContent = message;
    }
  });

  function button(label, action) {
    const element = document.createElement("button");
    element.type = "button";
    element.className = "content-button secondary";
    element.textContent = label;
    element.addEventListener("click", action);
    return element;
  }
})();
