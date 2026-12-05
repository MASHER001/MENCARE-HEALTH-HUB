(function () {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    const form = document.getElementById("chatForm");
    const input = document.getElementById("chatInput");
    const consent = document.getElementById("chatConsent");
    const send = document.getElementById("chatSend");
    const clear = document.getElementById("clearChat");
    const status = document.getElementById("chatStatus");
    const privacy = document.getElementById("privacyText");
    const messages = document.getElementById("chatMessages");
    const suggestions = document.getElementById("suggestions");
    const history = [];
    let ready = false;
    let busy = false;

    consent.addEventListener("change", updateSendState);
    form.addEventListener("submit", sendMessage);
    clear.addEventListener("click", clearConversation);

    loadSuggestions();

    async function loadSuggestions() {
      try {
        const result = await window.MenCareApi.request("/chat/suggestions");
        privacy.textContent = result.privacy_notice;
        ready = true;
        status.textContent = result.disclaimer;
        suggestions.replaceChildren(...(result.suggestions || []).map(question => {
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = question;
          button.addEventListener("click", () => {
            input.value = question;
            input.focus();
          });
          return button;
        }));
        updateSendState();
      } catch (error) {
        status.className = "content-error";
        status.textContent = `Privacy information could not be loaded. The assistant is unavailable: ${error.message}`;
        privacy.textContent = "The external provider's data-handling information is unavailable. Do not send a message until the notice can be displayed.";
      }
    }

    async function sendMessage(event) {
      event.preventDefault();
      const question = input.value.trim();
      if (!ready || busy || !question || !consent.checked) return;

      const previousHistory = history.slice(-8);
      appendMessage("user", question);
      input.value = "";
      busy = true;
      updateSendState();
      status.className = "content-status";
      status.textContent = "Searching approved sources…";

      try {
        const result = await window.MenCareApi.request("/chat/message", {
          method: "POST",
          body: JSON.stringify({
            message: question,
            history: previousHistory,
            consent_to_external_processing: true
          })
        });
        history.push({ role: "user", content: question });
        history.push({ role: "assistant", content: result.answer });
        while (history.length > 8) history.shift();
        appendAssistantResult(result);
        status.textContent = result.urgency === "urgent"
          ? "Urgent-care guidance is shown below."
          : "Answer prepared from approved sources.";
      } catch (error) {
        if (error.status === 428 && error.detail?.privacy_notice) {
          privacy.textContent = error.detail.privacy_notice;
        }
        appendMessage("assistant", `The assistant could not answer this question: ${error.message}`);
        status.className = "content-error";
        status.textContent = "Your question was not saved. Please try again later or browse the education and directory pages.";
      } finally {
        busy = false;
        updateSendState();
      }
    }

    async function clearConversation() {
      if (busy) return;
      history.length = 0;
      messages.replaceChildren();
      input.value = "";
      status.className = "content-status";
      status.textContent = "Conversation cleared from this page.";
      try {
        await window.MenCareApi.request("/chat/session", { method: "DELETE" });
      } catch (error) {
        status.className = "content-error";
        status.textContent = `This page was cleared, but the API could not confirm the stateless session reset: ${error.message}`;
      }
    }

    function updateSendState() {
      send.disabled = !ready || busy || !consent.checked;
      clear.disabled = busy;
    }

    function appendMessage(role, text, urgent = false) {
      const item = document.createElement("li");
      item.className = `chat-message ${role}${urgent ? " urgent" : ""}`;
      const label = document.createElement("span");
      label.className = "chat-message-label";
      label.textContent = role === "user" ? "You" : "MenCare assistant";
      const content = document.createElement("span");
      content.textContent = text;
      item.append(label, content);
      messages.append(item);
      item.scrollIntoView({ block: "nearest", behavior: "smooth" });
      return item;
    }

    function appendAssistantResult(result) {
      const item = appendMessage("assistant", result.answer, result.urgency === "urgent");
      const references = document.createElement("div");
      references.className = "chat-reference-list";

      if (result.sources?.length) {
        const heading = document.createElement("strong");
        heading.textContent = "Sources";
        const list = document.createElement("ul");
        list.className = "chat-references";
        result.sources.forEach(source => {
          const entry = document.createElement("li");
          const link = safeLink(source.url, source.title);
          if (link) entry.append(link);
          else entry.append(document.createTextNode(source.title));
          const dates = [];
          if (source.publication_date) dates.push(`published ${source.publication_date}`);
          if (source.review_date) dates.push(`reviewed ${source.review_date.slice(0, 10)}`);
          const metadata = document.createElement("span");
          metadata.textContent = ` — ${source.publisher}${dates.length ? `; ${dates.join("; ")}` : ""}`;
          entry.append(metadata);
          list.append(entry);
        });
        references.append(heading, list);
      }

      const recommendations = [
        ...(result.articles || []).map(item => ({ ...item, kind: "MenCare article" })),
        ...(result.facilities || []).map(item => ({ ...item, kind: "Verified facility" }))
      ];
      if (recommendations.length) {
        const heading = document.createElement("strong");
        heading.textContent = "Related MenCare resources";
        const list = document.createElement("ul");
        list.className = "chat-references";
        recommendations.forEach(item => {
          const entry = document.createElement("li");
          const link = safeLink(item.url, item.title || item.name);
          if (link) entry.append(link);
          if (item.summary) entry.append(document.createTextNode(` — ${item.summary}`));
          if (item.matched_services?.length) {
            entry.append(document.createTextNode(` — Verified services: ${item.matched_services.join(", ")}`));
          }
          list.append(entry);
        });
        references.append(heading, list);
      }
      if (references.childNodes.length) item.append(references);

      const disclaimer = document.createElement("p");
      disclaimer.textContent = result.disclaimer;
      item.append(disclaimer);
      appendFeedback(item);
    }

    function appendFeedback(item) {
      const section = document.createElement("div");
      section.className = "chat-feedback";
      const label = document.createElement("strong");
      label.textContent = "Was this helpful?";
      const consentLabel = document.createElement("label");
      consentLabel.className = "chat-feedback-consent";
      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      const consentText = document.createElement("span");
      consentText.textContent = "I consent to storing this anonymous rating and optional reason.";
      consentLabel.append(checkbox, consentText);
      const useful = document.createElement("button");
      useful.type = "button";
      useful.className = "content-button secondary";
      useful.textContent = "Helpful";
      const notUseful = document.createElement("button");
      notUseful.type = "button";
      notUseful.className = "content-button secondary";
      notUseful.textContent = "Not helpful";
      const feedbackStatus = document.createElement("span");
      feedbackStatus.setAttribute("role", "status");
      section.append(label, consentLabel, useful, notUseful, feedbackStatus);
      item.append(section);

      useful.addEventListener("click", () => submitFeedback(true, checkbox, feedbackStatus, useful, notUseful));
      notUseful.addEventListener("click", () => submitFeedback(false, checkbox, feedbackStatus, useful, notUseful));
    }

    async function submitFeedback(helpful, checkbox, output, ...buttons) {
      buttons.forEach(button => { button.disabled = true; });
      try {
        const result = await window.MenCareApi.request("/chat/feedback", {
          method: "POST",
          body: JSON.stringify({
            helpful,
            reason: helpful ? "useful" : "not_relevant",
            consent_to_store_feedback: checkbox.checked
          })
        });
        output.textContent = result.message;
      } catch (error) {
        output.textContent = `Feedback could not be sent: ${error.message}`;
        buttons.forEach(button => { button.disabled = false; });
      }
    }

    function safeLink(url, label) {
      if (!url) return null;
      let destination;
      try {
        destination = new URL(url, window.location.origin);
      } catch {
        return null;
      }
      const isInternal = destination.origin === window.location.origin &&
        destination.pathname.startsWith("/pages/");
      if (!isInternal && destination.protocol !== "https:") return null;
      const link = document.createElement("a");
      link.href = destination.href;
      link.textContent = label || "Open resource";
      if (!isInternal) {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }
      return link;
    }
  });
})();
