Site.register("quotes", () => {
  document.querySelectorAll("[data-quotes]").forEach(setupQuotes);
});

function setupQuotes(root) {
  const stage = root.querySelector("[data-quotes-stage]");
  const controls = root.querySelector("[data-quotes-controls]");
  const items = stage ? Array.from(stage.children) : [];
  if (items.length < 2 || !controls) return;

  const duration = (parseFloat(root.dataset.quotesSeconds) || 7) * 1000;
  root.style.setProperty("--quote-duration", `${duration}ms`);
  root.classList.add("is-enhanced");

  let current = 0;
  let stopped = Site.reducedMotion();
  let hovered = false;
  let focused = false;
  let visible = false;
  let timer = 0;
  let remaining = duration;
  let startedAt = 0;

  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "quotes__toggle";

  const steps = items.map((_, index) => {
    const step = document.createElement("button");
    step.type = "button";
    step.className = "quotes__step";
    step.setAttribute("aria-label", `Zitat ${index + 1} von ${items.length}`);
    step.innerHTML = '<span class="quotes__bar"><span class="quotes__fill"></span></span>';
    step.addEventListener("click", () => show(index));
    return step;
  });

  controls.append(toggle, ...steps);

  const isHeld = () => stopped || hovered || focused || !visible;

  const pauseTimer = () => {
    if (!timer) return;
    clearTimeout(timer);
    timer = 0;
    remaining -= performance.now() - startedAt;
  };

  const runTimer = () => {
    if (timer || isHeld()) return;
    startedAt = performance.now();
    timer = setTimeout(() => {
      timer = 0;
      show(current + 1);
    }, Math.max(0, remaining));
  };

  const refresh = () => {
    root.classList.toggle("is-held", isHeld());
    if (isHeld()) pauseTimer();
    else runTimer();
  };

  function show(index) {
    clearTimeout(timer);
    timer = 0;
    remaining = duration;

    items[current].classList.remove("is-active");
    current = (index + items.length) % items.length;
    items[current].classList.add("is-active");

    steps.forEach((step, i) => {
      step.classList.remove("is-active");
      step.classList.toggle("is-done", i < current);
      if (i === current) step.setAttribute("aria-current", "true");
      else step.removeAttribute("aria-current");
    });
    void controls.offsetWidth;
    steps[current].classList.add("is-active");

    refresh();
  }

  const updateToggle = () => {
    toggle.innerHTML = `${Site.icon(stopped ? "play" : "pause")}<span>${stopped ? "Abspielen" : "Anhalten"}</span>`;
    stage.setAttribute("aria-live", stopped ? "polite" : "off");
  };

  toggle.addEventListener("click", () => {
    stopped = !stopped;
    updateToggle();
    refresh();
  });

  root.addEventListener("pointerenter", () => {
    hovered = true;
    refresh();
  });
  root.addEventListener("pointerleave", () => {
    hovered = false;
    refresh();
  });
  root.addEventListener("focusin", () => {
    focused = true;
    refresh();
  });
  root.addEventListener("focusout", (event) => {
    if (root.contains(event.relatedTarget)) return;
    focused = false;
    refresh();
  });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        refresh();
      },
      { threshold: 0.5 }
    ).observe(root);
  } else {
    visible = true;
  }

  updateToggle();
  show(0);
}
