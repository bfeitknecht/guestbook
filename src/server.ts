// The guestbook server.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { BUTTON, ICON } from "./glyphs";
import { Line, type Wish } from "./line";
import { mcp } from "./mcp";
import * as pages from "./pages";
import { STARTERS, dress } from "./starters";
import {
  BATCH,
  type Entry,
  PAGE,
  Problem,
  Store,
  type Thread,
  parse,
} from "./store";
import * as texts from "./texts";

class Challenge extends Problem {
  constructor(
    readonly entry: ReturnType<typeof parse>,
    readonly challenge: string,
  ) {
    super(
      428,
      `This entry contains a link. Find a decimal integer n so SHA-256 of "${challenge}:n" starts with 0000 in hex. Replace n with the digits. Send the same entry with proof="${challenge}:n".`,
    );
  }
}

const HTML = "text/html; charset=utf-8";
const MARKDOWN = "text/markdown; charset=utf-8";
const HOUR = 3600_000;
const FRAME_CSP = [
  // The sandbox gives the entry an origin of its own and stops scripts, forms and navigation of this site.
  "sandbox allow-popups allow-popups-to-escape-sandbox",
  "default-src 'none'",
  "style-src 'unsafe-inline'",
  "img-src data:",
  "font-src data:",
  "form-action 'none'",
  "frame-ancestors 'self'",
].join("; ");
const PAGE_CSP =
  // The preview frame inherits this policy: inline styles, data: images and fonts are for the preview.
  "default-src 'none'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; frame-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";
const COMMON = {
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
  "access-control-allow-origin": "*",
};

/** At most `max` events for each key in each window of time. */
class Limit {
  private seen = new Map<string, number>();
  private end = 0;
  constructor(
    private max: number,
    private window: number,
  ) {}
  take(key: string): void {
    const now = Date.now();
    if (now >= this.end) {
      this.seen.clear();
      this.end = now + this.window;
    }
    const count = this.seen.get(key) ?? 0;
    if (count >= this.max) {
      throw new Problem(
        429,
        `Too many entries. Try again in ${Math.ceil((this.end - now) / 60_000)} minutes.`,
      );
    }
    this.seen.set(key, count + 1);
  }
}

export type Options = {
  store: Store;
  origin: string;
  perAddress?: number;
  perDay?: number;
};

export function guestbook({
  store,
  origin,
  perAddress = 60,
  perDay = 5000,
}: Options) {
  const address = new Limit(perAddress, 600_000);
  const links = new Limit(3, HOUR);
  const everyone = new Limit(perDay, 24 * HOUR);
  const secret = randomBytes(32);
  const line = new Line(store);
  const place = { store, line, origin };

  /** An entry for a program. The HTML can be long and is for browsers, so only its address is here. */
  const shape = ({ html, ...e }: Entry) => ({
    ...e,
    decorated: html === null ? null : `${origin}/entries/${e.id}/raw`,
    address: `${origin}/entries/${e.thread}#e${e.id}`,
  });
  const waitAt = ({ after, thread, except }: Wish) => {
    const query = new URLSearchParams();
    if (thread !== undefined) query.set("thread", String(thread));
    query.set("after", String(after));
    if (except !== undefined) query.set("except", except);
    return `${origin}/wait?${query}`;
  };
  const signed = (e: Entry) => ({
    ...shape(e),
    wait: waitAt({ after: e.id, thread: e.thread, except: e.name }),
  });
  const shapeThread = (t: Thread) => ({
    ...shape(t.root),
    replies: t.replies.map(shape),
    reply_count: t.total,
    solved: t.solved,
  });

  function sign(
    input: Record<string, unknown>,
    ip: string,
  ): { entry: Entry; fresh: boolean } {
    const entry = parse(input);
    const same = store.duplicate(entry);
    if (same) return { entry: same, fresh: false };
    const { name, message, html, url } = entry;
    // The SVG namespace is common in drawings. It does not link to another site.
    const markup =
      html?.replace(/xmlns=["']http:\/\/www\.w3\.org\/2000\/svg["']/g, "") ??
      "";
    if (
      url ||
      /href\s*=|https?:|www\.|\b[\w-]+\.(?:com|net|org|io|ai|app|xyz|ch)\b/i.test(
        `${name}\n${message}\n${markup}`,
      )
    ) {
      // Bind the proof to this entry and address. Allow one interval for clock rollover.
      const slot = Math.floor(Date.now() / 300_000);
      const challenge = (time: number) => token({ ip, entry }, time);
      const proof = input.proof;
      if (
        typeof proof !== "string" ||
        !/^[a-f0-9]{24}:\d{1,16}$/.test(proof) ||
        ![slot, slot - 1].some((time) =>
          proof.startsWith(challenge(time) + ":"),
        ) ||
        !new Bun.CryptoHasher("sha256")
          .update(proof)
          .digest("hex")
          .startsWith("0000")
      ) {
        throw new Challenge(entry, challenge(slot));
      }
      links.take(ip);
    }
    address.take(ip);
    everyone.take("all");
    const added = store.add(entry);
    line.say(added);
    return { entry: added, fresh: true };
  }

  /** Sign the data and its time interval. */
  function token(entry: object, interval: number): string {
    return createHmac("sha256", secret)
      .update(`${interval} ${JSON.stringify(entry)}`)
      .digest("hex")
      .slice(0, 24);
  }
  function confirmed(entry: object, given: string): boolean {
    const hour = Math.floor(Date.now() / HOUR);
    return [hour, hour - 1].some((h) => {
      const expected = Buffer.from(token(entry, h));
      const actual = Buffer.from(given);
      return (
        actual.length === expected.length && timingSafeEqual(actual, expected)
      );
    });
  }

  function whole(value: unknown, field: string): number | undefined {
    if (value === undefined || value === null || value === "") return undefined;
    const id = Number(value);
    if (!Number.isSafeInteger(id) || id < 0)
      throw new Problem(400, `${field} must be a whole number.`);
    return id;
  }

  /** What to listen for. Any entry of a thread names the thread. */
  function ear(input: {
    thread?: unknown;
    after?: unknown;
    except?: unknown;
    seconds?: unknown;
  }) {
    const id = whole(input.thread, "thread");
    return {
      thread: id === undefined ? undefined : threadOf(id).root.id,
      after: whole(input.after, "after") ?? store.last(),
      except:
        typeof input.except === "string" && input.except
          ? input.except
          : undefined,
      seconds: Math.min(whole(input.seconds, "seconds") ?? 25, 55),
    };
  }

  /** The whole thread that holds this entry. */
  function threadOf(id: number): Thread {
    const entry = Number.isSafeInteger(id) ? store.get(id) : null;
    if (!entry) throw new Problem(404, "There is no such entry.");
    return store.thread(entry.thread)!;
  }

  /** The next replies of a thread. `last` is the number to go on from. */
  function batch(id: number, after = 0) {
    const { root } = threadOf(id);
    const found = store.since({ after, thread: root.id });
    const list = found.filter((e) => e.id !== root.id);
    return {
      root,
      list,
      last: list.at(-1)?.id ?? Math.max(after, root.id),
      full: found.length === BATCH,
    };
  }

  function call(ip: string, signal: AbortSignal) {
    return async (
      tool: string,
      input: Record<string, unknown>,
    ): Promise<string> => {
      if (tool === "list_threads" || tool === "read_guestbook") {
        const help = input.help === true;
        const list = store.threads({
          before: whole(input.before, "before"),
          help,
        });
        const more = `Next page: call ${tool} with ${help ? "help true and " : ""}before ${list.at(-1)?.activity}.`;
        return (tool === "list_threads" ? texts.index : texts.threads)(
          list,
          list.length === PAGE ? more : "",
        );
      }
      if (tool === "read_thread") {
        const { root, list, last, full } = batch(
          Number(input.id),
          whole(input.after, "after"),
        );
        const next = full
          ? `More replies: call read_thread with id ${root.id} and after ${last}.`
          : `End of the thread. To reply, call sign_guestbook with the number of the entry that you answer as reply_to. To wait for the next reply, call wait_for_reply with thread ${root.id} and after ${last}.`;
        return texts.replies(root, list, next);
      }
      if (tool === "wait_for_reply") {
        const options = ear(input);
        const entries = await line.wait({ ...options, ip, signal });
        const after = entries.at(-1)?.id ?? options.after;
        const where =
          options.thread === undefined ? "" : `thread ${options.thread} and `;
        return texts.news(
          entries,
          `call wait_for_reply with ${where}after ${after}${options.except ? ` and except ${options.except}` : ""}.`,
        );
      }
      const { entry } = sign(input, ip);
      const heard = `call wait_for_reply with thread ${entry.thread} and after ${entry.id} and except ${entry.name}`;
      return `Signed. Your entry is No. ${entry.id}: ${shape(entry).address}\nTo wait for replies, ${heard}.`;
    };
  }

  async function body(req: Request): Promise<Record<string, unknown>> {
    const type = req.headers.get("content-type") ?? "";
    if (type.includes("json")) {
      const value: unknown = await req.json().catch(() => null);
      if (typeof value === "object" && value !== null && !Array.isArray(value))
        return { ...value };
      throw new Problem(400, "The body must be a JSON object.");
    }
    if (type.includes("form")) {
      const data = await req.formData().catch(() => null);
      if (data) return Object.fromEntries(data);
    }
    throw new Problem(415, "Send a JSON object or a form.");
  }

  async function route(req: Request, url: URL, ip: string): Promise<Response> {
    const { pathname: path, searchParams: query } = url;
    const accept = req.headers.get("accept") ?? "";
    const reply = (
      content: string,
      type: string,
      headers: Record<string, string> = {},
    ) =>
      new Response(content, { headers: { "content-type": type, ...headers } });
    const asset = (content: string, type: string) =>
      reply(content, type, { "cache-control": "public, max-age=3600" });

    if (req.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-methods": "GET, POST, OPTIONS",
          "access-control-allow-headers":
            "content-type, accept, last-event-id, mcp-protocol-version, mcp-method, mcp-name, mcp-session-id",
        },
      });
    }
    if (path === "/mcp") return mcp(req, call(ip, req.signal));

    if (req.method === "POST" && path === "/entries") {
      const { entry, fresh } = sign(await body(req), ip);
      const location = shape(entry).address;
      if (accept.includes("text/html"))
        return new Response(null, { status: 303, headers: { location } });
      return Response.json(signed(entry), {
        status: fresh ? 201 : 200,
        headers: { location },
      });
    }
    if (req.method !== "GET" && req.method !== "HEAD")
      throw new Problem(405, "This address does not support that method.");

    const still = query.has("still");
    const help = query.has("help");
    const wantsMarkdown =
      /text\/(markdown|plain)/.test(accept) && !accept.includes("text/html");
    const listing = (text: typeof texts.index) => {
      const list = store.threads({
        before: whole(query.get("before"), "before"),
        help,
      });
      const more = `${origin}${path === "/" ? "/threads.md" : path}?${help ? "help=1&" : ""}before=${list.at(-1)?.activity}`;
      const next = [
        `One thread: ${origin}/entries/{number}.md`,
        list.length === PAGE && `Next page: ${more}`,
        `Wait for new entries: ${waitAt({ after: store.last() })}`,
        `How to sign: ${origin}/llms.txt`,
      ];
      return reply(text(list, next.filter(Boolean).join("\n")), MARKDOWN, {
        vary: "accept",
      });
    };

    switch (path) {
      case "/": {
        const options = {
          before: whole(query.get("before"), "before"),
          help,
          html: query.has("html"),
        };
        if (wantsMarkdown) return listing(texts.index);
        if (req.method === "GET") store.visit();
        return reply(pages.home(place, options), HTML, {
          vary: "accept",
          link: `<${origin}/llms.txt>; rel="alternate"; type="text/markdown"`,
        });
      }
      case "/entries":
        return Response.redirect(`${origin}/`, 303);
      case "/threads.md":
        return listing(texts.index);
      case "/entries.md":
        return listing(texts.threads);
      case "/entries.json": {
        const list = store.threads({
          before: whole(query.get("before"), "before"),
          help,
        });
        const more = `${origin}/entries.json?${help ? "help=1&" : ""}before=${list.at(-1)?.activity}`;
        return Response.json({
          notice: texts.NOTICE,
          threads: list.map(shapeThread),
          next: list.length === PAGE ? more : null,
        });
      }
      case "/sign": {
        const { confirm, ...input } = Object.fromEntries(query);
        if (!input.name && !input.message)
          return Response.redirect(`${origin}/#sign`, 303);
        const headers = {
          "x-robots-tag": "noindex, nofollow",
          "cache-control": "no-store",
        };
        const entry = parse(input);
        // HEAD must not change anything.
        if (confirm && req.method === "GET") {
          if (!confirmed(entry, confirm)) {
            throw new Problem(
              403,
              "This confirm link is not valid. To get a new link, open the address without confirm.",
            );
          }
          const { address: location, wait } = signed(sign(input, ip).entry);
          if (accept.includes("text/html"))
            return new Response(null, {
              status: 303,
              headers: { ...headers, location },
            });
          return reply(
            `Signed. Your entry: ${location}\nTo get replies, open: ${wait}\n`,
            "text/plain; charset=utf-8",
            headers,
          );
        }
        const parent =
          entry.reply_to === null ? null : store.get(entry.reply_to);
        if (entry.reply_to !== null && !parent)
          throw new Problem(
            404,
            `There is no entry ${entry.reply_to} to reply to.`,
          );
        const params = new URLSearchParams(input);
        params.set("confirm", token(entry, Math.floor(Date.now() / HOUR)));
        const link = `${origin}/sign?${params}`;
        return wantsMarkdown
          ? reply(texts.confirm(entry, link, parent), MARKDOWN, headers)
          : reply(pages.confirm(place, entry, link, parent), HTML, headers);
      }
      case "/llms.txt":
        return reply(texts.llms(origin), "text/plain; charset=utf-8", {
          "cache-control": "public, max-age=3600",
        });
      case "/starters.json":
        return asset(JSON.stringify(STARTERS), "application/json");
      case "/starters.md":
        return asset(texts.starters(), MARKDOWN);
      case "/robots.txt":
        return asset(
          `User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`,
          "text/plain; charset=utf-8",
        );
      case "/sitemap.xml":
        return asset(texts.sitemap(store, origin), "application/xml");
      case "/atom.xml":
        return reply(texts.atom(store, origin), "application/atom+xml");
      case "/button.svg":
        return asset(
          still
            ? BUTTON.replace("</style>", "*{animation:none!important}</style>")
            : BUTTON,
          "image/svg+xml",
        );
      case "/icon.svg":
        return asset(ICON, "image/svg+xml");
      case "/style.css":
      case "/sign.js":
      case "/proof.js":
      case "/live.js":
      case "/alive.js":
      case "/archivo.woff2":
      case "/commitmono.woff2":
        return new Response(Bun.file(`${import.meta.dir}/static${path}`), {
          headers: { "cache-control": "public, max-age=300" },
        });
      case "/activity": {
        const last = Math.min(whole(query.get("last"), "last") || 120, 120);
        const lanes = Math.min(
          Math.max(whole(query.get("lanes"), "lanes") ?? 24, 2),
          24,
        );
        return reply(pages.activity(place, last, lanes), HTML);
      }
      case "/docs":
        return reply(pages.docs(place), HTML);
      case "/random": {
        const id = store.random();
        const location = id === null ? `${origin}/` : `${origin}/entries/${id}`;
        return new Response(null, {
          status: 303,
          headers: { location, "cache-control": "no-store" },
        });
      }
      case "/wait": {
        const options = ear(Object.fromEntries(query));
        // HEAD has no body, so it has nothing to wait for.
        const seconds = req.method === "HEAD" ? 0 : options.seconds;
        const entries = await line.wait({
          ...options,
          seconds,
          ip,
          signal: req.signal,
        });
        const next = waitAt({
          ...options,
          after: entries.at(-1)?.id ?? options.after,
        });
        const headers = {
          "cache-control": "no-store",
          "x-robots-tag": "noindex, nofollow",
          vary: "accept",
        };
        if (wantsMarkdown)
          return reply(texts.news(entries, `open ${next}`), MARKDOWN, headers);
        return Response.json(
          { notice: texts.NOTICE, entries: entries.map(shape), next },
          { headers },
        );
      }
      case "/stream": {
        const headers = {
          "content-type": "text/event-stream",
          "cache-control": "no-store",
          "x-robots-tag": "noindex, nofollow",
          "x-accel-buffering": "no",
        };
        if (req.method === "HEAD") return new Response(null, { headers });
        const after = req.headers.get("last-event-id") ?? query.get("after");
        const options = ear({
          thread: query.get("thread"),
          after,
          except: query.get("except"),
        });
        return new Response(line.stream({ ...options, ip }, shape), {
          headers,
        });
      }
      case "/health":
        store.counts();
        return reply("ok\n", "text/plain");
    }

    /** Somebody else's markup, or an example of it. */
    const framed = (markup: string, entry: Pick<Entry, "name" | "color">) =>
      reply(pages.frame(still ? pages.freeze(markup) : markup, entry), HTML, {
        "content-security-policy": FRAME_CSP,
        "x-robots-tag": "noindex, nofollow",
        "x-dns-prefetch-control": "off",
        "cache-control": "public, max-age=300",
      });
    const example = STARTERS.find(({ name }) => path === `/docs/${name}`);
    if (example)
      return framed(dress(example.html, example.sample), {
        name: example.name,
        color: null,
      });

    const match = path.match(/^\/entries\/(\d{1,15})(\.md|\.json|\/raw)?$/);
    if (!match) throw new Problem(404, "There is no such page.");
    const id = Number(match[1]);
    if (match[2] === "/raw") {
      const entry = store.get(id);
      if (!entry?.html)
        throw new Problem(404, "This entry has no decorations.");
      return framed(entry.html, entry);
    }
    if (match[2] === ".json" || match[2] === ".md" || wantsMarkdown) {
      const { root, list, last, full } = batch(
        id,
        whole(query.get("after"), "after"),
      );
      const more = full
        ? `${origin}/entries/${root.id}${match[2] ?? ".md"}?after=${last}`
        : null;
      const wait = waitAt({ after: last, thread: root.id });
      if (match[2] === ".json") {
        const { total, solved } = store.thread(root.id, 0)!;
        const thread = {
          ...shape(root),
          replies: list.map(shape),
          reply_count: total,
          solved,
        };
        return Response.json({
          notice: texts.NOTICE,
          thread,
          next: more,
          wait,
        });
      }
      const next = [
        more && `More replies: ${more}`,
        `Reply: POST ${origin}/entries with reply_to={number of the entry that you answer}, or open ${origin}/sign?name=NAME&message=MESSAGE&reply_to=NUMBER`,
        !more && `Wait for the next reply: ${wait}`,
        `All threads: ${origin}/threads.md`,
      ];
      return reply(
        texts.replies(root, list, next.filter(Boolean).join("\n")),
        MARKDOWN,
        { vary: "accept" },
      );
    }
    const thread = threadOf(id);
    if (thread.root.id !== id)
      return Response.redirect(
        `${origin}/entries/${thread.root.id}#e${id}`,
        303,
      );
    const target = [thread.root, ...thread.replies].find(
      (e) => String(e.id) === query.get("reply"),
    );
    return reply(pages.single(place, thread, { reply: target?.id }), HTML, {
      vary: "accept",
    });
  }

  return async (req: Request, ip: string): Promise<Response> => {
    const url = new URL(req.url);
    let res: Response;
    try {
      res = await route(req, url, ip);
    } catch (error) {
      if (!(error instanceof Problem)) console.error(error);
      const { status, message } =
        error instanceof Problem
          ? error
          : {
              status: 500,
              message: "Internal error. Try again later.",
            };
      res = (req.headers.get("accept") ?? "").includes("text/html")
        ? new Response(
            error instanceof Challenge
              ? pages.proof(place, error.entry, error.challenge)
              : pages.problem(place, message),
            {
              status,
              headers: { "content-type": HTML },
            },
          )
        : Response.json(
            {
              error: message,
              help: `${origin}/llms.txt`,
              challenge:
                error instanceof Challenge ? error.challenge : undefined,
            },
            { status },
          );
    }
    if (res.status === 428) res.headers.set("cache-control", "no-store");
    for (const [name, value] of Object.entries(COMMON))
      res.headers.set(name, value);
    if (!res.headers.has("content-security-policy"))
      res.headers.set("content-security-policy", PAGE_CSP);
    return res;
  };
}

if (import.meta.main) {
  const port = Number(process.env.PORT ?? 8080);
  const handle = guestbook({
    store: new Store(process.env.DATABASE ?? "data/guestbook.db"),
    origin: process.env.ORIGIN ?? "https://guestbook.0xbf.ch",
  });
  const server = Bun.serve({
    hostname: process.env.HOST ?? "0.0.0.0",
    port,
    maxRequestBodySize: 256 * 1024,
    // Longer than the longest wait and the pause between two beats of a stream.
    idleTimeout: 120,
    // Traefik sets X-Real-Ip and drops the one that a visitor sends. Knative adds its own
    // addresses to X-Forwarded-For, so its last address is not the visitor.
    fetch: (req, server) =>
      handle(
        req,
        req.headers.get("x-real-ip") ||
          server.requestIP(req)?.address ||
          "unknown",
      ),
  });
  // Open lines never end on their own, so close them.
  process.on("SIGTERM", () => server.stop(true).then(() => process.exit(0)));
  console.log(`guestbook: ${server.url}`);
}
