import { playPop } from "./audio.js";

const posts = document.querySelectorAll("#timeline p");

// --- hearts ---
const loadHearts = () =>
  JSON.parse(localStorage.getItem("heartStates") || "{}");
const hearts = loadHearts();

const interactionsHTML = (id) => `
  <span class="interactions">
    <label tabindex="0" for="${id}" title="Like">
      <input tabindex="-1" type="checkbox" class="heart" id="${id}" />
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" />
      </svg>
    </label>
    <a href="/beyond/contact" title="Comment">
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M2.992 16.342a2 2 0 0 1 .094 1.167l-1.065 3.29a1 1 0 0 0 1.236 1.168l3.413-.998a2 2 0 0 1 1.099.092 10 10 0 1 0-4.777-4.719" />
      </svg>
    </a>
  </span>
`;

posts.forEach((post, i) => {
  const id = `heart-${i}`;
  post.insertAdjacentHTML("beforeend", interactionsHTML(id));

  const checkbox = post.querySelector(`#${id}`);
  const label = post.querySelector("label");

  checkbox.checked = !!hearts[id];

  checkbox.addEventListener("change", () => {
    const states = loadHearts();
    if (checkbox.checked) states[id] = true;
    else delete states[id];
    localStorage.setItem("heartStates", JSON.stringify(states));
    playPop();
  });

  label.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      checkbox.click(); // toggles and fires "change"
    }
  });
});

// --- new post animation ---
(() => {
  const first = document.querySelector("#timeline p:first-of-type");
  if (!first) return;

  const KEY = "last_seen_status";
  const datetime = first.getAttribute("datetime");
  if (localStorage.getItem(KEY) === datetime) return;
  localStorage.setItem(KEY, datetime);

  const s = getComputedStyle(first);
  const height =
    first.offsetHeight + parseFloat(s.marginTop) + parseFloat(s.marginBottom);
  const offset = `-${height}px`;

  const style = document.createElement("style");
  style.textContent = `
    #timeline p:first-of-type {
      opacity: 0;
      transform: translateY(${offset});
      animation: fadeIn 0.5s forwards 1s;
      margin-bottom: calc(${offset} + 1rem);
    }
    @keyframes fadeIn {
      from {
        opacity: 0;
        transform: translateY(${offset});
        margin-bottom: calc(${offset} + 1rem);
      }
      to {
        opacity: 1;
        transform: translateY(0);
        margin-bottom: 1rem;
      }
    }
  `;
  document.head.appendChild(style);

  const audio = new Audio("/src/assets/audio/tweet.mp3");
  audio.volume = 0.2;
  audio.play().catch(() => {}); // browsers may block autoplay
})();
