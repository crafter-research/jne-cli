# IMPLEMENTATION_STATUS

## Commands implemented

- [x] `jne-cli status`
- [x] `jne-cli whoami` alias
- [x] `jne-cli schema <resource>`
- [x] `jne-cli procesos list`
- [x] `jne-cli candidatos search --dni <dni> --process <id>`
- [x] `jne-cli expedientes get <code>`
- [x] `jne-cli autoridades search --process <id> --type <type> --ubigeo <code>`
- [x] `jne-cli hoja-vida get`, returns `needs-recon`

## Commands planned but skipped

- `resoluciones search`: skipped because the command requires additional JEE, year, and resolution-number context, and the final user-facing shape needs a narrower contract.
- Live `hoja-vida get`: skipped because the form action is confirmed but the DetalleHDV response shape was not captured.
- Bulk candidate enrichment: skipped by legal and scope constraints.
- Mutations: unsupported by v0.1.0.

## Dogfood pass/fail

- [x] `status --json`: pass
- [x] `procesos list --limit 5 --json`: pass
- [x] `candidatos search --dni <redacted> --process 84 --json`: pass
- [x] `expedientes get ERM.2018002685 --json`: pass
- [x] `autoridades search --process 84 --type regional --ubigeo 150000 --limit 3 --json`: pass
- [x] `hoja-vida get --candidate-id 9966 --json`: pass as `needs-recon`
- [x] `webctl lint packages/cli/webctl.json`: pass

## cligentic blocks installed

- [x] detect
- [x] json-mode
- [x] next-steps
- [x] global-flags
- [x] error-map
- [x] argv
- [x] banner
- [x] xdg-paths
- [x] open-url

## Blockers or open questions

- `DetalleHDV` requires browser recon to confirm POST body and response structure.
- `resoluciones search` should be implemented after resolving the clean command contract for JEE, year, and process combinations.
- The provided webctl IR is useful but targets the main portal, not the historical platform used by live commands.
- JNE did not return rate-limit headers during dogfood.

## Estimated effort remaining to v0.2.0

One focused day:

- 2-3 hours for `hoja-vida get` browser recon and mapper.
- 2-3 hours for `resoluciones search`.
- 1-2 hours for ubigeo helpers and command examples.
- 1-2 hours for mapper and validation tests.

## Recommendation

Keep iterating before npm publish. v0.1.0 is useful for dogfood and Andenar demos, but `hoja-vida get` should become live before public release.

