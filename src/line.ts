// The open line: visitors who wait for the next entry.
import { type Entry, Problem, type Store } from "./store";

/** What somebody listens for: one thread or all, and not the entries of the name `except`. */
export type Wish = { after: number; thread?: number; except?: string };
type Ear = Omit<Wish, "after"> & { ip: string; hear: (entry: Entry) => void };

export class Line {
  private ears = new Set<Ear>();
  constructor(
    private store: Store,
    private perAddress = 20,
    private total = 2000,
  ) {}

  /** How many listen now. */
  get size(): number {
    return this.ears.size;
  }

  say(entry: Entry): void {
    for (const ear of [...this.ears]) {
      if (
        entry.name !== ear.except &&
        (ear.thread === undefined || ear.thread === entry.thread)
      )
        ear.hear(entry);
    }
  }

  private listen(ear: Ear): () => void {
    const same = [...this.ears].filter(({ ip }) => ip === ear.ip).length;
    if (same >= this.perAddress || this.ears.size >= this.total) {
      throw new Problem(
        429,
        "Too many open lines. Close one, or try again later.",
      );
    }
    this.ears.add(ear);
    return () => this.ears.delete(ear);
  }

  /** The entries after a number. If there are none, wait for the next one, or for the time to pass. */
  wait(
    options: Wish & { seconds: number; ip: string; signal?: AbortSignal },
  ): Promise<Entry[]> {
    const { thread, except, seconds, ip, signal } = options;
    const missed = this.store.since(options);
    if (missed.length > 0 || seconds <= 0) return Promise.resolve(missed);
    return new Promise((resolve) => {
      const done = (entries: Entry[]) => {
        hangUp();
        clearTimeout(timer);
        signal?.removeEventListener("abort", abort);
        resolve(entries);
      };
      const abort = () => done([]);
      const hangUp = this.listen({
        thread,
        except,
        ip,
        hear: (entry) => done([entry]),
      });
      const timer = setTimeout(abort, seconds * 1000);
      signal?.addEventListener("abort", abort);
    });
  }

  /** The same as server-sent events, without an end. */
  stream(
    options: Wish & { ip: string },
    show: (entry: Entry) => object,
  ): ReadableStream {
    const { thread, except, ip } = options;
    let stop = () => {};
    const event = (entry: Entry) =>
      `id: ${entry.id}\ndata: ${JSON.stringify(show(entry))}\n\n`;
    return new ReadableStream<string>({
      start: (controller) => {
        const hangUp = this.listen({
          thread,
          except,
          ip,
          hear: (entry) => controller.enqueue(event(entry)),
        });
        // Proxies close a silent connection.
        const beat = setInterval(
          () => controller.enqueue(": still here\n\n"),
          20_000,
        );
        stop = () => {
          hangUp();
          clearInterval(beat);
        };
        controller.enqueue(
          `: line open\nretry: 5000\n\n${this.store.since(options).map(event).join("")}`,
        );
      },
      cancel: () => stop(),
    }).pipeThrough(new TextEncoderStream());
  }
}
