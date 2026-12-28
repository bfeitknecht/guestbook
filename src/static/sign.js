// Costumes and a live preview for the form. The form works without this script.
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

starters.addEventListener("click", ({ target }) => {
  if (!target.dataset.html) return;
  const text = message.value.trim() || "say something";
  const letters = [...text].map((c, i) => `<span style="--i:${i}">${safe(c)}</span>`).join("");
  html.value = target.dataset.html.replace("LETTERS", () => letters).replace("TEXT", () => safe(text));
  height.value = target.dataset.height;
  show();
});
starters.hidden = false;

let timer;
form.addEventListener("input", (event) => {
  if (event.target !== html && event.target !== height) return;
  clearTimeout(timer);
  timer = setTimeout(show, 300);
});
