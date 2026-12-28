// The bell: it rings when somebody writes while the page is open.
const ring = document.querySelector("#ring");
const line = new EventSource(`/stream?after=${document.body.dataset.last}`);
line.addEventListener("message", ({ data }) => {
  const { id, thread, name } = JSON.parse(data);
  // The same address with another hash does not load the page again, so the query makes it new.
  ring.href = `/entries/${thread}?now=${id}#e${id}`;
  ring.textContent = `♪ ${name} just wrote No.${id}`;
  ring.hidden = false;
});
// An open line keeps the page out of the back cache and uses a connection.
addEventListener("pagehide", () => line.close());
addEventListener("pageshow", ({ persisted }) => persisted && location.reload());
