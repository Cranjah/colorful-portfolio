Site.register("video", () => {
  setupLoops();
  setupPlayers();
});

function playVideo(video) {
  const promise = video.play();
  if (promise && typeof promise.catch === "function") {
    promise.catch(() => {
    });
  }
}

function setupLoops() {
  const wrappers = document.querySelectorAll("[data-video-loop]");
  if (!wrappers.length) return;

  const reduced = Site.reducedMotion();

  const observer =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              const wrapper = entry.target;
              const video = wrapper.querySelector("video");
              if (entry.isIntersecting && wrapper.dataset.paused !== "true") playVideo(video);
              else video.pause();
            });
          },
          { threshold: 0.5 }
        )
      : null;

  wrappers.forEach((wrapper) => {
    const video = wrapper.querySelector("video");
    const button = wrapper.querySelector("[data-video-toggle]");
    if (!video) return;

    video.muted = true;
    if (reduced) wrapper.dataset.paused = "true";

    const renderButton = () => {
      if (!button) return;
      const paused = wrapper.dataset.paused === "true";
      button.innerHTML = Site.icon(paused ? "play" : "pause") + `<span>${paused ? "Abspielen" : "Anhalten"}</span>`;
      button.setAttribute("aria-label", paused ? "Animation abspielen" : "Animation anhalten");
    };

    if (button) {
      button.addEventListener("click", () => {
        const wasPaused = wrapper.dataset.paused === "true";
        wrapper.dataset.paused = wasPaused ? "false" : "true";
        if (wasPaused) playVideo(video);
        else video.pause();
        renderButton();
      });
    }

    renderButton();

    if (observer) observer.observe(wrapper);
    else if (!reduced) playVideo(video);
  });
}

function setupPlayers() {
  const wrappers = Array.from(document.querySelectorAll("[data-video-player]"));

  wrappers.forEach((wrapper) => {
    const video = wrapper.querySelector("video");
    const start = wrapper.querySelector("[data-video-start]");
    if (!video) return;

    if (start) {
      video.controls = false;
      start.insertAdjacentHTML("afterbegin", `<span class="video-player__start-icon">${Site.icon("play")}</span>`);
      start.addEventListener("click", () => {
        wrapper.classList.add("is-started");
        video.controls = true;
        playVideo(video);
        video.focus();
      });
    }

    video.addEventListener("play", () => {
      wrapper.classList.add("is-started");
      video.controls = true;
      wrappers.forEach((other) => {
        if (other !== wrapper) other.querySelector("video")?.pause();
      });
    });
  });
}
