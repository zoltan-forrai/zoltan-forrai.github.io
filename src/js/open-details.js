import { playDetails } from "./audio.js";

const TOGGLE_ALL_KEY = "o";
const TYPING_TAGS = ["INPUT", "TEXTAREA", "SELECT"];

const allDetails = [...document.querySelectorAll("details")];
const topLevelDetails = allDetails.filter(isTopLevel);

let soundFrame = null;

function isTopLevel(details) {
  return !details.parentElement.closest("details");
}

function isTypingTarget({ tagName, isContentEditable }) {
  return TYPING_TAGS.includes(tagName) || isContentEditable;
}

// Opens all top-level sections if any are closed; otherwise closes them all.
function toggleTopLevelDetails() {
  const shouldOpen = topLevelDetails.some((details) => !details.open);
  topLevelDetails.forEach((details) => {
    details.open = shouldOpen;
  });
}

// Plays the sound once per frame, even if many details toggle at the same time.
function playDetailsOnce(isOpen) {
  if (soundFrame !== null) cancelAnimationFrame(soundFrame);
  soundFrame = requestAnimationFrame(() => {
    soundFrame = null;
    playDetails(isOpen);
  });
}

// Prevents the text selection a double-click would otherwise cause.
function preventDoubleClickSelection(event) {
  const isDoubleClick = event.detail > 1;
  if (isDoubleClick) event.preventDefault();
}

document.addEventListener("keydown", (event) => {
  if (event.key !== TOGGLE_ALL_KEY || isTypingTarget(event.target)) return;
  toggleTopLevelDetails();
});

allDetails.forEach((details) => {
  details.addEventListener("toggle", () => playDetailsOnce(details.open));
});

document.querySelectorAll("summary").forEach((summary) => {
  summary.addEventListener("mousedown", preventDoubleClickSelection);
});