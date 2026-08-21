(function () {
  "use strict";

  var CFG = window.MATREHA_CONFIG || {};
  var MENU = window.MATREHA_MENU || { categories: [] };
  var prefersReduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var DOW_LABELS = {
    mon: "Пн", tue: "Вт", wed: "Ср", thu: "Чт", fri: "Пт", sat: "Сб", sun: "Вс",
  };
  var DOW_ORDER = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];

  /* ---------- Config hydration ---------- */
  function hydrateConfig() {
    document.querySelectorAll("[data-hydrate]").forEach(function (el) {
      var key = el.getAttribute("data-hydrate");
      var val = resolveConfigValue(key);
      if (val !== undefined && val !== null) el.textContent = val;
    });
    document.querySelectorAll("[data-hydrate-href]").forEach(function (el) {
      var key = el.getAttribute("data-hydrate-href");
      var val = resolveConfigValue(key);
      if (val) el.setAttribute("href", val);
    });

    document.title = (CFG.name || "МАТРЁХА") + " — " + (CFG.subtitle || "та самая пельменная") + " в " + (CFG.city || "Твери");

    injectSchema();
    renderHours();
  }

  function resolveConfigValue(key) {
    switch (key) {
      case "rating": return (CFG.rating || 0).toFixed(1);
      case "ratingCount":
      case "ratingCount2":
        return (CFG.ratingCount || 0) + "+";
      case "ratingSource":
      case "ratingSource2":
      case "ratingSource3":
        return CFG.ratingSource || "Яндекс Карты";
      case "mapLabel": return "Открыть на карте";
      case "hoursNote": return CFG.hoursNote || "";
      case "year": return CFG.year || new Date().getFullYear();
      case "phone": return CFG.phone || "";
      case "phoneHref": return CFG.phoneHref || "";
      case "mapUrl": return CFG.mapUrl || "#";
      case "bookingUrl": return CFG.bookingUrl || CFG.phoneHref || "#";
      case "addressFull": return CFG.addressFull || CFG.address || "";
      default: return CFG[key];
    }
  }

  function injectSchema() {
    try {
      var openHours = DOW_ORDER.filter(function (d) { return CFG.hours && CFG.hours[d]; }).map(function (d) {
        var h = CFG.hours[d];
        return {
          "@type": "OpeningHoursSpecification",
          dayOfWeek: "https://schema.org/" + { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" }[d],
          opens: h.open,
          closes: h.close,
        };
      });
      var schema = {
        "@context": "https://schema.org",
        "@type": "Restaurant",
        name: CFG.name + " — " + CFG.subtitle,
        servesCuisine: "Русская кухня, пельменная",
        address: {
          "@type": "PostalAddress",
          streetAddress: CFG.address,
          addressLocality: CFG.city,
          addressCountry: "RU",
        },
        telephone: CFG.phone,
        aggregateRating: CFG.rating ? {
          "@type": "AggregateRating",
          ratingValue: CFG.rating,
          reviewCount: CFG.ratingCount,
        } : undefined,
        openingHoursSpecification: openHours,
      };
      var script = document.createElement("script");
      script.type = "application/ld+json";
      script.textContent = JSON.stringify(schema);
      document.head.appendChild(script);
    } catch (e) { /* schema is best-effort */ }
  }

  function renderHours() {
    var el = document.getElementById("hoursList");
    if (!el || !CFG.hours) return;
    var frag = document.createDocumentFragment();
    DOW_ORDER.forEach(function (d) {
      var h = CFG.hours[d];
      if (!h) return;
      var row = document.createElement("p");
      row.style.margin = "0";
      row.innerHTML = "<strong style='font-family:var(--font-mono);font-weight:700;'>" + DOW_LABELS[d] + "</strong> &nbsp;" + h.open + "–" + h.close;
      frag.appendChild(row);
    });
    el.appendChild(frag);
  }

  /* ---------- Menu render ---------- */
  function renderMenu() {
    var tabsEl = document.getElementById("menuTabs");
    var panelsEl = document.getElementById("menuPanels");
    if (!tabsEl || !panelsEl || !MENU.categories) return;

    MENU.categories.forEach(function (cat, i) {
      var tab = document.createElement("button");
      tab.className = "menu__tab" + (i === 0 ? " is-active" : "");
      tab.type = "button";
      tab.setAttribute("role", "tab");
      tab.setAttribute("data-target", cat.id);
      tab.textContent = cat.title;
      tabsEl.appendChild(tab);

      var panel = document.createElement("div");
      panel.className = "menu__panel" + (i === 0 ? " is-active" : "");
      panel.id = "panel-" + cat.id;
      panel.setAttribute("role", "tabpanel");

      if (cat.isConceptual) {
        var concept = document.createElement("p");
        concept.className = "menu__conceptual";
        concept.textContent = cat.conceptualText || "";
        panel.appendChild(concept);
      } else {
        var list = document.createElement("div");
        list.className = "menu__list";
        (cat.items || []).forEach(function (item) {
          var row = document.createElement("div");
          row.className = "menu__item";

          var nameWrap = document.createElement("div");
          nameWrap.className = "menu__item-name";
          var b = document.createElement("b");
          b.textContent = item.name;
          if (item.tag) {
            var hitTag = document.createElement("span");
            hitTag.className = "menu__item-hit";
            hitTag.textContent = item.tag;
            b.appendChild(hitTag);
          }
          nameWrap.appendChild(b);
          if (item.desc) {
            var em = document.createElement("em");
            em.textContent = item.desc;
            nameWrap.appendChild(em);
          }

          var price = document.createElement("div");
          if (item.priceUnknown) {
            price.className = "menu__item-price is-unknown";
            price.textContent = "уточняйте";
          } else {
            price.className = "menu__item-price";
            price.textContent = item.price + " ₽";
          }

          row.appendChild(nameWrap);
          row.appendChild(price);
          list.appendChild(row);
        });
        panel.appendChild(list);
      }

      if (cat.note) {
        var noteEl = document.createElement("p");
        noteEl.className = "menu__conceptual";
        noteEl.style.marginTop = "18px";
        noteEl.style.borderTop = "none";
        noteEl.style.paddingTop = "0";
        noteEl.style.fontSize = "0.85rem";
        noteEl.style.opacity = "0.6";
        panelsEl.appendChild(panel);
      } else {
        panelsEl.appendChild(panel);
      }
    });

    tabsEl.addEventListener("click", function (e) {
      var btn = e.target.closest(".menu__tab");
      if (!btn) return;
      var target = btn.getAttribute("data-target");
      tabsEl.querySelectorAll(".menu__tab").forEach(function (t) { t.classList.toggle("is-active", t === btn); });
      panelsEl.querySelectorAll(".menu__panel").forEach(function (p) { p.classList.toggle("is-active", p.id === "panel-" + target); });
    });
  }

  /* ---------- Header scroll behavior ---------- */
  function initHeader() {
    var header = document.getElementById("siteHeader");
    if (!header) return;
    var lastY = window.scrollY;
    var ticking = false;

    function update() {
      var y = window.scrollY;
      header.classList.toggle("is-solid", y > 40);
      if (y > lastY && y > 140) {
        header.classList.add("is-hidden");
      } else {
        header.classList.remove("is-hidden");
      }
      lastY = y;
      ticking = false;
    }

    window.addEventListener("scroll", function () {
      if (!ticking) {
        requestAnimationFrame(update);
        ticking = true;
      }
    }, { passive: true });

    update();
  }

  /* ---------- Mobile menu ---------- */
  function initMobileMenu() {
    var burger = document.getElementById("burgerBtn");
    var menu = document.getElementById("mobileMenu");
    if (!burger || !menu) return;

    function close() {
      burger.classList.remove("is-open");
      burger.setAttribute("aria-expanded", "false");
      menu.classList.remove("is-open");
      document.body.style.overflow = "";
    }
    function toggle() {
      var open = burger.classList.toggle("is-open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      menu.classList.toggle("is-open", open);
      document.body.style.overflow = open ? "hidden" : "";
    }

    burger.addEventListener("click", toggle);
    menu.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", close); });
  }

  /* ---------- Anchor scroll offset ---------- */
  function initAnchors() {
    document.querySelectorAll('a[href^="#"]').forEach(function (a) {
      a.addEventListener("click", function (e) {
        var id = a.getAttribute("href");
        if (!id || id.length < 2) return;
        var target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        var headerH = document.getElementById("siteHeader").offsetHeight;
        var top = target.getBoundingClientRect().top + window.scrollY - headerH - 10;
        window.scrollTo({ top: top, behavior: prefersReduced ? "auto" : "smooth" });
      });
    });
  }

  /* ---------- Hero intro motion ---------- */
  function initHeroIntro() {
    var wordmark = document.getElementById("heroWordmark");
    if (!wordmark) return;

    var text = wordmark.textContent;
    wordmark.innerHTML = "";
    text.split("").forEach(function (ch, i) {
      var span = document.createElement("span");
      span.className = "char";
      if (i >= text.length - 1) span.classList.add("accent"); // last letter accent (А)
      span.textContent = ch;
      wordmark.appendChild(span);
    });

    if (prefersReduced || typeof gsap === "undefined") return;

    gsap.set(".hero__wordmark .char", { yPercent: 110, opacity: 0 });
    gsap.set(".hero__meta, .hero__badge", { opacity: 0, y: 16 });

    var tl = gsap.timeline({ delay: 0.15 });
    tl.to(".hero__wordmark .char", {
      yPercent: 0, opacity: 1, duration: 0.9, ease: "power4.out", stagger: 0.045,
    }).to(".hero__meta, .hero__badge", { opacity: 1, y: 0, duration: 0.7, ease: "power3.out" }, "-=0.35");

    gsap.fromTo(".hero__media img", { scale: 1.12 }, { scale: 1, duration: 1.6, ease: "power2.out" });
  }

  /* ---------- Scroll reveals ---------- */
  function initScrollReveals() {
    var targets = document.querySelectorAll("[data-reveal], [data-reveal-scale]");
    if (!targets.length) return;

    if (!("IntersectionObserver" in window)) {
      targets.forEach(function (t) { t.classList.add("is-revealed"); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });

    targets.forEach(function (t) { io.observe(t); });
  }

  /* ---------- Parallax on scene/neon media ---------- */
  function initParallax() {
    if (prefersReduced || typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") return;
    gsap.registerPlugin(ScrollTrigger);

    document.querySelectorAll(".neon__media img, .hero__media img").forEach(function (img) {
      gsap.to(img, {
        yPercent: 10,
        ease: "none",
        scrollTrigger: {
          trigger: img.closest("section"),
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      });
    });
  }

  /* ---------- Sticky mobile CTA hide near footer ---------- */
  function initStickyCta() {
    var cta = document.getElementById("stickyCta");
    var footer = document.querySelector(".footer");
    if (!cta || !footer || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        cta.classList.toggle("is-hidden", entry.isIntersecting);
      });
    }, { threshold: 0.05 });
    io.observe(footer);
  }

  /* ---------- Pelmen cursor toy (special interactive detail) ---------- */
  function initPelmenToy() {
    var toy = document.getElementById("pelmenToy");
    var word = document.querySelector(".scene__title .outline");
    if (!toy || !word || window.matchMedia("(pointer: coarse)").matches) return;

    word.classList.add("pelmen-word");

    function move(e) {
      toy.style.left = e.clientX + "px";
      toy.style.top = e.clientY + "px";
    }
    word.addEventListener("mouseenter", function (e) {
      toy.classList.add("is-active");
      move(e);
    });
    word.addEventListener("mousemove", move);
    word.addEventListener("mouseleave", function () {
      toy.classList.remove("is-active");
    });
  }

  /* ---------- Init ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    hydrateConfig();
    renderMenu();
    initHeader();
    initMobileMenu();
    initAnchors();
    initHeroIntro();
    initScrollReveals();
    initParallax();
    initStickyCta();
    initPelmenToy();
  });
})();
