/* Skills globe: spreads the tool icons evenly over a sphere and rotates it. */
(function () {
  "use strict";

  const globe = document.querySelector("[data-globe]");
  if (!globe) return;

  const items = Array.from(globe.querySelectorAll(".brands-cell"));
  if (!items.length) return;

  const toggleBtn = document.querySelector("[data-globe-toggle]");
  const toggleLabel = document.querySelector("[data-globe-toggle-label]");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  globe.classList.add("is-globe");

  // Fibonacci sphere: evenly distributed unit vectors.
  const n = items.length;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const points = items.map((_, i) => {
    const y = 1 - (i / (n - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const theta = golden * i;
    return { x: Math.cos(theta) * r, y, z: Math.sin(theta) * r };
  });

  const AUTO_SPEED = 0.0035; // radians per frame (~60fps)
  const MAX_TILT = 1.1;

  let rotY = 0;
  let rotX = -0.25;
  let velY = 0;
  let velX = 0;
  let paused = reduced;
  let visible = false;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  let radius = 240;
  let sizeFactor = 1;
  let rafId = 0;

  function measure() {
    const w = globe.clientWidth;
    const h = globe.clientHeight;
    radius = Math.max(110, Math.min(w, h) / 2 - 28);
    // Keep icons small so a compact globe stays readable.
    sizeFactor = Math.max(0.42, Math.min(0.68, radius / 420));
  }

  function render() {
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);

    for (let i = 0; i < n; i++) {
      const p = points[i];
      // rotate around Y, then X
      const x1 = p.x * cosY + p.z * sinY;
      const z1 = -p.x * sinY + p.z * cosY;
      const y2 = p.y * cosX - z1 * sinX;
      const z2 = p.y * sinX + z1 * cosX;

      const depth = (z2 + 1) / 2; // 0 (back) .. 1 (front)
      const scale = (0.55 + depth * 0.6) * sizeFactor;
      const opacity = 0.12 + depth * 0.88;
      const el = items[i];

      el.style.transform =
        "translate3d(" +
        (x1 * radius).toFixed(1) +
        "px," +
        (y2 * radius).toFixed(1) +
        "px,0) translate(-50%,-50%) scale(" +
        scale.toFixed(3) +
        ")";
      el.style.opacity = opacity.toFixed(3);
      el.style.zIndex = String(Math.round(depth * 100));
    }
  }

  function tick() {
    rafId = 0;
    if (!visible) return;

    if (!dragging) {
      rotY += velY + (paused ? 0 : AUTO_SPEED);
      rotX += velX;
      rotX = Math.max(-MAX_TILT, Math.min(MAX_TILT, rotX));
      velY *= 0.94;
      velX *= 0.94;
      if (Math.abs(velY) < 0.00005) velY = 0;
      if (Math.abs(velX) < 0.00005) velX = 0;
    }

    render();

    const moving = dragging || !paused || velY !== 0 || velX !== 0;
    if (moving) rafId = requestAnimationFrame(tick);
  }

  function kick() {
    if (!rafId && visible) rafId = requestAnimationFrame(tick);
  }

  function setPaused(value) {
    paused = value;
    if (toggleBtn) toggleBtn.setAttribute("aria-pressed", String(paused));
    if (toggleLabel) toggleLabel.textContent = paused ? "Resume" : "Pause";
    kick();
  }

  // Drag to rotate (vertical page scroll is left to the browser via touch-action: pan-y).
  globe.addEventListener("pointerdown", (event) => {
    if (event.button !== undefined && event.button !== 0 && event.pointerType === "mouse") return;
    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
    velY = 0;
    velX = 0;
    globe.classList.add("is-dragging");
    try {
      globe.setPointerCapture(event.pointerId);
    } catch (e) {
      /* ignore */
    }
    kick();
  });

  globe.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const dx = event.clientX - lastX;
    const dy = event.clientY - lastY;
    lastX = event.clientX;
    lastY = event.clientY;
    const factor = 1 / radius;
    velY = dx * factor;
    // Touch scrolls the page vertically, so only mouse/pen drags tilt the globe.
    velX = event.pointerType === "touch" ? 0 : dy * factor;
    rotY += velY;
    rotX = Math.max(-MAX_TILT, Math.min(MAX_TILT, rotX + velX));
    kick();
  });

  function endDrag() {
    if (!dragging) return;
    dragging = false;
    globe.classList.remove("is-dragging");
    kick();
  }
  globe.addEventListener("pointerup", endDrag);
  globe.addEventListener("pointercancel", endDrag);
  globe.addEventListener("lostpointercapture", endDrag);

  // Keyboard rotation.
  globe.addEventListener("keydown", (event) => {
    const step = 0.12;
    if (event.key === "ArrowLeft") velY -= step;
    else if (event.key === "ArrowRight") velY += step;
    else if (event.key === "ArrowUp") velX -= step * 0.6;
    else if (event.key === "ArrowDown") velX += step * 0.6;
    else return;
    event.preventDefault();
    kick();
  });

  toggleBtn?.addEventListener("click", () => setPaused(!paused));

  // Category panels: hover/focus previews a category, click pins it.
  const catButtons = Array.from(document.querySelectorAll("[data-cat-filter]"));
  let pinnedCat = "";

  function highlight(cat) {
    globe.classList.toggle("is-filtered", Boolean(cat));
    items.forEach((el) => el.classList.toggle("is-match", Boolean(cat) && el.dataset.cat === cat));
  }

  catButtons.forEach((btn) => {
    const cat = btn.dataset.catFilter;
    btn.addEventListener("mouseenter", () => highlight(cat));
    btn.addEventListener("focus", () => highlight(cat));
    btn.addEventListener("mouseleave", () => highlight(pinnedCat));
    btn.addEventListener("blur", () => highlight(pinnedCat));
    btn.addEventListener("click", () => {
      pinnedCat = pinnedCat === cat ? "" : cat;
      catButtons.forEach((b) =>
        b.setAttribute("aria-pressed", String(b.dataset.catFilter === pinnedCat))
      );
      highlight(pinnedCat || cat);
    });
  });

  // Only animate while on screen.
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      (entries) => {
        visible = entries.some((entry) => entry.isIntersecting);
        if (visible) kick();
      },
      { threshold: 0.05 }
    ).observe(globe);
  } else {
    visible = true;
  }

  function resizeGlobe() {
    measure();
    render();
  }

  // Orbit mode can change the globe size without a window resize.
  if ("ResizeObserver" in window) {
    new ResizeObserver(resizeGlobe).observe(globe);
  } else {
    window.addEventListener("resize", resizeGlobe);
  }

  measure();
  setPaused(paused);
  render();
  kick();
})();
