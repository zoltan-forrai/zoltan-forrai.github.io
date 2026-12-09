import { isMuted, playMuteClick, playPop } from "./audio.js";

document.querySelectorAll("mark").forEach((mark) => {
  mark.style.padding = "0";
  const text = mark.textContent;
  const link = document.createElement("a");

  link.textContent = text;
  const isEssayPage = window.location.pathname.includes("/essays");
  link.href =
    isEssayPage ?
      `/literary/essays?q=${encodeURIComponent(text)}`
    : `/literary/fiction-poetry?q=${encodeURIComponent(text)}`;

  mark.textContent = "";
  mark.appendChild(link);
});

const display = document.querySelector("#word-count");

if (display) {
  const article = document.querySelector("article");
  const clone = article.cloneNode(true);

  const title = clone.querySelector("h1");
  if (title) title.remove();

  const text = clone.textContent;
  const words = text.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g) || [];

  console.log(words.length);

  const display = document.querySelector("#word-count");

  display.textContent = `${words.length} words`;
}

let wip = document.querySelectorAll(".wip");
wip.forEach((el) => (el.title = "wip"));
