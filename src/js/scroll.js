(() => {
  const el = document.querySelector("tbody");
  const custom =
    el &&
    /auto|scroll/.test(getComputedStyle(el).overflowY) &&
    el.scrollHeight > el.clientHeight;
  const scroller = custom ? el : window;

  const isMobile =
    matchMedia("(pointer: coarse)").matches ||
    ("ontouchstart" in window && innerWidth <= 820);

  // --- DOM + styles ---
  const style = document.createElement("style");
  style.textContent = `
    #custom-scroll-track {
      position: fixed; top: 0; right: 1px;
      width: 4px; height: 100%;
      padding-left: 14px; box-sizing: content-box;
      z-index: 9; cursor: grab;
      transition: width 0.15s ease-out;
    }
    body.light #custom-scroll-track { background: var(--c-canvas-bg); }
    #custom-scroll-track.mobile { cursor: default; pointer-events: none; }
    #custom-scroll-track:hover,
    #custom-scroll-track.dragging { width: 6px; }
    #custom-scroll-track.dragging { cursor: grabbing; }

    body.custom-scroll-dragging,
    body.custom-scroll-dragging * { cursor: grabbing !important; }

    #custom-scroll-fill {
      width: 100%; height: 0%;
      border-radius: 0 0 20px 20px;
      transition: height 0.1s ease-out;
      background: linear-gradient(
        to bottom,
        light-dark(var(--c-g-45), hsla(from var(--c-purple) h s calc(l - 10))),
        light-dark(var(--c-g-45), hsla(from var(--c-purple) h s l)),
        light-dark(hsla(from var(--c-g-45) h s 15%), hsla(from var(--c-purple) h s calc(l + 30)))
      );
    }
    #custom-scroll-fill.dragging { transition: none; }
    #custom-scroll-fill.peek { height: 40px; }
  `;
  document.head.appendChild(style);

  const track = document.createElement("div");
  track.id = "custom-scroll-track";
  track.classList.toggle("mobile", isMobile);
  track.innerHTML = `<div id="custom-scroll-fill"></div>`;
  document.body.appendChild(track);
  const fill = track.firstElementChild;

  // --- scroll helpers ---
  const getMetrics = () =>
    custom ?
      { top: el.scrollTop, max: el.scrollHeight - el.clientHeight }
    : {
        top: scrollY,
        max: document.documentElement.scrollHeight - innerHeight,
      };

  const setTop = (y) => (custom ? (el.scrollTop = y) : scrollTo(0, y));

  const updateFill = () => {
    if (fill.classList.contains("peek")) return;
    const { top, max } = getMetrics();
    fill.style.height = (max > 0 ? (top / max) * 100 : 0) + "%";
  };

  // --- fill follows scroll ---
  scroller.addEventListener(
    "scroll",
    () => {
      fill.classList.remove("peek");
      updateFill();
    },
    { passive: true },
  );
  addEventListener("resize", updateFill);
  addEventListener("load", updateFill);
  updateFill();

  if (isMobile) return; // visual only on mobile

  // --- hover peek ---
  let dragging = false;
  let startY = 0;
  let startTop = 0;

  track.addEventListener("mouseenter", () => {
    const { top, max } = getMetrics();
    if (max > 0 && top <= 0) {
      fill.classList.add("peek");
      fill.style.height = "";
    }
  });

  track.addEventListener("mouseleave", () => {
    if (dragging) return;
    fill.classList.remove("peek");
    updateFill();
  });

  // --- drag ---
  const setDragging = (on) => {
    dragging = on;
    fill.classList.toggle("dragging", on);
    track.classList.toggle("dragging", on);
    document.body.classList.toggle("custom-scroll-dragging", on);
  };

  track.addEventListener("mousedown", (e) => {
    const { max } = getMetrics();
    if (max <= 0) return;

    setDragging(true);
    fill.classList.remove("peek");

    const rect = track.getBoundingClientRect();
    startY = e.clientY;
    startTop = ((e.clientY - rect.top) / rect.height) * max;
    setTop(startTop);
    e.preventDefault();
  });

  addEventListener("mousemove", (e) => {
    if (!dragging) return;
    const { max } = getMetrics();
    setTop(startTop + ((e.clientY - startY) / track.clientHeight) * max);
  });

  addEventListener("mouseup", () => dragging && setDragging(false));
})();
