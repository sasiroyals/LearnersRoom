# Vendored libraries

`skulpt-1.2.0/` and `pyodide-0.29.5/` are the Python runners (lesson/practice Python and the Important 150 judge):
unchanged copies of the npm packages' files, served from our own site since Phase 2 (owner's choice over jsDelivr).
`python tools/sri.py --npm` checks them byte for byte against npm; their licences are in `assets/licenses/`.

`pglite-0.6.2/` is PGlite (PostgreSQL compiled to WebAssembly) for the SQL module; its licences are in
`assets/licenses/` and it is listed in `third_party/inventory.toml` and on the site's Open-source credits page.

The site uses no AI model or AI SDK. The Anthropic SDK and WebLLM bundles that used to live here were removed
when Tony and the mock interview moved to the site's own content and tools only.
