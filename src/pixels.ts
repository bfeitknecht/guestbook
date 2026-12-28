// Everything that is drawn in pixels: the cat, the faces, the counter, the button.

const COLORS: Record<string, string> = {
  k: "#1c0b2e",
  w: "#ffffff",
  r: "#e6002d",
  p: "#ff8fcf",
  y: "#ffe600",
  t: "#00c2b8",
  o: "#ff7a00",
  v: "#6a1fb5",
};

/** One path for each color. */
function draw(rows: string[], x = 0, y = 0): string {
  const paths = new Map<string, string>();
  rows.forEach((row, dy) => {
    for (const { 0: run, index } of row.matchAll(/([a-z])\1*/g)) {
      const key = run[0]!;
      paths.set(key, `${paths.get(key) ?? ""}M${x + index} ${y + dy}h${run.length}v1h-${run.length}z`);
    }
  });
  return [...paths].map(([key, d]) => `<path fill="${COLORS[key]}" d="${d}"/>`).join("");
}

const CAT = [
  "...kk..........kk...",
  "..kwwk........kwwk..",
  "..kwrwk......kwrwk..",
  "..kwrrwkkkkkkwrrwk..",
  "..kwwwwwwoowwwwwwk..",
  ".kwwwwwwwoowwwwwwwk.",
  ".kwwwkkwwwwwwkkwwwk.",
  ".kwwktkkwwwwktkkwwk.",
  ".kwwkkkkwwwwkkkkwwk.",
  ".kwppkkwkwwkwkkppwk.",
  ".kwppwwwwkkwwwwppwk.",
  "..kwwwwwwwwwwwwwwk..",
  "...krrrrrrrrrrrrk...",
  "..kwwwwwkyykwwwwwk..",
  "..kwwwwwkyykwwwwwk..",
  "..kwwwwwwkkwwwwwwk..",
  "..kwvvvvvvvvvvvwwk..",
  "..kwvyvvyvvyyvvwwk..",
  "..kwvvvvvvvvvvvwwk..",
  "..kwwwwwwwwwwwwwwk..",
  "..kwwkkwwwwwwkkwwk..",
  "...kkkkkkkkkkkkkk...",
];
const PAW = [".kkk.", "kwwwk", "kwpwk", "kwwwk", ".kwwk", ".kwwk", ".kwwk"];

const cat = (x: number, y: number) => `${draw(CAT, x, y)}<g class="paw">${draw(PAW, x + 17, y + 6)}</g>`;

export const MASCOT = `<svg class="cat" viewBox="0 0 22 22" shape-rendering="crispEdges" aria-hidden="true">${cat(0, 0)}</svg>`;

const SPARK = ["..*..", "..*..", "**.**", "..*..", "..*.."];
const spark = (x: number, y: number, color: string, delay: number) => {
  const rows = SPARK.map((row) => row.replaceAll("*", color));
  return `<g class="s" style="animation-delay:${delay}s">${draw(rows, x, y)}</g>`;
};

/** The 88x31 button: the cat, a loud street, and a thing it wants to say. */
export const BUTTON = `<svg xmlns="http://www.w3.org/2000/svg" width="88" height="31" viewBox="0 0 88 31" shape-rendering="crispEdges"><title>psst</title><style>
.paw{animation:paw .8s step-end infinite}@keyframes paw{50%{transform:translateY(-3px)}}
.rays{transform-origin:14px 18px;animation:turn 6s steps(24) infinite}@keyframes turn{to{transform:rotate(60deg)}}
.lamps{animation:run .6s steps(2) infinite}@keyframes run{to{stroke-dashoffset:-8}}
.s{animation:s 1.5s step-end infinite}@keyframes s{0%{opacity:1}40%{opacity:0}}
.f{opacity:0;animation:f 4.800s step-end infinite}.f1{opacity:1}@keyframes f{0%{opacity:1}25%{opacity:0}}
.f2{animation-delay:-3.600s}.f3{animation-delay:-2.400s}.f4{animation-delay:-1.200s}
@media(prefers-reduced-motion:reduce){*{animation:none!important}}
</style><path fill="#6a1fb5" d="M0 0h88v31H0z"/><g class="rays"><path fill="#ff7a00" d="${[0, 60, 120, 180, 240, 300]
  .map((a) => {
    const at = (deg: number) =>
      `${(14 + 110 * Math.cos((deg * Math.PI) / 180)).toFixed(1)} ${(18 + 110 * Math.sin((deg * Math.PI) / 180)).toFixed(1)}`;
    return `M14 18L${at(a)}L${at(a + 30)}z`;
  })
  .join(
    "",
  )}"/></g><circle cx="14" cy="18" r="13" fill="#ffe600"/>${cat(4, 8)}${spark(29, 3, "y", 0)}${spark(78, 22, "t", -0.5)}${spark(76, 3, "p", -1)}<path fill="#1c0b2e" d="M36 7h36v1h1v15h-1v1H42v1h-1v1h-1v1h-2v-1h-1v-2h-1v-1h-1V8h1z"/><path fill="#fff" d="M36 8h36v15H41v1h-1v1h-1v1h-1v-3h-2z"/><g class="f f1">${draw(["rr..rr..rr", "rr..rr..rr"], 49, 15)}</g><g class="f f2">${draw(
  [
    "kkkk...kkkk..kkkk..kk..",
    "kk.kk.kk....kk....kkkk.",
    "kk.kk..kkk...kkk...kk..",
    "kkkk.....kk....kk..kk..",
    "kk....kkkk..kkkk....kk.",
    "kk.....................",
  ],
  43,
  13,
)}</g><g class="f f3">${draw(
  [".rr.rr.", "rrrrrrr", "rrrrrrr", ".rrrrr.", "..rrr..", "...r..."],
  51,
  12,
)}</g><g class="f f4">${draw(
  ["..vvv..", ".vv.vv.", "....vv.", "...vv..", ".......", "...vv.."],
  51,
  12,
)}</g><path fill="none" stroke="#1c0b2e" stroke-width="2" d="M1 1h86v29H1z"/><path class="lamps" fill="none" stroke="#ffe600" stroke-width="2" stroke-dasharray="2 6" d="M1 1h86v29H1z"/><path class="lamps" fill="none" stroke="#e6002d" stroke-width="2" stroke-dasharray="2 6" stroke-dashoffset="4" style="animation-name:run2" d="M1 1h86v29H1z"/><style>@keyframes run2{from{stroke-dashoffset:4}to{stroke-dashoffset:-4}}</style></svg>`;

export const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -3 20 20" shape-rendering="crispEdges">${draw(CAT.slice(0, 13))}</svg>`;

const DIGITS = [
  ".###.#...##..###.#.###..##...#.###.",
  "..#...##....#....#....#....#...###.",
  ".###.#...#....#...#...#...#...#####",
  ".###.#...#....#..##.....##...#.###.",
  "...#...##..#.#.#..#.#####...#....#.",
  "######....####.....#....##...#.###.",
  ".###.#....#....####.#...##...#.###.",
  "#####....#...#...#...#....#....#...",
  ".###.#...##...#.###.#...##...#.###.",
  ".###.#...##...#.####....#....#.###.",
];

/** The counter: small lamps on black, seven digits. */
export function counter(count: number): string {
  const digits = [...String(count).padStart(7, "0")];
  const cells = digits.map((digit, i) => {
    const dots = [...DIGITS[Number(digit)]!]
      .map((dot, n) => (dot === "#" ? `M${i * 8 + 1 + (n % 5)} ${2 + Math.floor(n / 5)}h.85v.85h-.85z` : ""))
      .join("");
    return `<path fill="#1c0b2e" d="M${i * 8} 0h7v11h-7z"/><path fill="#ff7a00" d="${dots}"/>`;
  });
  return `<svg class="counter" viewBox="0 0 ${digits.length * 8 - 1} 11" role="img" aria-label="${count}">${cells.join("")}</svg>`;
}

const FACES = ["#e6002d", "#6a1fb5", "#008f88", "#d94f00", "#1746d1", "#c4007a", "#2e7d00", "#1c0b2e"];
const GROUNDS = ["#ffe600", "#8ff0e8", "#ffd1ec", "#ffc48a", "#d9c2ff", "#ffffff"];

/** A face for a name. The same name always gets the same face. */
export function face(name: string): string {
  let bits = Bun.hash.wyhash(name);
  const take = (n: number) => {
    const value = Number(bits % BigInt(n));
    bits /= BigInt(n);
    return value;
  };
  const ink = FACES[take(FACES.length)];
  const ground = GROUNDS[take(GROUNDS.length)];
  let d = "";
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 4; x++) {
      const eye = y === 3 && x === 2;
      const middle = x > 0 && y > 0 && y < 6;
      // The middle is mostly full and the edge mostly empty, so it looks like a creature.
      if (!eye && take(4) < (middle ? 3 : 1)) d += `M${x + 1} ${y + 1}h1v1h-1zM${8 - x} ${y + 1}h1v1h-1z`;
    }
  }
  return `<svg class="face" viewBox="0 0 10 10" shape-rendering="crispEdges" aria-hidden="true"><path fill="${ground}" d="M0 0h10v10H0z"/><path fill="${ink}" d="${d}"/><path fill="#fff" d="M3 4h1v1h-1zM6 4h1v1h-1z"/></svg>`;
}
