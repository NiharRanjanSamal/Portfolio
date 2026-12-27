/**
 * Devix-style motion: split titles, scroll reveals, process stack, parallax hooks, cursor, service hover.
 */
(function () {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function getLenis(locomotiveScroll) {
    return locomotiveScroll?.lenisInstance ?? null;
  }

  function bindScrollTriggerToLenis(locomotiveScroll) {
    if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") return;
    const lenis = getLenis(locomotiveScroll);
    if (!lenis) return;

    gsap.registerPlugin(ScrollTrigger);

    lenis.on("scroll", ScrollTrigger.update);

    ScrollTrigger.scrollerProxy(document.documentElement, {
      scrollTop(value) {
        if (arguments.length) {
          lenis.scrollTo(value, { immediate: true });
        }
        return lenis.scroll;
      },
      getBoundingClientRect() {
        return {
          top: 0,
          left: 0,
          width: window.innerWidth,
          height: window.innerHeight,
        };
      },
      /* Lenis uses native scroll — fixed pins avoid transform fighting smooth scroll. */
      pinType: "fixed",
    });

    let scrollLayoutSync = false;
    ScrollTrigger.addEventListener("refresh", () => {
      if (scrollLayoutSync) return;
      scrollLayoutSync = true;
      requestAnimationFrame(() => {
        locomotiveScroll?.resize();
        scrollLayoutSync = false;
      });
    });
    ScrollTrigger.refresh();
  }

  function initHeroEntrance() {
    if (prefersReduced || typeof gsap === "undefined") return;

    const hero = document.querySelector(".hero");
    if (!hero) return;

    const thumb = hero.querySelector(".hero-thumb-area");
    const content = hero.querySelector(".hero-thumb-content");
    const title = hero.querySelector(".hero-title");

    const tl = gsap.timeline({ defaults: { ease: "power4.out" } });

    if (title && typeof SplitType !== "undefined" && !title.dataset.splitDone) {
      title.dataset.splitDone = "1";
      const split = new SplitType(title, { types: "lines,words,chars" });
      split.chars?.forEach((c) => c.classList.add("char"));
      gsap.set(split.chars, { y: "100%", opacity: 0 });
      tl.to(split.chars, {
        y: 0,
        opacity: 1,
        duration: 0.7,
        stagger: 0.02,
        ease: "power4.out",
      });
    } else if (title) {
      tl.from(title.querySelectorAll(".hero-title-line"), {
        y: "110%",
        opacity: 0,
        duration: 1,
        stagger: 0.1,
      });
    }

    if (thumb) {
      tl.from(thumb, { y: 48, opacity: 0, duration: 1 }, 0.35);
    }
    if (content) {
      tl.from(content.children, { y: 24, opacity: 0, duration: 0.75, stagger: 0.08 }, 0.5);
    }
  }

  function initSplitTitles() {
    if (prefersReduced || typeof gsap === "undefined" || typeof SplitType === "undefined") return;

    gsap.registerPlugin(ScrollTrigger);

    document.querySelectorAll(".split-title").forEach((title) => {
      if (title.closest(".hero")) return;
      if (title.dataset.splitDone) return;
      title.dataset.splitDone = "1";

      const split = new SplitType(title, { types: "words,chars" });
      split.chars?.forEach((c) => c.classList.add("char"));

      gsap.set(split.chars, { clipPath: "inset(0 100% 0 0)", opacity: 0 });

      gsap.to(split.chars, {
        scrollTrigger: {
          trigger: title,
          start: "top 88%",
          toggleActions: "play none none none",
        },
        duration: 0.75,
        clipPath: "inset(0% 0% -12% 0%)",
        opacity: 1,
        x: 0,
        ease: "power4.out",
        stagger: 0.028,
      });
    });
  }

  function initStaggerReveals() {
    if (prefersReduced || typeof gsap === "undefined") return;
    gsap.registerPlugin(ScrollTrigger);

    document.querySelectorAll("[data-stagger]").forEach((container) => {
      if (container.hasAttribute("data-website-pin")) return;

      const scoped = container.querySelectorAll(":scope > [data-animate]");
      const targets = scoped.length ? scoped : container.querySelectorAll(":scope > *");

      if (!targets.length) return;

      gsap.from(targets, {
        scrollTrigger: {
          trigger: container,
          start: "top 86%",
          toggleActions: "play none none reverse",
        },
        y: 56,
        opacity: 0,
        duration: 0.95,
        stagger: 0.14,
        ease: "power3.out",
      });
    });
  }

  function initWebsiteStickyStack() {
    const pinRoot = document.querySelector("[data-website-pin]");
    if (!pinRoot) return;

    const mq = window.matchMedia("(min-width: 1200px)");
    const apply = () => {
      pinRoot.classList.toggle("is-sticky-stack", mq.matches);
      pinRoot.classList.remove("is-gsap-stack");
    };
    apply();
    mq.addEventListener("change", apply);
  }

  function initProcessAdvance() {
    if (prefersReduced || typeof gsap === "undefined") return;
    if (!window.matchMedia("(min-width: 1200px)").matches) return;

    const wrap = document.querySelector(".advance-wrap");
    const items = wrap?.querySelectorAll(".advance-item");
    if (!wrap || !items || items.length < 4) return;

    gsap.registerPlugin(ScrollTrigger);

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: wrap,
        start: "top 62%",
        toggleActions: "play none none reverse",
      },
      defaults: { ease: "power1.out", duration: 1 },
    });

    tl.from(items[0], { xPercent: 100, rotate: -8 })
      .from(items[1], { xPercent: 30, rotate: 4.13 }, "<")
      .from(items[2], { xPercent: -30, rotate: -6.42 }, "<")
      .from(items[3], { xPercent: -60, rotate: -12.15 }, "<");
  }

  function initComprehensiveHover() {
    if (!window.matchMedia("(hover: hover)").matches) return;

    document.querySelectorAll(".solutions-item").forEach((item) => {
      const hoverImg = item.querySelector(".solutions-hover-image");
      if (!hoverImg) return;

      item.addEventListener("mousemove", (event) => {
        const rect = item.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        hoverImg.style.opacity = "1";
        hoverImg.style.visibility = "visible";
        hoverImg.style.transform = `translate(${x + 12}px, ${y + 12}px) rotate(8deg)`;
      });

      item.addEventListener("mouseleave", () => {
        hoverImg.style.opacity = "0";
        hoverImg.style.visibility = "hidden";
        hoverImg.style.transform = "translate(0, 0) rotate(8deg)";
      });
    });
  }

  function initCustomCursor() {
    if (prefersReduced || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

    const root = document.querySelector(".site-cursor");
    const outer = root?.querySelector(".site-cursor__outer");
    const inner = root?.querySelector(".site-cursor__inner");
    if (!root || !outer || !inner) return;

    document.body.classList.add("has-custom-cursor");

    function moveCursor(x, y) {
      const t = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      outer.style.transform = t;
      inner.style.transform = t;
    }

    window.addEventListener("mousemove", (e) => {
      root.classList.add("is-active");
      moveCursor(e.clientX, e.clientY);
    });

    const interactive = "a, button, .work-position-item, .insight-card__thumb, input, textarea, label";

    document.addEventListener("mouseover", (e) => {
      root.classList.toggle("is-hover", Boolean(e.target.closest(interactive)));
    });
  }

  function initParallaxAttributes(locomotiveScroll) {
    if (prefersReduced) return;

    const hero = document.querySelector(".hero");
    document.querySelectorAll("[data-parallax]").forEach((el) => {
      const speed = el.getAttribute("data-parallax") || "0.1";
      el.setAttribute("data-scroll", "");
      el.setAttribute("data-scroll-speed", speed);
    });

    if (hero && locomotiveScroll?.addScrollElements) {
      locomotiveScroll.addScrollElements(hero);
    }
  }

  let animationsInitialized = false;

  window.initDevixAnimations = function initDevixAnimations(locomotiveScroll) {
    if (animationsInitialized) return;
    animationsInitialized = true;

    if (!prefersReduced) {
      bindScrollTriggerToLenis(locomotiveScroll);
    }
    initParallaxAttributes(locomotiveScroll);
    locomotiveScroll?.resize?.();
    initHeroEntrance();
    initSplitTitles();
    initStaggerReveals();

    initWebsiteStickyStack();
    initProcessAdvance();
    initComprehensiveHover();
    initCustomCursor();

    if (typeof ScrollTrigger !== "undefined") {
      window.setTimeout(() => {
        ScrollTrigger.refresh();
        locomotiveScroll?.resize?.();
      }, 400);
    }
  };

  if (prefersReduced || typeof LocomotiveScroll === "undefined") {
    window.addEventListener("load", () => {
      window.initDevixAnimations(null);
    });
  }
})();