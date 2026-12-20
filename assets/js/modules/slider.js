Site.register("slider", () => {
  document.querySelectorAll("[data-slider]").forEach(setupSlider);
});

function setupSlider(root) {
  const track = root.querySelector("[data-slider-track]");
  if (!track) return;

  const slides = Array.from(track.children);
  const prevButton = root.querySelector("[data-slider-prev]");
  const nextButton = root.querySelector("[data-slider-next]");
  const status = root.querySelector("[data-slider-status]");

  const startPadding = () => parseFloat(getComputedStyle(track).paddingLeft) || 0;

  const positionOf = (i) => slides[i].offsetLeft - startPadding();

  const isAtStart = () => track.scrollLeft <= 2;
  const isAtEnd = () => track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;

  const currentIndex = () => {
    if (isAtEnd()) return slides.length - 1;
    let best = 0;
    slides.forEach((_, i) => {
      if (Math.abs(positionOf(i) - track.scrollLeft) < Math.abs(positionOf(best) - track.scrollLeft)) {
        best = i;
      }
    });
    return best;
  };

  let target = null;
  let targetTimer = 0;

  const goTo = (index) => {
    target = Math.max(0, Math.min(slides.length - 1, index));
    clearTimeout(targetTimer);
    targetTimer = setTimeout(() => (target = null), 900);
    track.scrollTo({
      left: positionOf(target),
      behavior: Site.reducedMotion() ? "auto" : "smooth"
    });
  };

  const reference = () => (target !== null ? Math.min(positionOf(target), maxScroll()) : track.scrollLeft);
  const maxScroll = () => track.scrollWidth - track.clientWidth;

  const isTinyStep = (i, from) => Math.abs(positionOf(i) - from) < slides[i].offsetWidth / 4;

  const goNext = () => {
    const from = reference();
    let index = slides.findIndex((_, i) => positionOf(i) > from + 2);
    if (index === -1) return;
    if (isTinyStep(index, from) && index < slides.length - 1) index += 1;
    goTo(index);
  };

  const goPrev = () => {
    const from = reference();
    for (let i = slides.length - 1; i >= 0; i--) {
      if (positionOf(i) < from - 2) {
        goTo(isTinyStep(i, from) && i > 0 ? i - 1 : i);
        return;
      }
    }
    goTo(0);
  };

  const update = () => {
    if (status) status.textContent = `${currentIndex() + 1} von ${slides.length}`;
    if (prevButton) prevButton.disabled = isAtStart();
    if (nextButton) nextButton.disabled = isAtEnd();
  };

  if (prevButton) {
    prevButton.innerHTML = Site.icon("prev");
    prevButton.addEventListener("click", goPrev);
  }
  if (nextButton) {
    nextButton.innerHTML = Site.icon("next");
    nextButton.addEventListener("click", goNext);
  }

  track.addEventListener("keydown", (event) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goNext();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goPrev();
    }
  });

  track.addEventListener("scrollend", () => {
    target = null;
    update();
  });

  let scheduled = false;
  track.addEventListener(
    "scroll",
    () => {
      if (scheduled) return;
      scheduled = true;
      requestAnimationFrame(() => {
        update();
        scheduled = false;
      });
    },
    { passive: true }
  );

  window.addEventListener("resize", update);
  update();
}
