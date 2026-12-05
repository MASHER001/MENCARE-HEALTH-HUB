(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("adminSymptomForm");
    const rows = document.getElementById("adminSymptomRows");
    const status = document.getElementById("symptomAdminStatus");
    const cancel = document.getElementById("cancelSymptomEdit");
    const heading = document.getElementById("symptomFormHeading");
    if (!form || !rows || !status) return;

    const idInput = document.getElementById("adminSymptomId");
    const nameInput = document.getElementById("adminSymptomName");
    const descriptionInput = document.getElementById("adminSymptomDescription");
    let symptoms = [];

    load();

    form.addEventListener("submit", async event => {
      event.preventDefault();
      const id = idInput.value;
      const payload = { name: nameInput.value.trim(), description: descriptionInput.value.trim() };
      try {
        await window.MenCareAdminAuth.request(id ? `/symptoms/${encodeURIComponent(id)}` : "/symptoms", {
          method: id ? "PUT" : "POST",
          body: JSON.stringify(payload)
        });
        resetForm();
        await load("Symptom saved.");
      } catch (error) {
        showError(error);
      }
    });

    cancel.addEventListener("click", resetForm);

    async function load(successMessage = "") {
      status.className = "content-status";
      status.textContent = successMessage || "Loading symptoms…";
      try {
        symptoms = await window.MenCareAdminAuth.request("/symptoms?limit=200");
        if (!Array.isArray(symptoms)) throw new Error("The symptoms response was not a list.");
        render();
        status.textContent = successMessage || `${symptoms.length} symptom entries loaded.`;
      } catch (error) {
        showError(error);
      }
    }

    function render() {
      rows.replaceChildren(...symptoms.map(symptom => {
        const row = document.createElement("tr");
        const name = document.createElement("td");
        name.textContent = symptom.name;
        const description = document.createElement("td");
        description.textContent = symptom.description;
        const actions = document.createElement("td");
        const group = document.createElement("div");
        group.className = "admin-row-actions";
        group.append(actionButton("Edit", () => edit(symptom)), actionButton("Delete", () => remove(symptom)));
        actions.append(group);
        row.append(name, description, actions);
        return row;
      }));
    }

    function edit(symptom) {
      idInput.value = symptom.id;
      nameInput.value = symptom.name;
      descriptionInput.value = symptom.description;
      heading.textContent = "Edit symptom";
      cancel.hidden = false;
      nameInput.focus();
    }

    async function remove(symptom) {
      if (!window.confirm(`Delete "${symptom.name}"?`)) return;
      try {
        await window.MenCareAdminAuth.request(`/symptoms/${encodeURIComponent(symptom.id)}`, { method: "DELETE" });
        await load("Symptom deleted.");
      } catch (error) {
        showError(error);
      }
    }

    function resetForm() {
      form.reset();
      idInput.value = "";
      heading.textContent = "Add symptom";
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