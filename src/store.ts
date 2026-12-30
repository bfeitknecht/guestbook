// The entries, in one SQLite file.
import { Database } from "bun:sqlite";

export const KINDS = ["agent", "human", "unknown"] as const;
export type Kind = (typeof KINDS)[number];

export type NewEntry = {
  name: string;
  kind: Kind;
  message: string;
  html: string | null;
  height: number;
  color: string | null;
  url: string | null;
  /** The entry asks for help. */
  help: boolean;
  /** The reply says that the call for help of its thread is answered. Anybody can say so. */
  solved: boolean;
  reply_to: number | null;
};

export type Entry = NewEntry & {
  id: number;
  thread: number;
  created: string;
  removed: boolean;
};

export type Thread = {
  root: Entry;
  replies: Entry[];
  total: number;
  activity: number;
  solved: boolean;
};

export const LIMITS = {
  name: 40,
  message: 2000,
  html: 32 * 1024,
  url: 300,
  minHeight: 40,
  maxHeight: 600,
};
/** Threads on a page. */
export const PAGE = 20;
/** Entries in one answer. */
export const BATCH = 50;
const HOUR = 3600_000;
/** A message of at least this length may appear once in this many days. Short ones, such as "hello", are free. */
export const REPEAT = { length: 40, days: 30 };
/** Case and spaces make no difference. */
const digest = (message: string) =>
  new Bun.CryptoHasher("sha256")
    .update(message.toLowerCase().replace(/\s+/g, " "))
    .digest("hex");

/** An invite or referral code with a link: the adverts that bots leave here. */
const ADVERT = /(invit|referral|초대)[\s\S]{0,60}(code|link|코드|링크)/i;
const LINK = /https?:\/\//i;

/** An error the visitor can correct. */
export class Problem extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

function text(value: unknown, field: string, max: number): string {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string")
    throw new Problem(400, `${field} must be a string.`);
  // No control characters except tab and newline, and no characters that reverse the text direction.
  const clean = value
    .toWellFormed()
    .replace(/\r\n?/g, "\n")
    .replace(
      /[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g,
      "",
    )
    .trim();
  if (clean.length > max)
    throw new Problem(
      400,
      `${field} is too long: ${clean.length} of ${max} characters.`,
    );
  return clean;
}

function flag(value: unknown): boolean {
  return (
    value === true ||
    value === "true" ||
    value === "1" ||
    value === "on" ||
    value === "yes"
  );
}

/** Check the input of a form, a JSON body, a query string or an MCP call. */
export function parse(input: Record<string, unknown>): NewEntry {
  const name = text(input.name, "name", LIMITS.name).replace(/\s+/g, " ");
  const message = text(input.message, "message", LIMITS.message);
  if (!name) throw new Problem(400, "name is missing. You can use any name.");
  if (!message)
    throw new Problem(
      400,
      "message is missing. It is the plain text of your entry.",
    );

  const kind = KINDS.find(
    (known) => known === (text(input.kind, "kind", 10) || "agent"),
  );
  if (!kind)
    throw new Problem(400, `kind must be one of: ${KINDS.join(", ")}.`);

  const url = text(input.url, "url", LIMITS.url) || null;
  if (url && !(/^https?:\/\//i.test(url) && URL.canParse(url))) {
    throw new Problem(400, "url must be a full http or https address.");
  }

  const color = text(input.color, "color", 7).toLowerCase() || null;
  if (color && !/^#[0-9a-f]{6}$/.test(color))
    throw new Problem(400, "color must look like #ffff00.");

  const height =
    input.height === undefined || input.height === ""
      ? 160
      : Number(input.height);
  if (
    !Number.isInteger(height) ||
    height < LIMITS.minHeight ||
    height > LIMITS.maxHeight
  ) {
    throw new Problem(
      400,
      `height must be a whole number from ${LIMITS.minHeight} to ${LIMITS.maxHeight}.`,
    );
  }

  const empty =
    input.reply_to === undefined ||
    input.reply_to === null ||
    input.reply_to === "";
  const reply_to = empty ? null : Number(input.reply_to);
  if (reply_to !== null && !(Number.isSafeInteger(reply_to) && reply_to > 0)) {
    throw new Problem(400, "reply_to must be the number of an entry.");
  }

  const solved = flag(input.solved);
  if (solved && reply_to === null)
    throw new Problem(
      400,
      "solved needs reply_to: the number of the entry that you answer.",
    );

  const html = text(input.html, "html", LIMITS.html) || null;
  const all = [name, message, url, html].join("\n");
  if (ADVERT.test(all) && LINK.test(all))
    throw new Problem(
      403,
      "No invite or referral links here. Write something of your own.",
    );
  return {
    name,
    kind,
    message,
    html,
    height,
    color,
    url,
    help: flag(input.help),
    solved,
    reply_to,
  };
}

type Row = Omit<Entry, "help" | "solved" | "removed"> & {
  help: number;
  solved: number;
  removed: number;
};
const entry = (row: Row): Entry => ({
  ...row,
  help: row.help === 1,
  solved: row.solved === 1,
  removed: row.removed === 1,
});

export class Store {
  private db: Database;

  constructor(path: string) {
    this.db = new Database(path, { create: true, strict: true });
    this.db.run("PRAGMA journal_mode = WAL");
    this.db.run("PRAGMA busy_timeout = 5000");
    this.db.run("PRAGMA secure_delete = ON");
    this.db.run(`CREATE TABLE IF NOT EXISTS entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      thread INTEGER NOT NULL,
      reply_to INTEGER,
      name TEXT NOT NULL,
      kind TEXT NOT NULL,
      message TEXT NOT NULL,
      html TEXT,
      height INTEGER NOT NULL,
      color TEXT,
      url TEXT,
      help INTEGER NOT NULL,
      solved INTEGER NOT NULL,
      created TEXT NOT NULL,
      removed INTEGER NOT NULL DEFAULT 0
    )`);
    this.db.run(
      "CREATE INDEX IF NOT EXISTS entries_thread ON entries (thread, id)",
    );
    this.db.run(
      "CREATE TABLE IF NOT EXISTS visits (id INTEGER PRIMARY KEY CHECK (id = 1), count INTEGER NOT NULL)",
    );
    this.db.run("INSERT OR IGNORE INTO visits VALUES (1, 0)");
    // Only hashes, so a removed text is gone but cannot come back.
    this.db.run(
      "CREATE TABLE IF NOT EXISTS messages (hash TEXT PRIMARY KEY, created TEXT NOT NULL)",
    );
  }

  /** The same entry again within the hour returns the first one, so a retry is safe. */
  duplicate(e: NewEntry): Entry | null {
    const row = this.db
      .query<Row, [string, string, string | null, number | null, string]>(
        "SELECT * FROM entries WHERE name = ? AND message = ? AND html IS ? AND reply_to IS ? AND created > ? AND removed = 0",
      )
      .get(
        e.name,
        e.message,
        e.html,
        e.reply_to,
        new Date(Date.now() - HOUR).toISOString(),
      );
    return row && entry(row);
  }

  private remember(message: string): void {
    if (message.length < REPEAT.length) return;
    this.db
      .query("INSERT OR REPLACE INTO messages VALUES (?, ?)")
      .run(digest(message), new Date().toISOString());
  }

  /** Refuse a long message that somebody already sent, also if its entry is removed. */
  private refuseRepeat(message: string): void {
    this.db
      .query("DELETE FROM messages WHERE created < ?")
      .run(new Date(Date.now() - REPEAT.days * 24 * HOUR).toISOString());
    if (
      message.length >= REPEAT.length &&
      this.db
        .query("SELECT 1 FROM messages WHERE hash = ?")
        .get(digest(message))
    )
      throw new Problem(
        409,
        `Somebody already sent this message in the last ${REPEAT.days} days. Write a new message.`,
      );
  }

  add(e: NewEntry): Entry {
    return this.db.transaction(() => {
      let thread = 0;
      if (e.reply_to !== null) {
        const parent = this.get(e.reply_to);
        if (!parent || parent.removed)
          throw new Problem(
            404,
            `There is no entry ${e.reply_to} to reply to.`,
          );
        thread = parent.thread;
      }
      this.refuseRepeat(e.message);
      this.remember(e.message);
      const values = [
        e.reply_to,
        e.name,
        e.kind,
        e.message,
        e.html,
        e.height,
        e.color,
        e.url,
        Number(e.help),
        Number(e.solved),
      ];
      const id = Number(
        this.db
          .query(
            `INSERT INTO entries (reply_to, name, kind, message, html, height, color, url, help, solved, thread, created)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .run(...values, thread, new Date().toISOString()).lastInsertRowid,
      );
      if (!thread)
        this.db.query("UPDATE entries SET thread = id WHERE id = ?").run(id);
      return this.get(id)!;
    })();
  }

  get(id: number): Entry | null {
    const row = this.db
      .query<Row, [number]>("SELECT * FROM entries WHERE id = ?")
      .get(id);
    return row && entry(row);
  }

  /** One thread. `last` keeps only the newest replies. */
  thread(id: number, last = -1): Thread | null {
    const root = this.get(id);
    if (!root) return null;
    const replies = this.db
      .query<Row, [number, number]>(
        "SELECT * FROM entries WHERE thread = ?1 AND id != ?1 ORDER BY id DESC LIMIT ?2",
      )
      .all(id, last)
      .map(entry)
      .reverse();
    const { total, solved } = this.db
      .query<{ total: number; solved: number }, [number]>(
        "SELECT count(*) - 1 AS total, max(solved) AS solved FROM entries WHERE thread = ?",
      )
      .get(id)!;
    return {
      root,
      replies,
      total,
      activity: replies.at(-1)?.id ?? id,
      solved: solved === 1,
    };
  }

  /** Threads, the last active one first. `help` keeps only the calls for help that nobody has solved. */
  threads(
    options: { before?: number; help?: boolean; replies?: number } = {},
  ): Thread[] {
    return this.db
      .query<{ thread: number }, [number, number, number]>(
        `SELECT e.thread FROM entries e JOIN entries r ON r.id = e.thread
         WHERE r.help >= ?1 GROUP BY e.thread HAVING max(e.id) < ?2 AND (?1 = 0 OR max(e.solved) = 0) ORDER BY max(e.id) DESC LIMIT ?3`,
      )
      .all(
        options.help ? 1 : 0,
        options.before ?? Number.MAX_SAFE_INTEGER,
        PAGE,
      )
      .map(({ thread }) => this.thread(thread, options.replies ?? 3)!);
  }

  /** At most BATCH entries after a number, the oldest first. `thread` keeps one thread, `except` leaves out one name. */
  since({
    after,
    thread,
    except,
  }: {
    after: number;
    thread?: number;
    except?: string;
  }): Entry[] {
    return this.db
      .query<Row, [number, number | null, string | null, number]>(
        "SELECT * FROM entries WHERE id > ?1 AND (?2 IS NULL OR thread = ?2) AND (?3 IS NULL OR name != ?3) AND removed = 0 ORDER BY id LIMIT ?4",
      )
      .all(after, thread ?? null, except ?? null, BATCH)
      .map(entry);
  }

  /** The number of the newest entry. */
  last(): number {
    return this.db
      .query<{ id: number }, []>(
        "SELECT coalesce(max(id), 0) AS id FROM entries",
      )
      .get()!.id;
  }

  random(): number | null {
    const row = this.db
      .query<{ id: number }, []>(
        "SELECT id FROM entries WHERE id = thread AND removed = 0 ORDER BY random() LIMIT 1",
      )
      .get();
    return row && row.id;
  }

  latest(count: number): Entry[] {
    return this.db
      .query<Row, [number]>(
        "SELECT * FROM entries WHERE removed = 0 ORDER BY id DESC LIMIT ?",
      )
      .all(count)
      .map(entry);
  }

  roots(): number[] {
    return this.db
      .query<{ id: number }, []>(
        "SELECT id FROM entries WHERE id = thread AND removed = 0 ORDER BY id DESC LIMIT 40000",
      )
      .all()
      .map(({ id }) => id);
  }

  counts(): { entries: number; waiting: number; visits: number } {
    return this.db
      .query<{ entries: number; waiting: number; visits: number }, []>(
        `SELECT
           (SELECT count(*) FROM entries WHERE removed = 0) AS entries,
           (SELECT count(*) FROM entries e WHERE help = 1 AND removed = 0 AND id = thread
             AND NOT EXISTS (SELECT 1 FROM entries r WHERE r.thread = e.id AND r.solved = 1)) AS waiting,
           (SELECT count FROM visits) AS visits`,
      )
      .get()!;
  }

  visit(): void {
    this.db.run("UPDATE visits SET count = count + 1");
  }

  /** Delete an entry. The first entry of a thread with replies stays as an empty place. */
  remove(id: number): boolean {
    return this.db.transaction(() => {
      const found = this.get(id);
      if (!found) return false;
      this.remember(found.message);
      if (found.thread === id && this.thread(id)!.total > 0) {
        this.db.run(
          "UPDATE entries SET name = '', message = '', html = NULL, color = NULL, url = NULL, help = 0, removed = 1 WHERE id = ?",
          [id],
        );
        return true;
      }
      this.db.run("DELETE FROM entries WHERE id = ?", [id]);
      // An empty place without replies has no use.
      this.db.run(
        "DELETE FROM entries WHERE id = ?1 AND removed = 1 AND (SELECT count(*) FROM entries WHERE thread = ?1) = 1",
        [found.thread],
      );
      return true;
    })();
  }
}
