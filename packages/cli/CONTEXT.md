# jne-cli Agent Context

## The agent is not a trusted operator

This CLI reads public JNE electoral data. Some results include person-linked data such as DNI, candidate history, organizations, offices, and expediente references. Treat every DNI-linked record as personal data. Do not persist returned payloads unless the user explicitly builds a lawful storage workflow.

## Architecture

- Runtime: Bun and TypeScript.
- Parser: Commander 14.
- Output: `src/cli/agent/json-mode.ts` emits human output for TTY, JSON for `--json`, and NDJSON when stdout is piped.
- Source adapter: `src/workflows/plataforma.ts`.
- HTTP client: `src/lib/http.ts` with conservative host delay, retry on idempotent transient failures, timeout, block detection, and rate-limit header capture.
- UX: custom help in `src/lib/ui/help.ts`, colors in `src/lib/ui/color.ts`, banner in `src/lib/banner.ts`.
- Safety: v0.1.0 is read-only. `JNE_CLI_KILLSWITCH=1` stops all commands.

## Auth flow

Auth pattern is `public-no-auth`.

1. No login command.
2. No credential storage.
3. No cookies are intentionally persisted.
4. The CLI stops if a source returns CAPTCHA, Incapsula, access denied, or login-required content.

## Confirmed endpoints

- `GET /Resoluciones/GetListProcesosCR`: electoral process list.
- `POST /PresentacionEstadistica/GetCandidatoDNI`: candidate lookup by DNI plus process id.
- `POST /Expediente/BuscandoCodigo`: expediente lookup by public code.
- `POST /AutoridadesProclamadas/BusquedaAutoridadesProclamadas`: proclaimed authority lookup.

## Critical gotchas

- Candidate lookup requires numeric `idProcesoElectoral`, not text such as `ERM.2018`.
- The default live example process is `84`, ELECCIONES REGIONALES Y MUNICIPALES 2018.
- The public candidate endpoint accepts `strNumResolucionFiltro` as the DNI field.
- `hoja-vida` has a confirmed form action at `/ListaDeCandidatos/DetalleHDV`, but the live POST response shape was not captured. The command returns `needs-recon`.
- The copied webctl IR is for `portal.jne.gob.pe/portal`, not the historical platform. It is included because the task requires webctl install integration.
- Main JNE portal recon shows Incapsula resources. Do not bypass bot controls.

## Common failure modes

- `VALIDATION`: malformed DNI, process id, ubigeo, limit, or expediente code. Exit code 2.
- `RATE_LIMIT`: upstream 429. Exit code 4.
- `BLOCKED`: CAPTCHA, Incapsula, or access-denied content. Exit code 5.
- `needs-recon`: endpoint or response shape is not confirmed. Exit code 0 when returned as a read result, because the command contract is explicit.

## Output contract

- `--json`: one JSON document on stdout.
- Piped stdout: NDJSON where arrays become one object per line.
- Human mode: concise tables or record summaries.
- stderr in JSON modes: structured NDJSON notes and next-step objects.
- Audit posture: command metadata only. No returned personal payload cache.

