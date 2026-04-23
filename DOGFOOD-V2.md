# DOGFOOD-V2 - jne-cli

**Date**: 2026-04-23
**Tester**: codex crest-alpha
**DNI tested**: 71239256
**RUC tested**: 10712392567, not applicable to current JNE-only CLI surface
**Commands exercised**: 64 invocations

## Summary

- Commands working: 6/7 command areas
- Partial command areas: 1/7, `hoja-vida get` intentionally returns `needs-recon`
- Fixes applied: 4 commits
- Blockers documented: 6
- Recommendation: needs work before npm publish

The installed `jne-cli` is JNE-only and read-only. The requested matrix includes SUNARP, OSCE, SUNEDU, MTC, SUTRAN, BCRP, RUC, and mutation checks, but those commands are not exposed by this repo. I did not invent endpoints or test other CLIs.

## Per-command results

### `jne-cli --help`

- Status: works
- Run: `jne-cli --help`
- Exit code: 0
- Time: 121 ms
- Output shape: 2135 bytes, 57 lines, human help with banner, commands, options, and examples
- Issues found: root help was usable
- Fixes applied: added examples to nested command help in `c49c929`

Trimmed output:

```text
USAGE
  jne-cli [options] [command]

COMMANDS
  autoridades      Search proclaimed JNE authorities
  candidatos       Search public JNE candidate records
```

### `jne-cli --version`

- Status: works
- Run: `jne-cli --version`
- Exit code: 0
- Time: 109 ms
- Output shape: `0.1.0`
- Issues found: none

### `jne-cli schema`

- Status: works
- Runs:
  - `jne-cli schema --help`, exit 0, 865 bytes
  - `jne-cli schema status --json`, exit 0, JSON schema
  - `jne-cli schema procesos --json`, exit 0, JSON schema
  - `jne-cli schema candidatos --json`, exit 0, JSON schema
  - `jne-cli schema expedientes --json`, exit 0, JSON schema
  - `jne-cli schema autoridades --json`, exit 0, JSON schema
  - `jne-cli schema hoja-vida --json`, exit 0, JSON schema
- Issues found:
  - `schema candidato` and `schema autoridad` failed before fix
  - unknown schemas emitted valid JSON errors only when `--json` was accepted by the action
- Fixes applied:
  - `98fc3b3` added aliases: `proceso`, `candidato`, `candidate`, `expediente`, `autoridad`, `authority`, `hojavida`, `hoja-de-vida`, `hdv`

Trimmed output:

```json
{"$schema":"https://json-schema.org/draft/2020-12/schema","title":"JneCandidateSearchResult","type":"object"}
```

### `jne-cli status`

- Status: works
- Runs:
  - `jne-cli status --json`, exit 0, 1084 ms, 748 bytes
  - `jne-cli status --dry-run --json`, exit 0, 118 ms, 676 bytes
  - `jne-cli whoami --json`, exit 0, 1256 ms, 749 bytes
- Issues found: none
- Fixes applied: nested help examples in `c49c929`

Trimmed output:

```json
{"ok":true,"dryRun":false,"status":"reachable","auth":"public-no-auth","processCount":23}
```

### `jne-cli procesos list`

- Status: works
- Runs:
  - `jne-cli procesos list --limit 5 --json`, exit 0, 690 ms, 1827 bytes
  - `jne-cli procesos list --active --limit 3 --json`, exit 0, 693 ms, 1339 bytes
  - `jne-cli procesos list --limit 2 --dry-run --json`, exit 0, 116 ms, 615 bytes
  - `jne-cli procesos list --limit 2`, piped, exit 0, auto NDJSON
  - `jne-cli procesos list --limit 2 --output table`, exit 0, human table
- Issues found:
  - group help initially did not show global flags
  - `--output table` initially emitted JSON when stdout was piped
  - spinner control codes initially contaminated piped table output after table mode was fixed
- Fixes applied:
  - `c49c929` added global flags to group help
  - `8706903` made `--output table` force human rendering and suppressed spinners when stdout is not a TTY

Trimmed output:

```json
{"ok":true,"status":"found","count":5,"processes":[{"processId":84,"name":"ELECCIONES REGIONALES Y MUNICIPALES 2018","sigla":"ERM.2018"}]}
```

### `jne-cli candidatos search`

- Status: works
- Runs:
  - `jne-cli candidatos search --dni 71239256 --process 84 --limit 5 --json`, exit 0, 680 ms, `not_found`
  - `jne-cli candidatos search --dni 71239256 --process 84 --dry-run --json`, exit 0, 115 ms
  - `jne-cli candidatos search --params '{"dni":"71239256","process":"84","limit":"2"}' --json`, exit 0 after fix
  - `jne-cli candidatos search --dni 71239256 --process 84 --limit 2 --output table`, exit 0, human table
- Issues found:
  - `--params` was parsed but overwritten by undefined local options
  - default `--limit 20` also overrode `--params.limit`
  - empty `--dni ""` reports "requires --dni" instead of saying the supplied value is empty
- Fixes applied:
  - `8706903` made canonical params work and kept explicit CLI flags overriding params

Trimmed output:

```json
{"ok":true,"status":"not_found","input":{"dni":"71239256","dniRedacted":"7123****","process":84,"limit":5},"count":0,"candidates":[]}
```

### `jne-cli expedientes get`

- Status: works
- Runs:
  - `jne-cli expedientes get ERM.2018002685 --json`, exit 0, 5697 ms, 13826 bytes
  - `jne-cli expedientes get ERM.2018002685 --dry-run --json`, exit 0, 116 ms
  - `jne-cli expedientes get ABC.9999999999 --json`, exit 0, 525 ms, `not_found`
- Issues found:
  - missing required `code` was a Commander parse error with exit 1 and plain text before fix
  - live expediente response is much larger than other outputs because all documents are returned
- Fixes applied:
  - `f059526` maps Commander parse failures to validation errors, exit 2, and JSON when requested

Trimmed output:

```json
{"ok":true,"status":"found","input":{"code":"ERM.2018002685"},"expediente":{"expedienteCode":"ERM.2018002685","type":"INSCRIPCIÓN DE LISTAS","matter":"SOLICITUD DE INSCRIPCIÓN","status":"RESUELTO","documents":[...]}}
```

### `jne-cli autoridades search`

- Status: partial
- Runs:
  - `jne-cli autoridades search --process 84 --type alcalde --ubigeo 150101 --limit 3 --json`, exit 0, 589 ms, `not_found`
  - `jne-cli autoridades search --process 84 --type alcalde --ubigeo 150102 --limit 3 --json`, exit 0, 589 ms, `found`
  - `jne-cli autoridades search --process 84 --type gobernador --ubigeo 150000 --limit 3 --json`, exit 0, 638 ms, `found`
  - `jne-cli autoridades search --process 84 --type alcalde --ubigeo 150101 --dry-run --json`, exit 0, 124 ms
- Issues found:
  - user supplied `150102` as Ancon, but live output returned Loreto, Maynas, Alto Nanay rows. The request body includes `strUbigeo:"150102"`, so this needs portal recon rather than a guessed fix.
  - `150101` returned `not_found`, which is surprising for Lima Cercado.
  - missing flags only report the first missing flag, not the full required set.
- Fixes applied:
  - `c49c929` added group help flags and examples

Trimmed output:

```json
{"ok":true,"status":"found","input":{"process":84,"type":"distrital","typeId":6,"ubigeo":"150102","limit":3},"count":3,"authorities":[{"fullName":"CARLOS YUMBATO DEL AGUILA","office":"ALCALDE DISTRITAL","geography":{"region":"LORETO","province":"MAYNAS","district":"ALTO NANAY"}}]}
```

### `jne-cli hoja-vida get`

- Status: partial
- Runs:
  - `jne-cli hoja-vida get --candidate-id 9966 --json`, exit 0, 114 ms, `needs-recon`
  - `jne-cli hoja-vida get --dni 71239256 --process 84 --json`, exit 0, 114 ms, `needs-recon`
  - `jne-cli hoja-vida get --expediente ERM.2018002685 --json`, exit 0, 121 ms, `needs-recon`
  - `jne-cli hoja-vida get --dni 71239256 --process 84 --dry-run --json`, exit 0, 117 ms, `would-query`
- Issues found:
  - this is intentionally not live yet
  - `--process` remains a string in output while other commands normalize it to a number
- Fixes applied:
  - none, live response shape requires recon

Trimmed output:

```json
{"ok":false,"dryRun":false,"status":"needs-recon","reason":"The page form action is confirmed, but the live DetalleHDV POST response shape was not captured in recon."}
```

## Edge cases and error handling

| Command | Exit | Result |
|---|---:|---|
| `jne-cli candidatos search --dni "" --process 84 --json` | 2 | JSON validation error, message says `requires --dni` |
| `jne-cli candidatos search --dni 123 --process 84 --json` | 2 | JSON validation error, clear DNI length message |
| `jne-cli candidatos search --dni abc --process 84 --json` | 2 | JSON validation error, clear DNI length message |
| `jne-cli candidatos search --dni 712392561234 --process 84 --json` | 2 | JSON validation error, clear DNI length message |
| `jne-cli candidatos search --dni 71239256 --json` | 2 | JSON validation error, missing process |
| `jne-cli candidatos search --ruc 12345 --json` | 2 | fixed, JSON validation error instead of plain Commander text |
| `jne-cli schema marciano --json` | 2 | JSON validation error with available schemas and aliases |
| `jne-cli autoridades search --process 84 --type marciano --ubigeo 150101 --json` | 2 | JSON validation error with suggested type values |
| `jne-cli autoridades search --json` | 2 | JSON validation error, missing process |
| `jne-cli expedientes get --json` | 2 | fixed, JSON validation error instead of plain Commander text |
| `jne-cli bad-command --json` | 2 | fixed, JSON validation error |
| `jne-cli --json bad-command` | 2 | fixed, JSON validation error |
| `jne-cli procesos list --output xml --limit 1 --json` | 2 | fixed, invalid output mode validation |

Remaining friction: error JSON is written to stderr, not stdout. That matches the current design notes, but some agents expect JSON errors on stdout when `--json` is set.

## Output format consistency

| Command | Result |
|---|---|
| `jne-cli procesos list --limit 2` with piped stdout | emits one JSON line |
| `jne-cli procesos list --limit 2 --json` | same data as explicit JSON document |
| `jne-cli procesos list --limit 2 --output ndjson` | same data as one NDJSON line |
| `jne-cli procesos list --limit 2 --output table` | fixed, renders table text |
| `jne-cli candidatos search --dni 71239256 --process 84 --limit 2 --json` | emits JSON |
| `jne-cli candidatos search --dni 71239256 --process 84 --limit 2 --output table` | fixed, renders human output without spinner control codes |

Notes:

- Field names are consistent between auto JSON, `--json`, and `--output ndjson`.
- `--output ndjson` emits one line for object payloads. Arrays are line-split by the emitter, but command payloads are objects containing arrays.
- Stderr contains next-step notes in JSON modes and human notes in table mode. Stdout is data only for JSON and NDJSON.

## Agent-first checks

- `jne-cli procesos list --limit 2 > /tmp/out.ndjson` produced one valid JSON line on stdout.
- `jne-cli procesos list --limit 2 --json 2> /tmp/err.log` kept next-step notes on stderr.
- `jne-cli bad-command --json` now emits valid JSON error on stderr.
- `jne-cli candidatos search --params '{"dni":"71239256","process":"84","limit":"2"}' --json` now works and preserves `limit:2`.

## Fixes applied this session

| Commit | Area | Change |
|---|---|---|
| `8706903` | cli | Honor `--params`, avoid default flags overriding params, force table rendering, suppress spinners when stdout is not a TTY |
| `98fc3b3` | schema | Add friendly singular and hoja de vida aliases |
| `f059526` | errors | Convert Commander parse failures to validation errors with JSON output and exit code 2 |
| `c49c929` | help | Show global flags on command groups and add examples to nested help |

## Blockers for Hunter's review

| Severity | Area | Description | Suggested fix |
|---|---|---|---|
| high | scope | Requested SUNARP, OSCE, SUNEDU, MTC, SUTRAN, BCRP, RUC, and mutation tests are not exposed by this JNE-only CLI | Decide whether those belong in `jne-cli` or a separate Peru public-data CLI |
| high | `hoja-vida get` | Command returns `needs-recon` for all real inputs | Capture `DetalleHDV` request and response shape in a browser session, then implement mapper |
| high | authorities ubigeo | `150102` returned Loreto, Maynas, Alto Nanay instead of Ancon | Reconfirm portal ubigeo semantics and whether JNE endpoint expects another location field or JEE context |
| medium | process examples | Task described process `84` as elecciones generales 2021, but live process `84` is ERM 2018 | Update docs and examples with confirmed process ids |
| medium | output volume | `expedientes get` returns very large document arrays by default | Add `--limit-documents`, `--documents`, or default summary mode |
| medium | error stream | JSON errors are on stderr, not stdout | Keep if intentional, or add an option for stdout error envelopes if downstream agents need it |

## Recommendations

- Ship to npm: needs-work
- Next user-visible improvement: implement live `hoja-vida get` or hide it behind clearer `needs-recon` wording in help
- First thing a new user would trip on: process ids and ubigeo semantics are not discoverable enough from the CLI
- Second thing a new user would trip on: `expedientes get` can return a very large JSON payload without a summary flag

