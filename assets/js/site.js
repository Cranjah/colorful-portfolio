(function () {
  "use strict";

  const modules = [];

  const Site = {
    register(name, init) {
      modules.push({ name, init });
    },

    start() {
      document.documentElement.classList.add("js");

      modules.forEach(({ name, init }) => {
        try {
          init();
        } catch (error) {
          console.error(`Modul "${name}" konnte nicht starten:`, error);
        }
      });
    },

    reducedMotion() {
      return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    },

    cssVar(name) {
      return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    },

    icon(name) {
      const paths = {
        prev: "M15.4 4.6 8 12l7.4 7.4-1.4 1.4L5.2 12l8.8-8.8z",
        next: "m8.6 4.6 1.4-1.4 8.8 8.8-8.8 8.8-1.4-1.4L16 12z",
        close: "M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4z",
        zoom: "M10 3a7 7 0 0 1 5.6 11.2l5.1 5.1-1.4 1.4-5.1-5.1A7 7 0 1 1 10 3zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10zm-1 2h2v2h2v2h-2v2H9v-2H7V9h2z",
        play: "M7 4.5v15l12-7.5z",
        pause: "M6 4h4v16H6zm8 0h4v16h-4z"
      };
      return `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${paths[name]}"/></svg>`;
    }
  };

  window.Site = Site;
})();
