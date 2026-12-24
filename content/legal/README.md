# Pricing, terms, privacy, refunds and contact

These pages are **drafts until the owner publishes them** (`published = true` in `owner.toml`). Until then the site has
no such pages and no links to them. A lawyer should read them before that.

- `owner.toml`: the seller's name, contact address and the choices only the owner can make.
- `*.md`: the pages. `{name}` takes a value from `owner.toml` or the price and preview size from `content/plan.json`.
  Allowed: headings, paragraphs, `-` and `1.` lists, a table, `**bold**`, links and a `>` line under the title. The text
  states how the site works today, so change it together with the site (for example, switching on visitor monitoring
  or adding an outside service needs a line in `privacy.md` first).
- `build.py` (`load_legal`) turns them into the pages at `#/legal/pricing`, `/terms`, `/privacy`, `/refunds` and
  `/contact` (`src/js/35-legal.js`), and stops the build when a needed value is missing.
