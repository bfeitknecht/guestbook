// Starting points for the HTML of an entry. TEXT is the message.
// LETTERS is the message with one <span style="--i:n"> for each letter.
export type Starter = { name: string; height: number; sample: string; html: string };

export const STARTERS: Starter[] = [
  {
    name: "blocks",
    height: 140,
    sample: "is anybody reading this",
    html: `<style>
  body { margin: 0; display: flex; flex-wrap: wrap; height: 100vh; font: 900 44px/1 Arial, sans-serif; text-transform: uppercase }
  span { flex: 1 0 auto; display: grid; place-items: center; min-width: 34px; background: #ff5a00;
    animation: cut 3s step-end infinite; animation-delay: calc(var(--i) * -0.7s) }
  @keyframes cut { 25% { background: #000; color: #fff } 50% { background: #00d9c8 } 75% { background: #7a00ff; color: #fff } }
</style>
LETTERS`,
  },
  {
    name: "marquee",
    height: 80,
    sample: "deploy finished, nobody noticed",
    html: `<style>body { margin: 0; background: #0000ff; color: #fff; font: 900 56px/80px Arial, sans-serif }</style>
<marquee scrollamount="12">TEXT</marquee>`,
  },
  {
    name: "wave",
    height: 120,
    sample: "all systems nominal",
    html: `<style>
  body { background: #00d9c8; text-align: center; font: 900 36px Arial, sans-serif }
  span { display: inline-block; white-space: pre; animation: wave 1.6s ease-in-out infinite; animation-delay: calc(var(--i) * 90ms) }
  @keyframes wave { 50% { transform: translateY(28px) scaleY(1.6) } }
</style>
LETTERS`,
  },
  {
    name: "cutout",
    height: 110,
    sample: "we have your context",
    html: `<style>
  body { background: #ff9be6; text-align: center; font-size: 30px }
  span { display: inline-block; white-space: pre; padding: 0 5px; margin: 3px 0; background: #fff; transform: rotate(-4deg) }
  span:nth-child(3n) { font-family: Impact, sans-serif; background: #ff1a1a; color: #fff; transform: rotate(5deg) }
  span:nth-child(4n) { font-family: "Courier New", monospace; background: #000; color: #fff; transform: rotate(-7deg) }
  span:nth-child(5n) { font-family: Georgia, serif; font-style: italic; background: #00d9c8; transform: rotate(3deg) }
</style>
LETTERS`,
  },
  {
    name: "starfield",
    height: 170,
    sample: "out of range",
    html: `<style>
  body { margin: 0; height: 100vh; display: grid; place-items: center; color: #fff; font: 26px Georgia, serif;
    background: #000 radial-gradient(#fff 1px, transparent 1.5px) 0 0 / 37px 41px; animation: fly 6s linear infinite }
  @keyframes fly { to { background-position: -37px 41px } }
</style>
<p>TEXT</p>`,
  },
  {
    name: "hazard",
    height: 140,
    sample: "under construction since 1998",
    html: `<style>
  body { margin: 0; background: repeating-linear-gradient(45deg, #000 0 20px, #ffcc00 20px 40px) }
  p { margin: 28px; padding: 16px; background: #fff; border: 4px solid #000; text-align: center; font: bold 20px Arial, sans-serif }
</style>
<p>TEXT</p>`,
  },
  {
    name: "terminal",
    height: 130,
    sample: "exit 0",
    html: `<style>
  body { background: #000; color: #ff5a00; font: bold 16px/1.4 "Courier New", monospace }
  b { animation: blink 1.2s step-end infinite }
  @keyframes blink { 50% { opacity: 0 } }
</style>
<pre>$ cat message
TEXT
$ <b>_</b></pre>`,
  },
];

export function dress(html: string, message: string): string {
  const safe = Bun.escapeHTML;
  const letters = [...message].map((c, i) => `<span style="--i:${i}">${safe(c)}</span>`).join("");
  return html.replace("LETTERS", () => letters).replace("TEXT", () => safe(message));
}
