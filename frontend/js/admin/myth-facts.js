(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("adminMythForm");
    const rows = document.getElementById("adminMythRows");
    const status = document.getElementById("mythAdminStatus");
    const cancel = document.getElementById("cancelMythEdit");
    const heading = document.getElementById("mythFormHeading");
    if (!form || !rows || !status) return;

    const idInput = document.getElementById("adminMythId");
    const mythInput = document.getElementById("adminMythText");
    const factInput = document.getElementById("adminFactText");
    const explanationInput = document.getElementById("adminMythExplanation");
    let entries = [];

    load();

    form.addEventListener("submit", async event => {
      event.preventDefault();
      const id = idInput.value;
      const payload = {
        myth: mythInput.value.trim(),
        fact: factInput.value.trim(),
        explanation: explanationInput.value.trim() || null
      };
      try {
        await window.MenCareAdminAuth.request(id ? `/myth-facts/${encodeURIComponent(id)}` : "/myth-facts", {
          method: id ? "PUT" : "POST",
          body: JSON.stringify(payload)
        });
        resetForm();
        await load("Entry saved.");
      } catch (error) {
        showError(error);
      }
    });

    cancel.addEventListener("click", resetForm);

    async function load(successMessage = "") {
      status.className = "content-status";
      status.textContent = successMessage || "Loading entries…";
      try {
        entries = await window.MenCareAdminAuth.request("/myth-facts?limit=200");
        if (!Array.isArray(entries)) throw new Error("The myth and fact response was not a list.");
        render();
        status.textContent = successMessage || `${entries.length} entries loaded.`;
      } catch (error) {
        showError(error);
      }
    }

    function render() {
      rows.replaceChildren(...entries.map(entry => {
        const row = document.createElement("tr");
        const myth = document.createElement("td");
        myth.textContent = entry.myth;
        const fact = document.createElement("td");
        fact.textContent = entry.fact;
        const actions = document.createElement("td");
        const group = document.createElement("div");
        group.className = "admin-row-actions";
        group.append(actionButton("Edit", () => edit(entry)), actionButton("Delete", () => remove(entry)));
        actions.append(group);
        row.append(myth, fact, actions);
        return row;
      }));
    }

    function edit(entry) {
      idInput.value = entry.id;
      mythInput.value = entry.myth;
      factInput.value = entry.fact;
      explanationInput.value = entry.explanation || "";
      heading.textContent = "Edit entry";
      cancel.hidden = false;
      mythInput.focus();
    }

    async function remove(entry) {
      if (!window.confirm("Delete this myth and fact entry?")) return;
      try {
        await window.MenCareAdminAuth.request(`/myth-facts/${encodeURIComponent(entry.id)}`, { method: "DELETE" });
        await load("Entry deleted.");
      } catch (error) {
        showError(error);
      }
    }

    function resetForm() {
      form.reset();
      idInput.value = "";
      heading.textContent = "Add entry";
      cancel.hidden = true;
    }

    function showError(error) {
      status.className = "content-error";
      status.textContent = error.message;
    }
  });

  function actionButton(label, action) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "content-button secondary";
    button.textContent = label;
    button.addEventListener("click", action);
    return button;
  }
})();