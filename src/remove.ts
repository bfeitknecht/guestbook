// Remove entries by number: bun src/remove.ts 12 13
import { Store } from "./store";

const store = new Store(process.env.DATABASE ?? "data/guestbook.db");
for (const id of process.argv.slice(2)) {
  console.log(store.remove(Number(id)) ? `removed ${id}` : `no entry ${id}`);
}
