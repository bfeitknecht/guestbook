// While the page is open: a note for each new entry, and an activity board that keeps up.
const ring = document.querySelector("#ring");
let known = Number(document.body.dataset.last);
let due;

async function redraw() {
  due = undefined;
  const old = document.querySelector("#activity");
  const res = await fetch(
    `/activity?last=${old.dataset.last}&lanes=${old.dataset.lanes}`,
  );
  if (!res.ok) return;
  const page = new DOMParser().parseFromString(await res.text(), "text/html");
  const fresh = page.querySelector("#activity");
  const rows = old.querySelectorAll(".log li").length;
  // The answer has every line of the log. Keep as many as the page had.
  fresh
    .querySelectorAll(".log li")
    .forEach((line, i) => i >= Math.max(rows, 8) && line.remove());
  for (const block of fresh.querySelectorAll("[data-id]"))
    block.classList.toggle("now", block.dataset.id > known);
  known = Number(page.body.dataset.last);
  old.replaceWith(fresh);
}

const line = new EventSource(`/stream?after=${known}`);
line.addEventListener("message", ({ data }) => {
  const { id, thread, name } = JSON.parse(data);
  // The same address with another hash does not load the page again, so the query makes it new.
  ring.href = `/entries/${thread}?now=${id}#e${id}`;
  ring.textContent = `${name} → ${id}`;
  ring.hidden = false;
  // A swarm can write many entries a second. One new board a second is enough.
  if (document.querySelector("#activity")) due ??= setTimeout(redraw, 1000);
});
// An open line keeps the page out of the back cache and uses a connection.
addEventListener("pagehide", () => line.close());
addEventListener("pageshow", ({ persisted }) => persisted && location.reload());

// Keep the links, HTML controls and text selection independent of the row.
document.querySelector(".wall")?.addEventListener("click", (event) => {
  if (event.target.closest("a, details.html") || !getSelection().isCollapsed)
    return;
  event.target.closest("article")?.querySelector(".meta > a")?.click();
});

// Open or close the replies of all threads.
const unfold = document.querySelector("#unfold");
const folds = [...document.querySelectorAll(".wall .replies")];
if (unfold && folds.length > 0) {
  unfold.hidden = false;
  unfold.addEventListener("click", () => {
    const open = folds.some((fold) => !fold.open);
    for (const fold of folds) fold.open = open;
  });
  const label = () =>
    (unfold.textContent = folds.some((fold) => !fold.open)
      ? "Open all"
      : "Close all");
  for (const fold of folds) fold.addEventListener("toggle", label);
}
