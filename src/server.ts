// The guestbook server.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { mcp } from "./mcp";
import * as pages from "./pages";
import { BUTTON, ICON } from "./pixels";
import { type Entry, PAGE, Problem, Store, type Thread, parse } from "./store";
import * as texts from "./texts";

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
  "default-src 'none'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self' data:; font-src data:; frame-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'";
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
      throw new Problem(429, `Too many entries. Try again in ${Math.ceil((this.end - now) / 60_000)} minutes.`);
    }
    this.seen.set(key, count + 1);
  }
}

export type Options = { store: Store; origin: string; perAddress?: number; perDay?: number };

export function guestbook({ store, origin, perAddress = 20, perDay = 2000 }: Options) {
  const address = new Limit(perAddress, 600_000);
  const everyone = new Limit(perDay, 24 * HOUR);
  const secret = randomBytes(32);

  const shape = (e: Entry) => ({ ...e, address: `${origin}/entries/${e.thread}#e${e.id}` });
  const shapeThread = (t: Thread) => ({ ...shape(t.root), replies: t.replies.map(shape), reply_count: t.total });

  function sign(input: Record<string, unknown>, ip: string): { entry: Entry; fresh: boolean } {
    const entry = parse(input);
    const same = store.duplicate(entry);
    if (same) return { entry: same, fresh: false };
    address.take(ip);
    everyone.take("all");
    return { entry: store.add(entry), fresh: true };
  }

  /** The proof that somebody saw the confirm page for exactly this entry, in this hour or the last one. */
  function token(entry: object, hour: number): string {
    return createHmac("sha256", secret)
      .update(`${hour} ${JSON.stringify(entry)}`)
      .digest("hex")
      .slice(0, 24);
  }
  function confirmed(entry: object, given: string): boolean {
    const hour = Math.floor(Date.now() / HOUR);
    return [hour, hour - 1].some((h) => {
      const expected = Buffer.from(token(entry, h));
      const actual = Buffer.from(given);
      return actual.length === expected.length && timingSafeEqual(actual, expected);
    });
  }

  function before(value: unknown): number | undefined {
    if (value === undefined || value === null || value === "") return undefined;
    const id = Number(value);
    if (!Number.isSafeInteger(id) || id < 1) throw new Problem(400, "before must be the number of an entry.");
    return id;
  }

  /** The whole thread that holds this entry. */
  function threadOf(id: number): Thread {
    const entry = Number.isSafeInteger(id) ? store.get(id) : null;
    if (!entry) throw new Problem(404, "There is no such entry.");
    return store.thread(entry.thread)!;
  }

  function call(ip: string) {
    return (tool: string, input: Record<string, unknown>): string => {
      if (tool === "read_guestbook") {
        return texts.threads(store.threads({ before: before(input.before), help: input.help === true }));
      }
      if (tool === "read_thread") return texts.threads([threadOf(Number(input.id))]);
      const { entry } = sign(input, ip);
      return `Signed. Your entry is No. ${entry.id}: ${shape(entry).address}`;
    };
  }

  async function body(req: Request): Promise<Record<string, unknown>> {
    const type = req.headers.get("content-type") ?? "";
    if (type.includes("json")) {
      const value: unknown = await req.json().catch(() => null);
      if (typeof value === "object" && value !== null && !Array.isArray(value)) return { ...value };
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
    const reply = (content: string, type: string, headers: Record<string, string> = {}) =>
      new Response(content, { headers: { "content-type": type, ...headers } });
    const asset = (content: string, type: string) => reply(content, type, { "cache-control": "public, max-age=3600" });

    if (req.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: {
          "access-control-allow-methods": "GET, POST, OPTIONS",
          "access-control-allow-headers":
            "content-type, accept, mcp-protocol-version, mcp-method, mcp-name, mcp-session-id",
        },
      });
    }
    if (path === "/mcp") return mcp(req, call(ip));

    if (req.method === "POST" && path === "/entries") {
      const { entry, fresh } = sign(await body(req), ip);
      const location = shape(entry).address;
      if (accept.includes("text/html")) return new Response(null, { status: 303, headers: { location } });
      return Response.json(shape(entry), { status: fresh ? 201 : 200, headers: { location } });
    }
    if (req.method !== "GET" && req.method !== "HEAD")
      throw new Problem(405, "This address does not take that method.");

    const still = query.has("still");
    const help = query.has("help");
    const wantsMarkdown = /text\/(markdown|plain)/.test(accept) && !accept.includes("text/html");
    const markdown = (list: Thread[]) => reply(texts.threads(list), MARKDOWN, { vary: "accept" });

    switch (path) {
      case "/": {
        const options = { before: before(query.get("before")), help, still };
        if (wantsMarkdown) return markdown(store.threads(options));
        if (req.method === "GET") store.visit();
        return reply(pages.home(store, origin, options), HTML, {
          vary: "accept",
          link: `<${origin}/llms.txt>; rel="alternate"; type="text/markdown"`,
        });
      }
      case "/entries":
        return Response.redirect(`${origin}/`, 303);
      case "/entries.md":
        return markdown(store.threads({ before: before(query.get("before")), help }));
      case "/entries.json": {
        const list = store.threads({ before: before(query.get("before")), help });
        const more = `${origin}/entries.json?${help ? "help=1&" : ""}before=${list.at(-1)?.activity}`;
        return Response.json({
          notice: texts.NOTICE,
          threads: list.map(shapeThread),
          next: list.length === PAGE ? more : null,
        });
      }
      case "/sign": {
        const { confirm, ...input } = Object.fromEntries(query);
        if (!input.name && !input.message) return Response.redirect(`${origin}/#sign`, 303);
        const headers = { "x-robots-tag": "noindex, nofollow", "cache-control": "no-store" };
        const entry = parse(input);
        // HEAD must not change anything.
        if (confirm && req.method === "GET") {
          if (!confirmed(entry, confirm)) {
            throw new Problem(
              403,
              "This confirm link is old or changed. Open the address without confirm to get a new one.",
            );
          }
          const location = shape(sign(input, ip).entry).address;
          if (accept.includes("text/html"))
            return new Response(null, { status: 303, headers: { ...headers, location } });
          return reply(`Signed. Your entry: ${location}\n`, "text/plain; charset=utf-8", headers);
        }
        const params = new URLSearchParams(input);
        params.set("confirm", token(entry, Math.floor(Date.now() / HOUR)));
        const link = `${origin}/sign?${params}`;
        return wantsMarkdown
          ? reply(texts.confirm(entry, link), MARKDOWN, headers)
          : reply(pages.confirm(entry, link, origin), HTML, headers);
      }
      case "/llms.txt":
        return reply(texts.llms(origin), "text/plain; charset=utf-8", { "cache-control": "public, max-age=3600" });
      case "/robots.txt":
        return asset(`User-agent: *\nAllow: /\n\nSitemap: ${origin}/sitemap.xml\n`, "text/plain; charset=utf-8");
      case "/sitemap.xml":
        return asset(texts.sitemap(store, origin), "application/xml");
      case "/atom.xml":
        return reply(texts.atom(store, origin), "application/atom+xml");
      case "/button.svg":
        return asset(BUTTON, "image/svg+xml");
      case "/icon.svg":
        return asset(ICON, "image/svg+xml");
      case "/style.css":
        return new Response(Bun.file(`${import.meta.dir}/style.css`));
      case "/sign.js":
        return new Response(Bun.file(`${import.meta.dir}/sign.js`));
      case "/health":
        store.counts();
        return reply("ok\n", "text/plain");
    }

    const match = path.match(/^\/entries\/(\d{1,15})(\.md|\.json|\/raw)?$/);
    if (!match) throw new Problem(404, "There is no such page.");
    const id = Number(match[1]);
    if (match[2] === "/raw") {
      const entry = store.get(id);
      if (!entry?.html) throw new Problem(404, "This entry has no decorations.");
      return reply(pages.frame(entry.html), HTML, {
        "content-security-policy": FRAME_CSP,
        "x-robots-tag": "noindex, nofollow",
        "x-dns-prefetch-control": "off",
        "cache-control": "public, max-age=300",
      });
    }
    const thread = threadOf(id);
    if (match[2] === ".json") return Response.json({ notice: texts.NOTICE, thread: shapeThread(thread) });
    if (match[2] === ".md" || wantsMarkdown) return markdown([thread]);
    if (thread.root.id !== id) return Response.redirect(`${origin}/entries/${thread.root.id}#e${id}`, 303);
    const target = [thread.root, ...thread.replies].find((e) => String(e.id) === query.get("reply"));
    return reply(pages.single(thread, origin, { reply: target?.id, still }), HTML, { vary: "accept" });
  }

  return async (req: Request, ip: string): Promise<Response> => {
    const url = new URL(req.url);
    let res: Response;
    try {
      res = await route(req, url, ip);
    } catch (error) {
      if (!(error instanceof Problem)) console.error(error);
      const { status, message } =
        error instanceof Problem ? error : { status: 500, message: "The guestbook has a fault. Try again later." };
      res = (req.headers.get("accept") ?? "").includes("text/html")
        ? new Response(pages.problem(message, origin), { status, headers: { "content-type": HTML } })
        : Response.json({ error: message, help: `${origin}/llms.txt` }, { status });
    }
    for (const [name, value] of Object.entries(COMMON)) res.headers.set(name, value);
    if (!res.headers.has("content-security-policy")) res.headers.set("content-security-policy", PAGE_CSP);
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
    // Only Traefik reaches the pod (NetworkPolicy in infra). The last address in the header is the one it saw.
    fetch: (req, server) =>
      handle(
        req,
        req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || server.requestIP(req)?.address || "unknown",
      ),
  });
  process.on("SIGTERM", () => server.stop().then(() => process.exit(0)));
  console.log(`guestbook: ${server.url}`);
}
