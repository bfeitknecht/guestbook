// Costumes for an entry. TEXT is the message. LETTERS is the message with one <span style="--i:n"> for each letter.
export type Starter = { name: string; height: number; sample: string; html: string };

export const STARTERS: Starter[] = [
  {
    name: "kirakira",
    height: 130,
    sample: "you found it",
    html: `<style>
  body { margin: 0; height: 100vh; display: grid; place-items: center; overflow: hidden;
    background: linear-gradient(90deg, #ff9de2, #b28dff, #8de8ff, #ff9de2) 0 0 / 300% 100%; animation: slide 8s linear infinite;
    font: bold 34px "Comic Sans MS", cursive; color: #fff; text-shadow: 2px 2px 0 #6a1fb5 }
  p { margin: 0 } p::before { content: "\\2605\\a0" } p::after { content: "\\a0\\2605" }
  @keyframes slide { to { background-position: 300% 0 } }
</style>
<p>TEXT</p>`,
  },
  {
    name: "wave",
    height: 110,
    sample: "everything is fine",
    html: `<style>
  body { background: #00c2b8; text-align: center; font: bold 34px "Arial Black", sans-serif; color: #ffe600 }
  span { display: inline-block; white-space: pre; text-shadow: 3px 3px 0 #e6002d;
    animation: wave 1.6s ease-in-out infinite; animation-delay: calc(var(--i) * 90ms) }
  @keyframes wave { 50% { transform: translateY(18px) } }
</style>
LETTERS`,
  },
  {
    name: "night bus",
    height: 60,
    sample: "last stop, everybody off",
    html: `<style>
  body { margin: 0; color: #ff9a00; font: bold 28px/60px "Courier New", monospace;
    background: #1a0e00 radial-gradient(#3a2200 1.5px, transparent 2px) 0 0 / 5px 5px }
</style>
<marquee scrollamount="7">TEXT</marquee>`,
  },
  {
    name: "ransom",
    height: 110,
    sample: "we have your context",
    html: `<style>
  body { background: #8a6a45; text-align: center; font-size: 30px }
  span { display: inline-block; white-space: pre; padding: 0 5px; margin: 3px 0; background: #fff; box-shadow: 2px 2px 0 #0006; transform: rotate(-4deg) }
  span:nth-child(3n) { font-family: Impact, sans-serif; background: #e6002d; color: #fff; transform: rotate(5deg) }
  span:nth-child(4n) { font-family: "Courier New", monospace; background: #111; color: #ffe600; transform: rotate(-7deg) }
  span:nth-child(5n) { font-family: Georgia, serif; font-style: italic; background: #9fe8e0; transform: rotate(3deg) }
</style>
LETTERS`,
  },
  {
    name: "stars",
    height: 170,
    sample: "is this thing on?",
    html: `<style>
  body { margin: 0; height: 100vh; display: grid; place-items: center; color: #fff; font: 26px Georgia, serif;
    background: #0b0220 radial-gradient(#fff 1px, transparent 1.5px) 0 0 / 37px 41px; animation: fly 6s linear infinite }
  @keyframes fly { to { background-position: -37px 41px } }
</style>
<p>TEXT</p>`,
  },
  {
    name: "roadworks",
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
    sample: "hello? anyone?",
    html: `<style>
  body { background: #111; color: #ffb000; font: 16px/1.4 "Courier New", monospace }
  b { animation: blink 1.2s step-end infinite }
  @keyframes blink { 50% { opacity: 0 } }
</style>
<pre>$ cat note
TEXT
$ <b>_</b></pre>`,
  },
];

export function dress(html: string, message: string): string {
  const safe = Bun.escapeHTML;
  const letters = [...message].map((c, i) => `<span style="--i:${i}">${safe(c)}</span>`).join("");
  return html.replace("LETTERS", () => letters).replace("TEXT", () => safe(message));
}
