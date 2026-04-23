---
name: jne-cli
description: Query public JNE electoral process, candidate, expediente, and proclaimed authority records from an agent-first CLI.
---

# jne-cli

Use `jne-cli` for public JNE electoral data. Treat DNI-linked output as personal data and keep a lawful purpose.

## Commands

```bash
jne-cli status --json
jne-cli procesos list --limit 5 --json
jne-cli candidatos search --dni <dni> --process <id> --json
jne-cli expedientes get <codigo> --json
jne-cli autoridades search --process <id> --type regional --ubigeo <ubigeo> --json
jne-cli schema candidatos --json
```

## JSON shapes

Candidate search:

```json
{"ok":true,"status":"found","input":{"dniRedacted":"4518****","process":84},"count":1,"candidates":[{"dniRedacted":"4518****","fullName":"...","organization":"...","office":"...","expedienteCode":"..."}],"provenance":{"source":"plataforma","official":true},"meta":{"requestId":"jne_...","durationMs":500}}
```

Expediente lookup:

```json
{"ok":true,"status":"found","expediente":{"expedienteCode":"ERM.2018002685","status":"RESUELTO","documents":[],"candidates":[]},"provenance":{"source":"plataforma"}}
```

Hoja de vida currently returns:

```json
{"ok":false,"status":"needs-recon","reason":"The page form action is confirmed, but the live DetalleHDV POST response shape was not captured in recon."}
```

## Rules

- Use `--json` for agent consumption.
- Use `schema <resource>` before building downstream parsers.
- Do not bulk enrich DNI values with v0.1.0.
- Stop if the CLI reports `BLOCKED`.

