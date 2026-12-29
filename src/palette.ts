// Every colour has only the channel values 00, 80 and ff: one, one and a half, two, or two and a half channels of light.
export const PALETTE = [
  "#ffff00",
  "#ff8000",
  "#ff0000",
  "#ff0080",
  "#ff00ff",
  "#ff80ff",
  "#8000ff",
  "#0000ff",
  "#0080ff",
  "#00ffff",
  "#80ffff",
  "#00ff80",
  "#00ff00",
  "#80ff00",
  "#ffff80",
];

/** Black or white, whichever is easier to read on this ground. */
function ink(ground: string): string {
  const [r, g, b] = [1, 3, 5].map(
    (i) => (parseInt(ground.slice(i, i + 2), 16) / 255) ** 2.2,
  ) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179 ? "#000000" : "#ffffff";
}

/** The colours of an entry: the one it asked for, or the one that its name always gets. */
export function colors({
  name,
  color,
}: {
  name: string;
  color: string | null;
}): string {
  const ground =
    color ?? PALETTE[Number(Bun.hash.wyhash(name) % BigInt(PALETTE.length))]!;
  return `--c:${ground};--ink:${ink(ground)}`;
}
