(function initMegaMenu() {
  const panel = document.querySelector("[data-mega-panel]");
  if (!panel) return;
  const item = panel.closest(".has-mega");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MAX_TILT = 5;

  // Keep Card 3's fanned article thumbs synced with the live Medium cache.
  const syncMediumThumbs = () => {
    try {
      const cached = JSON.parse(localStorage.getItem("medium-feed-v3") || "null");
      if (!cached || !Array.isArray(cached.posts)) return;
      panel.querySelectorAll("[data-mega-medium-img]").forEach((img) => {
        const idx = Number(img.getAttribute("data-mega-medium-img"));
        const src = cached.posts[idx]?.image;
        if (src && img.src !== src) img.src = src;
      });
    } catch {
      /* keep fallback thumbs */
    }
  };
  syncMediumThumbs();
  setTimeout(syncMediumThumbs, 3500);

  // Glow follows the pointer across the panel.
  panel.addEventListener("pointermove", (event) => {
    const rect = panel.getBoundingClientRect();
    panel.style.setProperty("--mx", `${event.clientX - rect.left}px`);
    panel.style.setProperty("--my", `${event.clientY - rect.top}px`);
  });

  // Dismiss cleanly when clicking an in-page jump link.
  panel.querySelectorAll('a[href*="#"]').forEach((link) => {
    link.addEventListener("click", () => {
      item?.classList.add("is-closing");
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
  });
  item?.addEventListener("pointerleave", () => item.classList.remove("is-closing"));

  // Escape closes the menu when opened from the keyboard.
  item?.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
  });

  if (reduced) return;

  panel.querySelectorAll(".mega-card").forEach((card) => {
    card.addEventListener("pointermove", (event) => {
      const rect = card.getBoundingClientRect();
      const px = event.clientX - rect.left;
      const py = event.clientY - rect.top;
      const x = px / rect.width - 0.5;
      const y = py / rect.height - 0.5;
      card.style.setProperty("--cx", `${px.toFixed(0)}px`);
      card.style.setProperty("--cy", `${py.toFixed(0)}px`);
      card.style.setProperty("--ry", `${(x * MAX_TILT * 2).toFixed(2)}deg`);
      card.style.setProperty("--rx", `${(-y * MAX_TILT * 2).toFixed(2)}deg`);
    });
    card.addEventListener("pointerleave", () => {
      card.style.setProperty("--rx", "0deg");
      card.style.setProperty("--ry", "0deg");
    });
  });
})();

(function initStickyHeader() {
  const header = document.querySelector(".site-header");
  if (!header) return;

  const STICK_AT = 120;

  const setScrolled = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 32);
    header.classList.toggle("is-stuck", window.scrollY > STICK_AT);
  };

  window.addEventListener("scroll", setScrolled, { passive: true });
  setScrolled();

  // Highlight the nav link for the section in view.
  const links = Array.from(header.querySelectorAll(".nav-link"));
  const homeLink = links.find((a) => a.getAttribute("href") === "index.html");
  const sections = links
    .map((a) => {
      const href = a.getAttribute("href") || "";
      const target = href.startsWith("#") ? document.querySelector(href) : null;
      return target ? { link: a, target } : null;
    })
    .filter(Boolean);
  if (!sections.length || !("IntersectionObserver" in window)) return;

  const setActive = (link) => {
    links.forEach((a) => a.classList.toggle("is-active", a === link));
  };

  const visible = new Set();
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      });
      const current = sections.filter((s) => visible.has(s.target)).pop();
      setActive(current ? current.link : homeLink);
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );
  sections.forEach((s) => observer.observe(s.target));
})();

(function () {
  const menu = document.getElementById("mobile-menu");
  const toggle = document.querySelector(".menu-toggle");
  const closeTargets = document.querySelectorAll("[data-close-menu]");

  if (menu && toggle) {
    function openMenu() {
      menu.hidden = false;
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", "Close menu");
      document.body.style.overflow = "hidden";
      window.locomotiveScroll?.stop();
    }

    function closeMenu() {
      menu.hidden = true;
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open menu");
      document.body.style.overflow = "";
      window.locomotiveScroll?.start();
    }

    toggle.addEventListener("click", () => {
      if (menu.hidden) openMenu();
      else closeMenu();
    });

    closeTargets.forEach((el) => el.addEventListener("click", closeMenu));

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !menu.hidden) closeMenu();
    });
  }
})();

(function initLocomotiveScroll() {
  if (typeof LocomotiveScroll === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const locomotiveScroll = new LocomotiveScroll({
    lenisOptions: {
      smoothWheel: true,
      lerp: 0.085,
      duration: 1.15,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.35,
    },
    /* Fixed/sticky layouts: fire inview on real layout position */
    legacyTriggers: true,
  });

  window.locomotiveScroll = locomotiveScroll;

  function refreshScroll() {
    locomotiveScroll.resize();
  }

  window.addEventListener("load", () => {
    refreshScroll();
    locomotiveScroll.scrollTo(0, { immediate: true });
    window.initDevixAnimations?.(locomotiveScroll);
  });

  let resizeTimer;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(refreshScroll, 160);
  });

  document.querySelectorAll("img").forEach((img) => {
    if (img.complete) return;
    img.addEventListener("load", refreshScroll, { once: true });
  });

  document.fonts?.ready?.then(refreshScroll);

  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", (event) => {
      const href = anchor.getAttribute("href");
      if (!href || href === "#") return;

      const target = document.querySelector(href);
      if (!target) return;

      event.preventDefault();
      locomotiveScroll.scrollTo(target, {
        offset: -100,
        duration: 1.15,
      });
    });
  });
})();

(function initWorkPositions() {
  const list = document.querySelector(".work-positions-list");
  if (!list) return;

  const items = list.querySelectorAll(".work-position-item");
  if (!items.length) return;

  function setActive(item) {
    items.forEach((el) => el.classList.toggle("is-active", el === item));
  }

  items.forEach((item) => {
    item.addEventListener("mouseenter", () => setActive(item));
    item.addEventListener("focus", () => setActive(item));
  });

  list.addEventListener("mouseleave", () => {
    if (!items[0].matches(":focus-within")) {
      setActive(items[0]);
    }
  });
})();

(function initContactForm() {
  const form = document.getElementById("contact-form");
  if (form) {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      form.reset();
    });
  }

  document.querySelectorAll(".site-footer__subscribe").forEach((subscribeForm) => {
    subscribeForm.addEventListener("submit", (e) => e.preventDefault());
  });
})();