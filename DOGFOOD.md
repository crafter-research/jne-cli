# DOGFOOD

## Blocks Used

| Block | File | Use |
|---|---|---|
| detect | `src/cli/platform/detect.ts` | TTY, JSON, NDJSON, color mode |
| json-mode | `src/cli/agent/json-mode.ts` | Dual human and agent output |
| next-steps | `src/cli/agent/next-steps.ts` | Structured next actions on stderr |
| global-flags | `src/cli/foundation/global-flags.ts` | Standard flags for every command |
| error-map | `src/cli/foundation/error-map.ts` | Typed errors and exit codes |
| argv | `src/cli/foundation/argv.ts` | Installed for block completeness |
| banner | `src/cli/foundation/banner.ts` | Gradient primitive for JNE banner |
| xdg-paths | `src/cli/foundation/xdg-paths.ts` | Reserved config paths |
| open-url | `src/cli/platform/open-url.ts` | Reserved browser handoff |

## What Worked

- `GET /Resoluciones/GetListProcesosCR` worked as public JSON.
- `POST /PresentacionEstadistica/GetCandidatoDNI` worked with `idProcesoElectoral` and DNI.
- `POST /Expediente/BuscandoCodigo` worked with a candidate expediente code from live candidate output.
- `POST /AutoridadesProclamadas/BusquedaAutoridadesProclamadas` worked for process 84, regional type, and ubigeo `150000`.
- Piped and explicit `--json` output stayed machine-readable.
- `webctl lint packages/cli/webctl.json` passes after deduplicating command paths from the copied IR.

## Issues Found

- The provided webctl IR targets `portal.jne.gob.pe/portal`, not `plataformahistorico.jne.gob.pe`.
- The copied webctl IR had duplicate command paths for `portal pagina`; lint failed until operation paths were made unique.
- `hoja-vida` has a confirmed form action but not a confirmed response shape. It is implemented as `needs-recon`.
- The source portal does not expose rate-limit headers in tested responses.
- Authority search requires election type ids. The CLI maps common labels to ids 1-6.

## Commands Tested

### status

```bash
bun packages/cli/bin/jne.ts status --json
```

Output:

```json
{"ok":true,"dryRun":false,"status":"reachable","auth":"public-no-auth","processCount":23}
```

### procesos list

```bash
bun packages/cli/bin/jne.ts procesos list --limit 5 --json
```

Output:

```json
{"ok":true,"dryRun":false,"status":"found","count":5,"processes":[{"processId":84,"name":"ELECCIONES REGIONALES Y MUNICIPALES 2018","sigla":"ERM.2018","status":"ACTIVO (U)"}]}
```

### candidatos search

```bash
bun packages/cli/bin/jne.ts candidatos search --dni <dni-publico-redactado> --process 84 --json
```

Output:

```json
{"ok":true,"dryRun":false,"status":"found","count":1,"candidates":[{"dniRedacted":"4518****","fullName":"NOMBRE PUBLICO REDACTADO","organization":"VICTORIA NACIONAL","office":"CONSEJERO REGIONAL","expedienteCode":"ERM.2018002685"}]}
```

### expedientes get

```bash
bun packages/cli/bin/jne.ts expedientes get ERM.2018002685 --json
```

Output:

```json
{"ok":true,"dryRun":false,"status":"found","expediente":{"expedienteCode":"ERM.2018002685","status":"RESUELTO","documents":33}}
```

### autoridades search

```bash
bun packages/cli/bin/jne.ts autoridades search --process 84 --type regional --ubigeo 150000 --limit 3 --json
```

Output:

```json
{"ok":true,"dryRun":false,"status":"found","count":3,"authorities":[{"dniRedacted":"4518****","fullName":"NOMBRE PUBLICO REDACTADO","organization":"RESTAURACION NACIONAL","office":"CONSEJERO REGIONAL","expedienteCode":"ERM.2018055879"}]}
```

### hoja-vida get

```bash
bun packages/cli/bin/jne.ts hoja-vida get --candidate-id 9966 --json
```

Output:

```json
{"ok":false,"dryRun":false,"status":"needs-recon","reason":"The page form action is confirmed, but the live DetalleHDV POST response shape was not captured in recon."}
```

## Performance

| Command | Approx latency |
|---|---:|
| `status --json` | 0.45 s |
| `procesos list --limit 5 --json` | 0.56 s |
| `candidatos search --dni ... --process 84 --json` | 0.51 s |
| `expedientes get ERM.2018002685 --json` | 1.33 s |
| `autoridades search --process 84 --type regional --ubigeo 150000 --limit 3 --json` | 0.60 s |

## Rate limits observed

No rate-limit headers were returned in the tested live responses:

- `x-ratelimit-remaining`: missing
- `x-ratelimit-reset`: missing
- HTTP 429: not observed

The CLI still enforces a conservative host delay and retries transient statuses.

## Next iteration

- Capture `DetalleHDV` POST with real browser recon and implement `hoja-vida get`.
- Add `resoluciones search` once exact request requirements are narrowed.
- Add richer ubigeo helpers for authority search.
- Add tests around schema output, validation, and response mappers.

