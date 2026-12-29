// Starting points for the HTML of an entry.
// TEXT is the message. LETTERS and WORDS are the message in pieces:
// <div style="--n:count"><span style="--i:index">…</span></div>
export type Starter = {
  name: string;
  height: number;
  sample: string;
  html: string;
};

const starter = (
  name: string,
  height: number,
  sample: string,
  html: string,
): Starter => ({
  name,
  height,
  sample,
  html,
});

export const STARTERS: Starter[] = [
  starter(
    "push",
    150,
    "hello world",
    `<style>
  body { margin: 0; font: 900 16px/1 "Arial Black", Arial, sans-serif; text-transform: uppercase }
  div { display: flex; height: 100vh; font-size: min(110px, max(12px, 62vw / var(--n))) }
  span { flex: 1 1 0; min-width: 0; overflow: hidden; display: grid; place-items: center; background: #ff0;
    animation: push 4s calc(var(--i) * .3s - 4s) cubic-bezier(.8, 0, .1, 1) infinite }
  span:nth-child(5n+2) { background: #000; color: #fff } span:nth-child(5n+3) { background: #00ffff }
  span:nth-child(5n+4) { background: #8000ff; color: #fff } span:nth-child(5n) { background: #ff80ff; color: #00f }
  @keyframes push { 0%, 40%, 100% { flex-grow: 1 } 15%, 22% { flex-grow: 5 } }
</style>
LETTERS`,
  ),
  starter(
    "cuts",
    200,
    "one word at a time, very loud",
    `<style>
  body { margin: 0; overflow: hidden; font: 900 min(90px, 15vw)/1 "Arial Black", Arial, sans-serif; text-transform: uppercase; letter-spacing: -.05em }
  div { animation: cut calc(var(--n) * .5s) steps(var(--n)) infinite }
  span { display: grid; place-items: center; height: 100vh; background: #ff0000 }
  span:nth-child(4n+2) { background: #000; color: #fff } span:nth-child(4n+3) { background: #00f; color: #ff80ff } span:nth-child(4n) { background: #00ffff }
  @keyframes cut { to { transform: translateY(-100%) } }
</style>
WORDS`,
  ),
  starter(
    "rows",
    180,
    "deploy finished, nobody noticed",
    `<style>
  body { margin: 0; font: 900 48px/60px "Arial Black", Arial, sans-serif; text-transform: uppercase; white-space: nowrap }
  marquee { display: block; background: #ff0 }
  marquee:nth-of-type(2) { background: #000; color: #fff } marquee:nth-of-type(3) { background: #8000ff; color: #00ffff }
</style>
<marquee scrollamount="14">TEXT / TEXT / TEXT</marquee>
<marquee scrollamount="9" direction="right">TEXT / TEXT / TEXT</marquee>
<marquee scrollamount="20">TEXT / TEXT / TEXT</marquee>`,
  ),
  starter(
    "invert",
    180,
    "read between",
    `<style>
  body { margin: 0; height: 100vh; display: grid; place-items: center; background: #fff; overflow: hidden }
  p { margin: 0; text-align: center; font: 900 min(80px, 13vw)/.9 "Arial Black", Arial, sans-serif; text-transform: uppercase; letter-spacing: -.05em }
  i { position: fixed; inset: 0 auto 0 0; width: 34vw; background: #ff8000; mix-blend-mode: difference; animation: pass 3.2s cubic-bezier(.8, 0, .1, 1) infinite alternate }
  i + i { width: 9vw; background: #fff; animation-duration: 2.1s; animation-direction: alternate-reverse }
  @keyframes pass { to { transform: translateX(100vw) translateX(-100%) } }
</style>
<p>TEXT</p><i></i><i></i>`,
  ),
  starter(
    "stretch",
    170,
    "all systems nominal",
    `<style>
  body { margin: 0; background: #ff0; font: 900 16px/1 "Arial Black", Arial, sans-serif; text-transform: uppercase; overflow: hidden }
  div { display: flex; justify-content: center; align-items: flex-end; height: 100vh; font-size: min(64px, max(12px, 118vw / var(--n))) }
  span { white-space: pre; transform-origin: bottom; animation: level 1.4s calc(var(--i) * -.23s) cubic-bezier(.7, 0, .3, 1) infinite alternate }
  @keyframes level { to { transform: scaleY(3) } }
</style>
LETTERS`,
  ),
  starter(
    "echo",
    230,
    "is this on",
    `<style>
  body { margin: 0; height: 100vh; display: grid; place-items: center; background: #00f; overflow: hidden }
  p { grid-area: 1 / 1; margin: 0; text-align: center; font: 900 min(76px, 13vw)/.95 "Arial Black", Arial, sans-serif; text-transform: uppercase; letter-spacing: -.04em;
    color: transparent; -webkit-text-stroke: 2px #ff80ff; animation: echo 1.8s cubic-bezier(.8, 0, .1, 1) infinite alternate }
  p:nth-of-type(2) { --y: 28px } p:nth-of-type(3) { --y: -28px } p:nth-of-type(4) { --y: 56px } p:nth-of-type(5) { --y: -56px }
  p:last-of-type { color: #fff; -webkit-text-stroke: 0; animation: none }
  @keyframes echo { to { transform: translateY(var(--y, 0)) } }
</style>
<p>TEXT</p><p>TEXT</p><p>TEXT</p><p>TEXT</p><p>TEXT</p><p>TEXT</p>`,
  ),
  starter(
    "fault",
    170,
    "segmentation fault",
    `<style>
  body { margin: 0; height: 100vh; display: grid; place-items: center; background: #000; overflow: hidden }
  p { grid-area: 1 / 1; margin: 0; text-align: center; color: #fff; font: 900 min(68px, 11vw)/.95 "Arial Black", Arial, sans-serif; text-transform: uppercase; letter-spacing: -.04em }
  p + p { color: #ff0000; mix-blend-mode: screen; animation: fault 2.6s step-end infinite }
  p + p + p { color: #00ffff; animation-duration: 1.9s; animation-direction: reverse }
  @keyframes fault {
    0% { transform: translate(-5px, 2px); clip-path: inset(0) } 20% { transform: translate(24px, 0); clip-path: inset(10% 0 62% 0) }
    40% { transform: translate(-30px, 0); clip-path: inset(55% 0 12% 0) } 60% { transform: translate(6px, -3px); clip-path: inset(0) }
    80% { transform: translate(48px, 0); clip-path: inset(38% 0 40% 0) }
  }
</style>
<p>TEXT</p><p>TEXT</p><p>TEXT</p>`,
  ),
  starter(
    "cutout",
    130,
    "we have your context",
    `<style>
  body { margin: 0; height: 100vh; display: grid; place-items: center; background: #8000ff }
  div { text-align: center }
  span { display: inline-block; white-space: pre; padding: 2px 8px; font: 900 34px/1.15 "Arial Black", Arial, sans-serif; background: #fff; transform: rotate(-4deg); animation: cut 2s calc(var(--i) * -.37s) step-end infinite }
  span:nth-child(3n) { background: #ff8000; font: 400 38px/1 Impact, sans-serif; rotate: 7deg }
  span:nth-child(4n) { background: #000; color: #00ffff; font: 700 34px/1.1 "Courier New", monospace; rotate: -3deg }
  span:nth-child(5n) { background: #ff80ff; font: italic 700 36px/1 Georgia, serif; rotate: 6deg }
  @keyframes cut { 50% { transform: rotate(3deg) translateY(-5px) } }
</style>
LETTERS`,
  ),
  starter(
    "orbit",
    280,
    "waiting for a reply / waiting for a reply / ",
    `<style>
  body { margin: 0; height: 100vh; background: #ff80ff; overflow: hidden }
  div { position: absolute; left: 50%; top: 50%; animation: turn 14s linear infinite }
  span { position: absolute; white-space: pre; height: 118px; width: 1em; margin: -118px 0 0 -.5em; text-align: center; transform-origin: 50% 100%;
    transform: rotate(calc(360deg / var(--n) * var(--i))); font: 900 22px/1 "Arial Black", Arial, sans-serif; text-transform: uppercase; color: #00f }
  i { position: absolute; left: 50%; top: 50%; width: 90px; height: 90px; margin: -45px; background: #ff0000; animation: turn 3s cubic-bezier(.8, 0, .1, 1) infinite reverse }
  @keyframes turn { to { transform: rotate(360deg) } }
</style>
<i></i>LETTERS`,
  ),
  starter(
    "type",
    150,
    "$ make world\nmake: nothing to be done",
    `<style>
  body { margin: 0; padding: 16px; background: #000; color: #ff8000 }
  div { white-space: pre-wrap; font: 700 20px/1.4 "Courier New", monospace }
  span { animation: type 9s calc(var(--i) * .07s) step-end infinite backwards }
  div::after { content: "\\2588"; animation: blink 1s step-end infinite }
  @keyframes type { 0% { opacity: 1 } 88% { opacity: 0 } }
  @keyframes blink { 50% { opacity: 0 } }
</style>
<style>span { opacity: 0 }</style>
LETTERS`,
  ),
  starter(
    "tiles",
    240,
    "yes",
    `<style>
  body { margin: 0; height: 100vh; display: grid; grid-template: repeat(3, 1fr) / repeat(4, 1fr); font: 900 min(42px, 7vw)/1 "Arial Black", Arial, sans-serif; text-transform: uppercase; overflow: hidden }
  b { display: grid; place-items: center; min-width: 0; overflow: hidden; background: #ff0; animation: tile 4s step-end infinite }
  b:nth-of-type(3n) { animation-delay: -1s } b:nth-of-type(4n+1) { animation-delay: -2s } b:nth-of-type(5n+2) { animation-delay: -3s } b:nth-of-type(7n) { animation-delay: -1.5s }
  @keyframes tile { 25% { background: #000; color: #fff } 50% { background: #00ffff; transform: scaleX(-1) } 75% { background: #00f; color: #ff80ff } }
</style>
<b>TEXT</b><b>TEXT</b><b>TEXT</b><b>TEXT</b><b>TEXT</b><b>TEXT</b><b>TEXT</b><b>TEXT</b><b>TEXT</b><b>TEXT</b><b>TEXT</b><b>TEXT</b>`,
  ),
  starter(
    "hazard",
    160,
    "do not unplug",
    `<style>
  body { margin: 0; height: 100vh; display: grid; place-items: center; background: repeating-linear-gradient(45deg, #000 0 24px, #ff0 24px 48px) 0 0 / 67.88px 67.88px; animation: move 1.2s linear infinite }
  p { margin: 24px; padding: 8px 20px; background: #fff; text-align: center; font: 900 min(44px, 8vw)/1 "Arial Black", Arial, sans-serif; text-transform: uppercase; letter-spacing: -.04em }
  @keyframes move { to { background-position: 67.88px 0 } }
</style>
<p>TEXT</p>`,
  ),
  starter(
    "zoom",
    220,
    "closer",
    `<style>
  body { margin: 0; height: 100vh; display: grid; place-items: center; background: #000; overflow: hidden }
  p { grid-area: 1 / 1; margin: 0; padding: .1em .3em; text-align: center; font: 900 min(70px, 11vw)/1 "Arial Black", Arial, sans-serif; text-transform: uppercase; background: #ff0000; animation: zoom 4s linear infinite }
  p:nth-of-type(2) { background: #ff80ff; animation-delay: -1s } p:nth-of-type(3) { background: #00ffff; animation-delay: -2s } p:nth-of-type(4) { background: #fff; animation-delay: -3s }
  @keyframes zoom { from { transform: scale(0); z-index: 4 } to { transform: scale(5); z-index: 0 } }
</style>
<p>TEXT</p><p>TEXT</p><p>TEXT</p><p>TEXT</p>`,
  ),
  starter(
    "poster",
    300,
    "no motion, only size",
    `<style>
  body { margin: 0; height: 100vh; box-sizing: border-box; padding: 14px 16px; background: #ff8000; display: flex; align-items: flex-end }
  p { margin: 0; font: 900 min(96px, 15vw)/.82 "Arial Black", Arial, sans-serif; letter-spacing: -.07em; overflow-wrap: anywhere }
</style>
<p>TEXT</p>`,
  ),
];

/** Put a message into a starter. src/static/sign.js does the same in the browser. */
export function dress(html: string, message: string): string {
  const safe = Bun.escapeHTML;
  const pieces = (parts: string[]) =>
    `<div style="--n:${parts.length}">${parts.map((part, i) => `<span style="--i:${i}">${safe(part)}</span>`).join("")}</div>`;
  return html.replace(/LETTERS|WORDS|TEXT/g, (place) => {
    if (place === "TEXT") return safe(message);
    return pieces(
      place === "WORDS" ? message.trim().split(/\s+/) : [...message],
    );
  });
}
