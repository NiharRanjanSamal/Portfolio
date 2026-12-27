/* Brands orbit: the category buttons revolve around the skills globe as labelled satellites. */
(function () {
  "use strict";

  const stage = document.querySelector(".brands-stage");
  const globe = stage && stage.querySelector("[data-globe]");
  const buttons = stage ? Array.from(stage.querySelectorAll("[data-cat-filter]")) : [];
  if (!stage || !globe || !buttons.length) return;

  const NS = "http://www.w3.org/2000/svg";
  const desktop = window.matchMedia("(min-width: 1100px)");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const rad = Math.PI / 180;
  const camera = 2150;
  // Circular orbits in world space. Inclination tips the plane toward the
  // viewer; roll turns it around the viewing axis. Angles are in degrees.
  const orbits = {
    cloud:   { radius: 335, inclination:  77, roll: -24, direction:  1, start: 121 },
    data:    { radius: 365, inclination:  52, roll:   9, direction:  1, start: 179 },
    backend: { radius: 405, inclination: -49, roll: -28, direction:  1, start: 179 },
    ai:      { radius: 447, inclination: -79, roll:   8, direction: -1, start: 339 },
    assist:  { radius: 490, inclination:  57, roll: -18, direction: -1, start:  74 },
    core:    { radius: 555, inclination: -66, roll:  25, direction: -1, start: 241 }
  };

  // The static arcs and moving spacecraft share exactly the same projection.
  function projection({ radius, inclination, roll }) {
    const cosI = Math.cos(inclination * rad);
    const sinI = Math.sin(inclination * rad);
    const cosR = Math.cos(roll * rad);
    const sinR = Math.sin(roll * rad);
    return (angle) => {
      const u = radius * Math.cos(angle);
      const v = radius * Math.sin(angle);
      const z = v * sinI;
      const perspective = camera / (camera - z);
      return {
        x: (u * cosR - v * cosI * sinR) * perspective,
        y: (u * sinR + v * cosI * cosR) * perspective,
        z, perspective
      };
    };
  }

  function make(name, className, parent) {
    const el = document.createElementNS(NS, name);
    if (className) el.setAttribute("class", className);
    parent.appendChild(el);
    return el;
  }

  function layer(side) {
    const svg = make("svg", `brands-orbit brands-orbit--${side}`, stage);
    svg.setAttribute("viewBox", "-660 -444 1320 888");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    return svg;
  }

  const back = layer("back");
  const front = layer("front");

  function drawArc(parent, project, sign, id) {
    const path = make("path", "brands-orbit__track", parent);
    const points = [];
    for (let i = 0; i <= 120; i++) {
      const { x, y } = project(sign * Math.PI * i / 120);
      points.push(`${x.toFixed(2)},${y.toFixed(2)}`);
    }
    path.setAttribute("d", "M" + points.join(" L"));

    // The midpoint of each half-orbit is closest to or farthest from the camera.
    const mid = project(sign * Math.PI / 2);
    const gradient = make("linearGradient", "brands-orbit__light", parent);
    gradient.id = `orbit-${id}-${sign}`;
    gradient.setAttribute("gradientUnits", "userSpaceOnUse");
    gradient.setAttribute("x2", mid.x);
    gradient.setAttribute("y2", mid.y);
    const edge = make("stop", "", gradient);
    edge.setAttribute("stop-color", "#fff");
    edge.setAttribute("stop-opacity", "0.24");
    const end = make("stop", "", gradient);
    end.setAttribute("offset", "1");
    end.setAttribute("stop-color", "#fff");
    end.setAttribute("stop-opacity", mid.z > 0 ? "0.43" : "0.07");
    path.setAttribute("stroke", `url(#${gradient.id})`);
    return path;
  }

  const satellites = buttons.map((btn) => {
    const id = btn.dataset.catFilter;
    const orbit = orbits[id];
    const project = projection(orbit);
    const nearSign = Math.sign(orbit.inclination);
    const arcs = [drawArc(back, project, -nearSign, id), drawArc(front, project, nearSign, id)];

    const craft = make("svg", "brands-cat__craft", btn);
    craft.setAttribute("viewBox", "0 0 144 80");
    craft.setAttribute("aria-hidden", "true");
    make("use", "brands-cat__model", craft).setAttribute("href", `assets/img/brands/satellites.svg#${id}`);
    const label = btn.querySelector(".brands-cat__title");
    return { btn, craft, label, arcs, project, ...orbit };
  });

  let elapsed = 0;
  let scale = 1;
  let globeRadius = 0;
  let last = 0;
  let rafId = 0;
  let visible = !("IntersectionObserver" in window);

  function render() {
    satellites.forEach(({ btn, craft, project, start, direction, roll, caption }) => {
      const angle = (start + direction * 360 * elapsed / 48) * rad;
      const { x, y, z, perspective } = project(angle);
      btn.style.transform = `translate3d(${scale * x}px, ${scale * y}px, 0) scale(${perspective})`;
      btn.style.setProperty("--depth", Math.round(z) + 600);
      btn.style.setProperty("--light", Math.min(1, 0.87 + z / 1650));
      craft.style.transform = `rotate(${roll * 0.45 + 10 * Math.cos(angle)}deg)`;

      // Fade the whole caption before the globe cuts through its letters.
      let opacity = 1;
      if (z < 0) {
        const dx = Math.max(0, Math.abs(x) - caption.halfWidth * perspective);
        const dy = Math.max(0, Math.abs(y + caption.offset * perspective) - caption.halfHeight * perspective);
        const clearance = Math.hypot(dx, dy) - globeRadius;
        opacity = Math.max(0, Math.min(1, clearance / 18));
      }
      btn.style.setProperty("--caption-opacity", opacity);
    });
  }

  function tick(now) {
    if (last) elapsed += Math.min(now - last, 64) / 1000;
    last = now;
    render();
    rafId = requestAnimationFrame(tick);
  }

  function sync() {
    const preview = buttons.find((btn) => btn.matches(":hover, :focus-visible"));
    const selected = preview || buttons.find((btn) => btn.getAttribute("aria-pressed") === "true");
    satellites.forEach(({ btn, arcs }) => {
      arcs.forEach((arc) => arc.classList.toggle("is-active", btn === selected));
    });

    if (desktop.matches && visible && !preview && !reduced.matches) {
      if (!rafId) rafId = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(rafId);
      rafId = last = 0;
    }
  }

  function layout() {
    stage.classList.toggle("is-orbit", desktop.matches);
    if (desktop.matches) {
      scale = Math.min(1, stage.clientWidth / 1320);
      stage.style.setProperty("--orbit-scale", scale);
      globeRadius = globe.clientWidth / (2 * scale);
      satellites.forEach((satellite) => {
        const { label, craft } = satellite;
        satellite.caption = {
          halfWidth: label.offsetWidth / (2 * scale),
          halfHeight: label.offsetHeight / (2 * scale),
          offset: (craft.clientHeight + label.offsetHeight) / (2 * scale)
        };
      });
      render();
    } else {
      satellites.forEach(({ btn, craft }) => {
        btn.style.removeProperty("transform");
        craft.style.removeProperty("transform");
      });
    }
    sync();
  }

  buttons.forEach((btn) => {
    for (const event of ["mouseenter", "mouseleave", "focus", "blur", "click"]) {
      btn.addEventListener(event, sync);
    }
  });
  reduced.addEventListener("change", sync);
  window.addEventListener("resize", layout);
  document.fonts.ready.then(layout);

  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      visible = entries.some((entry) => entry.isIntersecting);
      sync();
    }).observe(stage);
  }

  layout();
})();
