import { AppError } from "../cli/foundation/error-map.ts"
import { getJson, type JneHttpResponse, postJson, rateLimitInfo } from "../lib/http.ts"
import type {
	AuthorityRecord,
	CandidateRecord,
	ExpedienteRecord,
	JneMeta,
	JneProcess,
	JneProvenance,
} from "../types.ts"

type ApiEnvelope<T> = {
	success: boolean
	message: string
	type?: number
	data: T
}

type RawProcess = {
	idProcesoElectoral: number
	strProcesoElectoral: string
	strSiglas?: string
	strAbreviatura?: string | null
	idTipoProceso: number
	strTipoProceso?: string
	strEstado?: string
	strFechaAperturaProceso?: string
	strFechaCierreProceso?: string
	strFechaConvocatoria?: string
	intCantidadJee?: number
}

type RawCandidate = Record<string, unknown>
type RawAuthority = Record<string, unknown>
type RawExpediente = Record<string, unknown>
type RawDocument = Record<string, unknown>

export async function fetchProcesses(timeoutMs: number): Promise<{
	processes: JneProcess[]
	http: JneHttpResponse<ApiEnvelope<RawProcess[]>>
}> {
	const http = await getJson<ApiEnvelope<RawProcess[]>>(
		"/Resoluciones/GetListProcesosCR",
		timeoutMs,
	)
	assertSuccess(http.data)
	return {
		processes: http.data.data.filter((x) => x.idProcesoElectoral !== 0).map(mapProcess),
		http,
	}
}

export async function fetchCandidatesByDni(input: {
	dni: string
	processId: number
	timeoutMs: number
}): Promise<{ candidates: CandidateRecord[]; http: JneHttpResponse<ApiEnvelope<RawCandidate[]>> }> {
	const http = await postJson<ApiEnvelope<RawCandidate[]>>(
		"/PresentacionEstadistica/GetCandidatoDNI",
		{
			idProcesoElectoral: input.processId,
			strNumResolucionFiltro: input.dni,
		},
		input.timeoutMs,
	)
	assertSuccess(http.data)
	return { candidates: http.data.data.map(mapCandidate), http }
}

export async function fetchExpedienteByCode(input: {
	code: string
	timeoutMs: number
}): Promise<{ expediente: ExpedienteRecord | null; http: JneHttpResponse<ApiEnvelope<unknown>> }> {
	const http = await postJson<ApiEnvelope<unknown>>(
		"/Expediente/BuscandoCodigo",
		{ strNumExpedienteFiltro: input.code },
		input.timeoutMs,
	)
	if (!http.data.success) return { expediente: null, http }
	return { expediente: mapExpediente(http.data.data as Record<string, unknown>, input.code), http }
}

export async function fetchAuthorities(input: {
	processId: number
	typeId: number
	ubigeo: string
	timeoutMs: number
}): Promise<{
	authorities: AuthorityRecord[]
	http: JneHttpResponse<ApiEnvelope<Record<string, unknown>>>
}> {
	const http = await postJson<ApiEnvelope<Record<string, unknown>>>(
		"/AutoridadesProclamadas/BusquedaAutoridadesProclamadas",
		{
			idProcesoElectoral: input.processId,
			idTipoEleccion: input.typeId,
			strUbigeo: input.ubigeo,
		},
		input.timeoutMs,
	)
	assertSuccess(http.data)
	const rows = asArray<RawAuthority>(http.data.data.lCandidatosAutoridadesProclamadas)
	return { authorities: rows.map(mapAuthority), http }
}

export function provenance(
	sourceUrl: string,
	status: JneProvenance["endpointStatus"],
): JneProvenance {
	return {
		source: "plataforma",
		sourceUrl,
		official: true,
		fetchedAt: new Date().toISOString(),
		cached: false,
		endpointStatus: status,
	}
}

export function meta(http: JneHttpResponse<unknown>, durationOverride?: number): JneMeta {
	return {
		requestId: requestId(),
		durationMs: durationOverride ?? http.durationMs,
		rateLimit: rateLimitInfo(http.headers),
		endpoint: http.url,
		httpStatus: http.status,
	}
}

export function dryMeta(endpoint: string): JneMeta {
	return {
		requestId: requestId(),
		durationMs: 0,
		rateLimit: {
			policy: "host: 1 request / 1500ms, concurrency 1, exponential backoff on 429/5xx",
			remaining: null,
			resetAt: null,
		},
		endpoint,
	}
}

export function typeIdFromLabel(value: string | number): number {
	if (typeof value === "number") return value
	const normalized = value.trim().toLowerCase()
	const map: Record<string, number> = {
		presidencial: 1,
		congresal: 2,
		"parlamento-andino": 3,
		regional: 4,
		provincial: 5,
		distrital: 6,
	}
	const id = map[normalized] ?? Number(normalized)
	if (!Number.isInteger(id) || id < 1 || id > 6) {
		throw new AppError("VALIDATION", {
			name: "ValidationError",
			human: `unknown --type "${value}". Try: alcalde, regidor, gobernador, congresista, presidencial, or canonical codes (1-6).`,
			exitCode: 2,
		})
	}
	return id
}

function assertSuccess<T>(envelope: ApiEnvelope<T>): void {
	if (!envelope.success) {
		throw new AppError("UPSTREAM", {
			name: "UpstreamError",
			human: envelope.message || "JNE returned an unsuccessful response",
			exitCode: 1,
		})
	}
}

function mapProcess(raw: RawProcess): JneProcess {
	return {
		processId: raw.idProcesoElectoral,
		name: raw.strProcesoElectoral,
		sigla: raw.strSiglas ?? raw.strAbreviatura ?? "",
		typeId: raw.idTipoProceso,
		type: raw.strTipoProceso ?? "",
		status: raw.strEstado ?? "",
		openDate: raw.strFechaAperturaProceso ?? null,
		closeDate: raw.strFechaCierreProceso || null,
		callDate: raw.strFechaConvocatoria ?? null,
		jeeCount: raw.intCantidadJee ?? null,
	}
}

function mapCandidate(raw: RawCandidate): CandidateRecord {
	const dni = str(raw.strdocumentoidentidad)
	const processId = num(raw.idprocesoelectoral)
	const hojaVidaId = num(raw.idhojavida)
	const orgId = num(raw.idorganizacionpolitica)
	const expedienteCode = str(raw.strCodExpedienteExt)
	return {
		candidateId: processId && dni ? `jne-cand-${processId}-${dni}-${hojaVidaId ?? "na"}` : null,
		dni,
		dniRedacted: redactDni(dni),
		fullName: [str(raw.strapellidopaterno), str(raw.strapellidomaterno), str(raw.strnombrecompleto)]
			.filter(Boolean)
			.join(" ")
			.trim(),
		apellidoPaterno: str(raw.strapellidopaterno),
		apellidoMaterno: str(raw.strapellidomaterno),
		nombres: str(raw.strnombrecompleto),
		organization: str(raw.strorganizacionpolitica),
		electionType: str(raw.strTipoEleccion),
		office: str(raw.strcargoeleccion),
		geography: {
			label: "Postula por",
			department: str(raw.strdepartamento),
			province: str(raw.strprovincia),
			district: str(raw.strdistrito),
			ubigeo: str(raw.strubigeopostula),
		},
		expedienteCode,
		status: str(raw.strestado),
		links: {
			expediente: expedienteCode
				? `https://plataformahistorico.jne.gob.pe/Expediente/BusquedaExpediente`
				: null,
			hojaVida:
				hojaVidaId && orgId && processId
					? "https://plataformahistorico.jne.gob.pe/ListaDeCandidatos/DetalleHDV"
					: null,
			dadivas: dni
				? "https://plataformahistorico.jne.gob.pe/Expediente/WebDadivasExpedientesCandidatos"
				: null,
		},
		rawIds: {
			hojaVidaId,
			organizationId: orgId,
			processId,
			expedienteId: num(raw.idExpediente),
			juradoElectoralId: num(raw.idjuradoelectoral),
		},
	}
}

function mapAuthority(raw: RawAuthority): AuthorityRecord {
	const dni = str(raw.strDocumentoIdentidad)
	const hojaVidaId = num(raw.idHojaVida)
	const orgId = num(raw.idOrganizacionPolitica)
	const processId = num(raw.idProcesoElectoral)
	const expedienteCode = str(raw.strCodExpedienteExt)
	return {
		authorityId: num(raw.idAutoridad) ? `jne-auth-${raw.idAutoridad}` : null,
		candidateId: num(raw.idCandidato) ? `jne-cand-${raw.idCandidato}` : null,
		dni,
		dniRedacted: redactDni(dni),
		fullName: str(raw.strNombreCompleto) ?? str(raw.strNombres) ?? "",
		organization: str(raw.strOrganizacionPolitica),
		office: str(raw.strCargo),
		processId,
		process: str(raw.strProcesoElectoral),
		geography: {
			region: str(raw.strRegion),
			province: str(raw.strProvincia) || str(raw.strProvConsejero),
			district: str(raw.strDistrito),
			ubigeo: str(raw.strUbiProvConsejero),
		},
		expedienteCode,
		links: {
			expediente: expedienteCode
				? "https://plataformahistorico.jne.gob.pe/Expediente/BusquedaExpediente"
				: null,
			hojaVida:
				hojaVidaId && orgId && processId
					? "https://plataformahistorico.jne.gob.pe/ListaDeCandidatos/DetalleHDV"
					: null,
			planGobierno: str(raw.strRutaArchivo),
			acta: num(raw.idProyecto)
				? `https://declara.jne.gob.pe/Assets/Pronunciamiento/${raw.idProyecto}.pdf`
				: null,
		},
	}
}

function mapExpediente(data: Record<string, unknown>, fallbackCode: string): ExpedienteRecord {
	const expediente = (data.oExpediente ?? {}) as RawExpediente
	const documents = asArray<RawDocument>(data.lReporteBusquedaExpediente)
	const candidates = asArray<RawDocument>(data.lCandidatos)
	const related = [
		...asArray<RawDocument>(data.lAsociadosPadre),
		...asArray<RawDocument>(data.lAsociadosHijo),
	]
	return {
		expedienteCode: str(expediente.strCodExpedienteExt) ?? fallbackCode,
		internalCode: str(expediente.strCodExpediente),
		type: str(expediente.strTipoExpediente),
		matter: str(expediente.strMateria),
		status: str(expediente.strEstadoExped),
		jneStatus: str(expediente.strEstadoJNE),
		receivedAt: str(expediente.strFechaRecepcion),
		organization: str(expediente.strOrganizacionPolitica),
		electionType: str(expediente.strTipoEleccion),
		listStatus: str(expediente.strEstadoLista),
		documents: documents.map((doc) => ({
			date: str(doc.strFechaDocumento),
			number: str(doc.strNroDocumento) ?? str(doc.strCodArchivo),
			type: str(doc.strTipoExpediente),
			createdAt: str(doc.strJuradoCreacion),
			party: str(doc.strParteInteresada),
			subject: str(doc.strAsunto),
			status: str(doc.strEstadoExped),
			publishedAt: str(doc.strFechaPublicacion),
			fileUrl: assetUrl(str(doc.strRutaDocumento)),
		})),
		candidates: candidates.map((row) => ({
			fullName: str(row.strNombreCompleto) ?? str(row.strCandidato),
			dni: str(row.strDocumentoIdentidad),
			dniRedacted: redactDni(str(row.strDocumentoIdentidad)),
			organization: str(row.strOrganizacionPolitica),
			office: str(row.strCargo),
			hojaVidaId: num(row.idHojaVida),
		})),
		related: related.map((row) => ({
			expedienteCode: str(row.strCodExpedienteExt),
			type: str(row.strTipoExpediente),
		})),
	}
}

function str(value: unknown): string | null {
	if (value === undefined || value === null) return null
	const text = String(value).trim()
	return text.length ? text : null
}

function num(value: unknown): number | null {
	const n = Number(value)
	return Number.isFinite(n) && n !== 0 ? n : null
}

function asArray<T>(value: unknown): T[] {
	return Array.isArray(value) ? (value as T[]) : []
}

function redactDni(dni: string | null): string | null {
	return dni ? `${dni.slice(0, 4)}****` : null
}

function assetUrl(path: string | null): string | null {
	if (!path) return null
	if (path.startsWith("http")) return path
	return `https://plataformahistorico.jne.gob.pe/assets/${path.replace(/^Tmp\//, "")}`
}

function requestId(): string {
	return `jne_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`
}
