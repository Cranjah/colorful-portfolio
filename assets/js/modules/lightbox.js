Site.register("lightbox", () => {
  const links = Array.from(document.querySelectorAll("a[data-lightbox]"));
  if (!links.length || typeof HTMLDialogElement !== "function") return;

  const dialog = document.createElement("dialog");
  dialog.className = "lightbox";
  dialog.setAttribute("aria-label", "Bildansicht");
  dialog.innerHTML = `
    <div class="lightbox__bar">
      <p data-lb-counter></p>
      <div class="lightbox__actions">
        <button class="lightbox__button" type="button" data-lb-zoom aria-pressed="false">${Site.icon("zoom")}<span>Originalgröße</span></button>
        <button class="lightbox__button" type="button" data-lb-close>${Site.icon("close")}<span>Schließen</span></button>
      </div>
    </div>
    <div class="lightbox__stage" data-lb-stage>
      <img class="lightbox__image" data-lb-image alt="">
      <button class="lightbox__button lightbox__nav lightbox__nav--prev" type="button" data-lb-prev aria-label="Vorheriges Bild">${Site.icon("prev")}</button>
      <button class="lightbox__button lightbox__nav lightbox__nav--next" type="button" data-lb-next aria-label="Nächstes Bild">${Site.icon("next")}</button>
    </div>
    <p class="lightbox__caption" data-lb-caption></p>`;
  document.body.appendChild(dialog);

  const $ = (selector) => dialog.querySelector(selector);
  const image = $("[data-lb-image]");
  const stage = $("[data-lb-stage]");
  const caption = $("[data-lb-caption]");
  const counter = $("[data-lb-counter]");
  const zoomButton = $("[data-lb-zoom]");
  const closeButton = $("[data-lb-close]");
  const prevButton = $("[data-lb-prev]");
  const nextButton = $("[data-lb-next]");

  let group = [];
  let index = 0;
  let opener = null;

  const setZoom = (on) => {
    stage.classList.toggle("is-zoomed", on);
    zoomButton.setAttribute("aria-pressed", String(on));
  };

  const show = (i) => {
    index = (i + group.length) % group.length;
    const link = group[index];
    const thumbnail = link.querySelector("img");
    const figcaption = link.closest("figure")?.querySelector("figcaption");

    setZoom(false);
    image.src = link.href;
    image.alt = thumbnail ? thumbnail.alt : "";
    caption.textContent = link.dataset.caption || (figcaption ? figcaption.textContent.replace(/\s+/g, " ").trim() : "");
    counter.textContent = group.length > 1 ? `Bild ${index + 1} von ${group.length}` : "";
    prevButton.hidden = nextButton.hidden = group.length < 2;
  };

  const open = (link) => {
    group = links.filter((other) => other.dataset.lightbox === link.dataset.lightbox);
    opener = link;
    show(group.indexOf(link));
    dialog.showModal();
    closeButton.focus();
  };

  links.forEach((link) => {
    link.addEventListener("click", (event) => {
      event.preventDefault();
      open(link);
    });
  });

  closeButton.addEventListener("click", () => dialog.close());
  prevButton.addEventListener("click", () => show(index - 1));
  nextButton.addEventListener("click", () => show(index + 1));
  zoomButton.addEventListener("click", () => setZoom(!stage.classList.contains("is-zoomed")));

  dialog.addEventListener("close", () => {
    image.removeAttribute("src");
    opener?.focus();
  });

  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") show(index - 1);
    if (event.key === "ArrowRight") show(index + 1);
  });

  dialog.addEventListener("click", (event) => {
    if (event.target === dialog || (event.target === stage && !stage.classList.contains("is-zoomed"))) {
      dialog.close();
    }
  });

  let startX = null;
  let swiped = false;
  stage.addEventListener("pointerdown", (event) => {
    startX = stage.classList.contains("is-zoomed") ? null : event.clientX;
    swiped = false;
  });
  stage.addEventListener("pointerup", (event) => {
    if (startX === null) return;
    const distance = event.clientX - startX;
    startX = null;
    if (Math.abs(distance) > 50 && group.length > 1) {
      swiped = true;
      show(index + (distance < 0 ? 1 : -1));
    }
  });
  image.addEventListener("click", () => {
    if (!swiped) setZoom(!stage.classList.contains("is-zoomed"));
  });
});
