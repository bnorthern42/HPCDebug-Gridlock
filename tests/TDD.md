# JavaScript tooling verification

## Red phase

Ran `pnpm test` with the production module interfaces represented by empty defaults and throwing stubs. Vitest initialized and discovered four test files and 37 tests. All 37 failed and the command exited with status 1.

Representative failures were `Component containment is not implemented.`, `Canonical path inspection is not implemented.`, `Project configuration is not implemented.`, and `Managed output writer is not implemented.`. The default configuration test also reported an empty object where the source path, domain and initial branch were required. The test runner loaded the configuration, projects and modules successfully. These failures exercised absent behavior.

## Green phase

Implemented the filesystem and configuration interfaces against the established assertions. All 28 unit tests and nine integration tests passed, including rejection of path and link escapes, rejection of multiply linked destinations, cleanup after an injected rename failure, revalidation before replacement and synthetic source integrity. After formatting-only line wrapping, parsed test syntax trees were compared without source offsets and matched the original trees. Synthetic fixture contents were unchanged. A filtered run with no matching tests exited with status 1.

A separate namespace-local bind-mount check used a genuinely read-only synthetic source. A direct write returned `EROFS`. The source reader returned the expected contents, the writer created the managed output and rejected a source destination, and the source entries and metadata matched afterward.

The actual upstream path was mounted read-only by the managed sandbox. The matching start and end observations covered HEAD, branch, target ref, visible refs, porcelain status, submodule status, observable Git metadata and SHA-256 hashes of 49 working-tree Markdown files. HEAD and target both resolved to `75a4569e8fe387a7ff7e5007ae706e9c8600f0fe`. These are point-in-time observations alongside the sandbox boundary.
