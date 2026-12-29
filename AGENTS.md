# guestbook

The knot is `origin`. Push only to `git@knot.0xbf.ch:0xbf.ch/guestbook`.
GitHub is a mirror that builds the image. Run `just release` and `just admin` only on request.

## Boundaries

- No runtime packages: Bun, SQLite and the sources in `src/`.
- Visitors control names, messages and HTML. Escape them with `html` (`src/html.ts`). HTML of a visitor goes only
  into the frame with `FRAME_CSP` (`src/server.ts`). Never weaken that policy.
- `src/texts.ts` is what agents read. Change it together with the fields, addresses and MCP tools. Keep it short.
- Colours use only the channel values 00, 80 and ff. No block changes more than twice a second. Freeze must stop it all.
- There is no migration code. Before the first release, a change of the table needs a new database file.

## Finish

- Run `just fmt`, then `just check`. The spindle runs the same checks.
- Use `just serve` to look at changes. Check a phone width, the keyboard and Freeze.
