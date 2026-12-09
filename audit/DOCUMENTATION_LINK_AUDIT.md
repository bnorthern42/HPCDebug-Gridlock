# Documentation dependency and link audit

Checked parsed Markdown links and images, reference-style links recognized by the parser, and HTML `href` and `src` attributes against the tree at `75a4569e8fe387a7ff7e5007ae706e9c8600f0fe`. Counts deduplicate the same target and syntax within a page. Inline code references to identifiable committed sources are recorded separately. Command inventories list recognized command names and skip sample hostnames and arguments. Headings use candidate GitHub-style slugs. Final Astro anchor behavior requires a rendering test.

| Result | Page–target records | Finding |
| --- | ---: | --- |
| Literal local path or anchor resolves | 162 | Includes 92 local image references and six explicit source links |
| Extensionless local route needs mapping | 101 | All have a case-exact committed `.md` candidate |
| External | 41 | Recorded without requesting external URLs |
| Missing after candidate resolution | 0 | Applies to links and assets recognized in the audited Markdown |

Examples include `Configuration-and-Customization` from `docs/Build-and-Find-in-Files.md` and `audits/Stability-Audit-v0.10.0` from `docs/Stability-Audit.md`. Resolve `Plugins` explicitly to `docs/Plugins.md`; a case-folded scan can pick up the separate `docs/plugins/` directory. The extensionless `Server-Rack-View#dynamic-execution-rank-sub-groups` and `Plugin-C99-ABI#symbol-hiding-linker-version-script-pluginmap` resolve to headings after mapping. The README's same-page documentation, getting-started and roadmap fragments also resolved. The [inventory](DOCUMENTATION_INVENTORY.json) lists each occurrence by source page.

## Assets and rendering

- The 92 local image records cover 61 unique committed PNG screenshots, all in `docs/screenshots/`. Paths are based on the source document's directory, such as `docs/screenshots/...` from the README and `screenshots/...` from flat docs. Seven external image records are badges. No linked local SVG was identified. `docs/assets/stylesheets/extra.css` is referenced through MkDocs and `docs/remote.schema.json` exists in the source tree. Neither is an image to migrate automatically.
- Six pages use Mermaid fences, with two in the plugin architecture page. Preserve the Mermaid sources and test accessible static rendering. If rendered diagrams are SVG, sanitize generated markup and keep meaningful text or captions.
- GitHub-style alerts occur in 29 pages, tables in 29, and task lists in four. README and the two development audit pages use raw `details`, `summary` and `strong` HTML. Upstream agent guidance also contains literal angle-bracket markup and stays out of the site. Preserve BASH, C/C++, linker, Lua, TOML, Nix, Fortran, CMake, Meson and GDB fences with an explicit fallback for unsupported highlighting.
- Two external PDFs are linked from the GDB reference. The installation guide links to GitHub Releases for packages. Keep these as external destinations until licensing, availability and per-release package identity are checked. No repository-hosted binary download is linked in the audited Markdown.
- The root roadmap and contribution material link to the GitHub Wiki. Extensionless links are also used as Wiki-style page references. The pinned Markdown contains no parsed double-bracket Wiki links outside code. The upstream staging script supports Wiki link transformations, including `Home.md` handling, case-insensitive fallback and screenshot rewriting. Its input Wiki, sidebar and hosted Pages contents were outside this audit.
- `mkdocs.yml` enables Material, tables, admonitions, HTML Markdown, details, tabs, highlighting and snippets. `.github/workflows/sync-wiki.yml` mirrors repository docs to the Wiki on master. `.github/workflows/wiki-to-pages.yml` stages Wiki content with repository docs using `scripts/prepare_mkdocs_from_wiki.py` and then builds MkDocs. The script copies Wiki pages before filling missing top-level docs from the repository. Existing hosted content can therefore differ from this pinned baseline.

## Proposed normalization rules

1. Resolve relative paths and links against the original document directory and the same committed tree. Use an explicit per-revision route map for extensionless names, moved pages and aliases. Require an unambiguous, case-aware target.
2. Preserve query strings and validate decoded fragments against the final rendered IDs. Provide explicit stable anchors for legacy inbound links when heading cleanup changes a slug.
3. Package approved assets with provenance under versioned paths or content-addressed equivalents. Validate source paths against the pinned Git tree and avoid traversing symlinks and submodules.
4. Point source code links to immutable upstream blob links pinned by SHA. Keep separately verified downloads and Wiki links external where no version-matched local route exists. Preserve meaningful alt text and captions during screenshot ingestion.
5. Render callouts, screenshots, collapsibles and Mermaid via vetted rendering rules or custom Astro components where native Markdown is insufficient. Sanitize imported HTML and prevent executable MDX expressions or imports from entering through upstream Markdown.
6. Run a generated-site link and asset check across all version prefixes. Distinguish unresolved paths, ambiguous aliases, unresolved fragments and unchecked external links. No rewriting was implemented in this ticket.
