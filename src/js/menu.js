import { isMuted, playPop, playMuteClick } from "./audio.js";

function toggleTheme() {
  playPop(true);

  const root = document.documentElement;

  const swap = () => {
    if (root.id === "light") {
      root.removeAttribute("id");
      localStorage.setItem("theme", "dark");
    } else {
      root.id = "light";
      localStorage.setItem("theme", "light");
    }
  };

  if (!document.startViewTransition) {
    swap();
    return;
  }

  document.startViewTransition(swap);
}

function toggleNav() {
  document.querySelector("#site-header nav").classList.toggle("closed");
}

function applyAudio(muted) {
  document
    .querySelector('[data-action="audio"]')
    .classList.toggle("muted", muted);
}

function toggleAudio() {
  const next = !isMuted();
  localStorage.setItem("muted", next);
  applyAudio(next);
  playMuteClick(next);
}

class HeaderMenu extends HTMLElement {
  connectedCallback() {
    // Guard against re-running if the element is moved in the DOM
    if (this.querySelector(":scope > menu.header-menu")) return;

    const hasBurger = this.hasAttribute("burger");

    const burgerButton = `
      <button id="btn-burger" type="button" data-action="burger" aria-label="Toggle navigation">
        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24"
             viewBox="0 0 24 24" fill="none" stroke="currentColor"
             stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/>
        </svg>
      </button>`;

    const template = document.createElement("template");
    template.innerHTML = `
      <menu class="header-menu">
        <button type="button" data-action="audio" id="btn-audio"
                title="Press: 'M'" aria-label="Toggle audio"></button>
        <button type="button" data-action="theme" id="btn-theme"
                title="Press: 'T'" aria-label="Toggle theme">
          <span class="theme-track"></span>
          <span class="theme-thumb"></span>
        </button>
        ${hasBurger ? burgerButton : ""}
      </menu>`;

    const menu = template.content.firstElementChild;

    // Move any existing content so it becomes the first sibling(s) of the buttons
    menu.prepend(...this.childNodes);

    // Menu becomes the last child of <header-menu>
    this.append(menu);

    const audioBtn = menu.querySelector('[data-action="audio"]');
    const themeBtn = menu.querySelector('[data-action="theme"]');

    applyAudio(isMuted());

    audioBtn.addEventListener("click", toggleAudio);
    themeBtn.addEventListener("click", toggleTheme);

    // Burger: only exists when the menu is part of the site header
    if (hasBurger) {
      menu
        .querySelector('[data-action="burger"]')
        .addEventListener("click", toggleNav);
    }

    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey) return;
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")
        return;

      if (e.key.toLowerCase() === "m") toggleAudio();
      if (e.key.toLowerCase() === "t") toggleTheme();
    });
  }
}
customElements.define("header-menu", HeaderMenu);
