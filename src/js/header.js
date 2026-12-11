import { isMuted, playMuteClick, playPop } from "./audio.js";

const menuKeys = {
  p: "icon-personal",
  l: "icon-literary",
  i: "icon-interests",
  b: "icon-beyond",
};

function handleNavKeys(e) {
  if (e.ctrlKey || e.metaKey) return;
  if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;

  const key = e.key.toLowerCase();

  // Menu jump keys: focus the menu, or blur if already inside it
  if (menuKeys[key]) {
    const target = document.getElementById(menuKeys[key]).parentElement;
    if (target.contains(document.activeElement)) {
      document.activeElement.blur();
    } else {
      target.focus();
    }
    e.preventDefault();
    return;
  }

  const focused = document.activeElement;
  const menu = focused.closest(".drop-down-title");
  if (!menu) return;

  // Escape: clear focus from the menu
  if (e.key === "Escape") {
    focused.blur();
    return;
  }

  const allMenus = Array.from(document.querySelectorAll(".drop-down-title"));
  const menuLinks = Array.from(menu.querySelectorAll("a"));
  const menuPosition = allMenus.indexOf(menu);
  const linkPosition = menuLinks.indexOf(focused); // -1 means the menu title itself

  const goDown = e.key === "ArrowDown" || key === "j";
  const goUp = e.key === "ArrowUp" || key === "k";

  if (e.key === "ArrowRight" && menuPosition < allMenus.length - 1) {
    allMenus[menuPosition + 1].focus();
  }

  if (e.key === "ArrowLeft" && menuPosition > 0) {
    allMenus[menuPosition - 1].focus();
  }

  if (goDown && linkPosition < menuLinks.length - 1) {
    menuLinks[linkPosition + 1].focus();
  }

  if (goUp) {
    if (linkPosition === 0) {
      menu.focus();
    } else if (linkPosition > 0) {
      menuLinks[linkPosition - 1].focus();
    }
  }

  if (e.key.startsWith("Arrow") || goDown || goUp) e.preventDefault();
}

class SiteHeader extends HTMLElement {
  connectedCallback() {
    const template = document.createElement("template");
    template.innerHTML = `
      <header id="site-header">
        <div class="title-bar" >
          <a href="/">
            <img
              class="brand-logo"
              width="30"
              height="30"
              alt=""
              src="/favicon.ico" />
            <span class="site-title">Gildrom Qeeney</span>
          </a>
          <header-menu burger></header-menu>
        </div>
        <!---->
        <nav class="closed">
          <ul class="nav-bar-ul">
            <li tabindex="0" class="drop-down-title">
              <span id="icon-personal">Personal</span>
              <ul class="drop-down-menu">
                <!---->
                <li><a href="/personal/about">My Lore</a></li>
                <li><a href="/personal/warbler">Warbler</a></li>
                <li><a href="/personal/projects/">Projects</a></li>
              </ul>
            </li>
            <li tabindex="0" class="drop-down-title">
              <span id="icon-literary">Literary</span>
              <ul class="drop-down-menu">
                <!---->
                <li><a href="/literary/fiction-poetry">Fiction</a></li>
                <li><a href="/literary/essays/">Essays</a></li>
                <li><a href="/literary/drama/">Drama</a></li>
              </ul>
            </li>
            <li tabindex="0" class="drop-down-title">
              <span id="icon-interests">Interests</span>
              <ul class="drop-down-menu">
                <!---->
                <li><a href="/interests/library/">Library</a></li>
                <li><a href="/interests/theory/">Theory</a></li>
                <li><a href="/interests/trivium/">Trivium</a></li>
              </ul>
            </li>
            <li tabindex="0" class="drop-down-title">
              <span id="icon-beyond">Beyond</span>
              <ul class="drop-down-menu">
                <!---->
                <li><a href="/beyond/artwork">Artwork</a></li>
                <li><a href="/beyond/contact">Contact</a></li>
                <li><a href="/beyond/secret">Secret</a></li>
              </ul>
            </li>
          </ul>
        </nav>
      </header>`;

    this.replaceWith(template.content);

    document.addEventListener("keydown", handleNavKeys);
  }
}
customElements.define("site-header", SiteHeader);
