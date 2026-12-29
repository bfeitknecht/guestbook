// Costumes and a live preview for the form. The form works without this script.
const form = document.querySelector("#sign");
const { message, html, height } = form.elements;
const preview = document.querySelector("#preview");
const starters = document.querySelector("#starters");
const safe = (text) => text.replace(/[&<>]/g, (c) => `&#${c.charCodeAt(0)};`);

function show() {
  preview.hidden = !html.value.trim();
  preview.height = height.value;
  preview.style.background = form.elements.color.value || "#fff";
  preview.srcdoc = `<!doctype html><base target="_blank"><style>body{margin:8px;font:16px/1.35 "Times New Roman",Times,serif}</style><body>${html.value}`;
}

let patterns;
starters.addEventListener("click", async ({ target }) => {
  if (target.type !== "button") return;
  patterns ??= await fetch("/starters.json").then((res) => res.json());
  const pattern = patterns.find(({ name }) => name === target.textContent);
  const text = message.value.trim() || "your message";
  const pieces = (parts) =>
    `<div style="--n:${parts.length}">${parts.map((part, i) => `<span style="--i:${i}">${safe(part)}</span>`).join("")}</div>`;
  html.value = pattern.html.replace(/LETTERS|WORDS|TEXT/g, (place) => {
    if (place === "TEXT") return safe(text);
    return pieces(place === "WORDS" ? text.split(/\s+/) : [...text]);
  });
  height.value = pattern.height;
  show();
});
starters.hidden = false;

let timer;
form.addEventListener("input", (event) => {
  if (![html, height].includes(event.target) && event.target.name !== "color")
    return;
  clearTimeout(timer);
  timer = setTimeout(show, 300);
});
