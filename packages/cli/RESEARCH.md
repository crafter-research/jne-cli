# jne-cli Research Notes

## Sources

- Local shaping: `hunter-brain/04_Projects/_active/jne-cli/shaping.md`.
- Command spec: `hunter-brain/04_Projects/_active/jne-cli/commands.md`.
- Recon findings: `hunter-brain/04_Projects/_active/jne-cli/recon-findings.md`.
- Legal notes: `hunter-brain/04_Projects/_active/jne-cli/legal-notes.md`.
- webctl IR: `hunter-brain/04_Projects/_active/yc-s26-andenar/research/recon-jne/webctl-recon-www-jne-gob-pe/portal-jne-gob-pe.webctl.json`.
- Live page fetches from `https://plataformahistorico.jne.gob.pe`.

## Confirmed host

```text
https://plataformahistorico.jne.gob.pe
```

The target is public and does not require auth for the implemented read paths.

## Confirmed JSON endpoints

### Electoral processes

```text
GET /Resoluciones/GetListProcesosCR
```

Returns:

```json
{"success":true,"data":[{"idProcesoElectoral":84,"strProcesoElectoral":"ELECCIONES REGIONALES Y MUNICIPALES 2018","strSiglas":"ERM.2018"}]}
```

### Candidate search by DNI

```text
POST /PresentacionEstadistica/GetCandidatoDNI
```

Body:

```json
{"idProcesoElectoral":84,"strNumResolucionFiltro":"45183349"}
```

Important response fields:

- `strdocumentoidentidad`
- `strnombrecompleto`
- `strapellidopaterno`
- `strapellidomaterno`
- `strorganizacionpolitica`
- `strTipoEleccion`
- `strcargoeleccion`
- `strubigeopostula`
- `strCodExpedienteExt`
- `idhojavida`
- `idorganizacionpolitica`

### Expediente lookup

```text
POST /Expediente/BuscandoCodigo
```

Body:

```json
{"strNumExpedienteFiltro":"ERM.2018002685"}
```

Important response fields:

- `data.oExpediente`
- `data.lReporteBusquedaExpediente`
- `data.lCandidatos`
- `data.lAsociadosPadre`
- `data.lAsociadosHijo`

### Proclaimed authorities

```text
POST /AutoridadesProclamadas/BusquedaAutoridadesProclamadas
```

Body:

```json
{"idProcesoElectoral":84,"idTipoEleccion":4,"strUbigeo":"150000"}
```

Important response fields:

- `data.lCandidatosAutoridadesProclamadas`
- `strDocumentoIdentidad`
- `strNombreCompleto`
- `strOrganizacionPolitica`
- `strCargo`
- `strCodExpedienteExt`
- `idHojaVida`
- `strRutaArchivo`

## Hoja de vida status

The UI posts a form to:

```text
POST /ListaDeCandidatos/DetalleHDV
```

Fields observed in controller code:

- `id`
- `op`
- `pe`
- `amb`
- `tipo`

The response shape was not captured in current recon. `jne-cli hoja-vida get` returns `needs-recon`.

## Security and legal posture

- Read-only only.
- No login surfaces.
- No CAPTCHA or Incapsula bypass.
- DNI is redacted in logs and public docs.
- No payload persistence by default.
- Conservative delay: one request every 1500 ms per host.

