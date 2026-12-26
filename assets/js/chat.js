/* JAKANI — AI assistant chat widget. Talks to POST /api/chat (same origin). */
(function () {
  "use strict";

  var STR = {
    ar: { open: "مساعد JAKANI", title: "مساعد JAKANI الذكي", placeholder: "اكتب سؤالك...", send: "صيفط",
      welcome: "السلام! أنا مساعد JAKANI. كنجاوبك على الخدمات والمنتجات ديالنا. شنو بغيتي تعرف؟",
      thinking: "كنفكر...", error: "وقع مشكل تقني، عاود المحاولة من بعد.", close: "سد" },
    fr: { open: "Assistant JAKANI", title: "Assistant IA JAKANI", placeholder: "Écrivez votre question...", send: "Envoyer",
      welcome: "Bonjour ! Je suis l'assistant de JAKANI. Posez-moi vos questions sur nos services et produits.",
      thinking: "Réflexion...", error: "Une erreur est survenue, réessayez plus tard.", close: "Fermer" },
    en: { open: "JAKANI Assistant", title: "JAKANI AI Assistant", placeholder: "Type your question...", send: "Send",
      welcome: "Hi! I'm JAKANI's assistant. Ask me about our services and products.",
      thinking: "Thinking...", error: "Something went wrong, please try again later.", close: "Close" }
  };

  var history = [];
  var busy = false;
  var els = {};

  function lang() {
    var l = document.documentElement.lang;
    return STR[l] ? l : "en";
  }

  function t(key) { return STR[lang()][key]; }

  function applyStrings() {
    els.launcher.setAttribute("aria-label", t("open"));
    els.launcher.title = t("open");
    els.title.textContent = t("title");
    els.input.placeholder = t("placeholder");
    els.send.textContent = t("send");
    els.close.setAttribute("aria-label", t("close"));
  }

  function addMessage(role, text) {
    var div = document.createElement("div");
    div.className = "chat__msg chat__msg--" + role;
    div.textContent = text; // textContent: never render model output as HTML
    els.messages.appendChild(div);
    els.messages.scrollTop = els.messages.scrollHeight;
    return div;
  }

  function setOpen(open) {
    els.panel.classList.toggle("is-open", open);
    els.launcher.classList.toggle("is-hidden", open);
    if (open) {
      if (!els.messages.children.length) addMessage("bot", t("welcome"));
      setTimeout(function () { els.input.focus(); }, 150);
    }
  }

  function send() {
    var text = els.input.value.trim();
    if (!text || busy) return;
    busy = true;
    els.input.value = "";
    addMessage("user", text);
    history.push({ role: "user", content: text });

    var pending = addMessage("bot", t("thinking"));
    pending.classList.add("is-pending");

    fetch("/api/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages: history.slice(-12) })
    })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
      .then(function (res) {
        if (!res.ok || !res.data.reply) throw new Error(res.data.error || "failed");
        history.push({ role: "assistant", content: res.data.reply });
        pending.textContent = res.data.reply;
      })
      .catch(function () {
        history.pop(); // drop the unanswered user turn so the next try is clean
        pending.textContent = t("error");
      })
      .then(function () {
        pending.classList.remove("is-pending");
        busy = false;
        els.input.focus();
      });
  }

  function init() {
    var root = document.createElement("div");
    root.className = "chat";
    root.innerHTML =
      '<button class="chat__launcher" type="button">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>' +
      '</button>' +
      '<section class="chat__panel" role="dialog" aria-modal="false">' +
        '<header class="chat__head"><span class="chat__title"></span>' +
          '<button class="chat__close" type="button" aria-label="Close">×</button></header>' +
        '<div class="chat__messages" aria-live="polite"></div>' +
        '<form class="chat__form">' +
          '<input class="chat__input" type="text" maxlength="800" autocomplete="off" />' +
          '<button class="chat__send btn btn--primary" type="submit"></button>' +
        '</form>' +
      '</section>';
    document.body.appendChild(root);

    els = {
      root: root,
      launcher: root.querySelector(".chat__launcher"),
      panel: root.querySelector(".chat__panel"),
      title: root.querySelector(".chat__title"),
      close: root.querySelector(".chat__close"),
      messages: root.querySelector(".chat__messages"),
      form: root.querySelector(".chat__form"),
      input: root.querySelector(".chat__input"),
      send: root.querySelector(".chat__send")
    };

    applyStrings();
    els.launcher.addEventListener("click", function () { setOpen(true); });
    els.close.addEventListener("click", function () { setOpen(false); });
    els.form.addEventListener("submit", function (e) { e.preventDefault(); send(); });
    document.querySelectorAll(".lang__btn").forEach(function (b) {
      b.addEventListener("click", function () { setTimeout(applyStrings, 0); });
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
