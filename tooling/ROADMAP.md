# Engineering roadmap synchronization

Run `pnpm roadmap:sync` before building the site or starting Astro on a fresh
checkout. The command works without a GridLock checkout. Its default source is
the public workbook in [config/roadmap.js](../config/roadmap.js). An optional
`GRIDLOCK_ROADMAP_URL` override accepts an anonymous HTTPS XLSX export.
No Google credentials, repository secrets, or repository variables are needed.
An anonymously accessible workbook is publicly retrievable in full. Store
only public information in it, including on worksheets the website omits.

Native fetch downloads the complete workbook with a request deadline, a
5 MiB download limit, and up to three attempts for transient failures.
The XLSX reader decodes existing cell values. It does not evaluate formulas.
The parser skips the Dashboard summaries and identifies public capability
worksheets by their GridLock title or an entry in the Dashboard domain index,
plus a matching capability header. A worksheet with the capability headers
alone is insufficient. Add a new domain with the same title and header
conventions or list it on the Dashboard. The Dashboard summary defines core
and expansion grouping when its numbered domain list agrees with its group
counts. An optional Dashboard Category column can specify a group directly.
Feature status and priority are independent row fields.

The validated snapshot is stored in
`.work/generated/engineering-roadmap.json`. Its hash covers normalized
capability content, and timestamps separately track the latest successful
retrieval and the last detected content change. A workbook export that
changes only binary metadata leaves the content hash and change date intact.
A feature can provide a stable Feature ID column. Otherwise its domain tab
and feature name determine its anchor. The companion generated Markdown is
written only when its text differs. Spreadsheet fields are rendered as text.
The exporter escapes Markdown formatting and does not create links from
spreadsheet text. Keep implementation notes public and avoid using status to
signal stable release availability. For completed rows, exact and unambiguous
symbol names in integration notes link to the generated C++ reference when
it is available.

The static Astro build renders the validated JSON into `/roadmap/`, including
an accessible capability inventory for Pagefind to index. It also serves
`/roadmap/capabilities.md` from the same snapshot. An unsuccessful sync writes
a stale-state indicator while preserving the previous JSON and its dates.
When there is no valid snapshot, the sync and roadmap build fail explicitly.

The hourly, push, and manual production workflow restores its dedicated
roadmap cache before fetching. It saves successful snapshots for future runs.
A later documentation cache restore cannot replace the roadmap snapshot.
Scheduled runs compare synchronized content and the website commit against a
fingerprint published with the current Pages artifact. Sync timestamps are
excluded from that comparison. If content is unchanged, the workflow skips
building and deploying, so the page shows the last successful synchronization
captured by its published build. The more recent successful check is preserved
in the cache. Manual and push runs still build and publish. Changes to fallback
state trigger a scheduled deployment so the stale notice remains accurate.
