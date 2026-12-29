// The title, the icon and the 88x31 button: heavy letters, stretched to fill blocks of colour.
// The outlines are Archivo (SIL Open Font License), each one scaled to a square of 100 units.
import outlines from "./glyphs.json";

type Glyph = keyof typeof outlines;

const BLACK = "#000";
const WHITE = "#fff";
const ORANGE = "#ff8000";
const RED = "#ff0000";
const VIOLET = "#8000ff";
const YELLOW = "#ffff00";
const MAGENTA = "#ff00ff";
const GREEN = "#00ff00";
const CYAN = "#00ffff";
const BLUE = "#0000ff";
const PINK = "#ff80ff";

const CELLS: [Glyph, ground: string, ink: string][] = [
  ["G", YELLOW, BLACK],
  ["U", MAGENTA, BLACK],
  ["E", CYAN, BLACK],
  ["S", BLUE, YELLOW],
  ["T", RED, BLACK],
  ["B", GREEN, BLUE],
  ["O", VIOLET, WHITE],
  ["O", ORANGE, BLUE],
  ["K", BLACK, YELLOW],
];

/** Nine blocks as wide as the window. Their widths change (style.css) and their colours too (alive.js). */
export const TITLE = `<span class="title" aria-hidden="true">${CELLS.map(
  ([glyph, ground, ink], i) =>
    `<span style="--i:${i};--c:${ground};--ink:${ink}"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${outlines[glyph]}"/></svg></span>`,
).join("")}</span>`;

/** One pane of the button. Its frames change with hard cuts. `shape` moves and stretches the whole pane. */
function pane(
  name: string,
  frames: [Glyph, ground: string, ink: string][],
): string {
  const cuts = frames.map(
    ([glyph, ground, ink], i) =>
      `<g class="cut c${frames.length}" style="animation-delay:${(i * 0.5 - frames.length * 0.5).toFixed(1)}s${i ? ";visibility:hidden" : ""}"><path fill="${ground}" d="M0 0h100v100H0z"/><path fill="${ink}" d="${outlines[glyph]}" transform="translate(9 9) scale(.82)"/></g>`,
  );
  return `<g class="${name}">${cuts.join("")}</g>`;
}

/** Three panes share 88 pixels. At each step one of them pushes the others aside. */
const STEPS = [
  [30, 29, 29],
  [58, 15, 15],
  [15, 58, 15],
  [13, 17, 58],
  [44, 9, 35],
  [9, 70, 9],
];
const moves = ["p", "q", "r"].map((name, n) => {
  const at = STEPS.map((widths) => {
    const x = widths.slice(0, n).reduce((sum, width) => sum + width, 0);
    return `transform:translateX(${x}px) scale(${widths[n]! / 100},.31)`;
  });
  const step = 100 / at.length;
  const frames = at.map(
    (move, i) =>
      `${(i * step).toFixed(2)}%,${((i + 0.55) * step).toFixed(2)}%{${move}}`,
  );
  return `.${name}{${at[0]};animation:${name} 4.5s cubic-bezier(.9,0,.1,1) infinite}@keyframes ${name}{${frames.join("")}to{${at[0]}}}`;
});
// Each of the three panes has its own number of frames, so the button takes long to repeat.
const cut = (count: number) =>
  `.c${count}{animation:k${count} ${count / 2}s step-end infinite}@keyframes k${count}{0%{visibility:visible}${(100 / count).toFixed(3)}%{visibility:hidden}}`;

export const BUTTON = `<svg xmlns="http://www.w3.org/2000/svg" width="88" height="31" viewBox="0 0 88 31"><title>guestbook</title><style>${moves.join("")}${[4, 5, 3].map(cut).join("")}@media(prefers-reduced-motion:reduce){*{animation:none!important}}</style>${pane(
  "p",
  [
    ["?", YELLOW, BLACK],
    ["!", BLACK, WHITE],
    ["&", BLUE, PINK],
    ["#", GREEN, BLACK],
  ],
)}${pane("q", [
  ["*", VIOLET, CYAN],
  ["@", CYAN, BLACK],
  ["G", BLACK, YELLOW],
  ["?", PINK, RED],
  ["B", MAGENTA, BLACK],
])}${pane("r", [
  ["!", CYAN, BLUE],
  ["*", RED, WHITE],
  ["&", ORANGE, VIOLET],
])}</svg>`;

const slab = (
  glyph: Glyph,
  ground: string,
  ink: string,
  x: number,
  y: number,
  w: number,
  h: number,
): string =>
  `<g transform="translate(${x} ${y}) scale(${w / 100} ${h / 100})"><path fill="${ground}" d="M0 0h100v100H0z"/><path fill="${ink}" d="${outlines[glyph]}" transform="translate(${450 / w} ${450 / h}) scale(${(w - 9) / w} ${(h - 9) / h})"/></g>`;

/** Two blocks of the title: a wide G that pushes a B against the edge. */
export const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96">${slab("G", YELLOW, BLACK, 0, 0, 60, 96)}${slab("B", BLUE, WHITE, 60, 0, 36, 96)}</svg>`;
