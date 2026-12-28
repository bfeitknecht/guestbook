// The title: a letter in the style of a ransom note. Every place has two cuttings that take turns.
// The outlines come from fonts under the SIL Open Font License (named in cuttings.json).
import cuttings from "./cuttings.json";

type Paper = { fill: string; ink: string; edge?: string };

const PATTERNS = `<defs>
<pattern id="news" width="100" height="7" patternUnits="userSpaceOnUse"><path fill="#f3ead8" d="M0 0h100v7H0z"/><path fill="#c9bda6" d="M4 2h38v1.4H4zM46 2h20v1.4H46zM70 2h27v1.4H70z"/></pattern>
<pattern id="dots" width="9" height="9" patternUnits="userSpaceOnUse"><path fill="#ffe600" d="M0 0h9v9H0z"/><circle cx="4.5" cy="4.5" r="2.4" fill="#ff7a00"/></pattern>
<pattern id="stripes" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path fill="#00c2b8" d="M0 0h14v14H0z"/><path fill="#8ff0e8" d="M0 0h6v14H0z"/></pattern>
<pattern id="check" width="20" height="20" patternUnits="userSpaceOnUse"><path fill="#ffd1ec" d="M0 0h20v20H0z"/><path fill="#ff8fcf" d="M0 0h10v10H0zM10 10h10v10H10z"/></pattern>
<pattern id="grid" width="12" height="12" patternUnits="userSpaceOnUse"><path fill="#fff" d="M0 0h12v12H0z"/><path fill="none" stroke="#9fd4ff" d="M0 .5h12M.5 0v12"/></pattern>
<pattern id="stars" width="26" height="26" patternUnits="userSpaceOnUse"><path fill="#4b1390" d="M0 0h26v26H0z"/><path fill="#ffe600" d="M6 2l1.2 2.8L10 6 7.200 7.200 6 10 4.800 7.200 2 6l2.800-1.200zM19 15l1 2.200 2.200 1-2.200 1-1 2.200-1-2.200-2.200-1 2.200-1z"/></pattern>
<pattern id="wood" width="60" height="16" patternUnits="userSpaceOnUse"><path fill="#d99a4e" d="M0 0h60v16H0z"/><path fill="none" stroke="#b87a33" d="M0 4q15-4 30 0t30 0M0 12q15 4 30 0t30 0"/></pattern>
</defs>`;

const PAPERS: Paper[] = [
  { fill: "url(#news)", ink: "#111" },
  { fill: "#ffe600", ink: "#e6002d", edge: "#111" },
  { fill: "#e6002d", ink: "#fff" },
  { fill: "url(#stars)", ink: "#fff" },
  { fill: "#111", ink: "#ffe600" },
  { fill: "url(#news)", ink: "#6a1fb5" },
  { fill: "url(#stripes)", ink: "#4b1390" },
  { fill: "#fff", ink: "#ff5a00", edge: "#ff5a00" },
  { fill: "url(#dots)", ink: "#111" },
  { fill: "#ff8fcf", ink: "#111", edge: "#111" },
  { fill: "url(#grid)", ink: "#1746d1" },
  { fill: "#6a1fb5", ink: "#ffe600" },
  { fill: "url(#news)", ink: "#c10024" },
  { fill: "#00c2b8", ink: "#111", edge: "#fff" },
  { fill: "#111", ink: "#ff8fcf" },
  { fill: "url(#check)", ink: "#6a1fb5" },
  { fill: "url(#wood)", ink: "#111" },
  { fill: "#fff", ink: "#111", edge: "#111" },
];

/** A repeatable value from 0 to 1. */
const chance = (seed: number): number => {
  const x = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return x - Math.floor(x);
};

/** A piece of paper, cut by hand around the point 0, 0. */
function outline(seed: number): string {
  const w = 46 + chance(seed) * 6;
  const h = 53 + chance(seed + 1) * 8;
  const wobble = (n: number) => (chance(seed * 3 + n) - 0.5) * 9;
  const corners = [
    [-w, -h],
    [wobble(1), -h],
    [w, -h],
    [w, wobble(2)],
    [w, h],
    [wobble(3), h],
    [-w, h],
    [-w, wobble(4)],
  ];
  return corners.map(([x, y], n) => `${(x! + wobble(n + 5)).toFixed(1)},${(y! + wobble(n + 15)).toFixed(1)}`).join(" ");
}

function piece(index: number): string {
  const { d } = cuttings[index]!;
  const { fill, ink, edge } = PAPERS[index]!;
  const points = outline(index + 1);
  const angle = ((chance(index + 40) - 0.5) * 22).toFixed(1);
  const tape =
    index % 4 === 1
      ? `<path fill="#fff6c8" fill-opacity=".75" stroke="#0002" d="M-24-68h48v18h-48z" transform="rotate(${index % 8 === 1 ? -9 : 12})"/>`
      : "";
  const border = edge
    ? `<polygon points="${points}" fill="none" stroke="${edge}" stroke-width="3" transform="scale(.88)"/>`
    : "";
  return `<g transform="rotate(${angle})"><polygon points="${points}" fill="#1c0b2e" fill-opacity=".45" transform="translate(6 7)"/><polygon points="${points}" fill="${fill}"/>${border}<path fill="${ink}" d="${d}"/>${tape}</g>`;
}

const places = Array.from({ length: cuttings.length / 2 }, (_, i) => {
  const y = 84 + (chance(i + 70) - 0.5) * 26;
  return `<g transform="translate(${62 + i * 97} ${y.toFixed(1)})"><g class="cut" style="--i:${i}"><g class="one">${piece(i * 2)}</g><g class="two">${piece(i * 2 + 1)}</g></g></g>`;
});

export const TITLE = `<svg class="title" viewBox="0 0 900 168" aria-hidden="true">${PATTERNS}${places.join("")}</svg>`;
