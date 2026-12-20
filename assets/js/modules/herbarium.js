Site.register("herbarium", () => {
  const root = document.querySelector("[data-herbarium]");
  if (!root) return;

  const inkCanvas = root.querySelector("[data-herbarium-ink]");
  const paintCanvas = root.querySelector("[data-herbarium-paint]");
  if (!inkCanvas || !paintCanvas || !inkCanvas.getContext) return;

  const ink = inkCanvas.getContext("2d");
  const paint = paintCanvas.getContext("2d");

  const colors = {
    ink: Site.cssVar("--c-tusche") || "#161916",
    leaf: Site.cssVar("--c-papier-hell") || "#fafbf7",
    red: Site.cssVar("--c-zinnober") || "#c3301f"
  };

  const SETTINGS = {
    generations: 5,
    angleMin: 19,
    angleMax: 27,
    drawSeconds: 3.4,
    brushMilliseconds: 900,
    rules: ["F[+X]F[-X]+X", "F[-X]F[+X]-X", "F[+X][-X]FX", "F-[[X]+X]+F[+FX]-X"]
  };

  let size = { w: 0, h: 0 };
  let plant = null;
  let brush = null;
  let layout = null;
  let animationFrame = 0;

  let seed = parseInt(new URLSearchParams(location.search).get("beleg"), 10);
  if (!(seed >= 1000 && seed <= 9999)) seed = randomSeed();

  resizeCanvases();
  grow(seed, !Site.reducedMotion());

  document.querySelector("[data-herbarium-regrow]")?.addEventListener("click", () => {
    seed = randomSeed();
    try {
      const url = new URL(location.href);
      url.searchParams.set("beleg", seed);
      history.replaceState(null, "", url);
    } catch (error) {
    }
    grow(seed, !Site.reducedMotion());
  });

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      if (resizeCanvases()) grow(seed, false);
    }, 150);
  });

  function grow(currentSeed, animated) {
    cancelAnimationFrame(animationFrame);
    if (!size.w || !size.h) return;

    const random = createRandom(currentSeed);
    plant = buildPlant(random);
    brush = buildBrush(random);
    layout = fitToStage(plant.bounds);

    ink.clearRect(0, 0, size.w, size.h);
    paint.clearRect(0, 0, size.w, size.h);

    if (!animated) {
      plant.parts.forEach(drawPart);
      drawBrush(1);
      return;
    }

    const perFrame = Math.max(3, Math.ceil(plant.parts.length / (60 * SETTINGS.drawSeconds)));
    let next = 0;
    const step = () => {
      const end = Math.min(plant.parts.length, next + perFrame);
      for (; next < end; next++) drawPart(plant.parts[next]);
      if (next < plant.parts.length) animationFrame = requestAnimationFrame(step);
      else animateBrush();
    };
    animationFrame = requestAnimationFrame(step);
  }

  function animateBrush() {
    const startTime = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - startTime) / SETTINGS.brushMilliseconds);
      drawBrush(1 - Math.pow(1 - t, 3));
      if (t < 1) animationFrame = requestAnimationFrame(tick);
    };
    animationFrame = requestAnimationFrame(tick);
  }

  function buildPlant(random) {
    const between = (a, b) => a + (b - a) * random();
    const angle = between(SETTINGS.angleMin, SETTINGS.angleMax);

    let text = "X";
    for (let g = 0; g < SETTINGS.generations; g++) {
      let grown = "";
      for (const symbol of text) {
        if (symbol === "X") grown += SETTINGS.rules[Math.floor(random() * SETTINGS.rules.length)];
        else if (symbol === "F") grown += random() < 0.8 ? "FF" : "F";
        else grown += symbol;
      }
      text = grown;
    }

    const parts = [];
    const stack = [];
    let x = 0;
    let y = 0;
    let heading = -90 + between(-3, 3);
    let depth = 0;
    const bounds = { minX: 0, maxX: 0, minY: 0, maxY: 0 };
    const include = (px, py) => {
      bounds.minX = Math.min(bounds.minX, px);
      bounds.maxX = Math.max(bounds.maxX, px);
      bounds.minY = Math.min(bounds.minY, py);
      bounds.maxY = Math.max(bounds.maxY, py);
    };

    for (const symbol of text) {
      if (symbol === "F") {
        const length = between(0.85, 1.15);
        const radians = (heading * Math.PI) / 180;
        const nx = x + Math.cos(radians) * length;
        const ny = y + Math.sin(radians) * length;
        parts.push({ type: "line", x1: x, y1: y, x2: nx, y2: ny, depth });
        x = nx;
        y = ny;
        include(x, y);
        heading += between(-2.5, 2.5);
        heading += (-90 - heading) * 0.015;
      } else if (symbol === "+") {
        heading += angle + between(-6, 6);
      } else if (symbol === "-") {
        heading -= angle + between(-6, 6);
      } else if (symbol === "[") {
        stack.push({ x, y, heading, depth });
        depth += 1;
      } else if (symbol === "]") {
        if (depth >= 2 && random() < 0.6) {
          const leafSize = between(2.4, 4);
          parts.push({ type: "leaf", x, y, heading: heading + between(-30, 30), size: leafSize });
          include(x + leafSize, y + leafSize);
          include(x - leafSize, y - leafSize);
        }
        ({ x, y, heading, depth } = stack.pop());
      }
    }

    return { parts, bounds };
  }

  function fitToStage(b) {
    const padLeft = size.w * 0.08;
    const padRight = size.w * 0.08;
    const padTop = size.h * 0.05;
    const padBottom = size.h * 0.06;
    const width = Math.max(1, b.maxX - b.minX);
    const height = Math.max(1, b.maxY - b.minY);
    const scale = Math.min((size.w - padLeft - padRight) / width, (size.h - padTop - padBottom) / height);
    return {
      scale,
      x: padLeft + (size.w - padLeft - padRight - width * scale) / 2 - b.minX * scale,
      y: size.h - padBottom - b.maxY * scale,
      line: Math.max(0.8, Math.min(1.6, size.w / 520))
    };
  }

  function drawPart(part) {
    const px = (value) => layout.x + value * layout.scale;
    const py = (value) => layout.y + value * layout.scale;

    ink.strokeStyle = colors.ink;
    ink.lineCap = "round";
    ink.lineJoin = "round";

    if (part.type === "line") {
      ink.lineWidth = Math.max(0.6, 2.6 * Math.pow(0.74, part.depth)) * layout.line;
      ink.beginPath();
      ink.moveTo(px(part.x1), py(part.y1));
      ink.lineTo(px(part.x2), py(part.y2));
      ink.stroke();
      return;
    }

    const s = part.size * layout.scale;
    ink.save();
    ink.translate(px(part.x), py(part.y));
    ink.rotate((part.heading * Math.PI) / 180);
    ink.lineWidth = 0.75 * layout.line;
    ink.beginPath();
    ink.moveTo(0, 0);
    ink.quadraticCurveTo(s * 0.45, -s * 0.36, s, 0);
    ink.quadraticCurveTo(s * 0.45, s * 0.36, 0, 0);
    ink.fillStyle = colors.leaf;
    ink.fill();
    ink.stroke();
    ink.beginPath();
    ink.moveTo(s * 0.08, 0);
    ink.lineTo(s * 0.8, 0);
    ink.stroke();
    ink.restore();
  }

  function buildBrush(random) {
    const between = (a, b) => a + (b - a) * random();
    const bristles = [];
    const count = 150;
    for (let i = 0; i < count; i++) {
      bristles.push({
        offset: i / (count - 1) - 0.5 + between(-0.004, 0.004),
        start: between(0, 0.09),
        end: between(0.78, 1),
        alpha: between(0.3, 0.9),
        width: between(1, 3.2),
        wobble: between(0, Math.PI * 2)
      });
    }
    return {
      from: { x: between(0.2, 0.3), y: between(0.6, 0.68) },
      to: { x: between(0.92, 0.99), y: between(0.3, 0.4) },
      thickness: between(0.07, 0.095),
      bend: between(-0.05, 0.05),
      bristles
    };
  }

  function drawBrush(progress) {
    paint.clearRect(0, 0, size.w, size.h);

    const x0 = brush.from.x * size.w;
    const y0 = brush.from.y * size.h;
    const dx = brush.to.x * size.w - x0;
    const dy = brush.to.y * size.h - y0;
    const length = Math.hypot(dx, dy);
    const nx = -dy / length;
    const ny = dx / length;
    const thickness = brush.thickness * size.h;
    const steps = 40;

    paint.strokeStyle = colors.red;
    paint.lineCap = "round";

    brush.bristles.forEach((bristle) => {
      const end = Math.min(progress, bristle.end);
      if (end <= bristle.start) return;

      paint.globalAlpha = bristle.alpha;
      paint.lineWidth = bristle.width;
      paint.beginPath();
      for (let s = 0; s <= steps; s++) {
        const t = bristle.start + (end - bristle.start) * (s / steps);
        const arc = Math.sin(t * Math.PI) * brush.bend * length;
        const jitter = Math.sin(t * 9 + bristle.wobble) * thickness * 0.04;
        const spread = bristle.offset * thickness * (0.75 + 0.25 * Math.sin(t * Math.PI));
        const offset = spread + arc + jitter;
        const pointX = x0 + dx * t + nx * offset;
        const pointY = y0 + dy * t + ny * offset;
        if (s === 0) paint.moveTo(pointX, pointY);
        else paint.lineTo(pointX, pointY);
      }
      paint.stroke();
    });

    paint.globalAlpha = 1;
  }

  function resizeCanvases() {
    const rect = inkCanvas.getBoundingClientRect();
    const w = Math.round(rect.width);
    const h = Math.round(rect.height);
    if (w === size.w && h === size.h) return false;

    size = { w, h };
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    [inkCanvas, paintCanvas].forEach((canvas) => {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    });
    ink.setTransform(ratio, 0, 0, ratio, 0, 0);
    paint.setTransform(ratio, 0, 0, ratio, 0, 0);
    return true;
  }

  function randomSeed() {
    return 1000 + Math.floor(Math.random() * 9000);
  }

  function createRandom(start) {
    let state = start;
    return () => {
      state |= 0;
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
});
