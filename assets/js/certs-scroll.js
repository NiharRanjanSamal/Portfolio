/* Certifications: arrow buttons for the sideways-scrolling card row. */
(function () {
  "use strict";

  const track = document.querySelector("[data-certs-track]");
  const prevBtn = document.querySelector("[data-certs-prev]");
  const nextBtn = document.querySelector("[data-certs-next]");
  if (!track || !prevBtn || !nextBtn) return;

  function stepSize() {
    const card = track.querySelector(".testimonial-card");
    if (!card) return track.clientWidth;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return card.getBoundingClientRect().width + gap;
  }

  function updateNav() {
    const max = track.scrollWidth - track.clientWidth;
    prevBtn.disabled = track.scrollLeft <= 2;
    nextBtn.disabled = track.scrollLeft >= max - 2;
  }

  prevBtn.addEventListener("click", () => {
    track.scrollBy({ left: -stepSize(), behavior: "smooth" });
  });
  nextBtn.addEventListener("click", () => {
    track.scrollBy({ left: stepSize(), behavior: "smooth" });
  });

  track.addEventListener("scroll", updateNav, { passive: true });
  window.addEventListener("resize", updateNav);
  updateNav();
})();
