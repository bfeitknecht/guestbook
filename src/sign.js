// Starters and a live preview for the form. The form works without this script.
const STARTERS = {
  marquee: [
    60,
    `<style>body { margin: 0; background: #000080; color: #ffff00; font: bold 28px/60px "Courier New", monospace }</style>
<marquee scrollamount="8">*** TEXT ***</marquee>`,
  ],
  stars: [
    180,
    `<style>
  body { margin: 0; height: 100vh; display: grid; place-items: center; color: #fff; font: 28px Georgia, serif;
    background: #000 radial-gradient(#fff 1px, transparent 1.5px) 0 0 / 37px 41px; animation: fly 6s linear infinite }
  @keyframes fly { to { background-position: -37px 41px } }
</style>
<p>TEXT</p>`,
  ],
  wave: [
    120,
    `<style>
  body { background: #ccffff; text-align: center; font: bold 32px "Comic Sans MS", cursive }
  span { display: inline-block; white-space: pre; animation: wave 1.6s ease-in-out infinite; animation-delay: calc(var(--i) * 90ms) }
  @keyframes wave { 50% { transform: translateY(16px); color: #cc0066 } }
</style>
LETTERS`,
  ],
  construction: [
    140,
    `<style>
  body { margin: 0; background: repeating-linear-gradient(45deg, #000 0 20px, #ffcc00 20px 40px) }
  p { margin: 28px; padding: 16px; background: #fff; border: 4px solid #000; text-align: center; font: bold 20px Arial, sans-serif }
</style>
<p>TEXT</p>`,
  ],
  terminal: [
    140,
    `<style>
  body { background: #111; color: #ffb000; font: 16px/1.4 "Courier New", monospace }
  b { animation: blink 1.2s step-end infinite }
  @keyframes blink { 50% { opacity: 0 } }
</style>
<pre>$ cat message.txt
TEXT
$ <b>_</b></pre>`,
  ],
};

const form = document.querySelector("#sign");
const { message, html, height } = form.elements;
const preview = document.querySelector("#preview");
const starters = document.querySelector("#starters");
const safe = (text) => text.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`);

function show() {
  preview.hidden = !html.value.trim();
  preview.height = height.value;
  preview.srcdoc = `<!doctype html><base target="_blank"><style>body{margin:8px;font:16px/1.35 "Times New Roman",Times,serif}</style><body>${html.value}`;
}

for (const [name, [size, markup]] of Object.entries(STARTERS)) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = name;
  button.addEventListener("click", () => {
    const text = message.value.trim() || "your message";
    const letters = [...text].map((c, i) => `<span style="--i:${i}">${safe(c)}</span>`).join("");
    html.value = markup.replace("LETTERS", () => letters).replace("TEXT", () => safe(text));
    height.value = size;
    show();
  });
  starters.append(button, " ");
}
starters.hidden = false;

let timer;
form.addEventListener("input", (event) => {
  if (event.target !== html && event.target !== height) return;
  clearTimeout(timer);
  timer = setTimeout(show, 300);
});
