/* JAKANI — front-end logic: i18n, mobile nav, reveal animations, contact form. */
(function () {
  "use strict";

  var I18N = window.I18N || {};
  var SUPPORTED = ["ar", "fr", "en"];
  var STORAGE_KEY = "jakani-lang";

  function detectLang() {
    var saved = null;
    try { saved = localStorage.getItem(STORAGE_KEY); } catch (e) {}
    if (saved && SUPPORTED.indexOf(saved) !== -1) return saved;
    var nav = (navigator.language || "ar").slice(0, 2).toLowerCase();
    if (SUPPORTED.indexOf(nav) !== -1) return nav;
    return "ar";
  }

  function applyLang(lang) {
    var dict = I18N[lang];
    if (!dict) return;

    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";

    // text content
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      if (dict[key] != null) el.textContent = dict[key];
    });

    // placeholders
    document.querySelectorAll("[data-i18n-ph]").forEach(function (el) {
      var key = el.getAttribute("data-i18n-ph");
      if (dict[key] != null) el.setAttribute("placeholder", dict[key]);
    });

    // document title + meta description
    if (dict["meta.title"]) document.title = dict["meta.title"];
    var meta = document.querySelector('meta[name="description"]');
    if (meta && dict["meta.desc"]) meta.setAttribute("content", dict["meta.desc"]);

    // active state on language buttons
    document.querySelectorAll(".lang__btn").forEach(function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-lang") === lang);
    });

    try { localStorage.setItem(STORAGE_KEY, lang); } catch (e) {}
  }

  function initLang() {
    applyLang(detectLang());
    document.querySelectorAll(".lang__btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        applyLang(btn.getAttribute("data-lang"));
      });
    });
  }

  function initNav() {
    var toggle = document.getElementById("navToggle");
    var links = document.getElementById("navLinks");
    if (!toggle || !links) return;

    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
      toggle.classList.toggle("is-active", open);
    });

    // close menu when a link is clicked (mobile)
    links.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        links.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
        toggle.classList.remove("is-active");
      });
    });
  }

  function initReveal() {
    var items = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    items.forEach(function (el) { io.observe(el); });
  }

  function initNavShadow() {
    var nav = document.querySelector(".nav");
    if (!nav) return;
    var onScroll = function () {
      nav.classList.toggle("is-scrolled", window.scrollY > 12);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  function initContactForm() {
    var form = document.getElementById("contactForm");
    if (!form) return;
    var note = document.getElementById("formNote");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = form.elements["name"].value.trim();
      var email = form.elements["email"].value.trim();
      var message = form.elements["message"].value.trim();

      if (!name || !email || !message) {
        var dict = I18N[document.documentElement.lang] || {};
        if (note) {
          note.hidden = false;
          note.textContent = (dict["form.submit"] ? "⚠ " : "") +
            (document.documentElement.lang === "ar" ? "عمّر المعلومات كاملين من فضلك." :
             document.documentElement.lang === "fr" ? "Veuillez remplir tous les champs." :
             "Please fill in all fields.");
        }
        return;
      }

      var subject = "JAKANI — " + name;
      var body = "Name: " + name + "\nEmail: " + email + "\n\n" + message;
      window.location.href = "mailto:hello@jakani.ai?subject=" +
        encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);

      if (note) {
        note.hidden = false;
        note.textContent = document.documentElement.lang === "ar"
          ? "مرسي ! كيفولك الإيميل باش نتواصلو." :
          document.documentElement.lang === "fr"
          ? "Merci ! Votre client email va s'ouvrir."
          : "Thanks! Your email client should open now.";
      }
      form.reset();
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    initLang();
    initNav();
    initReveal();
    initNavShadow();
    initContactForm();
  });
})();
