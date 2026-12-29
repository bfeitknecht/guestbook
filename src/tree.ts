// Who answered whom, as a tree. The pages draw it, the Markdown prints it.
import type { Entry } from "./store";

/** `open` tells for each level left of the entry if its line goes on. `end` is true for the last branch.
 * `stray` is true if the entry answers another one than the one it hangs on. */
export type Leaf = {
  entry: Entry;
  open: boolean[];
  end: boolean;
  stray: boolean;
};

/** A long talk between two would run out of the page. Deeper answers stay on this level and name their number. */
export const DEEP = 6;

export function tree(root: Entry, replies: Entry[]): Leaf[] {
  const known = new Set(replies.map((e) => e.id));
  const answers = new Map<number, Entry[]>();
  for (const e of replies) {
    // The entry that this one answers can be missing: removed, or on another page.
    const parent =
      e.reply_to !== null && known.has(e.reply_to) ? e.reply_to : root.id;
    answers.set(parent, [...(answers.get(parent) ?? []), e]);
  }
  const below = (id: number): Entry[] =>
    (answers.get(id) ?? []).flatMap((e) => [e, ...below(e.id)]);

  const leaves: Leaf[] = [];
  const walk = (id: number, open: boolean[]) => {
    const deepest = open.length === DEEP - 1;
    const branch = deepest
      ? below(id).sort((a, b) => a.id - b.id)
      : (answers.get(id) ?? []);
    branch.forEach((entry, i) => {
      const end = i === branch.length - 1;
      leaves.push({ entry, open, end, stray: entry.reply_to !== id });
      if (!deepest) walk(entry.id, [...open, !end]);
    });
  };
  walk(root.id, []);
  return leaves;
}

export const branches = ({ open, end }: Leaf): string =>
  `${open.map((on) => (on ? "│  " : "   ")).join("")}${end ? "└─ " : "├─ "}`;
