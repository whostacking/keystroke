<p align="center"><img src="docs/brand/screenshot.png" alt="Keystroke" width="400"></p>

<h1 align="center">Keystroke</h1>

A MediaWiki gadget that adds a keyboard-driven command palette to every skin
except Citizen. Press Ctrl+K (Cmd+K on a Mac) or `/`, or tap the floating search button
on a phone, to search pages, jump to recent pages, run page actions and browse
namespaces, users, categories and page history. It is a fork of
[songnguxyz/tacp-gadget](https://github.com/songnguxyz/tacp-gadget).

- Needs only MediaWiki core and the Gadgets extension: no PHP, no extension.
- Supports every MediaWiki release mediawiki.org lists as supported
  (currently 1.43 LTS, 1.45 and 1.46). The oldest maintained LTS sets the floor:
  when it reaches end of life, the next Keystroke release requires the next LTS, and
  the browser baseline (build target, CSS) moves up to what that LTS runs
  JavaScript on.
- Built from Codex, so it looks native to the skin, night mode included.
- On by default for everyone from 1.0; users can turn it off in
  *Special:Preferences → Gadgets*. Release candidates are opt-in.
- The palette loads only when opened; the always-loaded part is about 3 KB gzipped.

## Using it

| Key | Effect |
|---|---|
| Ctrl/Cmd+K | Open or close |
| `/` | Open (outside text fields) |
| ↑ ↓ | Move the highlight |
| Enter | Open in this tab |
| Ctrl/Cmd+Enter | Open in a new tab |
| Shift+Enter | Edit the page |
| → | Reach the item's secondary actions |
| Backspace (empty input) | Leave the current mode |
| `?` | Help: list every mode |

| Mode | Shortcut | What it finds |
|---|---|---|
| `/ns` | `Namespace:`, `{{` | Pages in one namespace |
| `/action` | `>` | Page actions and Special pages |
| `/section` | — | Headings on this page |
| `/user` | `@` | Users and their contributions |
| `/category` | `#` | Categories and their members |
| `/history` | — | Revisions of this page |
| `/help` | `?` | Every available mode |
| `/about` | — | Version, source and credits |

Typing a namespace name and a colon, such as `Template:` or `Special:` (or a local
name or alias the wiki accepts), turns it into a chip and searches only that
namespace, like `/ns`.

## Trying it without installing

Open any wiki page (MediaWiki 1.43 or later, not Citizen), paste the
`mw.loader.load( … )` line from the CDN workflow's notice into the browser console
and press Enter: Keystroke loads from jsDelivr and runs until the page is reloaded. It
does not start where the gadget is already on, nor on wikis whose Content
Security Policy blocks `cdn.jsdelivr.net`.

## Installing on a wiki

See [docs/deploy.md](docs/deploy.md). A wiki can also load Keystroke from jsDelivr with
one line instead of installing the gadget: see
[Loading from jsDelivr](docs/deploy.md#loading-from-jsdelivr). Site settings live in
`MediaWiki:Gadget-TACP-config.json`:

| Key | Default | Meaning |
|---|---|---|
| `prefetch` | `false` | Load the palette during idle time on every page |
| `slashShortcut` | `true` | Whether `/` opens the palette |
| `mobileButton` | `true` | Whether the button is shown on narrow screens (not added when `searchTakeover` is on and the skin has its own phone search button) |
| `searchTakeover` | `false` | The skin's search box opens Keystroke instead of its own dropdown |
| `disabledModes` | `[]` | Mode ids to hide, e.g. `[ "tacp-user" ]` |
| `cargoLimit` | `50` | Row limit for Cargo queries (from v3) |
| `messages` | `{}` | Message overrides by language, e.g. `{ "vi": { "tacp-placeholder": "…" } }` |

## Extending it

Other gadgets can add modes and commands: see [docs/api.md](docs/api.md).

## Developing

```sh
npm ci
npm test        # unit tests (Vitest)
npm run lint    # ESLint + Stylelint, Wikimedia config
npm run build   # dist/: the four gadget files, config and definitions
npm run size    # size budget check
```

Browser tests against a real MediaWiki (PHP 8.3 with `intl`, `mbstring`,
`pdo_sqlite`; Chromium from `npx playwright install chromium`):

```sh
npm run build
e2e/setup-wiki.sh 1.43.11 /tmp/mw          # download, install, deploy dist/
php -d apc.enabled=0 -S 127.0.0.1:8080 -t /tmp/mw &   # no APCu: tests edit pages from the CLI
MW_DIR=/tmp/mw npm run e2e
```

`dist/` is build output; never edit it or the wiki pages by hand. Every pull
request that changes `src/` adds a line to [CHANGELOG.md](CHANGELOG.md).

Keystroke is a clean-room implementation inspired by the Citizen skin's command
palette. Do not copy code, styles or messages from Citizen (GPL-3.0-or-later).

## Credits

Jumping to sections with `#`, switching language with `@`, and listing menu items
that other gadgets add (such as Twinkle) are ideas from the command palette user
scripts by Peter Coombe ([User:The wub](https://en.wikipedia.org/wiki/User:The_wub/commandPalette.js))
and [User:DLynch (WMF)](https://meta.wikimedia.org/wiki/User:DLynch_(WMF)/CommandPalette.js),
from the Wikimedia Hackathon 2026 project
[T425060](https://phabricator.wikimedia.org/T425060). Keystroke reimplements them; no code
was copied.

## License

MIT. Bundled third-party code is listed in
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
