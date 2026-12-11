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
conventions or list it on the Dashboard.
The Dashboard supplies the core/expansion split when it has a sequential
index covering at least the counts in its summary. Added indexed domains
after the core group are treated as expansion areas. Tab labels can vary in
punctuation, and exact Dashboard labels take precedence. An optional
Dashboard Category column can specify a group directly.
The workbook's Priority column (also accepted as Priority / Backlog Tier)
supplies feature classification. Core, Hybrid, and Plugin are delivery models.
Blank and legacy priority values are omitted. Only Done contributes
to completion. In Progress, Review, and QA Pending count as active work.
The status picker combines the shared registry with actual capability statuses
and inline XLSX dropdown options from public status columns. Range-based
validations fall back to the registry and observed values. Unfamiliar labels
remain visible and are reported as unclassified.
Nonempty worksheets outside the public capability convention are reported
and skipped. A public worksheet with a malformed capability table fails the
refresh, preserving the last validated snapshot.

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

## Optional live feed

The page always starts from the deployed XLSX snapshot. When configured, its
React island retrieves the live feed after hydration, every minute while
visible, and on return to the tab. Offline retries back off to ten minutes.
The indicator displays the last verified source retrieval in UTC. The
Markdown download, Pagefind index, and static source footer continue to
reflect the deployed snapshot.

### One-time Google Apps Script deployment

1. Run `node integrations/google-apps-script/prepare.js`. This writes the
   deployable `Code.gs` and `appsscript.json` to
   `.work/generated/roadmap-apps-script/`. The generated script shares the
   same public-field normalizer as the XLSX build. The browser retains configured
   XLSX dropdown choices from the deployed snapshot and adds any newly observed
   values from the live feed.
2. In the Google account authorized to read the workbook, create a standalone
   Apps Script project. Paste the generated `Code.gs` into the editor. In
   Project Settings, show the manifest and replace it with the generated
   `appsscript.json`. If using a standard Google Cloud project, enable the
   Google Sheets API for that project. Review the single
   `spreadsheets.readonly` OAuth scope before authorizing.
3. Choose **Deploy → New deployment → Web app**. Set **Execute as** to your
   account and **Who has access** to **Anyone**. Workspace administrators can
   restrict public web apps. Copy the deployed URL ending in `/exec`.
4. Before enabling it, open `https://hpcdebug.com/roadmap/` in an incognito
   browser without a Google sign-in. In DevTools on that page, run the
   following with your URL. Check that the request follows Google's redirect,
   that JavaScript can read the JSON response, and that the result includes
   schema version 1, a content hash, and a retrieval timestamp.

   ```js
   const response = await fetch('PASTE_YOUR_EXEC_URL_HERE', {
     credentials: 'omit',
     redirect: 'follow',
   });
   console.log(response.ok, response.redirected, response.url);
   console.log(await response.json());
   ```

5. Set `roadmapLiveEndpoint` in [config/roadmap.js](../config/roadmap.js) to the
   tested URL and deploy the website once. Confirm the roadmap indicator
   reaches **Live** on the production page. Subsequent workbook edits can
   appear in open tabs without another site deployment. For Apps Script code
   changes, update the existing Google deployment to a new script version.

The public feed skips hidden worksheets, strips fields outside the public
capability schema, and caches successful responses for 45 seconds. Requests
from different visitors share that cache. The script only reads the fixed
workbook. Keep sensitive material outside the publicly exportable workbook.
If anonymous access or browser CORS fails, leave the endpoint setting empty
until it passes the browser check.
