(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("knowledgeForm");
    const dialog = document.getElementById("knowledgeDialog");
    const rows = document.getElementById("knowledgeRows");
    const status = document.getElementById("knowledgeStatus");
    const formStatus = document.getElementById("knowledgeFormStatus");
    const search = document.getElementById("knowledgeSearch");
    const statusFilter = document.getElementById("knowledgeStatusFilter");
    const content = document.getElementById("knowledgeContent");
    const file = document.getElementById("knowledgeFile");
    const fileLabel = document.getElementById("knowledgeFileLabel");
    const previous = document.getElementById("knowledgePrevious");
    const next = document.getElementById("knowledgeNext");
    const pageLabel = document.getElementById("knowledgePage");
    const pageSize = 25;
    let offset = 0;
    let editingId = null;
    let debounce = 0;
    let canWrite = false;
    let canReview = false;
    let canManage = false;

    document.getElementById("adminLogout").addEventListener("click", async () => {
      if (!window.confirm("Sign out of the admin workspace?")) return;
      await window.MenCareAdminAuth.logoutAndRedirect();
    });
    const addButton = document.getElementById("knowledgeAdd");
    addButton.addEventListener("click", () => openEditor());
    document.getElementById("knowledgeCancel").addEventListener("click", () => dialog.close());
    search.addEventListener("input", () => {
      window.clearTimeout(debounce);
      debounce = window.setTimeout(() => { offset = 0; load(); }, 250);
    });
    statusFilter.addEventListener("change", () => { offset = 0; load(); });
    previous.addEventListener("click", () => { offset = Math.max(0, offset - pageSize); load(); });
    next.addEventListener("click", () => { offset += pageSize; load(); });
    file.addEventListener("change", updateContentRequirement);
    form.addEventListener("submit", saveDocument);
    document.addEventListener("menCareAdminReady", () => {
      canWrite = window.MenCareAdminAuth.can("knowledge:write");
      canReview = window.MenCareAdminAuth.can("knowledge:review");
      canManage = window.MenCareAdminAuth.can("knowledge:manage");
      addButton.hidden = !canWrite;
      load();
    });

    function updateContentRequirement() {
      content.required = editingId !== null || !file.files.length;
    }

    function openEditor(record) {
      editingId = record ? record.id : null;
      form.reset();
      file.value = "";
      fileLabel.hidden = Boolean(record);
      document.getElementById("knowledgeDialogTitle").textContent =
        record ? "Update knowledge source" : "Add knowledge source";
      document.getElementById("knowledgeSave").textContent =
        record ? "Save changes" : "Save draft";
      if (record) {
        for (const key of ["title", "source_url", "publisher", "publication_date", "topic", "version", "content"]) {
          const field = form.elements.namedItem(key);
          if (field && record[key] != null) {
            field.value = key === "publication_date"
              ? String(record[key]).slice(0, 10)
              : record[key];
          }
        }
      }
      formStatus.textContent = "";
      updateContentRequirement();
      dialog.showModal();
    }

    async function saveDocument(event) {
      event.preventDefault();
      const save = document.getElementById("knowledgeSave");
      save.disabled = true;
      formStatus.className = "content-status";
      formStatus.textContent = "Saving draft…";
      try {
        let response;
        if (editingId) {
          const payload = Object.fromEntries(new FormData(form).entries());
          delete payload.file;
          if (!payload.publication_date) payload.publication_date = null;
          response = await window.MenCareAdminAuth.request(
            `/admin/knowledge/${encodeURIComponent(editingId)}`,
            { method: "PUT", body: JSON.stringify(payload) }
          );
        } else if (file.files.length) {
          const payload = new FormData(form);
          payload.delete("content");
          if (!payload.get("publication_date")) payload.delete("publication_date");
          response = await window.MenCareAdminAuth.request("/admin/knowledge/upload", {
            method: "POST",
            body: payload
          });
        } else {
          const payload = Object.fromEntries(new FormData(form).entries());
          delete payload.file;
          if (!payload.publication_date) delete payload.publication_date;
          response = await window.MenCareAdminAuth.request("/admin/knowledge", {
            method: "POST",
            body: JSON.stringify(payload)
          });
        }
        if (!response) throw new Error("The API did not confirm the document save.");
        dialog.close();
        await load();
      } catch (error) {
        formStatus.className = "content-error";
        formStatus.textContent = `Could not save this source: ${error.message}`;
      } finally {
        save.disabled = false;
      }
    }

    async function load() {
      status.className = "content-status";
      status.textContent = "Loading approved-source records…";
      const params = new URLSearchParams({
        limit: String(pageSize),
        offset: String(offset)
      });
      if (search.value.trim()) params.set("q", search.value.trim());
      if (statusFilter.value) params.set("status", statusFilter.value);
      try {
        const records = await window.MenCareAdminAuth.request(`/admin/knowledge?${params}`);
        if (!Array.isArray(records)) throw new Error("The knowledge-document response was not a list.");
        rows.replaceChildren(...records.map(makeRow));
        pageLabel.textContent = `Page ${Math.floor(offset / pageSize) + 1}`;
        previous.disabled = offset === 0;
        next.disabled = records.length < pageSize;
        status.className = records.length ? "content-status" : "content-empty";
        status.textContent = records.length
          ? `${records.length} source${records.length === 1 ? "" : "s"} on this page.`
          : "No sources match these filters.";
      } catch (error) {
        status.className = "content-error";
        status.textContent = `Could not load knowledge sources: ${error.message}`;
      }
    }

    function makeRow(record) {
      const row = document.createElement("tr");
      const titleCell = document.createElement("td");
      const title = document.createElement("strong");
      title.textContent = record.title;
      const publisher = document.createElement("p");
      publisher.textContent = record.publisher;
      titleCell.append(title, publisher);
      if (record.source_url) {
        const link = safeSourceLink(record.source_url);
        if (link) titleCell.append(link);
      }
      const topic = document.createElement("td");
      topic.textContent = record.topic;
      const reviewStatus = document.createElement("td");
      reviewStatus.textContent = String(record.status || "").replace(/_/g, " ");
      const reviewDate = document.createElement("td");
      reviewDate.textContent = record.reviewed_at
        ? new Date(record.reviewed_at).toLocaleDateString()
        : "Not reviewed";
      const actions = document.createElement("td");
      actions.className = "admin-row-actions";
      if (canWrite) actions.append(makeButton("Edit", () => openEditor(record)));
      if (canWrite && (record.status === "draft" || record.status === "rejected")) {
        actions.append(makeButton("Submit for review", () => transition(record, "submit-review")));
      }
      if (canReview && record.status === "in_review") {
        actions.append(makeButton("Approve", () => transition(record, "approve")));
        actions.append(makeButton("Reject", () => transition(record, "reject")));
      }
      if (canManage) actions.append(makeButton("Remove", () => remove(record)));
      row.append(titleCell, topic, reviewStatus, reviewDate);
      if (canWrite || canReview || canManage) row.append(actions);
      return row;
    }

    async function transition(record, action) {
      if (action === "approve" && !window.confirm(`Approve "${record.title}" for assistant retrieval?`)) return;
      if (action === "reject" && !window.confirm(`Reject "${record.title}"?`)) return;
      try {
        await window.MenCareAdminAuth.request(
          `/admin/knowledge/${encodeURIComponent(record.id)}/${action}`,
          { method: "POST" }
        );
        await load();
      } catch (error) {
        status.className = "content-error";
        status.textContent = `Could not ${action.replace("-", " ")} this source: ${error.message}`;
      }
    }

    async function remove(record) {
      if (!window.confirm(`Permanently remove "${record.title}" and its indexed text?`)) return;
      try {
        await window.MenCareAdminAuth.request(
          `/admin/knowledge/${encodeURIComponent(record.id)}`,
          { method: "DELETE" }
        );
        await load();
      } catch (error) {
        status.className = "content-error";
        status.textContent = `Could not remove this source: ${error.message}`;
      }
    }

    function safeSourceLink(value) {
      try {
        const url = new URL(value);
        if (url.protocol !== "https:") return null;
        const link = document.createElement("a");
        link.href = url.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Open source";
        return link;
      } catch {
        return null;
      }
    }
  });

  function makeButton(label, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "content-button secondary";
    button.textContent = label;
    button.addEventListener("click", action);
    return button;
  }
})();
