const externalLinks = document.querySelectorAll('[href*="//"], [href^="http"]');
externalLinks.forEach((link) => {
  link.setAttribute("target", "_blank");
});

try {
  if (localStorage.getItem("theme") === "light") {
    document.documentElement.id = "light";
  }
} catch (e) {}

await import("/src/js/scroll.js");
await import("/src/js/audio.js");

if (document.querySelector(".my-sigil")) {
  await import("/src/js/my-sigil.js");
}

if (document.querySelector("#music-player")) {
  await import("/src/js/music-player.js");
}

if (document.querySelector("details")) {
  await import("/src/js/open-details.js");
}

if (document.querySelector("#gallery")) {
  await import("/src/js/img-zoom.js");
}

if (document.querySelector("#timeline")) {
  await import("/src/js/warbler.js");
}

if (document.querySelector("#deck")) {
  await import("/src/js/deck.js");
}

if (document.querySelector(".literature")) {
  await import("/src/js/literature.js");
}

if (document.querySelector("header-menu")) {
  await import("/src/js/menu.js");
}

if (window.self !== window.top) {
  document.documentElement.classList.add("in-iframe");
}


