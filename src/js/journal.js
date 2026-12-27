const TIME_ZONE = "Europe/Budapest"; // CET/CEST
const LOCALE = "en-US";

// `max` is the goal, `unit` completes the tooltip ("800 of 1000 words written"),
// `noun` is the short form used by the calendar ("800 of 1000 words")
const METERS = [
  {
    key: "writing",
    label: "Writing Goal",
    max: 1000,
    unit: "words written",
    noun: "words",
  },
  {
    key: "reading",
    label: "Reading Goal",
    max: 100,
    unit: "pages read",
    noun: "pages",
  },
];

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 86400000;

// A day at or above this share of the goal gets the brightest colour
const OVER_GOAL = 1.25;

// Calendar geometry (SVG user units)
const CELL = 10;
const STEP = 12;
const PAD = 1;
const COLUMNS = 54;
const GRAPH_WIDTH = PAD * 2 + (COLUMNS - 1) * STEP + CELL;
const GRAPH_HEIGHT = PAD * 2 + 6 * STEP + CELL;

const READOUT_HINT = "";

// ISO dates are UTC midnight, so they are formatted in UTC. Only "today"
// depends on the configured time zone.
const dateFormatter = new Intl.DateTimeFormat(LOCALE, {
  year: "numeric",
  month: "short",
  day: "2-digit",
  timeZone: "UTC",
});

const todayFormatter = new Intl.DateTimeFormat(LOCALE, {
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  timeZone: TIME_ZONE,
});

const monthDayFormatter = new Intl.DateTimeFormat(LOCALE, {
  month: "short",
  day: "2-digit",
  timeZone: "UTC",
});

const weekdayFormatter = new Intl.DateTimeFormat(LOCALE, {
  weekday: "short",
  timeZone: "UTC",
});

const numberFormatter = new Intl.NumberFormat(LOCALE, {
  maximumFractionDigits: 1,
});

const template = document.createElement("template");

template.innerHTML = `
  <details>
    <summary>
      <span></span>
      <time></time>
    </summary>
    <div class="meters"></div>
  </details>
`;

/* ---------- Helpers ---------- */

// Run an init step so that a failure does not stop the steps after it.
function safely(name, fn) {
  try {
    fn();
  } catch (err) {
    console.error(`${name} failed:`, err);
  }
}

/* ---------- Dates ---------- */

const toISO = (ms) => new Date(ms).toISOString().slice(0, 10);

const weekday = (ms) => (new Date(ms).getUTCDay() + 6) % 7;

function isValidDate(iso) {
  if (!ISO_DATE.test(iso)) return false;

  const ms = Date.parse(iso);
  return Number.isFinite(ms) && toISO(ms) === iso;
}

function todayISO() {
  const { year, month, day } = Object.fromEntries(
    todayFormatter
      .formatToParts(new Date())
      .map(({ type, value }) => [type, value]),
  );

  return `${year}-${month}-${day}`;
}

function formatDate(iso) {
  if (!isValidDate(iso)) return iso;

  const { year, month, day } = Object.fromEntries(
    dateFormatter
      .formatToParts(new Date(iso))
      .map(({ type, value }) => [type, value]),
  );

  return `${year} ${month} ${day}`;
}

/* ---------- Values ---------- */

function parseAmount(raw) {
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function readAmounts(entry) {
  return Object.fromEntries(
    METERS.map(({ key }) => [key, parseAmount(entry.dataset[key])]),
  );
}

function levelFor(value, max) {
  if (value === null) return null;
  if (value === 0) return 0;

  const ratio = value / max;

  if (ratio >= OVER_GOAL) return 5;
  if (ratio >= 1) return 4;
  if (ratio >= 0.5) return 3;
  if (ratio >= 0.25) return 2;

  return 1;
}

/* ---------- Entries ---------- */

function buildMeter({ key, label, max, unit }, raw) {
  const amount = parseAmount(raw);
  if (amount === null) return null;

  const value = Math.min(max, amount);

  const text = document.createElement("span");
  text.className = `meter-label ${key}`;
  text.textContent = `${label}:`;

  const meter = document.createElement("meter");

  Object.assign(meter, {
    low: max - 1,
    optimum: max,
    max,
    value,
    title: `${numberFormatter.format(amount)} of ${numberFormatter.format(max)} ${unit}`,
  });

  meter.textContent = `${Math.round((value / max) * 100)}%`;

  const p = document.createElement("p");
  p.append(text, " ", meter);

  return p;
}

function buildEntry(entry) {
  const summary = entry.querySelector(":scope > summary");

  // childNodes (not children) so bare text directly inside <details> is kept
  const body = [...entry.childNodes].filter((node) => node !== summary);
  const details = template.content.firstElementChild.cloneNode(true);

  for (const { name, value } of entry.attributes) {
    if (!name.startsWith("data-")) details.setAttribute(name, value);
  }

  // Keep the summary's markup (links, emphasis) instead of flattening it
  const label = details.querySelector("summary span");

  if (summary) {
    label.append(...summary.childNodes);

    const first = label.firstChild;
    const last = label.lastChild;

    if (first?.nodeType === Node.TEXT_NODE) first.data = first.data.trimStart();
    if (last?.nodeType === Node.TEXT_NODE) last.data = last.data.trimEnd();
  }

  const date = entry.id;
  const time = details.querySelector("time");

  time.dateTime = date;
  time.textContent = formatDate(date);

  const meters = METERS.map((m) => buildMeter(m, entry.dataset[m.key])).filter(
    Boolean,
  );
  const metersHost = details.querySelector(".meters");

  if (meters.length) {
    metersHost.append(...meters);
  } else {
    metersHost.remove();
  }

  details.append(...body);

  return details;
}

function openEntryFromHash() {
  const id = location.hash.slice(1);
  if (!ISO_DATE.test(id)) return;

  const entry = document.getElementById(id);
  if (!(entry instanceof HTMLDetailsElement)) return;

  entry.open = true;
  entry.scrollIntoView();
}

/* ---------- Calendar ---------- */

function create(tag, className, text) {
  const el = document.createElement(tag);

  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;

  return el;
}

function createSvg(tag, attrs = {}) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);

  for (const [name, value] of Object.entries(attrs)) {
    el.setAttribute(name, value);
  }

  return el;
}

function initCalendar(host, log) {
  const loggedYears = [...log.keys()].map((date) => Number(date.slice(0, 4)));

  // "Today" can change while the page is open, so it is refreshed by
  // updateToday() rather than fixed once.
  let today;
  let todayYear;
  let firstYear;
  let lastYear;

  function updateToday() {
    today = todayISO();
    todayYear = Number(today.slice(0, 4));

    firstYear = Math.min(todayYear, ...loggedYears);
    lastYear = Math.max(todayYear, ...loggedYears);
  }

  updateToday();

  let year = todayYear;

  // Year controls
  const prev = create("button", "calendar-step", "‹");
  const next = create("button", "calendar-step", "›");

  prev.type = next.type = "button";
  prev.setAttribute("aria-label", "Previous year");
  next.setAttribute("aria-label", "Next year");

  const yearLabel = create("span", "calendar-year");
  yearLabel.setAttribute("aria-live", "polite");

  const nav = create("div", "calendar-nav");
  nav.append(prev, yearLabel, next);

  const readout = create("p", "calendar-readout", READOUT_HINT);

  const header = create("div", "calendar-header");
  header.append(nav, readout);

  // One heatmap per meter
  const panels = METERS.map((meter) => {
    const section = create("section", `heatmap ${meter.key}`);
    const title = create("h3", "heatmap-title", meter.label);
    const stat = create("p", "heatmap-stat");
    const graph = create("div", "heatmap-graph");

    const heading = create("div", "heatmap-heading");

    heading.append(title, stat);
    section.append(heading, graph);

    const show = (event) => {
      const cell = event.target.closest?.("[data-date]");

      if (cell) {
        readout.textContent = describe(cell.getAttribute("data-date"), meter);
      }
    };

    const clear = () => {
      readout.textContent = READOUT_HINT;
    };

    // Clicking a cell link navigates to its #date, and that navigation drops
    // focus from the link. The resulting focusout would wipe the readout
    // while the pointer is still on the cell, so only clear on focusout
    // when the pointer isn't over the graph.
    const clearIfNotHovered = () => {
      if (!graph.matches(":hover")) clear();
    };

    graph.addEventListener("mouseover", show);
    graph.addEventListener("focusin", show);
    graph.addEventListener("mouseleave", clear);
    graph.addEventListener("focusout", clearIfNotHovered);

    return { meter, section, stat, graph };
  });

  host.append(header, ...panels.map((p) => p.section));

  function describe(date, meter) {
    const dateObj = new Date(`${date}T00:00:00Z`);

    const monthDay = monthDayFormatter.format(dateObj);
    const day = weekdayFormatter.format(dateObj);
    const when = `${dateObj.getUTCFullYear()} ${monthDay}, ${day}`;

    const value = log.get(date)?.[meter.key] ?? null;

    if (value === null) return `not logged · ${when}`;

    const percent = Math.round((value / meter.max) * 100);

    return `${numberFormatter.format(value)} of ${numberFormatter.format(meter.max)} ${meter.noun} (${percent}%) · ${when}`;
  }

  function isMet(date, meter) {
    const value = log.get(date)?.[meter.key] ?? null;
    return value !== null && value >= meter.max;
  }

  // Consecutive goal days up to today. A today that is not met yet does not
  // break the streak, since the day is not over.
  function currentStreak(meter) {
    let t = Date.parse(today);

    if (!isMet(today, meter)) t -= DAY_MS;

    let streak = 0;

    while (isMet(toISO(t), meter)) {
      streak++;
      t -= DAY_MS;
    }

    return streak;
  }

  function drawPanel({ meter, stat, graph }) {
    const jan1 = Date.UTC(year, 0, 1);
    const gridStart = jan1 - weekday(jan1) * DAY_MS;

    const svg = createSvg("svg", {
      viewBox: `0 0 ${GRAPH_WIDTH} ${GRAPH_HEIGHT}`,
      preserveAspectRatio: "xMinYMin meet",
      role: "group",
      "aria-label": `${meter.label}, ${year}`,
    });

    svg.style.aspectRatio = `${GRAPH_WIDTH} / ${GRAPH_HEIGHT}`;

    // `total` is deliberately uncapped, so days over goal can make up for
    // empty days. `elapsed` counts the days up to and including today.
    let total = 0;
    let elapsed = 0;

    for (let t = jan1; new Date(t).getUTCFullYear() === year; t += DAY_MS) {
      const date = toISO(t);
      const index = (t - gridStart) / DAY_MS;

      const rect = createSvg("rect", {
        x: PAD + Math.floor(index / 7) * STEP,
        y: PAD + (index % 7) * STEP,
        width: CELL,
        height: CELL,
        rx: 2,
      });

      if (date > today) {
        rect.setAttribute("class", "cell future");
        svg.append(rect);
        continue;
      }

      elapsed++;
      rect.setAttribute("data-date", date);

      const entry = log.get(date);
      const value = entry?.[meter.key] ?? null;
      const level = levelFor(value, meter.max);

      rect.setAttribute(
        "class",
        `cell ${level === null ? "missing" : `level-${level}`}`,
      );

      if (value !== null) total += value;

      if (entry) {
        const link = createSvg("a", {
          href: `#${date}`,
          "data-date": date,
          "aria-label": describe(date, meter),
        });

        link.append(rect);
        svg.append(link);
      } else {
        svg.append(rect);
      }
    }

    graph.replaceChildren(svg);

    // Share of the goal for the days so far (no days yet in a future year)
    const percentage =
      elapsed > 0 ?
        `${Math.round((total / (meter.max * elapsed)) * 100)}%`
      : "–";

    // The streak is "right now", so it only belongs to the current year
    const streak = year === todayYear ? currentStreak(meter) : 0;

    stat.replaceChildren(create("span", "met", percentage));

    if (streak > 0) {
      stat.append(
        " · ",
        create("span", "streak", `${streak} ${streak === 1 ? "Day" : "Days"}`),
      );
    }
  }

  function markSelected() {
    for (const cell of host.querySelectorAll(".cell.selected")) {
      cell.classList.remove("selected");
    }

    const date = location.hash.slice(1);
    if (!ISO_DATE.test(date)) return;

    for (const cell of host.querySelectorAll(`.cell[data-date="${date}"]`)) {
      cell.classList.add("selected");
    }
  }

  function clearSelection() {
    // Nothing selected: leave the hover readout alone
    if (!location.hash) return;

    const scroller = document.querySelector(".writing-journal");
    const top = scroller?.scrollTop ?? 0;
    const { scrollX: x, scrollY: y } = window;

    // replaceState alone doesn't update :target; a fragment navigation does.
    // location.replace swaps the current history entry instead of adding one.
    location.replace("#");

    // Drop the leftover "#" from the URL
    history.replaceState(null, "", location.pathname + location.search);

    // Navigating to "#" scrolls to the top, so put the scroll back
    window.scrollTo(x, y);
    if (scroller) scroller.scrollTop = top;

    // The readout is not reset here: the hover and focus handlers own it,
    // and clearing it would wipe the text of a cell the pointer is still on.
    markSelected();
  }

  // Clear selection when clicking outside the calendar squares, entries,
  // year navigation and the custom scrollbar.
  document.addEventListener("click", (event) => {
    const target = event.target;

    if (
      target instanceof Element &&
      target.closest(
        ".heatmap-graph a, details[id], .calendar-nav, #custom-scroll-track",
      )
    ) {
      return;
    }

    clearSelection();
  });

  // Clear selection with Escape.
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      clearSelection();
    }
  });

  function render() {
    yearLabel.textContent = String(year);

    prev.disabled = year <= firstYear;
    next.disabled = year >= lastYear;

    readout.textContent = READOUT_HINT;

    panels.forEach(drawPanel);
    markSelected();
  }

  function setYear(value) {
    year = Math.min(lastYear, Math.max(firstYear, value));
    render();
  }

  // Redraw when the date rolls over while the page is open. Timers are
  // throttled in background tabs, so also check when the tab comes back.
  function syncToday() {
    if (todayISO() === today) return;

    updateToday();
    setYear(year);
  }

  setInterval(syncToday, 60_000);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) syncToday();
  });

  prev.addEventListener("click", () => setYear(year - 1));
  next.addEventListener("click", () => setYear(year + 1));

  window.addEventListener("hashchange", () => {
    const hashYear = Number(location.hash.slice(1, 5));

    if (isValidDate(location.hash.slice(1)) && hashYear !== year) {
      setYear(hashYear);
    } else {
      markSelected();
    }
  });

  const linked = location.hash.slice(1);

  if (isValidDate(linked))
    year = Math.min(lastYear, Math.max(firstYear, Number(linked.slice(0, 4))));

  render();
}

/* ---------- Custom Scrollbar ---------- */

// Styles live in the stylesheet (see journal.css).
function initCustomScrollbar() {
  const el = document.querySelector(".writing-journal");

  if (!el) return;

  const isMobile =
    matchMedia("(pointer: coarse)").matches ||
    ("ontouchstart" in window && innerWidth <= 820);

  const track = document.createElement("div");
  track.id = "custom-scroll-track";
  track.classList.toggle("mobile", isMobile);
  track.innerHTML = `<div id="custom-scroll-fill"></div>`;

  document.body.appendChild(track);

  const fill = track.firstElementChild;

  /* ---------- Scroll Helpers ---------- */

  const getMetrics = () => ({
    top: el.scrollTop,
    max: el.scrollHeight - el.clientHeight,
  });

  const setTop = (y) => {
    el.scrollTop = y;
  };

  const updateFill = () => {
    if (fill.classList.contains("peek")) return;

    const { top, max } = getMetrics();

    fill.style.height = (max > 0 ? (top / max) * 100 : 0) + "%";
  };

  /* ---------- Scroll Events ---------- */

  el.addEventListener(
    "scroll",
    () => {
      fill.classList.remove("peek");
      updateFill();
    },
    { passive: true },
  );

  window.addEventListener("resize", updateFill);
  window.addEventListener("load", updateFill);

  // Details expansion changes the scrollable height.
  el.addEventListener("toggle", updateFill, true);

  // Observe content changes, including dynamically added content.
  const observer = new ResizeObserver(updateFill);
  observer.observe(el);

  updateFill();

  if (isMobile) return;

  /* ---------- Hover Peek ---------- */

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

  /* ---------- Drag ---------- */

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

  window.addEventListener("mousemove", (e) => {
    if (!dragging) return;

    const { max } = getMetrics();

    setTop(startTop + ((e.clientY - startY) / track.clientHeight) * max);
  });

  window.addEventListener("mouseup", () => {
    if (!dragging) return;

    setDragging(false);

    // The click that follows a drag can land outside the track (on a common
    // ancestor) if the pointer moved away. Swallow it so it doesn't clear
    // the calendar selection. The timeout removes the listener if no click
    // ever comes.
    const swallow = (event) => event.stopPropagation();

    window.addEventListener("click", swallow, { capture: true, once: true });
    setTimeout(() => window.removeEventListener("click", swallow, true), 0);
  });
}

/* ---------- Init ---------- */

function init() {
  const log = new Map();

  const entries = [...document.querySelectorAll("details[id]")].filter((el) =>
    ISO_DATE.test(el.id),
  );

  for (const entry of entries) {
    try {
      if (isValidDate(entry.id)) {
        if (log.has(entry.id)) {
          console.warn(
            `Duplicate entry for ${entry.id}; the later one replaces the earlier in the calendar.`,
          );
        }

        log.set(entry.id, readAmounts(entry));
      }

      entry.replaceWith(buildEntry(entry));
    } catch (err) {
      console.error("Could not enhance entry:", entry, err);
    }
  }

  const host = document.getElementById("calendars");

  if (host) {
    safely("Calendar", () => initCalendar(host, log));
  } else {
    console.warn(
      'No element with id="calendars" found, skipping the heatmaps.',
    );
  }

  safely("Custom scrollbar", initCustomScrollbar);

  window.addEventListener("hashchange", openEntryFromHash);
  openEntryFromHash();
}

init();
