# Immutable Git tooling verification

## Red phases

- Ran `pnpm check` before implementation. The established 37 tests and ESLint passed.
- Ran `pnpm test` with the new interfaces represented by throwing stubs. After correcting synthetic Git stdin setup, all 97 new behavioral tests failed while all 37 established tests passed. Representative messages were `createRepositoryReader is not implemented.`, `parseVersionTag is not implemented.`, and `validateManifest is not implemented.`. Vitest, Git fixtures and imports initialized successfully.
- After the first Green run, exercised Git administrative metadata edges with `pnpm exec vitest run tests/unit/git/repository-boundary.test.js`. The existing implementation failed two expectations because it accepted a linked pack entry and local config include. It passed the regression case for rejecting a trailing delimiter in a full object ID.

## Green phase

After protecting Git metadata and refactoring, **137 tests pass** across 116 unit and 21 integration cases. That includes the original 37 tests and 100 new tests. Content hashes confirmed that the established tests and fixtures were unchanged through both cycles. The original 37 and all new tests remained byte-for-byte unchanged from their respective behavioral Red baselines. ESLint and the full verification command pass.

Style review covered ESM imports, explicit declarations, braces, indentation, continuations and readable test naming. ESLint checks correctness and some language conventions. Import layout, wrapping, naming and documentation were reviewed separately. Long import paths and descriptive test strings are retained where wrapping would obscure them.
