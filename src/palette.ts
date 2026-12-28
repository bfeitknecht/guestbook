// Every colour has only the channel values 00, 80 and ff: one, one and a half, two, or two and a half channels of light.
export const PALETTE = [
  ["#ffff00", "#000"],
  ["#ff00ff", "#000"],
  ["#00ffff", "#000"],
  ["#ff8000", "#000"],
  ["#00ff00", "#000"],
  ["#0000ff", "#fff"],
  ["#ff0000", "#000"],
  ["#80ff00", "#000"],
  ["#8000ff", "#fff"],
  ["#ff0080", "#000"],
  ["#00ff80", "#000"],
  ["#0080ff", "#000"],
  ["#ffff80", "#000"],
  ["#ff80ff", "#000"],
  ["#80ffff", "#000"],
] as const;

/** Each name has its own ground and ink. */
export function colors(name: string): string {
  const [ground, ink] = PALETTE[Number(Bun.hash.wyhash(name) % BigInt(PALETTE.length))]!;
  return `--c:${ground};--ink:${ink}`;
}
