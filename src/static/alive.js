// Colours that do not sit still. Every colour is one, one and a half, two, or two and a half channels of light.
// No block changes more than twice a second, and large areas only fade: nothing here is a strobe.
const LEVELS = ["00", "80", "ff"];
const ALL = LEVELS.flatMap((r) =>
  LEVELS.flatMap((g) => LEVELS.map((b) => `#${r}${g}${b}`)),
);
// At least one full channel, at most one half channel, and no white.
const PALETTE = ALL.filter(
  (color) => color.includes("ff") && !/80.*80|ffffff/.test(color),
);
const WASHES = [
  "#ffff00",
  "#80ffff",
  "#ffff80",
  "#ff80ff",
  "#00ffff",
  "#ffff00",
];

const light = (color) => {
  const [r, g, b] = [1, 3, 5].map(
    (i) => (parseInt(color.slice(i, i + 2), 16) / 255) ** 2.2,
  );
  return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
};
const contrast = (a, b) =>
  Math.max(light(a), light(b)) / Math.min(light(a), light(b));
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const root = document.documentElement;

function paint(element, inks = ["#000000", "#ffffff"], need = 4.5) {
  const { previousElementSibling: before, nextElementSibling: after } = element;
  const near = [before, element, after].map((block) =>
    block?.style.getPropertyValue("--c"),
  );
  const ground = pick(PALETTE.filter((color) => !near.includes(color)));
  element.style.setProperty("--c", ground);
  element.style.setProperty(
    "--ink",
    pick(inks.filter((ink) => contrast(ink, ground) >= need)),
  );
}

const letters = [...document.querySelectorAll(".title > span")];
const paintLetter = (letter) =>
  paint(letter, [...PALETTE, "#000000", "#000000", "#ffffff"], 3);
const visible = (element) => {
  const { top, bottom } = element.getBoundingClientRect();
  return bottom > 0 && top < innerHeight;
};

/** A block of the activity takes another colour for a moment. It always gets its own colour back. */
function wink() {
  const chip = pick(
    [
      ...document.querySelectorAll(
        ".chip:not([data-own]), .plot a:not([data-own])",
      ),
    ].filter(visible),
  );
  if (!chip) return;
  chip.dataset.own = chip.getAttribute("style") ?? "";
  paint(chip);
  setTimeout(() => {
    chip.setAttribute("style", chip.dataset.own);
    delete chip.dataset.own;
  }, 500);
}

const jobs = [
  // One letter at a time. Now and then a new set of colours runs through the whole title.
  [
    () => {
      if (Math.random() > 0.1) return paintLetter(pick(letters));
      letters.forEach((letter, i) => setTimeout(paintLetter, i * 70, letter));
    },
    500,
    1100,
  ],
  [() => paint(pick([...document.querySelectorAll("nav > a")])), 600, 1800],
  [
    () =>
      document.querySelectorAll(".alive").forEach((element) => paint(element)),
    1800,
    4000,
  ],
  [wink, 500, 900],
  [() => root.style.setProperty("--wash", pick(WASHES)), 4000, 8000],
];

let timers = [];
function run() {
  timers = jobs.map(([job, least, most], i) => {
    const again = () => {
      if (!document.hidden) job();
      timers[i] = setTimeout(again, least + Math.random() * (most - least));
    };
    return setTimeout(again, least);
  });
}

// Everything that moves can be stopped, and stays stopped on the next visit.
const button = document.querySelector("#freeze");
function freeze(still) {
  root.classList.toggle("still", still);
  // The frames of the entries and the button have a version without motion.
  for (const moving of document.querySelectorAll(
    "article iframe, .gallery iframe, img[src^='/button.svg']",
  )) {
    const [address] = moving.getAttribute("src").split("?");
    const wanted = still ? `${address}?still=1` : address;
    if (moving.getAttribute("src") !== wanted)
      moving.setAttribute("src", wanted);
  }
  button.textContent = still ? "Move" : "Freeze";
  timers.forEach(clearTimeout);
  if (!still) run();
}
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
freeze((localStorage.getItem("still") ?? String(reduced)) === "true");
button.hidden = false;
button.addEventListener("click", () => {
  const still = !root.classList.contains("still");
  localStorage.setItem("still", String(still));
  freeze(still);
});
