# Contributing to GAMI Verify

Thank you for helping to improve `gami-verify`, the independent command-line verifier for Authentic Memory Proof Records. This guide explains how to set up the project, what a change must respect,
and how to submit it.

People rely on this tool to decide whether a record is authentic. A change that makes the verifier
accept something it should reject is worse than a missing feature, so reviews are strict about
correctness and tests.

## Ways to contribute

- **Report a bug.** Open an [issue](https://github.com/authenticmemory/gami-cli-verifier/issues).
  Include the output of `gami-verify version --json`, the command you ran, what you expected and
  what happened. Attach the GPR file if you are allowed to share it. Never attach the original
  document if it is private.
- **Propose a change.** For anything larger than a small fix, open an issue first so that the
  approach can be agreed before you write the code.
- **Report a security problem.** Do not open a public issue. Use "Report a vulnerability" on the
  repository's [Security tab](https://github.com/authenticmemory/gami-cli-verifier/security) so
  that the maintainers can fix the problem before it is disclosed.

## Set up

You need Node.js 20 or newer and pnpm 10.13.1. The pnpm version is pinned in `package.json`, so
`corepack enable` selects it for you.

```sh
git clone https://github.com/authenticmemory/gami-cli-verifier.git
cd gami-cli-verifier
pnpm install
pnpm prepare:git-hooks
```

`pnpm prepare:git-hooks` installs the Git hooks. They are not installed automatically.

Run the CLI from source:

```sh
pnpm start inspect test/fixtures/valid-unsigned.gpr.json
```

## Checks

Run these before you open a pull request. CI runs them on Linux, macOS and Windows with Node.js 20,
and on Linux with Node.js 22 and 24.

| Command              | What it checks                                           |
| -------------------- | -------------------------------------------------------- |
| `pnpm compile`       | TypeScript types                                         |
| `pnpm lint`          | oxlint rules                                             |
| `pnpm format`        | oxfmt formatting (`pnpm format:fix` rewrites the files)  |
| `pnpm cpd`           | duplicated code in `src`                                 |
| `pnpm test`          | the Jest test suite                                      |
| `pnpm package:check` | the build, and the contents of the npm package           |

The pre-commit hook runs the formatter, the linter, the duplication check and the tests.

A change to the standalone executables also needs the build and smoke test described in
[docs/PORTABLE-RELEASES.md](docs/PORTABLE-RELEASES.md).

## How the code is organized

| Path            | Contents                                                                      |
| --------------- | ----------------------------------------------------------------------------- |
| `bin/`          | The entry point of the CLI                                                    |
| `src/commands/` | The `inspect`, `verify` and `version` commands                                |
| `src/domain/`   | Verification logic: parsing, canonical form, hashing, signatures, Merkle paths, DID documents, timestamps |
| `src/adapters/` | Everything that touches the file system, the network or `bitcoin-cli`         |
| `src/output/`   | Human-readable and JSON output                                                |
| `test/fixtures/`| Records and evidence used by the tests                                        |
| `scripts/`      | Build, packaging and release scripts                                          |
| `docs/`         | Design, release policy and standalone build instructions                      |

Keep file, network and process access in `src/adapters/`. Code in `src/domain/` takes its inputs as
arguments, which keeps it testable without a network.

Tests sit next to the code they cover, as `*.test.ts`.

## Rules for changes to verification

[docs/STANDALONE_VERIFIER.md](docs/STANDALONE_VERIFIER.md) describes the design and the threat
model. Read it before you change verification behavior. The points that reviewers check most often
are these:

- **Stay independent.** The verifier must work without the GAMI web application, database or API.
  Do not import code from the GAMI web verifier. The two implementations agree through a shared
  specification and shared fixtures, not shared code.
- **Do not change the frozen GPR v1 rules.** The canonical form, the signature payloads, the Merkle
  rules and the stored OpenTimestamps format are fixed. A change that makes the verifier compute
  different bytes for an existing record is a bug.
- **Treat every input as hostile.** This includes GPR fields, DID documents, timestamp proofs and
  server responses. Reject malformed input before any cryptographic work, and keep the limits on
  sizes, nesting, path lengths, redirects and timeouts.
- **Keep the four check states honest.** A check is `passed`, `failed`, `indeterminate` or
  `skipped`. Missing evidence or a network failure is `indeterminate`, never `failed` and never
  `passed`.
- **Keep network use visible and optional.** Never upload document bytes. `--offline` must make no
  network request. An override such as `--public-key` must show in the result.
- **Keep the machine interface stable.** Exit codes keep their meanings. Within one
  `output_version` you may add JSON fields, but you may not change the meaning of existing ones.
  The human-readable text is not an interface and may change.

## Tests and fixtures

- Add or update tests with every change in behavior. For a bug fix, add a test that fails without
  the fix.
- For verification logic, test the rejection cases as well as the success case: a tampered record,
  a wrong key, a truncated proof.
- Tests must pass without network access. Supply DID documents and Bitcoin evidence from fixtures.
- The files in `test/fixtures/production/` are real signed records. Do not edit or reformat them,
  because their hashes and signatures depend on the exact bytes. Add a new file instead.
- Only add fixtures that you have the right to publish, and that contain no personal or
  confidential data.

## Dependencies

Each new dependency adds to what users of a verifier must trust, so add one only when there is a
clear need, and explain the need in the pull request.

- Pin runtime dependencies to an exact version and commit `pnpm-lock.yaml`.
- Its license must be compatible with Apache-2.0.
- Runtime dependencies are bundled into the standalone executables, so the package must ship its
  license text. Packaging fails if it does not.
- Import colors through `src/theme.ts`, not from `picocolors` directly. The linter enforces this.

## Commits and pull requests

Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/), and the
commit-msg hook checks them. `pnpm commit` starts a prompt that writes the format for you.

```text
fix(did): refuse redirects to a private address
feat(cli): add --strict to treat indeterminate checks as failures
docs: explain the Bitcoin source options
```

For a pull request:

1. Create a branch from `main` with a short descriptive name. Start it with the issue number if
   there is one, for example `61-strict-mode`.
2. Keep the pull request to one topic. Separate refactoring from changes in behavior.
3. Describe what changed and why, and link the issue.
4. Update `README.md` and the files in `docs/` when you change commands, options, output or exit
   codes.
5. Make sure CI passes. A maintainer reviews the pull request before it is merged.

Maintainers make the releases. The procedure is in [docs/RELEASING.md](docs/RELEASING.md).

## License

The project is under the [Apache License 2.0](LICENSE). As section 5 of the license states, any
contribution you submit is under the same license, unless you say otherwise in writing. Only submit
work that you have the right to contribute.