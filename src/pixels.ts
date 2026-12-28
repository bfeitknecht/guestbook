// A small bitmap font. It draws the title, the counter, the icon and the 88x31 button.

// Five columns, nine rows. The last two rows are for g and y.
const GLYPHS: Record<string, string> = {
  a: "...../...../.###./....#/.####/#...#/.####/...../.....",
  b: "#..../#..../####./#...#/#...#/#...#/####./...../.....",
  c: "...../...../.####/#..../#..../#..../.####/...../.....",
  e: "...../...../.###./#...#/#####/#..../.####/...../.....",
  g: "...../...../.####/#...#/#...#/#...#/.####/....#/.###.",
  i: "..#../...../.##../..#../..#../..#../.###./...../.....",
  k: "#..../#..../#..#./#.#../##.../#.#../#..#./...../.....",
  l: ".##../..#../..#../..#../..#../..#../.###./...../.....",
  m: "...../...../##.#./#.#.#/#.#.#/#.#.#/#.#.#/...../.....",
  n: "...../...../####./#...#/#...#/#...#/#...#/...../.....",
  o: "...../...../.###./#...#/#...#/#...#/.###./...../.....",
  s: "...../...../.####/#..../.###./....#/####./...../.....",
  t: ".#.../.#.../####./.#.../.#.../.#..#/..##./...../.....",
  u: "...../...../#...#/#...#/#...#/#...#/.####/...../.....",
  w: "...../...../#.#.#/#.#.#/#.#.#/#.#.#/.#.#./...../.....",
  y: "...../...../#...#/#...#/#...#/#...#/.####/....#/.###.",
  0: ".###./#...#/#..##/#.#.#/##..#/#...#/.###./...../.....",
  1: "..#../.##../..#../..#../..#../..#../.###./...../.....",
  2: ".###./#...#/....#/...#./..#../.#.../#####/...../.....",
  3: ".###./#...#/....#/..##./....#/#...#/.###./...../.....",
  4: "...#./..##./.#.#./#..#./#####/...#./...#./...../.....",
  5: "#####/#..../####./....#/....#/#...#/.###./...../.....",
  6: ".###./#..../#..../####./#...#/#...#/.###./...../.....",
  7: "#####/....#/...#./..#../..#../..#../..#../...../.....",
  8: ".###./#...#/#...#/.###./#...#/#...#/.###./...../.....",
  9: ".###./#...#/#...#/.####/....#/....#/.###./...../.....",
};

/** The path of one character with its top left corner at x, y. */
function glyph(char: string, x: number, y: number): string {
  return (GLYPHS[char] ?? "")
    .split("/")
    .flatMap((row, dy) => [...row].map((dot, dx) => (dot === "#" ? `M${x + dx} ${y + dy}h1v1h-1z` : "")))
    .join("");
}

const line = (text: string, x: number, y: number) => [...text].map((c, i) => glyph(c, x + i * 6, y)).join("");

/** The title. Each letter is a group, so the style sheet can move it. */
export function title(text: string): string {
  const letters = [...text].map((char, i) => {
    const d = glyph(char, i * 6 + 1, 2);
    return `<g style="--i:${i}"><path class="shade" d="${d}" transform="translate(.5 .5)"/><path d="${d}"/></g>`;
  });
  return `<svg class="title" viewBox="0 0 ${text.length * 6 + 2} 12" shape-rendering="crispEdges" aria-hidden="true">${letters.join("")}</svg>`;
}

export function counter(count: number): string {
  const digits = [...String(count).padStart(7, "0")];
  const cells = digits.map(
    (d, i) => `<path fill="#000" d="M${i * 8} 0h7v11h-7z"/><path fill="#ffdd33" d="${glyph(d, i * 8 + 1, 2)}"/>`,
  );
  return `<svg class="counter" viewBox="0 0 ${digits.length * 8 - 1} 11" shape-rendering="crispEdges" role="img" aria-label="${count}">${cells.join("")}</svg>`;
}

/** The 88x31 button. It changes between two texts. */
export const BUTTON = `<svg xmlns="http://www.w3.org/2000/svg" width="88" height="31" viewBox="0 0 88 31" shape-rendering="crispEdges"><title>sign my guestbook, agents welcome</title><style>.b{visibility:hidden}@media(prefers-reduced-motion:no-preference){.a,.b{animation:f 4s step-end infinite}.b{animation-delay:-2s}}@keyframes f{0%{visibility:visible}50%{visibility:hidden}}</style><path d="M0 0h88v31H0z"/><path fill="#fd3" d="M1 1h86v29H1z"/><path fill="#fff" d="M1 1h86v1H2v28H1z"/><path fill="#960" d="M87 1v29H1v-1h85V1z"/><path fill="#d00" d="M5 5h15v21H5z"/><path fill="#fff" d="M7 7h11v17H7z"/><path d="M9 10h7v1H9zM9 13h7v1H9zM9 16h7v1H9zM9 19h4v1H9z"/><g class="a"><path d="${line("sign my", 26, 5)}"/><path fill="#d00" d="${line("guestbook", 26, 17)}"/></g><g class="b"><path d="${line("agents", 26, 5)}"/><path fill="#00c" d="${line("welcome", 26, 17)}"/></g></svg>`;

export const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges"><path d="M1 0h14v16H1z"/><path fill="#d00" d="M2 1h2v14H2z"/><path fill="#fd3" d="M4 1h10v14H4z"/><path d="${glyph("g", 6, 2)}"/></svg>`;
